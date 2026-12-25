const authMessages = {
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/email-already-in-use': 'Không tạo được tài khoản. Hãy thử đăng nhập, dùng Google hoặc đặt lại mật khẩu.',
    'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng. Nếu đã dùng Google, hãy chọn Đăng nhập bằng Google.',
    'auth/wrong-password': 'Email hoặc mật khẩu chưa đúng.',
    'auth/user-not-found': 'Email hoặc mật khẩu chưa đúng.',
    'auth/weak-password': 'Mật khẩu chưa đủ mạnh. Hãy chọn mật khẩu dài hơn.',
    'auth/too-many-requests': 'Bạn đã thử nhiều lần. Vui lòng đợi một lát rồi thử lại.',
    'auth/network-request-failed': 'Mất kết nối. Kiểm tra mạng rồi thử lại.',
    'auth/user-disabled': 'Tài khoản đã bị vô hiệu hóa.'
}
function authProblem(error) {
    return authMessages[error.code] || (error.code ? 'Chưa hoàn tất thao tác. Vui lòng thử lại.' : error.message)
}
function verifyForm(message = '') {
    const email = window.pendingEmail?.()
    if (!email) return authForm('login')
    popup('Xác minh email', `<p>Mở thư từ NGOO Badminton hoặc Firebase tại <b>${esc(email)}</b> và nhấn liên kết xác minh. Nếu chưa thấy, hãy kiểm tra thư rác.</p>
 <p role="status">${esc(message)}</p>
 <div class="mailActions"><button class="primary" data-action="check">Tôi đã xác minh</button>
 <button data-action="resend">Gửi lại thư xác minh</button>
 <button data-action="exit">Dùng tài khoản khác</button></div>`)
    const wrap = modal.querySelector('.mailActions')
    const status = modal.querySelector('[role=status]')
    wrap.onclick = async e => {
        const action = e.target.dataset.action
        if (!action) return
        wrap.inert = true
        try {
            if (action === 'exit') { await logout(); return }
            await emailAction(action)
            if (action === 'resend') status.textContent = 'Đã gửi lại thư xác minh.'
        } catch (error) { status.textContent = authProblem(error) }
        finally { wrap.inert = false }
    }
}
function authForm(mode = 'login', email = '') {
    if (window.pendingEmail?.()) return verifyForm()
    const register = mode === 'register', reset = mode === 'reset'
    const title = register ? 'Tạo tài khoản' : reset ? 'Quên mật khẩu' : 'Đăng nhập'
    function passwordInput(label, key) {
        return `<label>${label}<span class="passwordField"><input required name="${key}" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" minlength="${register ? 8 : 1}" maxlength="4096" placeholder="${register ? 'Ít nhất 8 ký tự' : 'Mật khẩu'}"><button type="button" aria-label="Hiện mật khẩu" class="reveal">Hiện</button></span></label>`
    }
    popup(title, `<form class="emailForm">
 ${reset ? '<p>Nhập email để nhận liên kết đặt lại mật khẩu.</p>' : ''}
 ${register ? '<label>Họ và tên<input name="fullName" autocomplete="name" required maxlength="70" placeholder="Họ và tên của bạn"></label>' : ''}
 <label>Email<input name="email" required type="email" autocomplete="email" maxlength="254" placeholder="ban@example.com" value="${esc(email)}"></label>
 ${reset ? '' : passwordInput('Mật khẩu', 'password')}
 ${register ? passwordInput('Xác nhận mật khẩu', 'repeat') + '<small>Hãy dùng mật khẩu riêng cho NGOO. Bạn cần xác minh email để tham gia nhóm.</small>' : ''}
 ${!register && !reset ? '<button type="button" class="forgot" data-mode="reset">Quên mật khẩu?</button>' : ''}
 <p role="alert"></p><button type="submit" class="primary">${reset ? 'Gửi liên kết' : title}</button>
 ${reset ? '' : '<div class="orLine">hoặc</div><button type="button" class="googleBtn" onclick="googleLogin()">Đăng nhập bằng Google</button>'}
 <div class="switchMode">${register ? 'Đã có tài khoản?' : reset ? '' : 'Chưa có tài khoản?'} <button type="button" data-mode="${register || reset ? 'login' : 'register'}">${register || reset ? 'Đăng nhập' : 'Tạo tài khoản'}</button></div>
 </form>`)
    const form = modal.querySelector('.emailForm')
    if (register && pendingResponse()?.waiting) form.elements.fullName.value = pendingResponse().info.name || ''
    const emailBox = form.elements.email
    form.querySelectorAll('[data-mode]').forEach(btn => btn.onclick = () => authForm(btn.dataset.mode, emailBox.value.trim()))
    form.querySelectorAll('.reveal').forEach(btn => btn.onclick = () => {
        const box = btn.previousElementSibling, hidden = box.type === 'password'
        box.type = hidden ? 'text' : 'password'
        btn.textContent = hidden ? 'Ẩn' : 'Hiện'
        btn.setAttribute('aria-label', btn.textContent + ' mật khẩu')
    })
    form.onsubmit = async e => {
        e.preventDefault()
        const values = new FormData(form), name = values.get('fullName')?.trim(), password = values.get('password'), error = form.querySelector('[role=alert]')
        if (register && !name) { error.textContent = 'Vui lòng nhập họ và tên.'; return }
        if (register && password !== values.get('repeat')) { error.textContent = 'Hai mật khẩu chưa khớp.'; return }
        form.inert = true
        error.textContent = ''
        try {
            const result = await emailAction(mode, emailBox.value.trim(), password, name)
            if (reset) popup('Kiểm tra hộp thư', '<p>Nếu email này có tài khoản phù hợp, bạn sẽ nhận liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư rác.</p><button class="primary" onclick="authForm()">Đăng nhập</button>')
            else if (result !== 'signed') verifyForm(result === 'sent' ? 'Đã gửi thư xác minh.' : '')
        } catch (err) {
            if (window.pendingEmail?.()) verifyForm('Chưa gửi được thư. Hãy chọn Gửi lại thư xác minh.')
            else error.textContent = authProblem(err)
        } finally { form.inert = false }
    }
}

