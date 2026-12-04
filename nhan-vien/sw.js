// Service worker web app nhân viên (04/12): chỉ giữ vỏ trang để mở được khi mạng chập chờn; dữ liệu luôn lấy mới từ máy chủ.
var VO = 'mf-nv-v8', TEP = ['/nhan-vien/', '/nhan-vien/so-tay.js', '/nhan-vien/uu-dai.js', '/nhan-vien/chot-ca.js', '/nhan-vien/khach.js', '/nhan-vien/dang-ky.js', '/nhan-vien/duyet.js', '/nhan-vien/manifest.webmanifest', '/nhan-vien/icon-mf.svg', '/nhan-vien/icon-192.png', '/nhan-vien/apple-icon-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VO).then(function (c) { return c.addAll(TEP); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VO; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || TEP.indexOf(u.pathname) < 0) return;
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VO).then(function (x) { x.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request); }));
});
// thông báo đẩy (04/12): máy chủ gửi {t, b, u, tag} đã mã hoá
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { t: 'Mirafilm', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.t || 'Mirafilm', { body: d.b || '', tag: d.tag || undefined, data: { u: d.u || '/nhan-vien/' }, icon: '/nhan-vien/icon-192.png', badge: '/nhan-vien/icon-mask-192.png' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var u = (e.notification.data && e.notification.data.u) || '/nhan-vien/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ds) {
    for (var i = 0; i < ds.length; i++) if (ds[i].url.indexOf('/nhan-vien/') >= 0) { ds[i].postMessage({ mo: u }); return ds[i].focus(); }
    return self.clients.openWindow(u);
  }));
});
