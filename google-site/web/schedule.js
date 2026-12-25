let slots, slotNotice = ''
const weekdays = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật']
const pad = n => String(n).padStart(2, '0')
const clockTime = n => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const slotTime = s => clockTime(s.start) + ' – ' + clockTime(s.end)
const slotLabel = s => s.day ? weekdays[s.day] + ' hằng tuần' : date(s.date)
function vnNow() {
  const now = new Date(Date.now() + 7 * 3600000)
  return { today: now.toISOString().slice(0, 10), day: now.getUTCDay() || 7, time: now.getUTCHours() * 60 + now.getUTCMinutes() }
}
function orderedSlots(now) {
  return slots.map((s, index) => {
    const gap = (s.day - now.day + 7) % 7
    const offset = gap === 0 && s.end <= now.time ? 7 : gap
    const next = s.day ? new Date(Date.parse(now.today) + offset * 86400000).toISOString().slice(0, 10) : s.date
    const past = next < now.today || (next === now.today && s.end <= now.time)
    return { ...s, index, next, past }
  }).sort((a, b) => Number(a.past) - Number(b.past) || a.next.localeCompare(b.next) || a.start - b.start)
}
function slotRegion(mode) { return '<section data-slots="' + mode + '">' + slotView(mode) + '</section>' }
function updateSlots(rows) {
  slots = rows
  document.querySelectorAll('[data-slots]').forEach(el => el.innerHTML = slotView(el.dataset.slots))
}
function slotView(mode) {
  const now = vnNow(), manage = mode === 'manage' && session.admin
  const rows = slots ? orderedSlots(now).filter(s => manage || !s.past) : []
  const empty = slots === null ? 'Không tải được lịch. Hãy tải lại trang.' : !slots ? 'Đang tải lịch…' : 'Chưa có lịch chơi sắp tới.'
  const nextLabel = s => (s.next === now.today ? 'Hôm nay' : weekdays[new Date(s.next).getUTCDay() || 7]) + ' · ' + date(s.next)
  if (mode === 'home') {
    const s = rows[0]
    return `<button class="schedule" onclick="go(3)"><b>${s && s.next === now.today && now.time >= s.start ? 'Đang diễn ra' : 'Buổi gần nhất'}</b>${s ? `<span>${nextLabel(s)}</span><span>${slotTime(s)}</span><span>${esc(s.venue)}</span>` : `<span>${empty}</span>`}<b>Chi tiết ↗</b></button>`
  }
  const link = manage ? '<button onclick="editSlot()">＋ Thêm lịch</button>' : session.admin ? '<button onclick="go(6)">Quản lý lịch</button>' : ''
  return head(manage ? 'Cài đặt lịch chơi' : 'Lịch chơi', link) +
    '<p class="slotIntro">Giờ Việt Nam · ' + (manage ? 'Mọi thay đổi sẽ hiển thị công khai.' : 'Các buổi được xếp theo thời gian diễn ra.') + '</p>' +
    (manage ? '<p role="status" class="slotStatus">' + esc(slotNotice) + '</p>' : '') +
    (rows.length ? '<div class="slots">' + rows.map(s => `<article class="slot ${s.past ? 'past' : ''}">
 <div><small>${s.past ? 'Đã kết thúc' : s.day ? 'Hằng tuần' : 'Một buổi'}</small>
 <h3>${nextLabel(s)}</h3></div>
 <div><strong>${slotTime(s)}</strong><p>${esc(s.venue)}</p>${s.note ? '<p class="slotNote">' + esc(s.note) + '</p>' : ''}</div>
 ${manage ? `<div><button onclick="editSlot(${s.index})">Sửa</button><button class="removeSlot" onclick="removeSlot(${s.index})">Xóa</button></div>` : ''}</article>`).join('') + '</div>' : '<p>' + empty + '</p>')
}
function editSlot(index) {
  if (!session.admin) return
  const old = slots?.[index]
  const s = old || { day: vnNow().day, date: '', start: 1050, end: 1170, venue: 'Sân Thắng Lợi · Thủ Dầu Một', note: '' }
  popup(old ? 'Sửa lịch chơi' : 'Thêm lịch chơi', `<form class="slotForm">
 <label>Loại lịch<select name="repeat"><option value="weekly">Hằng tuần</option><option value="once" ${!s.day ? 'selected' : ''}>Một buổi theo ngày</option></select></label>
 <label>Ngày trong tuần<select name="weekday">${weekdays.slice(1).map((day, i) => `<option value="${i + 1}" ${s.day === i + 1 ? 'selected' : ''}>${day}</option>`).join('')}</select></label>
 <label>Ngày chơi<input required name="date" type="date" value="${esc(s.date || vnNow().today)}"></label>
 <div><label>Bắt đầu<input required type="time" name="start" value="${clockTime(s.start)}"></label>
 <label>Kết thúc<input required type="time" name="end" value="${clockTime(s.end)}"></label></div>
 <label>Sân và địa chỉ<input name="venue" required maxlength="120" value="${esc(s.venue)}"></label>
 <label>Ghi chú<textarea name="note" maxlength="400" rows="2" placeholder="Số sân, điểm hẹn…">${esc(s.note)}</textarea></label>
 <p role="alert"></p><button class="primary">${old ? 'Cập nhật lịch' : 'Thêm lịch'}</button><button type="button" onclick="modal.close()">Hủy</button></form>`)
  const form = modal.querySelector('form'), fields = form.elements
  function toggle() {
    const once = fields.repeat.value === 'once'
    fields.date.disabled = fields.date.parentElement.hidden = !once
    fields.weekday.disabled = fields.weekday.parentElement.hidden = once
  }
  fields.repeat.onchange = toggle
  toggle()
  form.onsubmit = e => {
    e.preventDefault()
    const next = { day: fields.weekday.disabled ? 0 : +fields.weekday.value, date: fields.date.disabled ? '' : fields.date.value, start: minutes(fields.start.value), end: minutes(fields.end.value), venue: fields.venue.value.trim(), note: fields.note.value.trim() }
    const error = form.querySelector('[role=alert]')
    if (!next.venue) return error.textContent = 'Vui lòng nhập tên sân.'
    if (next.start >= next.end) return error.textContent = 'Giờ kết thúc phải sau giờ bắt đầu.'
    if (slots?.some(x => x !== old && x.day === next.day && x.date === next.date && x.start === next.start && x.end === next.end && x.venue.toLowerCase() === next.venue.toLowerCase())) return error.textContent = 'Lịch này đã có trên hệ thống.'
    commitSlot(form, old, next)
  }
}
function removeSlot(index) {
  if (!session.admin) return
  const s = slots[index]
  popup('Xóa lịch chơi?', `<form><p>${slotLabel(s)} · ${slotTime(s)}<br>${esc(s.venue)}</p><p>${s.day ? 'Tất cả các buổi lặp lại của lịch này sẽ bị xóa.' : 'Buổi chơi này sẽ bị xóa.'}</p>
 <p role="alert"></p><button class="primary">Xóa lịch</button><button type="button" onclick="modal.close()">Hủy</button></form>`)
  modal.querySelector('form').onsubmit = e => { e.preventDefault(); commitSlot(e.target, s, null) }
}
async function commitSlot(form, old, values) {
  const save = form.querySelector('.primary')
  save.disabled = true
  try {
    await writeSlot(old, values)
    slotNotice = !values ? 'Đã xóa lịch.' : old ? 'Đã cập nhật lịch.' : 'Đã thêm lịch.'
    if (form.isConnected) modal.close()
    const status = document.querySelector('.slotStatus')
    if (status) status.textContent = slotNotice
  } catch (e) {
    form.querySelector('[role=alert]').textContent = e.code === 'permission-denied' ? 'Bạn không có quyền thay đổi lịch.' : e.message
    save.disabled = false
  }
}
setInterval(() => { if (!modal.open && slots) updateSlots(slots) }, 60000)
