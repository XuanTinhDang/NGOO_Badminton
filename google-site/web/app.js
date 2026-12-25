const tabs = ['Trang chủ', 'Thành viên', 'Kỷ niệm', 'Lịch chơi', 'Bảng vàng', 'Nhật ký', 'Cài đặt']
function toggleMenu(open = !nav.classList.contains('open')) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  menu.textContent = open ? '✕' : '☰'
}
const slides = [['ngoo_01', 'Cả đội lên sân'], ['hero', 'Hội áo đỏ'], ['ngoo_masoi', 'Một tối chơi Ma Sói'], ['ngoo_nhau', 'Sau giờ đánh cầu']]
let slide = 0
let slideTimer
function scheduleSlide() {
  clearTimeout(slideTimer)
  if (document.hidden || modal.open || !document.getElementById('featured')) return
  slideTimer = setTimeout(() => {
    if (!document.hidden && !modal.open && document.getElementById('featured')) changeSlide(1)
  }, 5000)
}
document.addEventListener('visibilitychange', scheduleSlide)
modal.addEventListener('close', scheduleSlide)
function changeSlide(step) {
  slide = (slide + step + slides.length) % slides.length
  const {photo, name:label} = archive[slide]
  if (featured.getAttribute('src') !== photo) featured.src = photo
  featured.alt = label
  caption.textContent = label
  counter.textContent = '0' + (slide + 1) + ' / 0' + slides.length
  if (step) scheduleSlide()
}
function homePage() {
  const {photo, name} = archive[slide], label = esc(name)
  return `<section class="hero">
  <div class="intro"><div class="kicker">THỦ DẦU MỘT &nbsp; / &nbsp; EST. 2025</div>
  <h1>NGOO<span>Badminton</span></h1>
  <p>Chung sân từ ngày 02.06.2025. Cùng lưu lại những pha cầu đẹp và những lần cười quên cả tỉ số.</p>
  <div class="actions"><button class="primary" onclick="add(0)">＋ Thêm kỷ niệm</button><button onclick="go(1)">Gặp cả đội ↗</button></div></div>
  <figure><img id="featured" src="${esc(photo)}" alt="${label}">
  <button id="editFeatured" hidden onclick="editHome(slide)" title="Sửa ảnh và chú thích" aria-label="Sửa ảnh và chú thích">✎</button>
  <figcaption><strong id="caption" aria-live="polite">${label}</strong><small id="counter">0${slide + 1} / 04</small><button aria-label="Ảnh trước" onclick="changeSlide(-1)">←</button><button aria-label="Ảnh sau" onclick="changeSlide(1)">→</button></figcaption>
  <svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0V100M0 50H100M15 15L85 85M15 85L85 15" stroke="currentColor" stroke-width="13"/></svg>
  </figure></section>
${noticeBoard()}${slotRegion("home")}`
    + '<div class="formEntry"><button onclick="go(9)">▤ Biểu mẫu &amp; đăng ký ↗</button></div>'
    + head('Kỷ niệm gần đây', more(2)) + gallery(true)
    + head('Thành viên', more(1)) + grid(data[1].slice(0, 3).map((d, i) => member(i)))
}
const routes = ['', 'members', 'gallery', 'event', 'rank', 'stories', 'settings', 'birthdays', 'notices', 'forms']
tabs.push('Sinh nhật')
const clubDay = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
let lastClubDay = clubDay()
function checkClubDay() {
  if (lastClubDay === clubDay()) return
  lastClubDay = clubDay()
  if (session.signed || page() === 0 || page() === 8) paintLive()
}
setInterval(checkClubDay, 30000)
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkClubDay() })

