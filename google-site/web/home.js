let homeRecords = new Map(), notices = []
let allNotices = false
const expandedNotices = new Set()
function updateHome(records) {
  if (!records.length && !homeRecords.size) return
  homeRecords = new Map(records.map(r => [r.id, r]))
  const footer = document.getElementById('clubContact')
  if (footer) footer.innerHTML = contactFooter()
  const order = new Map((homeRecords.get('noticeOrder')?.ids || []).map((id,i) => [id,i]))
  notices = records.filter(r => r.body).sort((a,b) =>
    (order.get(a.id) ?? 5001) - (order.get(b.id) ?? 5001) || b.updated.toMillis() - a.updated.toMillis())
  slides.forEach(([file,name], i) => {
    const record = homeRecords.get('slide' + i)
    archive[i].photo = record?.photo || 'photos/' + file + '.jpg'
    archive[i].name = record?.title || name
  })
  if ([0,2,3,5,8].includes(page())) {
    const open = nav.classList.contains('open')
    render()
    if (open) toggleMenu(true)
  }
}

function socialUrl(value, network) {
  if (!value) return ''
  if (network === 'zalo' && /^\+?\d{9,15}$/.test(value.replace(/[ .()-]/g,'')))
    return 'https://zalo.me/' + value.replace(/[^0-9]/g,'')
  if (network === 'tiktok' && /^@?[\w.]{2,24}$/.test(value) && !value.includes('tiktok.com'))
    return 'https://www.tiktok.com/@' + value.replace(/^@/,'')
  const url = noticeUrl(/^https?:\/\//i.test(value) ? value : 'https://' + value)
  if (!url) return ''
  const parsed = new URL(url)
  const domain = network === 'zalo' ? 'zalo.me' : 'tiktok.com'
  if (parsed.hostname !== domain && !parsed.hostname.endsWith('.'+domain)) return ''
  parsed.protocol = 'https:'
  return parsed.href
}

function contactFooter() {
  const c = homeRecords.get('contact') || {}
  const phone = c.phone?.replace(/[ .()-]/g,'') || ''
  const items = [
    ['Zalo',socialUrl(c.zalo,'zalo'),'zalo'],
    ['TikTok',socialUrl(c.tiktok,'tiktok'),'tiktok'],
    [c.phone || 'Điện thoại',/^\+?\d{9,15}$/.test(phone) ? 'tel:'+phone : '','phone']
  ]
  const icons = {
    zalo:'<path d="M3 20l1.4-4A9 9 0 1 1 8 20z"/><path stroke="#0766db" stroke-width="2" fill="none" d="M8.5 8h7l-7 8h7"/>',
    tiktok:'<path d="M14 3h3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.7V16a6.5 6.5 0 1 1-7-6.5v3.3a3.2 3.2 0 1 0 3.6 3.2V3Z"/>',
    phone:'<path d="M6.5 2h-2A2.5 2.5 0 0 0 2 4.8C3 14 10 21 19.2 22a2.5 2.5 0 0 0 2.8-2.5v-2a2 2 0 0 0-1.5-2l-4-1-2.3 2.3a16 16 0 0 1-7-7l2.3-2.3-1-4A2 2 0 0 0 6.5 2Z"/>'
  }
  return `<div class="contactItems" role="group" aria-label="Liên hệ NGOO">${items.map(([label,url,key])=>{
    const icon = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">${icons[key]}</svg>`
    const attrs = `class="${key}" aria-label="${esc(label)}${url ? '' : ' · Chưa cập nhật'}"`
    return url ? `<a ${attrs} href="${esc(url)}" ${key==='phone'?'':'target="_blank" rel="noopener noreferrer"'}>${icon}</a>` :
      `<button ${attrs} ${session.admin ? 'onclick="editContact()"' : 'aria-disabled="true"'}>${icon}</button>`
  }).join('')}</div>${session.admin ? '<button class="editContact" aria-label="Chỉnh sửa liên hệ" title="Chỉnh sửa liên hệ" onclick="editContact()">✎</button>' : ''}`
}

function editContact() {
  if (!session.admin) return
  const old = homeRecords.get('contact') || {}
  popup('Liên hệ nhóm',`<form class="contactForm">
    <p>Thông tin này hiển thị công khai ở cuối mọi trang. Để trống để gỡ liên kết.</p>
    <label>Zalo<input name="zalo" maxlength="500" placeholder="Link nhóm Zalo hoặc số điện thoại" value="${esc(old.zalo || '')}"></label>
    <label>TikTok<input name="tiktok" maxlength="500" placeholder="@tên hoặc liên kết TikTok" value="${esc(old.tiktok || '')}"></label>
    <label>Số điện thoại<input name="phone" type="tel" maxlength="24" value="${esc(old.phone || '')}"></label>
    <p role="alert"></p><button class="primary">Lưu liên hệ</button></form>`)
  const form = modal.querySelector('.contactForm')
  form.onsubmit = async e => {
    e.preventDefault()
    const fields = Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
    const save = form.querySelector('button')
    try {
      if (fields.zalo && !socialUrl(fields.zalo,'zalo')) throw Error('Hãy nhập số Zalo hoặc liên kết zalo.me.')
      if (fields.tiktok && !socialUrl(fields.tiktok,'tiktok')) throw Error('Hãy nhập tên TikTok hoặc liên kết tiktok.com.')
      if (fields.phone && !/^\+?\d{9,15}$/.test(fields.phone.replace(/[ .()-]/g,''))) throw Error('Số điện thoại cần có từ 9 đến 15 chữ số.')
      save.disabled = true
      await saveHome('contact',old.updated,fields)
      if (form.isConnected) modal.close()
    } catch (err) { form.querySelector('[role=alert]').textContent = err.message }
    finally { save.disabled = false }
  }
}

function noticeUrl(value) {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return ''
  try {
    const url = new URL(value)
    return url.username || url.password ? '' : url.href
  } catch { return '' }
}
function noticeArticles(list, compact = false) {
  return list.map(n =>
    `<article>${compact ? `<details ${expandedNotices.has(n.id) ? 'open' : ''} ontoggle="if(this.isConnected) expandedNotices[this.open?'add':'delete']('${n.id}')"><summary>${esc(n.title)}</summary>` : '<h3>'+esc(n.title)+'</h3>'}
    <small>Cập nhật ${n.updated.toDate().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'})}${n.until ? ' · Hiển thị đến hết ' + esc(date(n.until)) : ''}</small>
    <p>${esc(n.body)}</p>
    ${noticeUrl(n.link) ? `<a class="noticeLink" href="${esc(noticeUrl(n.link))}" target="_blank" rel="noopener noreferrer">${esc(n.linkLabel || 'Xem chi tiết')} ↗</a>` : ''}
    ${session.admin ? `<button onclick="editHome('${n.id}')">Chỉnh sửa</button>` : ''}${compact ? '</details>' : ''}</article>`
  ).join('')
}

function noticeBoard(history = false) {
  const today = clubDay()
  const active = notices.filter(n => !n.until || n.until >= today)
  const add = session.admin ? '<button onclick="editHome()">＋ Đăng thông báo</button>' : ''
  const sort = session.admin && active.length > 1 ? '<button onclick="sortNotices()">↕ Sắp xếp</button>' : ''
  if (!history) {
    if (!active.length && !session.admin) return ''
    const link = session.admin ? 'Quản lý thông báo' : 'Lịch sử thông báo'
    return '<section class="noticeBoard compactBoard">' + head('Thông báo', '<div>' + add + sort +
      `<button onclick="go(8)">${link}</button></div>`) + noticeArticles(allNotices ? active : active.slice(0,3), true) +
      (active.length > 3 ? `<button onclick="allNotices=!allNotices;render()">${allNotices ? 'Thu gọn' : 'Xem thêm ' + (active.length-3) + ' thông báo'}</button>` : '') + '</section>'
  }
  const past = notices.filter(n => n.until && n.until < today)
    .sort((a,b) => b.until.localeCompare(a.until))
  return `<section class="noticeBoard noticeHistory">
    ${head('Lịch sử thông báo', '<div>' + add + sort + '</div>')}
    ${session.admin ? '<h3>Đang hiển thị (' + active.length + ')</h3>' + noticeArticles(active) : ''}
    <h3>Đã hết hạn (${past.length})</h3>
    ${noticeArticles(past) || '<p>Chưa có thông báo hết hạn.</p>'}
    <button onclick="go(0)">← Trang chủ</button></section>`
}

function sortNotices() {
  if (!session.admin) return
  const previous = homeRecords.get('noticeOrder')?.updated
  const today = clubDay()
  const active = notices.filter(n => !n.until || n.until >= today)
  popup('Sắp xếp thông báo', `<p>Kéo dấu ⠿ hoặc dùng mũi tên. Ba mục đầu sẽ hiện trên trang chủ.</p>
    <ol class="noticeSort">${active.map(n => `<li data-id="${n.id}"><span class="grip" aria-hidden="true">⠿</span>
    <strong>${esc(n.title)}</strong><button aria-label="Đưa lên">↑</button><button aria-label="Đưa xuống">↓</button></li>`).join('')}</ol>
    <p role="alert"></p><button class="primary">Lưu thứ tự</button>`)
  const list = modal.querySelector('.noticeSort'), save = modal.querySelector('.primary')
  for (const item of list.children) {
    const [up,down] = item.querySelectorAll('button')
    up.onclick = () => { item.previousElementSibling?.before(item); up.focus() }
    down.onclick = () => { item.nextElementSibling?.after(item); down.focus() }
    const grip = item.querySelector('.grip')
    grip.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return
      const start = [...list.children]
      list.setPointerCapture(e.pointerId)
      item.classList.add('moving')
      list.onpointermove = ev => {
        const y = ev.clientY, box = list.getBoundingClientRect()
        if (y < box.top+28) list.scrollTop -= 14
        if (y > box.bottom-28) list.scrollTop += 14
        const before = [...list.children].find(other => {
          const r = other.getBoundingClientRect()
          return other !== item && y < r.top+r.height/2
        })
        if (item.nextElementSibling !== (before || null)) list.insertBefore(item,before || null)
      }
      list.onlostpointercapture = () => {
        item.classList.remove('moving')
        list.onpointermove = list.onpointercancel = list.onlostpointercapture = null
      }
      list.onpointercancel = () => list.replaceChildren(...start)
    }
  }
  save.onclick = async () => {
    save.disabled = list.inert = true
    try {
      const ids = [...list.children].map(item => item.dataset.id)
      await saveHome('noticeOrder',previous,{ids})
      if (save.isConnected) modal.close()
    } catch (err) {
      if (save.isConnected) modal.querySelector('[role=alert]').textContent = err.message
      save.disabled = list.inert = false
    }
  }
}

async function homePhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 20000000)
    throw Error('Chọn ảnh JPG, PNG hoặc WebP tối đa 20 MB.')
  let blob = await resizePhoto(file, 1600)
  if (blob.size > 630000) blob = await resizePhoto(blob, 1050)
  if (blob.size > 630000) throw Error('Ảnh quá lớn. Vui lòng chọn ảnh khác.')
  return new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(Error('Không đọc được ảnh.'))
    reader.readAsDataURL(blob)
  })
}

function editHome(key) {
  if (!session.admin) return
  const isPhoto = Number.isInteger(key), id = isPhoto ? 'slide' + key : key
  const old = homeRecords.get(id)
  const title = isPhoto ? archive[key].name : old?.title || ''
  const remove = isPhoto ? 'Khôi phục ảnh và chú thích gốc' : 'Xóa thông báo'
  popup(isPhoto ? 'Ảnh trang chủ ' + (key+1) : old ? 'Sửa thông báo' : 'Đăng thông báo', `<form class="homeEditor">
    ${isPhoto ? `<img alt="Xem trước" src="${esc(archive[key].photo)}">
    <label>Thay ảnh<input type="file" name="picture" accept="image/jpeg,image/png,image/webp"></label>` : ''}
    <label>${isPhoto ? 'Chú thích' : 'Tiêu đề'}<input name="heading" maxlength="100" required value="${esc(title)}"></label>
    ${isPhoto ? '' : `<label>Nội dung<textarea required name="message" rows="5" maxlength="2000">${esc(old?.body || '')}</textarea></label>
    <label>Ngày cuối hiển thị<input type="date" name="until" max="9999-12-31" value="${esc(old?.until || '')}"></label>
    <p class="privacy">Sau ngày này (giờ Việt Nam), thông báo chỉ còn trong lịch sử công khai. Để trống để hiển thị không thời hạn.</p>
    <label>Liên kết (tùy chọn)<input type="url" name="link" maxlength="2048" placeholder="https://..." value="${esc(old?.link || '')}"></label>
    <label>Tên nút liên kết<input name="linkLabel" maxlength="60" placeholder="Xem chi tiết" value="${esc(old?.linkLabel || '')}"></label>`}
    ${isPhoto ? '<p>Nội dung hiển thị công khai trên trang chủ.</p>' : ''}
    <p role="alert"></p><button class="primary">${isPhoto || old ? 'Lưu thay đổi' : 'Đăng thông báo'}</button>
    ${old ? `<button type="button" class="danger">${remove}</button>` : ''}
    </form>`)
  const form = modal.querySelector('.homeEditor'), input = form.elements.picture
  if (input) input.onchange = () => {
    clearMedia()
    form.querySelector('img').src = input.files.length ? mediaItem(input.files[0]).src : archive[key].photo
  }
  async function commit(deleting) {
    if (form.inert || (deleting && !confirm(remove + '?'))) return
    form.inert = true
    const error = form.querySelector('[role=alert]')
    error.textContent = 'Đang lưu…'
    try {
      const fields = {title:form.elements.heading.value.trim()}
      if (!deleting) {
        if (!fields.title) throw Error('Vui lòng nhập tiêu đề hoặc chú thích.')
        if (isPhoto) fields.photo = input.files.length ? await homePhoto(input.files[0]) : old?.photo || ''
        else {
          fields.body = form.elements.message.value.trim()
          if (!fields.body) throw Error('Vui lòng nhập nội dung thông báo.')
          const until = form.elements.until.value
          if (until) fields.until = until
          const link = form.elements.link.value.trim()
          if (link) {
            fields.link = noticeUrl(link)
            if (!fields.link || fields.link.length > 2048) throw Error('Hãy nhập liên kết http:// hoặc https:// hợp lệ, tối đa 2048 ký tự.')
            fields.linkLabel = form.elements.linkLabel.value.trim() || 'Xem chi tiết'
          }
        }
      }
      if (!form.isConnected || !modal.open) return
      await saveHome(id, old?.updated, deleting ? null : fields)
      if (form.isConnected) modal.close()
    } catch (e) {
      error.textContent = e.message
    } finally { form.inert = false }
  }
  form.onsubmit = e => { e.preventDefault(); commit(false) }
  if (old) form.querySelector('.danger').onclick = () => commit(true)
}
