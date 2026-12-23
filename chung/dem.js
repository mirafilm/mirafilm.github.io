/* 23/12/2026 (Hào duyệt): đếm thao tác ẩn danh trên /chon-anh/ và app NV để biết chỗ nào bị vướng.
 * Trang chỉ cộng số trong bộ nhớ tạm rồi gửi số cộng thêm khi rời trang; máy chủ (may-chu src/dem.js) cộng vào tổng theo tuần.
 * KHÔNG gửi tên, tài khoản, link ảnh, mã album, loại máy, giờ. KHÔNG ghi gì vào máy người dùng (không cookie, không localStorage).
 * Bật / tắt: cau-hinh/mirafilm.json › dem_thao_tac. Thêm tên việc mới thì thêm cả ở máy chủ (TEN).
 */
(function () {
  var DICH = 'https://api.mirafilm.vn/dem', T = '', BAT = false, CHO = {}, DA = {}, GIU = null, t0 = 0, tong = 0;
  function hien() { return document.visibilityState !== 'hidden'; }
  function giay() { return tong + (t0 && hien() ? (Date.now() - t0) / 1000 : 0); }   // chỉ tính lúc trang đang mở trước mắt
  function dem(k, n) { CHO[k] = (CHO[k] || 0) + (n || 1); }
  function buoc(k) { if (DA[k]) return; DA[k] = 1; dem(k); }   // mỗi lần mở trang chỉ tính 1
  function khoang(t, s) { dem(t + (s < 60 ? 0 : s < 180 ? 1 : s < 300 ? 2 : s < 600 ? 3 : 4)); }   // chỉ gửi khoảng, không gửi số giây
  function gui() {
    if (!T || (GIU && !GIU())) { CHO = {}; return; }
    if (!BAT || !Object.keys(CHO).length) return;
    var b = JSON.stringify({ t: T, k: CHO }); window.DEM.ds.push(b); CHO = {};
    if (location.hostname !== 'mirafilm.vn') return;   // bản thử / kiểm thử: chỉ ghi vào DEM.ds
    try { fetch(DICH, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain' }, body: b }).catch(function () { }); } catch (e) { }
  }
  // t = 'ca' | 'nv'; giu() trả false = bỏ hết, không gửi (quản lý, admin, bản thử)
  window.DEM = { ds: [], batDau: function (t, giu) { T = t; GIU = giu || null; t0 = hien() ? Date.now() : 0; }, bat: function (co) { BAT = !!co; }, dem: dem, buoc: buoc, khoang: khoang, giay: giay, gui: gui };
  document.addEventListener('visibilitychange', function () {
    if (hien()) { t0 = Date.now(); return; }
    if (t0) { tong += (Date.now() - t0) / 1000; t0 = 0; } gui();
  });
  window.addEventListener('pagehide', gui);
})();
