const notifyServer = 'https://ngoo-badminton.kh-ng-gian-l-2480.chatgpt.site/notify'
let installEvent, noticeTimer
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e })
window.addEventListener('appinstalled', () => { installEvent = null; if (document.querySelector('.devicePanel')) devicePanel() })
window.syncMessage = text => {
    clearTimeout(noticeTimer)
    const el = document.getElementById('connection')
    el.textContent = text
    el.hidden = !text
    if (text && navigator.onLine) noticeTimer = setTimeout(() => el.hidden = true, 5000)
}
const supportsPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const workerReady = 'serviceWorker' in navigator ? navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null)
navigator.serviceWorker?.addEventListener('message', e => {
    if (['event', 'gallery'].includes(e.data?.route)) {
        if (modal.open && modal.querySelector('form')) return syncMessage('Có cập nhật mới. Hãy xem sau khi nhập xong.')
        modal.close()
        go(e.data.route === 'event' ? 3 : 2)
    }
})
async function pushRequest(data) {
    const res = await fetch(notifyServer, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true } : {})
    if (!res.ok) throw Error('Không kết nối được dịch vụ thông báo.')
    return res.json()
}
window.announce = (type, id) => {
    const send = () => pushRequest({ action: 'publish', type, id })
    send().catch(() => setTimeout(() => send().catch(() => syncMessage('Đã lưu nhưng chưa gửi được thông báo.')), 2500))
}
async function devicePanel() {
    const installed = standalone()
    const instruction = ios ? 'Mở trong Safari, chọn Chia sẻ → Thêm vào Màn hình chính. Sau đó mở NGOO từ biểu tượng mới để bật thông báo.' : 'Trong menu trình duyệt, chọn Cài đặt ứng dụng hoặc Thêm vào màn hình chính.'
    popup('NGOO trên điện thoại', `<section class="devicePanel"><h3>Thông báo</h3>
 <p>Nhận thông báo trên thiết bị này khi có lịch chơi mới hoặc kỷ niệm được công khai. Bạn có thể tắt bất cứ lúc nào.</p>
 <button class="primary" disabled>Đang kiểm tra…</button><p role="status"></p>
 <hr><h3>Ứng dụng NGOO</h3>
 <p>${installed ? 'Bạn đang mở NGOO từ màn hình chính.' : instruction}</p>
 ${!installed && installEvent ? '<button class="installNow">Cài ứng dụng</button>' : ''}</section>`)
    const box = modal.querySelector('.devicePanel'), btn = box.querySelector('.primary'), info = box.querySelector('[role=status]')
    const installer = box.querySelector('.installNow')
    if (installer) installer.onclick = async () => { await installEvent.prompt(); installEvent = null; installer.remove() }
    if (!supportsPush || (ios && !installed)) {
        btn.hidden = true
        info.textContent = ios && !installed ? 'Hãy cài NGOO theo hướng dẫn bên dưới trước.' : 'Trình duyệt này chưa hỗ trợ thông báo đẩy.'
        return
    }
    const reg = await workerReady
    if (!reg) { btn.hidden = true; info.textContent = 'Không khởi động được dịch vụ nền. Hãy tải lại trang.'; return }
    let sub, key
    try {
        sub = await reg.pushManager.getSubscription()
        key = (await pushRequest()).key
    } catch {
        info.textContent = 'Chưa kết nối được dịch vụ thông báo. Hãy kiểm tra mạng rồi mở lại.'
        btn.hidden = true
        return
    }
    function update() {
        btn.disabled = false
        btn.textContent = sub ? 'Tắt thông báo' : 'Bật thông báo'
    }
    update()
    if (Notification.permission === 'denied') info.textContent = 'Thông báo đã bị chặn. Cho phép thông báo trong cài đặt trình duyệt rồi thử lại.'
    btn.onclick = async () => {
        btn.disabled = true
        info.textContent = ''
        try {
            if (sub) {
                await pushRequest({ action: 'unsubscribe', subscription: sub.toJSON() })
                await sub.unsubscribe()
                sub = null
                info.textContent = 'Đã tắt thông báo trên thiết bị này.'
            } else {
                if (await Notification.requestPermission() !== 'granted') throw Error('Cần cho phép thông báo trong cài đặt trình duyệt.')

                const applicationServerKey = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
                const pending = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
                try { await pushRequest({ action: 'subscribe', subscription: pending.toJSON() }) }
                catch (error) { await pending.unsubscribe(); throw error }
                sub = pending
                info.textContent = 'Đã bật thông báo cho lịch chơi và kỷ niệm mới.'
            }
        } catch (error) { info.textContent = error.message || 'Vui lòng thử lại.' }
        finally { update() }
    }
}