function birthdayList(today = clubDay()) {
  const rows = []
  if (!session.signed || !session.birthdays) return rows
  data[1].forEach((person, i) => {
    const md = session.birthdays.get(person.owner)
    if (!md || !Number.isFinite(Date.parse('2000-' + md)) ||
        new Date('2000-' + md).toISOString().slice(5,10) !== md) return
    const year = Number(today.slice(0,4))
    const y = year + Number(md < today.slice(5))
    const leap = new Date(Date.UTC(y, 1, 29)).getUTCDate() === 29
    const next = y + '-' + (md === '02-29' && !leap ? '02-28' : md)
    rows.push({person, i, md, days: (Date.parse(next) - Date.parse(today)) / 86400000})
  })
  return rows.sort((a,b) => a.days - b.days || a.person.name.localeCompare(b.person.name,'vi'))
}
let birthdayMonth = 0
function birthdayPage(rows) {
  if (session.signed === false) return head('Sinh nhật') + '<button class="primary" onclick="signIn()">Đăng nhập để xem sinh nhật</button>'
  if (!session.birthdays) return head('Sinh nhật') + loadingCards()
  const cards = list => grid(list.map(({person,i,md,days}) =>
    `<button class="card person" onclick="showItem(1,${i})">${avatar(person)}<span class="info"><strong>${esc(person.name)}</strong><small>${date(md)} · ${days === 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : 'Còn ' + days + ' ngày'}</small></span></button>`))
  const now = rows.filter(r => !r.days)
  const current = Number(clubDay().slice(5,7))
  const months = Array.from({length:12}, (_,i) => ({month:i+1, people:[]}))
  for (const row of rows) months[Number(row.md.slice(0,2))-1].people.push(row)
  const summary = months.map(({month,people}) =>
    `<button aria-pressed="${birthdayMonth === month}" onclick="birthdayMonth=birthdayMonth===${month}?0:${month};render()">Tháng ${month}<b>${people.length}</b></button>`).join('')
  const groups = [...months.slice(current-1), ...months.slice(0,current-1)]
    .filter(({month,people}) => birthdayMonth ? month === birthdayMonth : people.length)
    .map(({month,people}) => {
      people.sort((a,b) => a.md.localeCompare(b.md))
      return `<section class="birthdayGroup"><h3>${month === current ? 'Tháng này · ' : ''}Tháng ${month} <small>(${people.length} thành viên)</small></h3>${people.length ? cards(people) : '<p>Chưa có sinh nhật trong tháng này.</p>'}</section>`
    }).join('')
  return head('Sinh nhật','<button onclick="add(1)">Hồ sơ của tôi</button>') +
    (now.length ? '<section class="birthdayToday" role="status"><h3>🎂 Chúc mừng sinh nhật!</h3>' + cards(now) + '</section>' :
      '<p>Hôm nay chưa có sinh nhật nào trong danh sách.</p>') +
    `<div class="row"><h3>Sinh nhật theo tháng</h3><button aria-pressed="${!birthdayMonth}" onclick="birthdayMonth=0;render()">Cả năm (${rows.length})</button></div>
    <div class="birthdayMonths">${summary}</div>` +
    (groups || '<p>Chưa có thành viên cập nhật ngày sinh.</p>') +
    '<p class="privacy">Danh sách chỉ hiển thị ngày và tháng sinh của các thành viên đã điền ngày sinh và có hồ sơ được duyệt.</p>'
}
const categories = ['Đánh cầu', 'Sinh nhật', 'Ma Sói', 'Ăn nhậu', 'Du lịch', 'Giải đấu']
let session = { items: [] }, data = [[], []]
const archive = slides.map(([img, name], i) => ({ kind: 0, photo: 'photos/' + img + '.jpg', cat: [0, 3, 2, 3][i], name, sub: '', note: 'Ảnh từ bộ sưu tập NGOO Badminton.', tags: [] }))
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const date = d => !d ? 'Ảnh nhóm' : d.split('-').reverse().join('/')
const page = () => Math.max(0, routes.indexOf(location.hash.slice(1).split('/')[0]))
const nav = document.querySelector('nav')
let filter = -1
function go(i) { filter = -1; location.hash = routes[i]; render(); scrollTo(0, 0) }
function avatar(d) { return d.photo ? '<img class="avatar" src="' + esc(d.photo || "photos/ngoo_01.jpg") + '" alt="">' : '<span class="avatar" style="background:' + ['#ffdbd1', '#ffe7c4', '#d5e2ff'][d.name.length % 3] + '">' + esc(d.name.split(/\s+/).slice(-2).map(x => x[0]).join('').toUpperCase()) + '</span>' }
const positions = {member:'Thành viên', leader:'Trưởng nhóm', deputy:'Phó nhóm'}
function positionName(d) { return positions[d.position] || positions.member }
function member(i, rank = '') { let d = data[1][i]; return `<button class="card person" onclick="showItem(1,${i})">${rank}${avatar(d)}<span class="info"><strong>${esc(d.name)}</strong><small>${rank ? d.count + ' buổi' : positionName(d) + ' · ' + esc(d.sub)}</small></span></button>` }
function postCover(d) {
  if (!d.photo && d.parts) return '<span class="cover videoCover">▶ Video</span>'
  return '<img class="cover" src="' + esc(d.photo || 'photos/ngoo_01.jpg') + '" alt="">'
}
function card(d, i) { return `<button class="card" onclick="showItem(0,${i})">${postCover(d)}<span class="chip">${categories[d.cat]}${d.media?.length ? " · " + d.media.length + " tệp" : ""}${d.media?.some(x => x?.type?.startsWith?.("video/")) ? " ▶" : ""}</span><span class="info"><small>${date(d.sub)} &nbsp; · &nbsp; ${d.tags.length} thành viên</small><strong>${esc(d.name)}</strong></span></button>` }
function head(title, btn = '') { return '<div class="row"><h2>' + title + '</h2>' + btn + '</div>' }
function more(p) { return '<button onclick="go(' + p + ')">Xem tất cả &nbsp; →</button>' }
function loadingCards(photos=false,count=3) {
  const preview=photos?'<div class="cover"></div><div class="info"><small>…</small><strong>…</strong></div>':'<div class="person"></div>'
  return '<div class="grid loadingCards" role="status" aria-label="Đang tải dữ liệu">'+('<div aria-hidden="true">'+preview+'</div>').repeat(count)+'</div>'
}
function grid(items) { if (session.signed===undefined) return loadingCards(); if (!items.length) return '<p>Chưa có hồ sơ được công khai. <button onclick="add(1)">Tạo hồ sơ</button></p>'; return '<div class="grid">' + items.join('') + '</div>' }
function gallery(home = false) { if(session.signed===undefined)return loadingCards(true,home?3:6); let items = data[0].map((d, i) => home || filter === -1 || filter === d.cat ? card(d, i) : '').filter(Boolean); return items.length ? grid(home ? items.slice(0, 3) : items) : '<p>Chưa có kỷ niệm trong mục này. Hãy thêm ảnh đầu tiên nhé!</p>' }
function currentIdentity() {
  const profile = session.items.find(d => d.mine && d.kind === 1)
  const name = profile?.name?.trim() || session.displayName?.trim() || session.email?.split('@')[0] || 'Thành viên'
  const role = roles[session.role]?.[0] || 'Thành viên'
  const photo = profile?.photo || ''
  return { name, role, photo }
}
function identitySummary() {
  const user = currentIdentity()
  return `<div class="identitySummary">${avatar(user)}<div><strong>${esc(user.name)}</strong><small>${user.role}</small><span>${esc(session.email || '')}</span></div></div>`
}
function renderAccountButton() {
  const button = document.getElementById('login')
  button.classList.toggle('signedIn', !!session.signed)
  if (!session.signed) {
    button.textContent = 'Đăng nhập'
    button.removeAttribute('title')
    button.removeAttribute('aria-label')
    return
  }
  const user = currentIdentity()
  const pending = session.admin ? session.items.filter(d => d.state === 'pending').length : 0
  button.title = user.name + ' · ' + user.role + (pending ? ' · ' + pending + ' mục chờ duyệt' : '')
  button.setAttribute('aria-label', 'Mở tài khoản ' + button.title)
  button.innerHTML = `${avatar(user)}<span class="identityLabel"><strong>${esc(user.name)}</strong><small>${user.role}</small></span>
 ${pending ? '<span class="pendingTotal">' + pending + '</span>' : ''}
 <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
function render() {
  toggleMenu(false)
  const loading=session.signed===undefined
  document.body.classList.toggle('restoring',loading)
  app.setAttribute('aria-busy',String(loading))
  let p = page()
  document.querySelector('#register').hidden = !!session.signed
  renderAccountButton()
  const birthdays = birthdayList()
  const hasBirthday = birthdays.some(row => row.days === 0)
  nav.innerHTML = [0, 2, 1, 3, 7, 4, 5, ...(session.signed ? [6] : [])].map(i => '<button class="' + (i === p ? 'active' : '') + '" onclick="go(' + i + ')" >' + tabs[i] + (i === 7 && hasBirthday ? '<span class="birthdayDot" aria-label="H\u00f4m nay c\u00f3 sinh nh\u1eadt"></span>' : '') + '</button>').join('') + '<button class="mobilePush" onclick="toggleMenu(false);devicePanel()">Thông báo và cài ứng dụng</button>'
  let html = ''
  if (!p) html = homePage()
  if (p === 1) html = head(tabs[p], '<button onclick="add(1)">Hồ sơ của tôi</button>') + grid(data[1].map((d, i) => member(i)))
  if (p === 2) html = head(tabs[p], '<button onclick="add(0)">＋ Kỷ niệm</button>') + '<div class="filters">' + ['Tất cả', ...categories].map((t, i) => `<button class="${filter === i - 1 ? 'active' : ''}" onclick="filter=${i - 1};render()">${t}</button>`).join('') + '</div>' + gallery()
  if (p === 3) html = slotRegion('page') + head('Hoạt động của nhóm', more(2)) + gallery(true)
  if (p === 4) html = head('Bảng vàng chuyên cần') + '<p>Số buổi tham gia tích lũy</p>' + grid(data[1].map((d, i) => i).sort((a, b) => data[1][b].count - data[1][a].count).map((i, j) => member(i, '#' + (j + 1))))
  if (p === 5) html = head(tabs[p], '<button onclick="add(0)">＋ Viết kỷ niệm</button>') + data[0].map((d, i) => `<button class="card story" onclick="showItem(0,${i})">${postCover(d)}<span class="info"><small>${date(d.sub)}</small><strong>${esc(d.name)}</strong><p>${esc(d.note)}</p></span></button>`).join('')
  if (p === 7) html = birthdayPage(birthdays)
  if (p === 8) html = noticeBoard(true)
  if (p === 9) html = formsPage()
  if (p === 6) html = loading ? head(tabs[p])+loadingCards() : settings()
  if (p === 5 && loading) html=head(tabs[p])+loadingCards(true)
  const hero=app.querySelector('.hero')
  if (p) clearTimeout(slideTimer)
  let target=app
  if(!p){
    const split=html.indexOf('</section>')+'</section>'.length
    if(!hero)app.innerHTML=html.slice(0,split)+'<div id="homeContent"></div>'
    document.getElementById('editFeatured').hidden = !session.admin
    if (hero) changeSlide(0)
    else scheduleSlide()
    target=document.getElementById('homeContent')
    html=html.slice(split)
  }
  target.innerHTML = html + '<footer><section id="clubContact">' + contactFooter() + '</section><button class="deviceLink" onclick="go(8)">Lịch sử thông báo</button><button class="deviceLink" onclick="devicePanel()">Thông báo và cài ứng dụng</button><br>NGOO Badminton · Chỉ nội dung đã duyệt được chia sẻ công khai.</footer>'
  if (p === 6) listUsers()
  syncFormPage()

  app.querySelectorAll('button[onclick^=add]').forEach(el => {el.disabled=loading;el.hidden=session.role==='viewer'})
}
onhashchange = render
function popup(title, body) { clearMedia(); modal.innerHTML = '<div class="row"><h2>' + esc(title) + '</h2><button aria-label="Đóng" onclick="modal.close()">✕</button></div>' + body; if (!modal.open) modal.showModal(); modal.scrollTop = 0 }

const statusNames = { pending: 'Chờ duyệt', public: 'Đã công khai', rejected: 'Chưa được duyệt' }
function api(body) { return window.clubApi(body) }
function paintLive() {
  const search = app.querySelector('input[type=search]'), filterBox = app.querySelector('.roleFilters select')
  const q = search?.value, roleFilter = filterBox?.value, focus = search && document.activeElement === search, pos = search?.selectionStart
  const menuOpen = nav.classList.contains('open')
  applySession()
  if (menuOpen) toggleMenu(true)
  if (page() === 6 && q !== undefined && app.querySelector('.roleFilters')) {
    const field = app.querySelector('input[type=search]')
    field.value = q
    app.querySelector('.roleFilters select').value = roleFilter
    listUsers()
    if (focus) { field.focus({ preventScroll: true }); field.setSelectionRange(pos, pos) }
  }
}
async function refresh() {
  session = await api()
  applySession()
}
function applySession() {
  if (session.role === 'admin') {
    session.directory = session.directory.filter(u => u.role !== 'owner')
  }
  const live = session.items.filter(d => d.state === 'public')
  const people = live.filter(d => d.kind === 1)
  const posts = live.filter(d => !d.kind).sort((a, b) => b.sub.localeCompare(a.sub)).map(d => ({ ...d, tags: d.tags.map(id => people.findIndex(x => x.id === id)).filter(i => i >= 0) }))
  data = [[...posts, ...archive], people]
  render()
}
function showItem(k, i) {
  const d = data[k][i]
  let body = k ? avatar(d) + '<p>' + positionName(d) + ' · ' + esc(d.sub) + ' · ' + d.count + ' buổi</p>' : attachmentHTML(d) + '<p>' + date(d.sub) + ' · ' + categories[d.cat] + '</p>'
  body += '<p>' + esc(d.note) + '</p>'
  body += k ? '<h3>Kỷ niệm được gắn thẻ</h3>' + (data[0].map((e, j) => e.tags.includes(i) ? `<button onclick="showItem(0,${j})">${esc(e.name)}</button>` : '').join('') || 'Chưa có kỷ niệm.') : d.tags.map(j => `<button onclick="showItem(1,${j})">${esc(data[1][j].name)}</button>`).join('')
  if (d.id && (session.admin || d.mine)) body += `<p><button class="primary" onclick="review('${d.id}')">Quản lý</button></p>`
  if (session.admin && archive.includes(d)) body += `<button onclick="editHome(${archive.indexOf(d)})">Sửa ảnh và chú thích</button>`
  popup(d.name, body); if (!k) displayMedia(d)
}
const find = id => session.items.find(d => d.id === id)
function signIn(message = '') {
  if (!session.signed) return authForm('login')
  if (session.role === 'viewer') return popup('Tài khoản của tôi', identitySummary() + '<p>Bạn đang có quyền Chỉ xem.</p><button onclick="modal.close();go(6)">Cài đặt</button><button onclick="logout()">Đăng xuất</button>')
  const list = session.items.filter(d => session.admin || d.mine)
  const own = list.find(d => d.mine && d.kind)
  const section = state => list.filter(d => d.state === state).map(d => `<button class="entry" onclick="review('${d.id}')"><span>${d.kind ? 'Hồ sơ' : 'Kỷ niệm'} · ${esc(d.name)}</span><small>${statusNames[state]}</small></button>`).join('')
  popup(session.admin ? 'Quản trị NGOO' : 'Tài khoản của tôi', `${identitySummary()}<p role="status">${esc(typeof message === 'string' ? message : '')}</p>
    <button class="primary" onclick="add(1)">${own ? 'Sửa' : 'Tạo'} hồ sơ của tôi</button><button onclick="add(0)">＋ Kỷ niệm</button>
    <h3>Chờ duyệt</h3>${section('pending') || 'Không có nội dung chờ duyệt.'}
    <h3>${session.admin ? 'Quản lý nội dung' : 'Nội dung của tôi'}</h3>${section('rejected') + section('public') || 'Chưa có nội dung.'}
    <p><button onclick="devicePanel()">Thông báo</button><button onclick="modal.close();go(6)">Cài đặt</button><button onclick="reloadAccount()">Làm mới</button><button onclick="logout()">Đăng xuất</button></p>`)
}
async function reloadAccount() { try { await refresh(); signIn() } catch (e) { alert(e.message) } }
function review(id) {
  const d = find(id)
  popup(d.name, `<p>${statusNames[d.state]} · ${d.kind ? 'Hồ sơ' : categories[d.cat]}</p>
  ${attachmentHTML(d)}
  <p>${d.kind ? esc(d.sub) + ' · ' + d.count + ' buổi' : date(d.sub)}</p><p>${esc(d.note)}</p>
  <p>${(d.tags || []).map(x => esc(find(x)?.name || '')).join(' · ')}</p>
  ${session.admin ? (d.state !== 'public' ? `<button class="primary" onclick="act('${id}','public')">Duyệt công khai</button>` : '') + (d.state !== 'rejected' ? `<button onclick="act('${id}','rejected')">${d.state === 'public' ? 'Ẩn bài' : 'Từ chối'}</button>` : '') : ''}
  <button onclick="add(${d.kind},'${id}')">Chỉnh sửa</button><button onclick="act('${id}','delete')">Xóa</button>
  <p><button onclick="signIn()">Quay lại</button></p>`); displayMedia(d)
}
async function act(id, action) {
  if (action === 'delete' && !confirm('Xóa vĩnh viễn nội dung này và ảnh đính kèm?')) return
  try { await api({ id, action, revision: find(id).revision }); await refresh(); signIn('Đã cập nhật.') } catch (e) { alert(e.message) }
}
let checkedProfile = ''
function promptForProfile(loginKey) {
  if (pendingResponse()?.waiting || (page()===9 && location.hash.startsWith('#forms/'))) return
  if (!session.signed || !session.uid || session.role === 'viewer' || !loginKey || checkedProfile === loginKey) return
  const profile = session.items.find(item => item.mine && item.kind === 1)
  const phone = (session.phone || '').replace(/[\s().-]/g, '')
  if (profile?.name?.trim() && profile.sub?.trim() && session.birthDate && /^[+]?[0-9]{9,15}$/.test(phone)) {
    checkedProfile = loginKey
    return
  }
  if (modal.open) {
    if (modal.querySelector('.profile')) checkedProfile = loginKey
    else modal.addEventListener('close', () => { if (session.uid && loginKey === session.loginKey) promptForProfile(loginKey) }, { once: true })
    return
  }
  checkedProfile = loginKey
  try {
    if (sessionStorage.getItem('ngooProfilePrompt') === loginKey) return
    sessionStorage.setItem('ngooProfilePrompt', loginKey)
  } catch { }
  add(1, profile?.id, true)
}
function manageMember(index) {
  const account = session.directory[index]
  if (!session.admin || !account || account.role === 'owner') return
  add(1, session.items.find(d => d.kind === 1 && d.owner === account.uid)?.id, false, account.uid)
}
async function add(kind, id, reminder = false, targetUid, flow) {
  if (session.role === 'viewer') return signIn()
  if (!session.signed) return signIn()
  const d = (id ? find(id) : kind && !targetUid ? session.items.find(x => x.mine && x.kind) : null) || {}
  if (id && !d.id) return
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
  const ownerUid = d.owner || targetUid || session.uid
  const own = ownerUid === session.uid
  if (kind) {
    let contact = session, account = session
    if (!own) {
      account = session.directory?.find(u => u.uid === ownerUid)
      if (!session.admin || !account || account.role === 'owner') return popup('Hồ sơ được bảo vệ','Bạn không thể chỉnh sửa hồ sơ này.')
      popup('Hồ sơ thành viên','<p>Đang tải thông tin…</p>')
      const marker = modal.lastElementChild, actor = session.uid
      try { contact = await loadContact(ownerUid) }
      catch { if (marker.isConnected) marker.textContent = 'Không tải được thông tin. Hãy thử lại.'; return }
      if (!modal.open || !marker.isConnected || actor !== session.uid || !session.admin) return
    }
    popup(reminder ? 'Hoàn thiện hồ sơ' : d.id ? 'Chỉnh sửa hồ sơ' : 'Tạo hồ sơ', `<form class="profile">
      <p class="welcome">${reminder ? 'Vui lòng bổ sung thông tin còn thiếu để nhóm dễ nhận ra bạn.' : 'Hãy trở thành một phần của <b>NGOO Badminton</b>'}</p>
      <p class="required">(*) Không được để trống</p>
      <div class="fields">
        <label>Họ và tên (*)<input name="name" autocomplete="${own?'name':'off'}" maxlength="70" placeholder="Họ tên thật" required value="${esc(d.name || (own ? session.displayName : account.name) || '')}"></label>
        <label>Email đăng nhập<input readonly type="email" value="${esc(account.email || '')}"></label>
        <label>Số điện thoại (*)<input name="phone" autocomplete="${own?'tel':'off'}" type="tel" placeholder="Ví dụ 0912 345 678" maxlength="24" required value="${esc(contact.phone || '')}"></label>
        <label>Ngày sinh (*)<input required name="birthDate" type="date" autocomplete="${own?'bday':'off'}" min="1900-01-01" max="${today}" value="${esc(contact.birthDate || '')}"></label>
        <label>Chức vụ trong nhóm (*)<select name="position" required>${Object.entries(positions).map(([key,title]) => `<option value="${key}" ${key===d.position?'selected':''}>${title}</option>`).join('')}</select></label>
        <label>Trình độ – số năm chơi cầu lông (*)<input name="sub" maxlength="80" placeholder="Ví dụ Trung bình – 2 năm" required value="${esc(d.sub || '')}"></label>
        ${session.admin ? `<label>Số buổi tham gia<input name="count" type="number" min="0" max="99999" value="${d.count || 0}"></label>` : ''}
        <label class="${session.admin ? '' : 'wide'}">Giới thiệu<textarea name="note" rows="2" maxlength="2500" placeholder="Sở trường, vị trí yêu thích…">${esc(d.note || '')}</textarea></label>
      </div>
      <p class="privacy">Chức vụ hiển thị công khai sau khi duyệt và không thay đổi quyền quản trị. Nhóm xem được ngày và tháng sinh. Chỉ chủ hồ sơ và người có quyền quản lý hồ sơ xem được số điện thoại và năm sinh.</p>
      <label>Ảnh đại diện
        <span class="drop"><input type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-label="Chọn ảnh đại diện">
        <img alt="Ảnh đại diện" ${d.photo ? 'src="' + esc(d.photo) + '"' : 'hidden'}>
        <span><b>Kéo thả hoặc nhấn để chọn ảnh</b><small>JPG, PNG hoặc WebP · Tối đa 20 MB</small></span></span>
      </label>
      <p class="privacy">${session.admin ? 'Hồ sơ sẽ hiển thị công khai ngay khi lưu.' : 'Hồ sơ sẽ tạm ẩn trong lúc chờ quản trị viên duyệt.'}</p>
      <p role="alert"></p><button class="primary">✓ &nbsp; ${d.id ? 'Lưu thay đổi' : 'Tạo hồ sơ'}</button>
    ${reminder ? '<button type="button" class="laterProfile" onclick="modal.close()">Để sau</button>' : ''}</form>${own && !reminder && !flow ? passwordSection() : ''}`)
    if (flow && own) {
      const form=modal.querySelector('.profile')
      form.querySelector('.welcome').textContent='Kiểm tra thông tin thành viên. Lưu hồ sơ để quay lại biểu mẫu.'
      for(const [key,value] of Object.entries(flow.seed))form.elements[key].value=value
      form.querySelector('.primary').textContent='Lưu hồ sơ và quay lại biểu mẫu'
    }
    if (own && !reminder && !flow) bindPasswordForm()
    const input = modal.querySelector('[name=image]'), zone = input.parentElement, preview = zone.querySelector('img')
    input.onchange = () => {
      const file = input.files[0]
      const message = modal.querySelector('[role=alert]')
      message.textContent = ''
      if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20000000) {
        if (file) message.textContent = 'Vui lòng chọn JPG, PNG hoặc WebP tối đa 20 MB.'
        input.value = ''
        preview.hidden = !d.photo
        if (d.photo) preview.src = d.photo
        return
      }
      const url = URL.createObjectURL(file)
      preview.onload = preview.onerror = () => URL.revokeObjectURL(url)
      preview.src = url
      preview.hidden = false
    }
    input.ondragenter = () => zone.classList.add('over')
    input.ondragleave = input.ondrop = () => zone.classList.remove('over')
  } else popup('Kỷ niệm của nhóm', `<form>
  <label>Tiêu đề<input required name="name" maxlength="70" value="${esc(d.name || '')}"></label>
  <label>Ngày diễn ra<input required name="sub" type="date" value="${esc(d.sub || today)}"></label>
  <label>Câu chuyện<textarea name="note" rows="3" maxlength="2500">${esc(d.note || '')}</textarea></label>
  <label>Chủ đề<select name="cat">${categories.map((c, i) => `<option value="${i}" ${i === (d.cat ?? filter) ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
  <details><summary>Gắn thẻ thành viên</summary>${data[1].map(p => `<label><input type="checkbox" name="tags" value="${p.id}" ${d.tags?.includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('') || 'Chưa có thành viên được duyệt.'}</details>
  <label class="pick">Ảnh và video
    <span><b>＋ Chọn tệp</b> Có thể chọn nhiều lần
    <input name="filesInput" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" aria-label="Chọn tệp"></span>
  </label>
  <small>JPG, PNG, WebP · MP4, WebM, MOV</small>
  <p class="usage" aria-live="polite">Đang tải…</p><div class="thumbs"></div>
  <p>${session.admin ? 'Lưu sẽ công khai ngay.' : 'Nội dung gửi sẽ được duyệt trước khi công khai. Khi sửa, bản cũ sẽ tạm ẩn.'} Chỉ đăng ảnh khi người trong ảnh đồng ý.</p>
  <button class="primary">${session.admin ? 'Lưu và công khai' : 'Gửi duyệt'}</button><p role="alert"></p></form>`)
  const selectedFiles = kind ? null : setupPicker(d)
  modal.querySelector('form').onsubmit = async e => {
    e.preventDefault()
    const form = e.target, values = new FormData(form), button = form.querySelector('.primary')
    button.disabled = true
    try {
      const file = values.get('image')
      const payload = { action: 'save', kind, id: d.id, revision: d.revision, name: values.get('name'), sub: values.get('sub'), note: values.get('note'), cat: +values.get('cat'), count: +values.get('count'), tags: values.getAll('tags') }
      if (!payload.name.trim() || !payload.sub.trim()) throw Error('Hãy nhập đủ các trường bắt buộc.')
      if (kind) {
        payload.profileUid = ownerUid
        payload.position = values.get('position')
        payload.birthDate = values.get('birthDate')
        if (!payload.birthDate || payload.birthDate > clubDay()) throw Error('Hãy chọn ngày sinh hợp lệ.')
        payload.phone = values.get('phone').replace(/[\s().-]/g, '')
        if (!/^[+]?[0-9]{9,15}$/.test(payload.phone)) throw Error('Số điện thoại cần có từ 9 đến 15 chữ số.')
      }
      if (!kind) {
        payload.files = selectedFiles.slice()
        payload.upload = await coverImage(payload.files)
      } else if (file.size) {
        if (file.size > 20000000) throw Error('Vui lòng chọn ảnh dưới 20 MB.')
        const image = await createImageBitmap(file), canvas = document.createElement('canvas')
        const scale = Math.min(1, (kind ? 500 : 1100) / Math.max(image.width, image.height))
        canvas.width = image.width * scale; canvas.height = image.height * scale
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        image.close()
        payload.upload = canvas.toDataURL('image/jpeg', .74).split(',')[1]
        if (payload.upload.length > 849900) throw Error('Hãy chọn ảnh nhỏ hơn.')
      }
      const result = await api(payload)
      await refresh()
      if(flow && own && session.uid===ownerUid && pendingResponse()===flow.draft){
        const info=memberInfo()
        currentForm()?.questions.forEach(q=>{
          const key=linkedField(q),answer=flow.draft.answers.find(a=>a.id===q.id)
          if(answer&&key&&key!=='email'&&info[key])answer.values=[info[key]]
          if(answer&&key==='email'&&!answer.values.length)answer.values=[session.email]
        })
        storeDraft(flow.draft)
        if(currentForm()?.open)return answerForm()
      }
      signIn(result.state === 'public' ? 'Đã công khai.' : 'Đã gửi. Bạn có thể kiểm tra trạng thái tại đây.')
    } catch (error) { form.querySelector('[role=alert]').textContent = error.message; button.disabled = false }
  }
}













