import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, updatePassword, linkWithCredential, updateProfile, getAuth, reauthenticateWithPopup, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'
import { onSnapshot, Bytes, getFirestore, collection, doc, getDocFromServer, getDoc, getDocs, query, where, runTransaction, serverTimestamp, writeBatch } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'
const response = await fetch('/__/firebase/init.json', { cache: 'no-store' })
if (!response.ok) throw Error('Firebase Hosting configuration unavailable')
const config = await response.json()
if (!config.apiKey || !config.projectId || !config.authDomain) throw Error('Missing Firebase configuration')
const app = initializeApp(config), auth = getAuth(app), db = getFirestore(app)
auth.languageCode = 'vi'
const mailOptions = { url: location.origin + '/' }
window.emailAction = async (mode, email, password, name) => {
  if (mode === 'reset') {
    try { await sendPasswordResetEmail(auth, email, mailOptions) } catch (e) { if (e.code !== 'auth/user-not-found') throw e }
    return
  }
  if (mode === 'resend') {
    if (!auth.currentUser || auth.currentUser.emailVerified) throw Error('Hãy đăng nhập lại để gửi thư.')
    await sendEmailVerification(auth.currentUser, mailOptions)
    return
  }
  if (mode === 'check') {
    const user = auth.currentUser
    if (!user) throw Error('Hãy đăng nhập lại sau khi xác minh.')
    await user.reload()
    if (!user.emailVerified) throw Error('Email chưa được xác minh. Hãy mở liên kết trong hộp thư rồi thử lại.')
    await user.getIdToken(true)
    location.reload()
    return
  }
  if (mode === 'register') {
    const { user } = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(user, { displayName: name })
    await sendEmailVerification(user, mailOptions)
    return 'sent'
  }
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  return user.emailVerified ? 'signed' : 'verify'
}
window.pendingEmail = () => auth.currentUser && !auth.currentUser.emailVerified ? auth.currentUser.email : null
const entries = collection(db, 'entries')
const homeRef = collection(db, 'home')
const formsRef = collection(db,'forms')
window.formDB = {
  watch: (receive,fail) => onSnapshot(formsRef,{includeMetadataChanges:true},snap => {
    if (!snap.metadata.hasPendingWrites) receive(snap.docs.map(row=>({...row.data(),id:row.id})))
  }, fail),
  async publish(old, fields) {
    const ref = old ? doc(formsRef,old.id) : doc(formsRef)
    await runTransaction(db, async tx => {
      if (old && !old.updated.isEqual((await tx.get(ref)).data()?.updated)) throw Error('Biểu mẫu đã thay đổi. Hãy mở lại.')
      tx.set(ref,{...fields,updated:serverTimestamp()})
    })
    return ref.id
  },
  async mine(id,uid) {
    return (await getDocFromServer(doc(formsRef,id,'responses',uid))).data()
  },
  async submit(form,uid,answers) {
    const batch=writeBatch(db)
    batch.set(doc(formsRef,form.id,'responses',uid),{answers,version:form.updated,updated:serverTimestamp()})
    await batch.commit()
  },
  async removeResponse(id,reply) {
    const ref=doc(formsRef,id,'responses',reply.uid)
    await runTransaction(db,async tx=>{
      const snapshot=await tx.get(ref)
      if(!snapshot.exists() || !reply.updated.isEqual(snapshot.data().updated))
        throw Error('Phản hồi đã thay đổi hoặc đã bị xóa. Hãy kiểm tra lại danh sách.')
      tx.delete(ref)
    })
  },
  responses(id,receive,fail) {
    return onSnapshot(collection(formsRef,id,'responses'),{includeMetadataChanges:true},snap=>{
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) receive(snap.docs.map(row=>({...row.data(),uid:row.id})))
    },fail)
  }
}
syncFormPage()
onSnapshot(homeRef, snap => {
  if (!snap.metadata.hasPendingWrites) updateHome(snap.docs.map(d => ({...d.data(), id:d.id})))
}, () => window.syncMessage?.('Không tải được ảnh và thông báo trang chủ.'))
window.saveHome = async (id, previous, fields) => {
  const ref = id ? doc(homeRef, id) : doc(homeRef)
  await runTransaction(db, async tx => {
    const current = (await tx.get(ref)).data()
    if (current ? !current.updated.isEqual(previous) : previous)
      throw Error('Nội dung đã thay đổi. Hãy đóng và mở lại để sửa.')
    if (fields) tx.set(ref, {...fields, updated:serverTimestamp()})
    else tx.delete(ref)
  })
}
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })
window.googleLogin = async () => {
  try { await signInWithPopup(auth, provider) }
  catch (e) {
    const messages = {
      'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên rồi thử lại.',
      'auth/unauthorized-domain': 'Tên miền này chưa được cấp quyền trong Firebase Authentication.',
      'auth/operation-not-allowed': 'Dự án chưa bật đăng nhập Google trong Firebase Authentication.',
      'auth/network-request-failed': 'Hãy kiểm tra kết nối mạng rồi thử lại.',
      'auth/popup-closed-by-user': 'Cửa sổ đã đóng trước khi hoàn tất đăng nhập.'
    }
    alert(messages[e.code] || 'Không đăng nhập được. ' + e.code)
  }
}
window.logout = () => { storeDraft(null); return signOut(auth) }
window.changeClubPassword = async (uid, current, next) => {
  const user = auth.currentUser
  if (!user?.emailVerified || user.uid !== uid || session.role === 'owner') throw Error('Vui lòng kiểm tra lại tài khoản đăng nhập.')
  if (user.providerData.some(p => p.providerId === 'password')) {
    try { await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current)) }
    catch (e) {
      if (['auth/invalid-credential', 'auth/wrong-password'].includes(e.code)) throw Error('Mật khẩu hiện tại chưa đúng.')
      throw e
    }
    await updatePassword(user, next)
  } else {
    const google = new GoogleAuthProvider()
    google.setCustomParameters({ login_hint: user.email })
    await reauthenticateWithPopup(user, google)
    await linkWithCredential(user, EmailAuthProvider.credential(user.email, next))
  }
  session.hasPassword = true
}
const partRef = (ref, i) => doc(ref, 'media', String(i))
window.loadMedia = async d => {
  const ref = doc(entries, d.id)
  const chunks = await Promise.all(Array.from({ length: d.parts }, async (_, i) => {
    const snap = await getDoc(partRef(ref, i))
    return snap.data().payload.toUint8Array()
  }))
  const packed = new Blob(chunks)
  let offset = 0
  return d.media.map(({ type, size }) => {
    if (!['image/jpeg', 'video/mp4', 'video/webm', 'video/quicktime'].includes(type) || !Number.isSafeInteger(size) || size < 1 || offset + size > packed.size) throw Error('Tệp không hợp lệ.')
    const start = offset
    offset += size
    return packed.slice(start, offset, type)
  })
}
const accounts = collection(db, 'accounts')
const directoryQuery = role => role === 'owner' ? accounts : query(accounts, where('role', 'in', ['admin', 'member', 'viewer']))
window.sendMemberReset = async target => {
  const user = auth.currentUser
  if (!user || !session.admin || user.uid === target.uid) throw Error('Không có quyền gửi yêu cầu này.')
  const snap = await getDocFromServer(doc(accounts, target.uid))
  const record = snap.data()
  if (!record || record.email !== target.email || record.role !== target.role || !['admin', 'member', 'viewer'].includes(record.role)) throw Error('Tài khoản đã thay đổi. Hãy làm mới danh sách.')
  await emailAction('reset', record.email)
}
async function accountRole(user) {
  if (!user) return 'guest'
  const ref = doc(accounts, user.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return snap.data().role
  let role = 'member'
  try { await getDoc(doc(db, 'admins', user.uid)); role = 'owner' }
  catch (e) { if (e.code !== 'permission-denied') throw e }
  return runTransaction(db, async tx => {
    const current = await tx.get(ref)
    if (current.exists()) return current.data().role
    tx.set(ref, { email: user.email, name: (user.displayName || '').slice(0, 120), role })
    return role
  })
}
window.setAccountRole = async (id, expected, role) => {
  if (!auth.currentUser || auth.currentUser.uid === id || !['admin', 'member', 'viewer'].includes(role)) throw Error('Không thể đổi quyền này.')
  const ref = doc(accounts, id)
  await runTransaction(db, async tx => {
    const current = (await tx.get(ref)).data()
    if (current?.role !== expected) throw Error('Vai trò đã thay đổi. Hãy tải lại trang.')
    tx.update(ref, { role })
  })
}
window.loadContact = async uid => (await getDocFromServer(doc(db,'contacts',uid))).data() || {}
window.clubApi = async body => {
  const user = auth.currentUser?.emailVerified ? auth.currentUser : null, uid = user?.uid
  const role = await accountRole(user)
  if (role === 'removed') { await signOut(auth); throw Error('Tài khoản đã bị xóa.') }
  if (role === 'owner' && (await user.getIdTokenResult()).signInProvider !== 'google.com') {
    await signOut(auth)
    alert('Chủ nhóm cần đăng nhập bằng Google để sử dụng quyền quản trị.')
    throw Error('Cần xác thực Google.')
  }
  const admin = role === 'owner' || role === 'admin'
  if (!body) {
    const found = new Map()
    const queries = admin ? [entries] : [query(entries, where('state', '==', 'public'))]
    if (uid && !admin) queries.push(query(entries, where('owner', '==', uid)))
    for (const q of queries) for (const item of (await getDocs(q)).docs) {
      const d = item.data()
      found.set(item.id, { ...d, id: item.id, mine: d.owner === uid })
    }
    const contact = uid ? (await getDoc(doc(db, 'contacts', uid))).data() : null
    const directory = admin ? (await getDocs(directoryQuery(role))).docs.map(row => ({ ...row.data(), uid: row.id })).filter(u => u.role !== 'removed') : []
    if (uid !== (auth.currentUser?.emailVerified ? auth.currentUser.uid : undefined)) throw Error('Phiên đã thay đổi.')
    return { signed: !!uid, admin, role, uid, directory, loginKey: uid ? uid + '/' + user.metadata.lastSignInTime : null, hasPassword: user?.providerData.some(p => p.providerId === 'password'), email: user?.email, birthDate: contact?.birthDate || '', birthdays: uid && uid === session.uid ? session.birthdays : undefined, phone: contact?.phone || '', displayName: user?.displayName, items: [...found.values()] }
  }
  if (!uid) throw Error('Hãy đăng nhập lại.')
  if (role === 'viewer') throw Error('Tài khoản chỉ có quyền xem.')
  const b = body
  const profileUid = b.kind === 1 && admin ? b.profileUid || uid : uid
  const ref = b.id ? doc(entries, b.id) : b.kind ? doc(entries, 'p_' + profileUid) : doc(entries)
  if (b.kind === 1 && (b.profileUid !== profileUid || !b.birthDate || !b.phone || !b.position))
    throw Error('Hãy kiểm tra lại thông tin hồ sơ.')
  const state = admin ? 'public' : 'pending'
  let newlyPublic = !b.id && admin && b.kind === 0
  const files = b.files || [], chunks = []
  if (files.length) {
    const packed = new Blob(files)
    if (files.length > 10 || packed.size > 6000000) throw Error('Tối đa 10 tệp và 6 MB mỗi bài.')
    for (let i = 0; i < packed.size; i += 750000) {
      chunks.push(Bytes.fromUint8Array(new Uint8Array(await packed.slice(i, i + 750000).arrayBuffer())))
    }
  }
  function writeFiles(writer, old) {
    chunks.forEach((payload, i) => writer.set(partRef(ref, i), { payload }))
    for (let i = chunks.length; i < (old?.parts || 0); i++)writer.delete(partRef(ref, i))
  }
  const fields = old => ({
    ...(b.kind ? {position:b.position} : { parts: chunks.length, media: files.map(({ size, type }) => ({ size, type })) }),
    owner: old?.owner || profileUid, kind: b.kind, name: b.name.trim(), sub: b.sub.trim(), note: b.note.trim(),
    cat: b.cat, tags: b.tags, count: admin ? b.count : old?.count || 0, state, revision: serverTimestamp(),
    photo: b.upload ? 'data:image/jpeg;base64,' + b.upload : (b.kind ? old?.photo || '' : '')
  })
  const saveContact = writer => {
    if (b.kind !== 1 || !b.phone) return
    writer.set(doc(db, 'birthdays', profileUid), { md: b.birthDate.slice(5) })
    writer.set(doc(db, 'contacts', profileUid), { phone:b.phone, birthDate:b.birthDate })
  }
  if (!b.id && b.kind && profileUid !== uid) {
    await runTransaction(db, async tx => {
      if ((await tx.get(ref)).exists()) throw Error('Hồ sơ đã được tạo. Hãy mở lại để cập nhật.')
      tx.set(ref,fields())
      saveContact(tx)
    })
  } else if (!b.id) {
    const batch = writeBatch(db)
    batch.set(ref, fields())
    writeFiles(batch); saveContact(batch)
    await batch.commit()
  }
  else await runTransaction(db, async tx => {
    const old = (await tx.get(ref)).data()
    if (b.kind === 1 && old?.owner !== profileUid) throw Error('Hồ sơ đã thay đổi. Hãy mở lại.')
    if (!old || !old.revision.isEqual(b.revision)) throw Error('Dữ liệu đã thay đổi. Vui lòng tải lại.')
    newlyPublic = old.kind === 0 && old.state !== 'public' && (b.action === 'public' || (b.action === 'save' && admin))
    if (b.action === 'delete') {
      writeFiles(tx, old); tx.delete(ref)
      if (old.kind === 1) tx.delete(doc(db, 'birthdays', old.owner))
      if (old.kind === 1) tx.delete(doc(db, 'contacts', old.owner))
    }
    else if (b.action === 'save') { tx.set(ref, fields(old)); writeFiles(tx, old); saveContact(tx) }
    else tx.update(ref, { state: b.action, revision: serverTimestamp() })
  })
  if (newlyPublic && ref.id.length === 20) window.announce?.('entries', ref.id)
  return { state }
}
let subscriptions = [], generation = 0, resumeTimer, liveTimer, started = false
function stopLive() {
  generation++
  subscriptions.forEach(stop => stop())
  subscriptions = []
  clearTimeout(liveTimer)
}
function startLive() {
  promptForProfile(session.loginKey)
  stopLive()
  const epoch = generation, uid = session.uid
  const streams = session.admin ? [entries] : [query(entries, where('state', '==', 'public'))]
  if (uid && !session.admin) streams.push(query(entries, where('owner', '==', uid)))
  const buckets = new Map()
  function flush() {
    if (epoch !== generation || modal.open) return
    if (!started || buckets.size < streams.length) return
    const found = new Map()
    for (const docs of buckets.values()) for (const row of docs) {
      const d = row.data(), prev = found.get(row.id)
      if (!prev || prev.revision.toMillis() <= d.revision.toMillis()) found.set(row.id, { ...d, id: row.id, mine: d.owner === uid })
    }
    const before = new Set(session.items.filter(d => !d.kind && d.state === 'public').map(d => d.id))
    const items = [...found.values()]
    if (items.some(d => !d.kind && d.state === 'public' && !before.has(d.id))) window.syncMessage?.('Có kỷ niệm mới trong album.')
    session.items = items
    paintLive()
  }
  function schedule() {
    clearTimeout(liveTimer)
    liveTimer = setTimeout(flush, 100)
  }
  function watch(q, fn) {
    subscriptions.push(onSnapshot(q, { includeMetadataChanges: true }, snap => {
      if (epoch !== generation || snap.metadata.hasPendingWrites || snap.metadata.fromCache) return
      fn(snap)
    }, () => { if (epoch === generation) queueResume(5000) }))
  }
  streams.forEach((q, i) => watch(q, snap => { buckets.set(i, snap.docs); schedule() }))
  let directory
  if (session.admin) watch(directoryQuery(session.role), snap => {
    directory = snap.docs.map(row => ({ ...row.data(), uid: row.id })).filter(u => u.role !== 'removed')
    if (!modal.open) { session.directory = directory; schedule() }
  })
  if (uid) {
    watch(collection(db, 'birthdays'), snap => {
      session.birthdays = new Map(snap.docs.map(row => [row.id, row.data().md]))
      schedule()
    })
    watch(doc(db, 'contacts', uid), snap => { session.birthDate = snap.data()?.birthDate || ''; session.phone = snap.data()?.phone || '' })
    watch(doc(accounts, uid), snap => {
      if (snap.data()?.role === 'removed') { signOut(auth); return }
      if (snap.exists() && snap.data().role !== session.role) { modal.close(); queueResume(0) }
    })
  }
  const closed = () => { if (directory) session.directory = directory; schedule() }
  modal.addEventListener('close', closed)
  subscriptions.push(() => modal.removeEventListener('close', closed))
}
let busySync = false
function queueResume(delay = 450) {
  clearTimeout(resumeTimer)
  resumeTimer = setTimeout(async () => {
    if (document.hidden || !navigator.onLine) return
    if (busySync) { queueResume(1200); return }
    busySync = true
    const epoch = generation
    try {
      if (auth.currentUser && !auth.currentUser.emailVerified) {
        await auth.currentUser.reload()
        if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true); modal.close() }
      }
      const fresh = await api()
      if (epoch !== generation) return
      if (modal.open && fresh.role === session.role && fresh.uid === session.uid) {
        window.syncMessage?.('')
        modal.addEventListener('close', () => queueResume(10), { once: true })
        return
      }
      if (modal.open) modal.close()
      session = fresh
      started = true
      paintLive()
      startLive()
      updateSlots(slots)
      window.syncMessage?.('')
    } catch { if (epoch === generation) queueResume(15000) }
    finally { busySync = false }
  }, delay)
}
window.addEventListener('online', () => { window.syncMessage?.('Đang đồng bộ…'); queueResume() })
window.addEventListener('offline', () => window.syncMessage?.('Đang ngoại tuyến. Trang sẽ đồng bộ khi có mạng.'))
window.addEventListener('pageshow', e => { if (e.persisted) queueResume() })
document.addEventListener('visibilitychange', () => { if (!document.hidden) queueResume() })
navigator.connection?.addEventListener('change', () => queueResume(1200))
onAuthStateChanged(auth, async user => {
  stopLive()
  const epoch = generation
  started = false
  if (!user) { checkedProfile = ''; try { sessionStorage.removeItem('ngooProfilePrompt') } catch { } }
  if (!user || user.emailVerified) modal.close()
  if(session.signed!==undefined){
    session = { items: [] }
    data = [[], []]
    render()
  }
  try {
    const fresh = await api()
    if (epoch !== generation) return
    session = fresh
    started = true
    applySession()
    startLive()
  } catch (e) {
    if (epoch !== generation) return
    window.syncMessage?.('Chưa kết nối được. Đang thử lại…')
    queueResume(3500)
  }
})
const slotsRef = collection(db, 'schedule')
onSnapshot(slotsRef, { includeMetadataChanges: true }, snapshot => {
  if (snapshot.metadata.hasPendingWrites) return
  const next = snapshot.docs.map(row => ({ ...row.data(), id: row.id }))
  if (slots && !snapshot.metadata.fromCache && next.some(s => !slots.some(old => old.id === s.id))) window.syncMessage?.('Có lịch chơi mới.')
  updateSlots(next)
}, () => updateSlots(null))
window.writeSlot = async (old, values) => {
  const ref = old ? doc(slotsRef, old.id) : doc(slotsRef)
  await runTransaction(db, async tx => {
    if (old) {
      const snap = await tx.get(ref)
      if (!snap.exists() || snap.data().version !== old.version) throw Error('Lịch đã thay đổi. Vui lòng mở lại buổi chơi.')
    }
    if (!values) tx.delete(ref)
    else tx.set(ref, { ...values, version: (old?.version || 0) + 1 })
  })
  if (!old && values) window.announce?.('schedule', ref.id)
}


