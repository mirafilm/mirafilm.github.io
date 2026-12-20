// 15/12/2026 (Hào) /booth trên điện thoại:
// 1. Vuốt xuống ở đầu trang để tải lại tab đang mở (Tổng quan, Phiên chụp, …) thay vì phải bấm lại icon tab.
// 2. Trình xem ảnh (#stXem: Phiên chụp + Ảnh story): chụm 2 ngón phóng to NGAY TRONG KHUNG ẢNH như album /a/,
//    không phóng cả trang (trước đây phóng cả trang → lệch khung, phải tải lại). Chạm 2 lần phóng/thu, phóng rồi thì 1 ngón kéo xem.
/* global $, tab, TABS, kiemBan, TQ_LUC:writable */
(function () {
  // ===================== 1. vuốt xuống để tải lại =====================
  var NGUONG = 64, TOI_DA = 110, K = null, DANG = false;
  var vong = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'keoTai' }));
  vong.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  function tabDangMo() { for (var i = 0; i < TABS.length; i++) if (!$(TABS[i][0]).hidden) return TABS[i][0]; return ''; }
  function duocKeo(el) {
    if ($('vo').style.display === 'none' || DANG || window.scrollY > 0) return false;
    if (el.closest && el.closest('#stXem,#themSheet.mo,.phCt.mo,#tip,input,textarea,select')) return false;
    for (var x = el; x && x !== document.body; x = x.parentElement) if (x.scrollTop > 0) return false;   // đang cuộn trong 1 bảng/khung con
    return true;
  }
  function dat(d, chuyen) {
    var dau = document.querySelector('header'), tren = dau ? Math.max(0, dau.getBoundingClientRect().bottom) : 0;
    vong.style.transition = chuyen ? 'transform .22s ease, opacity .22s' : 'none';
    vong.style.top = tren + 'px';
    vong.style.opacity = d > 4 ? String(Math.min(1, d / NGUONG)) : '0';
    vong.style.transform = 'translate(-50%,' + (d - 44) + 'px)';
    vong.firstChild.style.transform = 'rotate(' + (d >= NGUONG ? 180 : Math.round(d / NGUONG * 150)) + 'deg)';
    vong.classList.toggle('du', d >= NGUONG);
  }
  function taiLai() {
    var t = tabDangMo(); if (!t) return xong();
    DANG = true; vong.classList.add('quay'); dat(NGUONG);
    if (typeof kiemBan === 'function') kiemBan(true);   // có bản /booth mới thì tự tải bản mới luôn
    if (t === 'tq') TQ_LUC = 0;   // Tổng quan giữ số 1 phút → bỏ để gọi lại máy chủ
    var bd = Date.now(), sec = $(t);
    tab(t);   // giống bấm lại icon tab
    (function cho() {   // giữ vòng quay tới khi tab hết "Đang tải…" (tối thiểu 0,5 giây, tối đa 10 giây)
      var con = sec.textContent.indexOf('Đang tải…') >= 0;
      if ((con || Date.now() - bd < 500) && Date.now() - bd < 10000) { setTimeout(cho, 120); return; }
      xong();
    })();
  }
  function xong() { DANG = false; vong.classList.remove('quay'); dat(0, true); }
  document.addEventListener('touchstart', function (e) {
    K = null; if (e.touches.length !== 1 || !duocKeo(e.target)) return;
    K = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, keo: false };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!K) return; if (e.touches.length !== 1) { K = null; dat(0, true); return; }
    var dx = e.touches[0].clientX - K.x, dy = e.touches[0].clientY - K.y;
    if (!K.keo) {
      if (dy <= 0 || Math.abs(dx) > dy || window.scrollY > 0) { K = null; return; }   // vuốt ngang / cuộn lên: để trang tự xử lý
      if (dy < 3) return;
      K.keo = true;
    }
    e.preventDefault();
    K.d = Math.min(TOI_DA, Math.max(0, dy) * 0.5); dat(K.d);
  }, { passive: false });
  function tha() { if (!K) return; var k = K; K = null; if (!k.keo) return; if (k.d >= NGUONG) taiLai(); else dat(0, true); }
  document.addEventListener('touchend', tha);
  document.addEventListener('touchcancel', function () { K = null; if (!DANG) dat(0, true); });

  // ===================== 2. phóng to ảnh trong khung trình xem =====================
  var Z = { im: null, s: 1, x: 0, y: 0 }, G = null, cham = { t: 0, x: 0, y: 0 };
  function dai() { return $('sxDai'); }
  function anhDangXem() { var d = dai(); if (!d) return null; var o = d.children[Math.round(d.scrollLeft / (d.clientWidth || 1))]; return o && o.querySelector('img'); }
  function khung(im) { var r = im.parentNode.getBoundingClientRect(); return { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }
  function zoom(s, x, y, troi) {
    var im = Z.im; if (!im || !im.isConnected) return;
    var Kh = khung(im), w = im.offsetWidth, h = im.offsetHeight; s = Math.max(1, Math.min(5, s));
    var mx = Math.max(0, (w * s - Kh.w) / 2), my = Math.max(0, (h * s - Kh.h) / 2);
    Z.s = s; Z.x = Math.max(-mx, Math.min(mx, x)); Z.y = Math.max(-my, Math.min(my, y));
    im.style.transition = troi ? 'transform .25s ease' : 'none';
    im.style.transform = s === 1 ? '' : 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + s + ')';
    dai().classList.toggle('zoom', s > 1.01);   // đang phóng: khoá vuốt sang ảnh khác, 1 ngón để kéo ảnh
  }
  function veLai() { if (Z.im && Z.im.isConnected) { Z.im.style.transition = 'none'; Z.im.style.transform = ''; } var d = dai(); if (d) d.classList.remove('zoom'); Z = { im: null, s: 1, x: 0, y: 0 }; }
  function kc(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
  document.addEventListener('touchstart', function (e) {
    if (!e.target.closest || !e.target.closest('#sxDai')) return;
    var im = anhDangXem(); if (im !== Z.im) { veLai(); Z.im = im; } if (!im) return;
    var tc = e.touches, Kh = khung(im);
    if (tc.length >= 2) { G = { k: 2, d0: kc(tc[0], tc[1]) || 1, s0: Z.s, mx: (tc[0].clientX + tc[1].clientX) / 2 - Kh.cx, my: (tc[0].clientY + tc[1].clientY) / 2 - Kh.cy, tx: Z.x, ty: Z.y }; return; }
    G = { k: 1, x0: tc[0].clientX, y0: tc[0].clientY, tx: Z.x, ty: Z.y, t0: Date.now(), di: false };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!G || !Z.im) return; var tc = e.touches;
    if (G.k === 2 && tc.length >= 2) {   // chụm: giữ điểm giữa 2 ngón đứng yên trên ảnh
      e.preventDefault(); var Kh = khung(Z.im), s = Math.max(.85, Math.min(5, G.s0 * kc(tc[0], tc[1]) / G.d0));
      var mx = (tc[0].clientX + tc[1].clientX) / 2 - Kh.cx, my = (tc[0].clientY + tc[1].clientY) / 2 - Kh.cy, ux = (G.mx - G.tx) / G.s0, uy = (G.my - G.ty) / G.s0;
      Z.s = s; Z.x = mx - ux * s; Z.y = my - uy * s; Z.im.style.transition = 'none';
      Z.im.style.transform = 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + s + ')'; dai().classList.toggle('zoom', s > 1.01); return;
    }
    if (G.k !== 1) return;
    var dx = tc[0].clientX - G.x0, dy = tc[0].clientY - G.y0; if (Math.hypot(dx, dy) > 8) G.di = true;
    if (Z.s > 1.01) { e.preventDefault(); zoom(Z.s, G.tx + dx, G.ty + dy); }   // đã phóng: kéo ảnh trong khung
  }, { passive: false });
  document.addEventListener('touchend', function (e) {
    if (!G) return; var tc = e.touches;
    if (G.k === 2) {
      if (tc.length === 1) { G = { k: 1, x0: tc[0].clientX, y0: tc[0].clientY, tx: Z.x, ty: Z.y, t0: 0, di: true }; return; }   // nhấc 1 ngón: ngón còn lại kéo tiếp
      G = null; zoom(Z.s < 1.05 ? 1 : Z.s, Z.x, Z.y, true); return;
    }
    if (tc.length) return;
    var g = G; G = null; if (g.di || Date.now() - g.t0 > 300) return;
    var bay = Date.now();   // chạm 2 lần: phóng 2,5× tại chỗ chạm / thu về
    if (bay - cham.t < 320 && Math.hypot(g.x0 - cham.x, g.y0 - cham.y) < 40) {
      cham.t = 0; var Kh = khung(Z.im); if (Z.s > 1.01) zoom(1, 0, 0, true); else zoom(2.5, -1.5 * (g.x0 - Kh.cx), -1.5 * (g.y0 - Kh.cy), true);
      e.preventDefault(); return;
    }
    cham = { t: bay, x: g.x0, y: g.y0 };
  });
  document.addEventListener('touchcancel', function () { if (G) { G = null; if (Z.im) zoom(Z.s < 1.05 ? 1 : Z.s, Z.x, Z.y, true); } });
  // máy tính: bấm đúp phóng/thu
  document.addEventListener('dblclick', function (e) {
    if (!e.target.closest || !e.target.closest('#sxDai') || e.target.tagName !== 'IMG') return;
    if (e.target !== Z.im) { veLai(); Z.im = e.target; }
    var Kh = khung(Z.im); if (Z.s > 1.01) zoom(1, 0, 0, true); else zoom(2.5, -1.5 * (e.clientX - Kh.cx), -1.5 * (e.clientY - Kh.cy), true);
  });
  // vuốt sang ảnh khác (cuộn ngang) → ảnh cũ về cỡ thường
  document.addEventListener('scroll', function (e) { if (e.target && e.target.id === 'sxDai' && Z.im && anhDangXem() !== Z.im) veLai(); }, true);
  // Safari iPhone: chặn phóng cả trang khi đang mở trình xem ảnh
  ['gesturestart', 'gesturechange'].forEach(function (k) { document.addEventListener(k, function (e) { if ($('stXem') && $('stXem').classList.contains('mo')) e.preventDefault(); }); });
  window.addEventListener('resize', function () { if (Z.im) veLai(); });
  // 17/12 (Hào): chụm 2 ngón lên ảnh nhỏ (Phiên chụp, Ảnh story) → mở trình xem, phóng trong khung thay vì phóng cả trang
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length < 2 || !e.target.closest || ($('stXem') && $('stXem').classList.contains('mo'))) return;
    var b = e.target.closest('.stAnh,a[onclick^="phXem"]');
    if (b) { e.preventDefault(); b.click(); }
  }, { passive: false });

  // ===================== 3. giữ thanh nút đáy (#navDuoi) dính đáy màn hình =====================
  // 20/12/2026 (Hào, iPhone, app ngoài màn hình chính): thanh 5 nút bị bung lên giữa trang (cách đáy ~đúng 1 bàn phím).
  // Lỗi của iOS Safari: sau khi bàn phím / bánh xe chọn (ô lọc, ngày…) đóng lại, phần tử position:fixed; bottom:0 vẫn
  // tính theo khung nhìn cũ (lúc còn bàn phím) → nằm lơ lửng giữa trang cho tới khi đóng hẳn app.
  // Cách sửa: (a) đang gõ/chọn thì ẩn thanh (iOS khỏi phải dời nó theo bàn phím);
  // (b) mỗi khi khung nhìn đổi / cuộn / quay lại app: đo đáy thật của màn hình (visualViewport) và kéo thanh xuống đúng chỗ.
  var nav = $('navDuoi'), vv = window.visualViewport, lech = 0, hen = 0;
  if (!nav || !vv) return;
  function dangGo() { var a = document.activeElement; return !!(a && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=""],[contenteditable=true]')); }
  function giuDay() {
    hen = 0;
    document.body.classList.toggle('dangGo', dangGo());
    if (getComputedStyle(nav).display === 'none' || dangGo() || vv.scale > 1.01) { datLech(0); return; }
    var r = nav.getBoundingClientRect(), duoi = parseFloat(getComputedStyle(nav).bottom) || 0;
    var can = Math.round(vv.offsetTop + vv.height - duoi - (r.bottom - lech));   // thanh cần xuống thêm bao nhiêu px
    datLech(can > 2 && can < vv.height * 0.8 ? can : 0);
  }
  function datLech(px) { if (px === lech) return; lech = px; nav.style.transform = px ? 'translateY(' + px + 'px)' : ''; }
  function hen1() { if (!hen) hen = requestAnimationFrame(giuDay); }
  function hen2() { hen1(); setTimeout(hen1, 350); setTimeout(hen1, 900); }   // bàn phím iOS đóng có hiệu ứng ~0,3 giây
  vv.addEventListener('resize', hen1); vv.addEventListener('scroll', hen1);
  addEventListener('scroll', hen1, { passive: true }); addEventListener('resize', hen1);
  document.addEventListener('focusin', hen1); document.addEventListener('focusout', hen2);
  addEventListener('pageshow', hen2); addEventListener('orientationchange', hen2);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) hen2(); });
  hen2();
})();
