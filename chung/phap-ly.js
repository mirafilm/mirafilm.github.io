/* Chân trang gộp (09/12/2026) – thay foot2 của trang chủ + chân trang pháp lý: logo, thông tin doanh nghiệp (Luật TMĐT 2025, NĐ 248/2026 Điều 4),
   cột liên hệ (Hotline · email · Instagram|TikTok) cân với cột chính sách 3 hàng; hàng cuối = logo Đã thông báo BCT (khi có) + ©, 1 hàng chính sách (Bảo mật · Thanh toán & hoàn tiền · Cookie).
   Gắn ở mọi trang khách: /, /phong/, /dat-lich/, /lay-so/, /a/, /chinh-sach/. Dữ liệu: cau-hinh/mirafilm.json › doanh_nghiep (ô trống = không hiện) + thuong_hieu.
   Đặt SAU #app (không bị trang vẽ lại xoá). "Cookie" dẫn tới mục Cookie của /chinh-sach/ (18/12 bỏ thanh hỏi cookie). */
(function () {
  function lang() { try { if (window.MF && MF.L) return MF.L; var v = localStorage.getItem('mf_lang'); if (v === 'vi' || v === 'en') return v; } catch (e) {} return /^vi/i.test(navigator.language || 'vi') ? 'vi' : 'en'; }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var T = {
    vi: { mst: 'MST', cap: function (n, o) { return [n ? 'cấp ' + n : '', o ? 'tại ' + o : '']; }, dd: 'Đại diện', ts: 'Trụ sở', mstc: 'MST:', dt: 'Hotline', bm: 'Chính sách bảo mật', bmg: 'Bảo mật', tt: 'Thanh toán & hoàn tiền', ttg: 'Hoàn tiền', dk: 'Điều khoản dịch vụ', dkg: 'Điều khoản', ck: 'Cookie', gn: 'Chính sách giao nhận', gng: 'Giao nhận', bh: 'Chính sách bảo hành', bhg: 'Bảo hành', xn: 'Đã thông báo Bộ Công Thương' },
    en: { mst: 'Tax ID', cap: function (n, o) { return [n ? 'issued ' + n : '', o ? 'by ' + o : '']; }, dd: 'Representative', ts: 'Head office', mstc: 'Tax ID:', dt: 'Hotline', bm: 'Privacy policy', bmg: 'Privacy', tt: 'Payment & refunds', ttg: 'Refunds', dk: 'Terms of service', dkg: 'Terms', ck: 'Cookies', gn: 'Delivery policy', gng: 'Delivery', bh: 'Warranty policy', bhg: 'Warranty', xn: 'Notified to the Ministry of Industry and Trade' }
  };
  var C = null, el = null;
  function ve() {
    if (!C || !el) return;
    var t = T[lang()] || T.vi, d = C.doanh_nghiep || {}, th = C.thuong_hieu || {}, mxh = th.mang_xa_hoi || {}, phu = [];
    // xuống dòng gọn: mỗi cụm (MST | ngày cấp | nơi cấp | từng phần địa chỉ) không bị cắt giữa chừng
    function k(x) { return '<span class="k">' + x + '</span>'; }
    if (d.dia_chi) phu.push(t.ts + ': ' + String(d.dia_chi).split(/,\s*/).map(function (x, i, a) { return k(es(x) + (i < a.length - 1 ? ',' : '')); }).join(' '));
    if (d.dai_dien) phu.push(t.dd + ': ' + es(d.dai_dien));
    var mail = d.email_du_lieu || th.email || 'contact@mirafilm.vn', lh = [];
    if (mxh.zalo) lh.push('<a target="_blank" rel="noopener" href="' + es(mxh.zalo) + '">Zalo</a>');   // 10/12: Hào điền link Zalo trong mirafilm.json thì hiện
    if (mxh.instagram) lh.push('<a target="_blank" rel="noopener" href="' + es(mxh.instagram) + '">Instagram</a>');
    if (mxh.tiktok) lh.push('<a target="_blank" rel="noopener" href="' + es(mxh.tiktok) + '">TikTok</a>');
    // có nút Cookie: điện thoại ghi gọn "Bảo mật | Cookie" trên 1 dòng (Hào 09/12), màn rộng ghi đủ "Chính sách bảo mật | Cookie"
    var coCk = false;   // 18/12: bỏ Clarity + thanh hỏi cookie → "Cookie" luôn là link tới mục Cookie trong trang chính sách
    // trang không có thanh cookie (album): "Cookie" mở mục Cookie trong trang chính sách – mọi trang cùng 1 kiểu "Bảo mật | Cookie"
    var bm = '<p class="hang"><a href="/chinh-sach/#bao-mat"><span class="gon">' + t.bmg + '</span><span class="du">' + t.bm + '</span></a><i>|</i>' + (coCk ? '<button type="button" data-mfck>' + t.ck + '</button>' : '<a href="/chinh-sach/#cookie">' + t.ck + '</a>') + '</p>';
    // 12/12: + Điều khoản dịch vụ (Luật TMĐT Điều 11) – điện thoại gọn "Điều khoản | Hoàn tiền", màn rộng ghi đủ
    var dk = '<p class="hang"><a href="/chinh-sach/#dieu-khoan"><span class="gon">' + t.dkg + '</span><span class="du">' + t.dk + '</span></a><i>|</i><a href="/chinh-sach/#thanh-toan"><span class="gon">' + t.ttg + '</span><span class="du">' + t.tt + '</span></a></p>';
    // 19/12: + Giao nhận | Bảo hành (Sở Công Thương duyệt thông báo TMĐT đòi đủ trang giá, thanh toán, giao nhận, bảo hành, đổi trả/hoàn tiền)
    var gb = '<p class="hang"><a href="/chinh-sach/#giao-nhan"><span class="gon">' + t.gng + '</span><span class="du">' + t.gn + '</span></a><i>|</i><a href="/chinh-sach/#bao-hanh"><span class="gon">' + t.bhg + '</span><span class="du">' + t.bh + '</span></a></p>';
    var cs = [bm, dk, gb];
    var logo = window.MF && MF.LOGO ? MF.LOGO.replace('class="mf"', 'class="mf" aria-hidden="true"') : '<img class="mf" src="/chung/logo-mf.svg" alt="" aria-hidden="true">';   // /a/ không nạp mf.js
    el.innerHTML = '<div class="dau">' + logo + '<div><p class="ten"><b>' + es(d.ten || th.ten || 'Mirafilm Photobooth') + '</b>' + (d.ma_so_thue ? '<i>|</i>' + k(t.mstc + ' ' + es(d.ma_so_thue)) : '') + '</p>' + (phu.length ? '<p>' + phu.join('<br>') + '</p>' : '') + '</div></div>' +
      '<div class="lk"><div class="lh">' + (d.dien_thoai ? '<a class="tel" href="tel:' + es(String(d.dien_thoai).replace(/[^\d+]/g, '')) + '">' + t.dt + ' ' + es(d.dien_thoai) + '</a>' : '') + '<a href="mailto:' + es(mail) + '">' + es(mail) + '</a>' + (lh.length ? '<p class="hang">' + lh.join('<i>|</i>') + '</p>' : '') + '</div><div class="cs">' + cs.join('') + '</div></div>' +
      '<div class="cuoi">' + (/^https:\/\/online\.gov\.vn\//.test(d.xac_nhan_tmdt || '') ? '<a class="xn" target="_blank" rel="noopener" title="' + t.xn + '" href="' + es(d.xac_nhan_tmdt) + '"><img src="https://fileserver.online.gov.vn/uploads/Resources/iconxacnhan/DaThongBao.png" alt="' + t.xn + '" height="44"></a>' : '') + '<span class="mfcr">© ' + new Date().getFullYear() + ' Mirafilm</span></div>';
  }
  function gan() {
    if (el) return;
    var st = document.getElementById('mfpl-css') || document.createElement('style');
    st.id = 'mfpl-css';
    st.textContent = '#app:empty{min-height:100vh}' + '.mfpl{padding:20px 16px calc(12px + env(safe-area-inset-bottom));background:#0A0101;border-top:1px solid rgba(233,230,215,.1);color:rgba(233,230,215,.55);font:12px/20px "Mono VI",ui-monospace,Menlo,Consolas,monospace;text-align:left}' +
      '.mfpl .dau{display:flex;gap:14px;align-items:flex-start;margin-bottom:12px}' +
      '.mfpl .dau .mf{height:30px;margin-top:2px;width:auto;flex:0 0 auto;color:#E9E6D7}.mfpl .dau b{color:rgba(233,230,215,.85);font-weight:600}.mfpl .dau p{margin:0}.mfpl .dau>div{font-size:min(12px,calc((100vw - 76px) / 30))}.mfpl .dau>div>p{white-space:nowrap}.mfpl .dau .ten{display:flex;flex-wrap:wrap;align-items:center}.mfpl .dau i{font-style:normal;padding:0 8px;color:rgba(233,230,215,.3)}.mfpl .dau .k{display:inline-block}.mfpl .dau a.tel{display:inline;min-height:0}' +
      '.mfpl .hang{display:flex;align-items:center;margin:0}.mfpl .hang i,.mfpl .dau i{font-style:normal;padding:0 8px;color:rgba(233,230,215,.3)}' +
      '.mfpl .du{display:none}@media (min-width:768px){.mfpl .gon{display:none}.mfpl .du{display:inline}.mfpl .lk{gap:48px}}' +
      '.mfpl .lk{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.mfpl .lh,.mfpl .cs{display:flex;flex-direction:column}.mfpl .lh{align-items:flex-start}.mfpl .cs{align-items:flex-end;text-align:right}' +
      '.mfpl a,.mfpl button{display:inline-flex;align-items:center;min-height:28px;color:rgba(233,230,215,.75);text-decoration:none;background:none;border:0;padding:0;font:inherit;cursor:pointer;transition:color .15s}' +
      '.mfpl a:hover,.mfpl button:hover{color:#E9E6D7}.mfpl .cs a,.mfpl .cs button{color:#D4A95E}.mfpl .cs a:hover,.mfpl .cs button:hover{color:#E8C98A}' +
      '.mfpl a:focus-visible,.mfpl button:focus-visible{outline:1px solid #D4A95E;outline-offset:2px;border-radius:4px}' +
      '.mfpl .cuoi{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(233,230,215,.08)}.mfpl .mfcr{margin-left:auto;color:rgba(233,230,215,.4)}.mfpl .xn{display:flex;min-height:0}.mfpl .xn img{height:40px;width:auto;display:block}' +
      // máy tính: chân trang thẳng mép với nội dung phía trên (cột 480px kiểu điện thoại, cột 600px trang đặt lịch, lưới rộng trang chủ/phòng)
      '@media (min-width:520px){html:not(.pc) .mfpl{padding-left:max(16px,calc(50% - 224px));padding-right:max(16px,calc(50% - 224px))}}' +
      '@media (min-width:1024px){html.pc .mfpl{padding-left:max(16px,calc(50% - 284px));padding-right:max(16px,calc(50% - 284px))}' +
      'html.pc body.trang-chu .mfpl,html.pc body.trang-phong .mfpl{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:64px;align-items:center;padding-top:24px;padding-bottom:24px}' +
      'html.pc body.trang-chu .mfpl{padding-left:max(40px,calc(50% - 620px));padding-right:max(40px,calc(50% - 620px))}' +
      'html.pc body.trang-phong .mfpl{padding-left:max(40px,calc(50% - 600px));padding-right:max(40px,calc(50% - 600px))}' +
      'html.pc body.trang-chu .mfpl .dau,html.pc body.trang-phong .mfpl .dau{border:0;margin:0;padding:0}' +
      'html.pc body.trang-chu .mfpl .dau .k,html.pc body.trang-phong .mfpl .dau .k{display:inline}}';
    if (!st.parentNode) document.head.appendChild(st);
    // 12/12: HTML có sẵn chân trang tĩnh (tools/tinh-phap-ly.py, cho máy quét/tìm kiếm đọc không cần JS) → dùng lại, vẽ lại theo ngôn ngữ
    el = document.querySelector('footer.mfpl');
    if (!el) { el = document.createElement('footer'); el.className = 'mfpl'; }
    document.body.appendChild(el);
    ve();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-mfck]')) { if (window.mfCookie) window.mfCookie(); return; }
    if (e.target.closest && e.target.closest('[data-lang],[data-l]')) setTimeout(ve, 0);
  });
  function batDau(c) { C = c || {}; if (document.body) gan(); else document.addEventListener('DOMContentLoaded', gan); }
  if (window.MF && MF.ready) MF.ready(function () { batDau(MF.CFG); });
  else fetch('/cau-hinh/mirafilm.json').then(function (r) { return r.json(); }).then(batDau).catch(function () { batDau({}); });
})();