window.deleteClubAccount = async target => {
  const owner = auth.currentUser
  if (!owner || owner.uid === target.uid || !['member', 'admin', 'viewer'].includes(target.role)) throw Error('Tài khoản được bảo vệ.')
  if (session.role === 'admin') {
    const ref = doc(accounts, target.uid)
    return runTransaction(db, async tx => {
      const current = (await tx.get(ref)).data()
      if (!current || current.email !== target.email || current.role !== target.role)
        throw Error('Thông tin tài khoản đã thay đổi. Hãy tải lại trang.')
      tx.delete(doc(db, 'birthdays', target.uid))
      tx.delete(doc(db, 'contacts', target.uid))
      tx.delete(doc(entries, 'p_' + target.uid))
      tx.set(ref, { role: 'removed' })
    })
  }
  const access = new GoogleAuthProvider()
  access.addScope('https://www.googleapis.com/auth/identitytoolkit')
  access.setCustomParameters({ login_hint: owner.email, prompt: 'consent' })
  const result = await reauthenticateWithPopup(owner, access)
  const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken
  if (!token || result.user.uid !== owner.uid) throw Error('Vui lòng xác thực bằng tài khoản chủ nhóm.')
  const ref = doc(accounts, target.uid)
  const [self, other] = await Promise.all([getDocFromServer(doc(accounts, owner.uid)), getDocFromServer(ref)])
  const current = other.data()
  if (self.data()?.role !== 'owner' || !current || current.email !== target.email || current.role !== target.role || auth.currentUser?.uid !== owner.uid)
    throw Error('Thông tin tài khoản đã thay đổi. Hãy tải lại trang.')
  const response = await fetch('https://identitytoolkit.googleapis.com/v1/projects/' + config.projectId + '/accounts:delete', {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: target.uid })
  })
  if (!response.ok) {
    const reason = (await response.json()).error?.message
    if (reason !== 'USER_NOT_FOUND') throw Error('Firebase chưa xác nhận xóa. Kiểm tra quyền quản lý Firebase Authentication của chủ nhóm rồi thử lại.')
  }
  try {
    const batch = writeBatch(db)
    batch.delete(doc(db, 'birthdays', target.uid))
    batch.delete(doc(db, 'contacts', target.uid))
    batch.delete(doc(entries, 'p_' + target.uid))
    batch.set(ref, { role: 'removed' })
    await batch.commit()
  } catch {
    throw Error('Đã xóa đăng nhập Firebase nhưng chưa dọn xong hồ sơ. Hãy thử lại thao tác xóa để hoàn tất.')
  }
}






