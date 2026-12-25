const cacheName = 'ngoo-offline-v2'
self.addEventListener('install', e => e.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll(['/offline.html', '/icon-192.png'])
    await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil((async () => { for (const key of await caches.keys()) if (key.startsWith('ngoo-offline-') && key !== cacheName) await caches.delete(key); await self.clients.claim() })()))
self.addEventListener('fetch', e => {
    const url = new URL(e.request.url)
    if (e.request.mode === 'navigate' && url.origin === location.origin && url.pathname === '/') {
        e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')))
    }
})
self.addEventListener('push', e => {
    let data = {}
    try { data = e.data.json() } catch { }
    e.waitUntil(self.registration.showNotification(data.title || 'NGOO Badminton', {
        body: data.body || 'Nhóm có cập nhật mới.', icon: '/icon-192.png', tag: data.tag,
        data: { route: data.route === 'event' ? 'event' : 'gallery' }
    }))
})
self.addEventListener('notificationclick', e => {
    const route = e.notification.data?.route === 'event' ? 'event' : 'gallery'
    e.notification.close()
    e.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
        const tab = windows.find(w => new URL(w.url).pathname === '/')
        if (tab) { await tab.focus(); tab.postMessage({ route }); return }
        return self.clients.openWindow('/#' + route)
    })())
})

