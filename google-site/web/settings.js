const roles = {
    owner: ['Chủ nhóm', 'Phân quyền, xóa tài khoản và quản lý toàn bộ nội dung.'],
    admin: ['Quản trị viên', 'Phân quyền, đặt lại mật khẩu qua email, xóa tài khoản NGOO và quản lý nội dung, lịch chơi. Tài khoản chủ nhóm được bảo vệ.'],
    member: ['Thành viên', 'Tạo hồ sơ, gửi kỷ niệm để duyệt, sửa và xóa nội dung của mình.'],
    viewer: ['Chỉ xem', 'Xem nội dung công khai và các bài của mình. Không thể đăng, sửa hoặc xóa.']
}
function settings() {
    if (!session.signed) return head('Cài đặt') + '<p>Đăng nhập để xem quyền của bạn trong nhóm.</p><button class="primary" onclick="signIn()">Đăng nhập</button>'
    const owner = session.role === 'owner'
    const role = roles[session.role] || roles.member
    return `<section class="settings">
  ${head('Cài đặt', '<button onclick="updateSettings()">Làm mới</button>')}
  <div class="myrole"><div><small>TÀI KHOẢN CỦA BẠN</small><h3>${esc(session.displayName || session.email)}</h3><p>${esc(session.email)}</p></div><strong>${role[0]}</strong></div>
  ${session.role !== 'owner' ? '<button class="deviceLink" onclick="passwordPopup()">Mật khẩu NGOO</button> ' : ''}<button class="deviceLink" onclick="devicePanel()">Thông báo và cài ứng dụng</button>
  ${session.admin ? slotRegion("manage") : ""}
  ${session.admin ? '<button class="deviceLink" onclick="go(9)">Quản lý biểu mẫu</button>' : ''}
  ${session.admin ? `<div class="row"><h2>Phân quyền người dùng</h2><span>${session.directory.length} tài khoản</span></div>
  <p>${owner ? 'Tài khoản mới mặc định có quyền Thành viên.' : 'Bạn có thể quản lý các tài khoản khác, trừ chủ nhóm.'}</p>
  <div class="roleFilters"><input type="search" placeholder="Tìm theo tên hoặc email" aria-label="Tìm tài khoản" oninput="listUsers()"><select aria-label="Lọc vai trò" onchange="listUsers()"><option value="">Tất cả vai trò</option>${Object.entries(roles).filter(([k]) => owner || k !== 'owner').map(([k, v]) => '<option value="' + k + '">' + v[0] + '</option>').join('')}</select></div>
  <div id="accountRows"></div>`: `<p>${role[1]} Chỉ chủ nhóm có thể thay đổi quyền.</p>`}
  <p id="settingsResult" role="status"></p>
  <h3>Quyền theo vai trò</h3>
  <div class="roleGuide">${Object.values(roles).map(([title, description]) => `<article><b>${title}</b><p>${description}</p></article>`).join('')}</div>
  <button onclick="logout()">Đăng xuất</button>
 </section>`
}
function accountActions(index) {
    const icon = (action, label, paths, style) => `<button type="button" class="${style}" title="${label}" aria-label="${label}" onclick="${action}(${index})">
 <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></button>`
    return `<span class="userActions">
 ${icon('manageMember', 'Cập nhật hồ sơ', '<circle cx="10" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 11-6M14 18l6-6 2 2-6 6-3 1Z"/>', 'roleIcon')}
 ${icon('editRole', 'Đổi quyền', '<path d="M12 2 3.5 5.5v6c0 5 4.3 8.5 8.5 10.5 4.2-2 8.5-5.5 8.5-10.5v-6Z"/><path d="m8.5 11.5 2.5 2.6 4.8-5"/>', 'roleIcon')}
 ${icon('memberReset', 'Đặt lại mật khẩu', '<circle cx="16" cy="8" r="5.5"/><path d="M12 12 3 21m3-3 3 3m0-6 2 2M17.5 6.5h.01"/>', 'keyIcon')}
 ${icon('askDeleteAccount', 'Xóa tài khoản', '<path d="M3 6h18M9 6V3h6v3M5.5 6l1 13a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7"/>', 'danger')}
 </span>`
}
function listUsers() {
    const box = document.querySelector('#accountRows')
    if (!box || !session.admin) return
    const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd')
    const q = norm(document.querySelector('.roleFilters input').value.trim())
    const type = document.querySelector('.roleFilters select').value
    box.innerHTML = session.directory.map((u, i) => ({ u, i }))
        .filter(({ u }) => (session.role === 'owner' || u.role !== 'owner') && (!type || type === u.role) && norm(u.name + ' ' + u.email).includes(q))
        .sort(({ u: a }, { u: b }) => Number(b.role === 'owner') - Number(a.role === 'owner') || a.name.localeCompare(b.name, 'vi'))
        .map(({ u, i }) => `<div class="accountRow">
 <span class="initial">${esc((u.name || u.email).slice(0, 1).toUpperCase())}</span>
 <div><b>${esc(u.name || 'Thành viên NGOO')}</b><small>${esc(u.email)}</small></div>
 <span class="badge ${u.role}">${roles[u.role][0]}</span>
 ${u.role === 'owner' || u.uid === session.uid ? '<small>Được bảo vệ</small>' : accountActions(i)}
 </div>`).join('') || '<p>Không tìm thấy tài khoản phù hợp.</p>'
}
function editRole(index) {
    if (!session.admin) return
    const u = session.directory[index]
    if (!u || u.role === 'owner' || u.uid === session.uid) return
    popup('Đổi quyền', `<p><b>${esc(u.name)}</b><br>${esc(u.email)}</p>
 <form class="roleForm">${['admin', 'member', 'viewer'].map(k => `<label><input type="radio" name="role" value="${k}" ${k === u.role ? 'checked' : ''}><span>${roles[k][0]}<small>${roles[k][1]}</small></span></label>`).join('')}
 <p role="alert"></p><button type="submit" class="primary" disabled>Lưu thay đổi</button><button type="button" onclick="modal.close()">Hủy</button></form>`)
    const form = modal.querySelector('form'), save = form.querySelector('.primary')
    form.onchange = () => save.disabled = form.elements.role.value === u.role
    form.onsubmit = async e => {
        e.preventDefault()
        const role = form.elements.role.value
        if (role === u.role || !confirm('Đổi quyền của ' + u.email + ' từ ' + roles[u.role][0] + ' sang ' + roles[role][0] + '?')) return
        save.disabled = true
        try {
            await setAccountRole(u.uid, u.role, role)
            u.role = role
            if (form.isConnected) { modal.close(); modal.replaceChildren() }
            listUsers()
            const message = document.querySelector('#settingsResult')
            if (message) message.textContent = 'Đã cấp quyền ' + roles[role][0] + ' cho ' + u.email + '.'
        } catch (error) { form.querySelector('[role=alert]').textContent = error.message; save.disabled = false }
    }
}
async function updateSettings() {
    try { await refresh() } catch { alert('Chưa tải được thông tin tài khoản. Vui lòng thử lại.') }
}


