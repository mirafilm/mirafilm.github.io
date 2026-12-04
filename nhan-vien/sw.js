// Service worker web app nhân viên (04/12): chỉ giữ vỏ trang để mở được khi mạng chập chờn; dữ liệu luôn lấy mới từ máy chủ.
var VO = 'mf-nv-v5', TEP = ['/nhan-vien/', '/nhan-vien/chot-ca.js', '/nhan-vien/khach.js', '/nhan-vien/dang-ky.js', '/nhan-vien/duyet.js', '/nhan-vien/manifest.webmanifest', '/nhan-vien/icon-mf.svg', '/nhan-vien/icon-192.png', '/nhan-vien/apple-icon-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VO).then(function (c) { return c.addAll(TEP); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VO; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || TEP.indexOf(u.pathname) < 0) return;
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VO).then(function (x) { x.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request); }));
});
