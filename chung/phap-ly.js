/* Chân trang pháp lý (09/12/2026) – Luật TMĐT 2025 + NĐ 248/2026 Điều 4 (thông tin chủ website), Luật BVDLCN 2025 (chính sách bảo mật).
   Gắn ở mọi trang khách: /, /phong/, /dat-lich/, /lay-so/, /a/, /chinh-sach/. Thông tin lấy từ cau-hinh/mirafilm.json › doanh_nghiep (ô trống = không hiện).
   Đặt SAU #app (không bị trang vẽ lại xoá). Nút "Cookie" mở lại thanh đồng ý của chung/do-luong.js (nếu trang có). */
(function () {
  function lang() { try { if (window.MF && MF.L) return MF.L; var v = localStorage.getItem('mf_lang'); if (v === 'vi' || v === 'en') return v; } catch (e) {} return /^vi/i.test(navigator.language || 'vi') ? 'vi' : 'en'; }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var T = {
    vi: { mst: 'MST/ĐKDN', cap: function (n, o) { return (n ? ' cấp ngày ' + n : '') + (o ? ' tại ' + o : ''); }, tru: 'Trụ sở', dd: 'Người đại diện', dt: 'Điện thoại', bm: 'Chính sách bảo mật', tt: 'Thanh toán, cọc & hoàn tiền', ck: 'Cookie', xn: 'Đã thông báo với cơ quan quản lý TMĐT' },
    en: { mst: 'Tax/Business ID', cap: function (n, o) { return (n ? ' issued ' + n : '') + (o ? ' by ' + o : ''); }, tru: 'Head office', dd: 'Legal representative', dt: 'Phone', bm: 'Privacy Policy', tt: 'Payment, deposit & refunds', ck: 'Cookies', xn: 'Notified to the e-commerce authority' }
  };
  var DN = null, el = null;
  function ve() {
    if (!DN || !el) return;
    var t = T[lang()] || T.vi, d = DN, dong = [];
    dong.push('<b>' + es(d.ten || 'Mirafilm Photobooth') + '</b>');
    if (d.ma_so_thue) dong.push(t.mst + ': ' + es(d.ma_so_thue) + es(t.cap(d.ngay_cap, d.noi_cap)));
    if (d.dia_chi) dong.push(t.tru + ': ' + es(d.dia_chi));
    if (d.dai_dien) dong.push(t.dd + ': ' + es(d.dai_dien));
    var lh = [];
    if (d.dien_thoai) lh.push(t.dt + ': <a href="tel:' + es(String(d.dien_thoai).replace(/[^\d+]/g, '')) + '">' + es(d.dien_thoai) + '</a>');
    if (d.email_du_lieu) lh.push('Email: <a href="mailto:' + es(d.email_du_lieu) + '">' + es(d.email_du_lieu) + '</a>');
    if (lh.length) dong.push(lh.join(' · '));
    el.innerHTML = '<div class="dn">' + dong.join('<br>') + '</div>' +
      '<nav><a href="/chinh-sach/#bao-mat">' + t.bm + '</a><a href="/chinh-sach/#thanh-toan">' + t.tt + '</a>' + (document.querySelector('script[src*="do-luong"]') ? '<button type="button" data-mfck>' + t.ck + '</button>' : '') + '</nav>' +
      (/^https:\/\//.test(d.xac_nhan_tmdt || '') ? '<a class="xn" target="_blank" rel="noopener" href="' + es(d.xac_nhan_tmdt) + '">' + t.xn + '</a>' : '');
  }
  function gan() {
    if (el) return;
    var st = document.createElement('style');
    st.textContent = '.mfpl{padding:20px 16px calc(24px + env(safe-area-inset-bottom));background:#0A0101;border-top:1px solid rgba(233,230,215,.1);color:rgba(233,230,215,.55);font:12px/19px "Mono VI",ui-monospace,Menlo,Consolas,monospace;text-align:left}' +
      '.mfpl .dn b{color:rgba(233,230,215,.8);font-weight:600}.mfpl a{color:inherit}' +
      '.mfpl nav{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:12px}.mfpl nav a,.mfpl nav button{display:inline-flex;align-items:center;min-height:32px;color:#D4A95E;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;font:inherit;cursor:pointer}' +
      '.mfpl .xn{display:inline-block;margin-top:10px;padding:6px 10px;border:1px solid rgba(212,169,94,.45);border-radius:8px;text-decoration:none;color:rgba(233,230,215,.8)}' +
      'html.pc .mfpl{padding-left:max(40px,calc(50vw - 620px));padding-right:max(40px,calc(50vw - 620px))}';
    document.head.appendChild(st);
    el = document.createElement('footer'); el.className = 'mfpl'; el.setAttribute('aria-label', 'Thông tin doanh nghiệp');
    document.body.appendChild(el);
    ve();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-mfck]')) { if (window.mfCookie) window.mfCookie(); return; }
    if (e.target.closest && e.target.closest('[data-lang],[data-l]')) setTimeout(ve, 0);
  });
  function batDau(c) { DN = (c && c.doanh_nghiep) || {}; if (document.body) gan(); else document.addEventListener('DOMContentLoaded', gan); }
  if (window.MF && MF.ready) MF.ready(function () { batDau(MF.CFG); });
  else fetch('/cau-hinh/mirafilm.json').then(function (r) { return r.json(); }).then(batDau).catch(function () { batDau({}); });
})();