function askDeleteAccount(index) {
    if (!session.admin) return
    const target = session.directory[index]
    if (!target || target.uid === session.uid || target.role === 'owner') return
    const posts = session.items.filter(d => d.kind === 0 && d.owner === target.uid).length
    popup('Xóa tài khoản NGOO?', `<form class="deleteUser">
 <p><strong>${esc(target.name || 'Thành viên NGOO')}</strong><br>${esc(target.email)}</p>
 ${session.role === 'owner' ? `<p>Bạn sẽ xóa vĩnh viễn tài khoản đăng nhập NGOO, hồ sơ, ảnh đại diện và số điện thoại của người này.</p>
 <p>Giữ lại ${posts} kỷ niệm đã đăng cùng ảnh và video. Gmail vẫn hoạt động. Người này có thể đăng ký lại với quyền thành viên mới.</p>` : `<p>Xóa hồ sơ, ảnh đại diện, ngày sinh, số điện thoại và chặn tài khoản này truy cập NGOO. Giữ lại ${posts} kỷ niệm và thông tin đăng nhập Firebase. Người này không thể đăng ký lại bằng cùng tài khoản.</p>`}
 <label>Nhập email trên để xác nhận<input type="email" required autocomplete="off" placeholder="Email tài khoản cần xóa"></label>
 ${session.role === 'owner' ? '<small>Google sẽ yêu cầu chủ nhóm xác thực quyền quản lý tài khoản Firebase.</small>' : ''}
 <p role="alert"></p><button class="primary" disabled>Xóa tài khoản</button><button type="button" onclick="modal.close()">Hủy</button>
 </form>`)
    const form = modal.querySelector('.deleteUser'), input = form.querySelector('input'), save = form.querySelector('.primary')
    const matches = () => input.value.trim().toLowerCase() === target.email.toLowerCase()
    input.oninput = () => save.disabled = !matches()
    form.onsubmit = async e => {
        e.preventDefault()
        if (!matches() || save.disabled || !session.admin || target.uid === session.uid) return
        save.disabled = input.disabled = true
        save.textContent = 'Đang xác thực…'
        try {
            await deleteClubAccount(target)
        } catch (err) {
            const messages = { 'auth/popup-closed-by-user': 'Bạn đã hủy xác thực. Chưa xóa tài khoản.', 'auth/user-mismatch': 'Hãy chọn đúng tài khoản chủ nhóm.', 'auth/popup-blocked': 'Hãy cho phép cửa sổ bật lên để xác thực.' }
            form.querySelector('[role=alert]').textContent = messages[err.code] || err.message
            save.disabled = input.disabled = false
            save.textContent = 'Thử lại'
            return
        }
        if (form.isConnected) { modal.close(); modal.replaceChildren() }
        session.directory = session.directory.filter(u => u.uid !== target.uid)
        session.items = session.items.filter(d => !(d.kind === 1 && d.owner === target.uid))
        try { await refresh() } catch { render() }
        const status = document.querySelector('#settingsResult')
        if (status) status.textContent = 'Đã xóa tài khoản NGOO của ' + target.email + '.'
    }
}




