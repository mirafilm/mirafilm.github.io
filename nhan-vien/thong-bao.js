// 15/12 Bảng thông báo (Hào): admin / quản lý đăng ở /booth › Thông báo NV mỗi khi đổi quy trình, tính năng.
// App NV: chuông đầu app (số chưa đọc), thẻ "Thông báo mới" đầu tab Ca, tab Thông báo (mở từ chuông / Thêm). Đọc xong bấm "Đã đọc".
// Máy chủ: btNV 'tbDS' → {ds:[{id, luc, tieu, nd, cn, boi, doc}], moi} · 'tbDoc' {id}
(function () {
  var LOI = '';   // lần tải gần nhất hỏng vì sao
  var A = null, DS = [], MO = {}, SO_CU = 0, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function noiDung(t) {   // giữ xuống dòng, đường dẫn bấm được
    return e(t).replace(/(https?:\/\/[^\s<]+|\bmirafilm\.vn\/[^\s<]*)/g, function (u) { var h = /^http/.test(u) ? u : 'https://' + u; return '<a href="' + h.replace(/[.,)]+$/, '') + '" target="_blank" rel="noopener">' + u + '</a>'; });
  }
  function ngay(l) { var p = String(l || ''); var d = new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1, +p.slice(8, 10))); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getUTCDay()] + ' ' + p.slice(8, 10) + '/' + p.slice(5, 7) + ' ' + p.slice(11, 16); }
  var chiXem = function () { return !!(A && A.NV && (A.NV.chiXem || A.NV.admin)); };
  function mot(x, dai) {
    var mo = dai || MO[x.id], dong = String(x.nd).split('\n').length > 4 || String(x.nd).length > 220;
    return '<div class="tb-m' + (x.doc ? ' doc' : '') + '" data-id="' + x.id + '">' +
      '<div class="tb-t">' + (x.doc ? '' : '<i class="tb-cham"></i>') + e(x.tieu) + '</div>' +
      '<div class="tb-p">' + e(x.boi) + ' | ' + ngay(x.luc) + ' | ' + (x.cn || 'Mọi chi nhánh') + '</div>' +
      '<div class="tb-nd' + (dong && !mo ? ' gon' : '') + '">' + noiDung(x.nd) + '</div>' +
      '<div class="tb-cuoi">' + (dong && !dai ? '<button type="button" class="tb-xem" data-mo="' + x.id + '">' + (mo ? 'Thu gọn' : 'Xem hết') + '</button>' : '<span></span>') +
      (x.doc ? '<span class="cai">Đã đọc ' + e(ngay(x.doc).slice(3)) + '</span>' : chiXem() ? '<span class="cai">Chưa đọc</span>' : '<button type="button" class="kn" data-doc="' + x.id + '">Đã đọc</button>') + '</div></div>';
  }
  function ve() {
    var moi = DS.filter(function (x) { return !x.doc; });
    var dem = $('tbDem'); if (dem) { dem.textContent = moi.length; dem.classList.toggle('an', !moi.length || chiXem()); }
    var ch = $('nChuong'); if (ch) ch.classList.toggle('an', !A);
    // 18/12: có thông báo chưa đọc mới (nhiều hơn lần vẽ trước) → chuông lắc 1 lần, số đỏ bật ra
    if (ch && A && !chiXem() && moi.length > SO_CU && window.MF_DONG) window.MF_DONG.chay(ch);
    SO_CU = moi.length;
    // thẻ đầu tab Ca: chỉ thông báo chưa đọc
    var k = $('theTBMoi');
    if (k) {
      k.classList.toggle('an', !moi.length || chiXem());
      k.innerHTML = moi.length ? '<div class="tb-gon"><i class="tb-cham"></i><span>' + (moi.length > 1 ? moi.length + ' thông báo mới' : e(moi[0].tieu)) + '</span><button type="button" class="kn2" data-tat="1">Xem</button></div><div class="hang2"><h2>Thông báo mới</h2><span class="cai">' + moi.length + ' chưa đọc</span></div>' + moi.slice(0, 3).map(function (x) { return mot(x); }).join('') +
        (moi.length > 3 ? '<button type="button" class="tb-xem" data-tat="1">Xem cả ' + moi.length + ' thông báo</button>' : '') : '';
    }
    var t = $('tabTB');
    if (t) t.innerHTML = '<h1 style="margin:4px 0 10px">Thông báo</h1>' + (LOI ? '<div class="the"><p class="bao" style="margin:0 0 8px">Chưa tải được thông báo mới. ' + e(LOI) + '</p><button type="button" class="kn2" data-lai="1">Thử lại</button></div>' : '') + (DS.length
      ? '<div class="the tb-ds">' + DS.map(function (x) { return mot(x); }).join('') + '</div><p class="cai">App giữ thông báo 90 ngày gần nhất.</p>'
      : LOI ? '' : '<div class="the"><p class="cai" style="margin:0">Chưa có thông báo nào.</p></div>');
    var th = $('tbThem'); if (th) th.textContent = DS.length ? (moi.length && !chiXem() ? moi.length + ' chưa đọc' : DS.length + ' thông báo') : LOI ? 'chưa tải được' : 'chưa có';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-doc],[data-mo],[data-tat],[data-lai]'); if (!b || !A) return;
    if (b.hasAttribute('data-lai')) { b.disabled = true; tai(); return; }
    if (b.hasAttribute('data-mo')) { var i = b.getAttribute('data-mo'); MO[i] = !MO[i]; ve(); return; }
    if (b.hasAttribute('data-tat')) { if (window.MoTB) window.MoTB(); return; }
    var id = +b.getAttribute('data-doc'); b.disabled = true;
    A.nv('tbDoc', { id: id }).then(function () {
      DS.forEach(function (x) { if (x.id === id) x.doc = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 19); });
      ve(); tai();
    }, function (er) { b.disabled = false; if (A.bao) A.bao(er.message); });
  });
  function tai() {
    if (!A) return;
    A.nho('tbDS', {}).then(function (d) { DS = (d && d.ds) || []; LOI = ''; ve(); }, function (er) { LOI = er.message || 'Thử lại sau ít phút.'; ve(); });
  }
  window.ThongBao = { gan: function (a) { A = a; var c = A.nhoDoc && A.nhoDoc('tbDS', {}); if (c && c.ds) DS = c.ds; ve(); tai(); }, tai: tai, ve: ve };
})();