function passwordSection(open = false) {
    if (session.role === 'owner') return '<p class="privacy">Chủ nhóm đăng nhập bằng Google. Mật khẩu Google được quản lý trong tài khoản Google.</p>'
    const field = (key, label) => `<label>${label}<span class="passwordField"><input type="password" required name="${key}" minlength="${key === 'current' ? 1 : 8}" maxlength="4096" autocomplete="${key === 'current' ? 'current-password' : 'new-password'}" placeholder="${key === 'current' ? 'Nhập mật khẩu hiện tại' : 'Ít nhất 8 ký tự'}"><button type="button" class="reveal" aria-label="Hiện mật khẩu">Hiện</button></span></label>`
    const title = session.hasPassword ? 'Đổi mật khẩu' : 'Tạo mật khẩu NGOO'
    return `<details class="passPanel" ${open ? 'open' : ''}><summary>${title}</summary>
 <form class="emailForm passwordChange">
 <input type="hidden" autocomplete="username" value="${esc(session.email || '')}">
 ${session.hasPassword ? field('current', 'Mật khẩu hiện tại') : '<p>Xác thực lại với Google để thêm mật khẩu đăng nhập NGOO. Mật khẩu Google của bạn không thay đổi.</p>'}
 ${field('next', 'Mật khẩu mới')}${field('repeat', 'Nhập lại mật khẩu mới')}
 <p role="alert"></p><button class="primary" type="submit">${title}</button>
 ${session.hasPassword ? '<button type="button" class="ownReset">Quên mật khẩu hiện tại?</button>' : ''}
 </form></details>`
}
function passwordPopup() {
    popup('Bảo mật tài khoản', passwordSection(true))
    bindPasswordForm()
}
function bindPasswordForm() {
    const form = modal.querySelector('.passwordChange')
    if (!form) return
    const uid = session.uid, alert = form.querySelector('[role=alert]'), save = form.querySelector('.primary')
    form.querySelectorAll('.reveal').forEach(b => b.onclick = () => {
        const input = b.previousElementSibling
        input.type = input.type === 'password' ? 'text' : 'password'
        b.textContent = input.type === 'text' ? 'Ẩn' : 'Hiện'
        b.setAttribute('aria-label', b.textContent + ' mật khẩu')
    })
    const reset = form.querySelector('.ownReset')
    if (reset) reset.onclick = async () => {
        if (!confirm('Gửi liên kết đặt lại mật khẩu đến ' + session.email + '?')) return
        reset.disabled = true
        try { await emailAction('reset', session.email); alert.textContent = 'Hãy kiểm tra hộp thư và thư rác để mở liên kết đặt lại mật khẩu.' }
        catch (err) { alert.textContent = authProblem(err); reset.disabled = false }
    }
    form.onsubmit = async e => {
        e.preventDefault()
        if (save.disabled) return
        const input = new FormData(form)
        const current = input.get('current'), next = input.get('next')
        if (next !== input.get('repeat')) { alert.textContent = 'Hai mật khẩu mới chưa khớp.'; return }
        if (current === next) { alert.textContent = 'Hãy chọn mật khẩu khác mật khẩu hiện tại.'; return }
        alert.textContent = ''
        save.disabled = true
        try {
            await changeClubPassword(uid, current, next)
            if (!form.isConnected) return
            form.reset()
            const panel = form.closest('details')
            panel.outerHTML = passwordSection(false)
            const updated = modal.querySelector('.passPanel')
            updated.insertAdjacentHTML('beforebegin', '<p role="status" class="passwordSaved">Đã cập nhật mật khẩu NGOO.</p>')
            bindPasswordForm()
        } catch (err) {
            alert.textContent = err.code === 'auth/popup-closed-by-user' ? 'Đã hủy xác thực Google.' : authProblem(err)
            save.disabled = false
        }
    }
}
function memberReset(index) {
    const target = session.directory?.[index]
    if (!target || !session.admin || target.uid === session.uid || target.role === 'owner') return
    popup('Đặt lại mật khẩu', `<p>Gửi liên kết đến <strong>${esc(target.name || 'Thành viên')}</strong><br>${esc(target.email)}?</p>
 <p>Người nhận sẽ tự đặt mật khẩu mới cho NGOO. Mật khẩu cũ vẫn dùng được cho đến khi họ hoàn tất.</p>
 <p role="alert"></p><button class="primary" id="sendReset">Gửi liên kết</button><button onclick="modal.close()">Hủy</button>`)
    const button = modal.querySelector('#sendReset'), error = modal.querySelector('[role=alert]')
    button.onclick = async () => {
        button.disabled = true
        try {
            await sendMemberReset(target)
            if (button.isConnected) popup('Đã gửi yêu cầu', `<p>Nhắc <b>${esc(target.email)}</b> kiểm tra hộp thư và thư rác. Nếu liên kết hết hạn, hãy gửi lại yêu cầu.</p><button class="primary" onclick="modal.close()">Đóng</button>`)
        } catch (e) { error.textContent = authProblem(e); button.disabled = false }
    }
}
