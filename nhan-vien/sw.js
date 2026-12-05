// Service worker web app nhân viên (04/12; 05/12 nhanh hơn): vỏ trang + file JS lấy NGAY từ bộ nhớ máy, đồng thời tải bản mới ngầm.
// File .js có ?v=<băm> → đổi nội dung là đổi địa chỉ, giữ hẳn. Trang /nhan-vien/ đổi → báo trang "có bản mới" để tự tải lại.
// Dữ liệu (api.mirafilm.vn) không đi qua đây – luôn lấy mới từ máy chủ.
var VO = 'mf-nv-v10', TEP = ['/nhan-vien/', '/nhan-vien/manifest.webmanifest', '/nhan-vien/icon-mf.svg', '/nhan-vien/icon-192.png', '/nhan-vien/apple-icon-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VO).then(function (c) { return c.addAll(TEP); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VO; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
// 05/12 14h20: TRANG (/nhan-vien/) lấy MẠNG TRƯỚC (chờ tối đa 2,5 giây, mất mạng / chậm → bản lưu) để bản mới luôn lên ngay;
// bản cũ "trả bản lưu rồi cập nhật ngầm" làm iPhone kẹt bản cũ (iOS tắt service worker trước khi kịp lưu trang mới).
// File JS/ảnh có ?v= vẫn lấy từ bộ nhớ (đổi nội dung = đổi địa chỉ).
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/nhan-vien/') !== 0 || /sw\.js$/.test(u.pathname)) return;
  var trang = e.request.mode === 'navigate' || u.pathname === '/nhan-vien/' || u.pathname === '/nhan-vien/index.html';
  var khoa = trang ? '/nhan-vien/' : u.pathname + u.search;
  if (trang) {
    e.respondWith(caches.open(VO).then(function (c) {
      var mang = fetch(e.request, { cache: 'no-cache' }).then(function (r) {
        if (r && r.ok && r.type !== 'opaqueredirect') return c.put(khoa, r.clone()).then(function () { return r; });
        return r;
      });
      e.waitUntil(mang.catch(function () { }));
      var cho = new Promise(function (ok) { setTimeout(ok, 2500); }).then(function () { return c.match(khoa); });
      return Promise.race([mang.catch(function () { return null; }), cho]).then(function (r) {
        if (r) return r;
        return c.match(khoa).then(function (cu) { return cu || mang; });
      });
    }));
    return;
  }
  e.respondWith(caches.open(VO).then(function (c) {
    return c.match(khoa).then(function (cu) {
      if (cu && u.search) return cu;   // file có ?v= đã có → không cần tải lại
      var moi = fetch(e.request, { cache: 'no-cache' }).then(function (r) {
        if (!r || !r.ok || r.type === 'opaqueredirect') return r;
        var r2 = r.clone();
        return c.put(khoa, r2).then(function () {
          if (u.search) return c.keys().then(function (ks) { ks.forEach(function (k) { var x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) c.delete(k); }); });   // xoá bản ?v cũ
        }).then(function () { return r; }, function () { return r; });
      });
      if (cu) { e.waitUntil(moi.catch(function () { })); return cu; }
      return moi.catch(function () { return caches.match(e.request); });
    });
  }));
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
