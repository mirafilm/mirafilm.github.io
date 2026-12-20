// 20/12 Văn phòng GĐ2: service worker CHỈ để nhận thông báo đẩy (bản tin sáng, nhắc hạn, chứng từ cần xem). Không lưu trang offline.
// iPhone chỉ nhận thông báo khi trang đã "Thêm vào MH chính" và mở từ biểu tượng MRF Văn phòng (iOS 16.4+).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { t: 'Mirafilm Văn phòng', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.t || 'Mirafilm Văn phòng', { body: d.b || '', tag: d.tag || undefined, data: { u: d.u || '/van-phong/' }, icon: '/booth/icon-192.png', badge: '/booth/icon-mask-192.png' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var u = (e.notification.data && e.notification.data.u) || '/van-phong/';
  if (u.indexOf('/van-phong/') !== 0) u = '/van-phong/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ds) {
    for (var i = 0; i < ds.length; i++) if (ds[i].url.indexOf('/van-phong/') >= 0) { ds[i].postMessage({ mo: u }); return ds[i].focus(); }
    return self.clients.openWindow(u);
  }));
});
