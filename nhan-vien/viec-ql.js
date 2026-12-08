// Tab Quản lý › Việc quản lý (09/12, bản thử): thay "Bảng điều hành" của sheet Tổng hợp tuần.
// Việc nào app đã có dữ liệu thì tự đánh dấu (nhãn "tự"): ca đã chốt, việc trong ca, điều chỉnh công, giải trình lệch,
// lịch tuần sau đủ người. Quản lý chỉ tick phần máy không biết: hoá đơn, chi tiền mặt, ảnh khách, kiểm kho, đặt hàng.
// Máy chủ: btNV 'viecQL' (đọc) · 'vqlTick' {loai, id, xong} · 'vqlLyDo' {id, nd}. Chỉ chi nhánh quản lý phụ trách.
(function () {
  var A = null, D = null, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  var TU = '<span class="vq-tu" title="App tự đánh dấu từ dữ liệu">tự</span>';
  // ô trong bảng việc hằng ngày: o = {can, xong, tu, so, ghi}
  function o(x, loai, id, nay) {
    var thieu = nay ? 'vq-cho' : 'vq-thieu';   // hôm nay chưa hết ngày → chưa tô đỏ
    if (!x || !x.can) return '<span class="vq-o vq-khong">–</span>';
    if (x.so != null) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + e(x.so) + '</span>';
    if (x.tu) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + (x.xong ? '✓' : nay ? '·' : '!') + '</span>';
    return '<label class="vq-o"><input type="checkbox" data-vt="' + loai + '" data-id="' + e(id) + '"' + (x.xong ? ' checked' : '') + '></label>';
  }
  function ve(d) {
    D = d;
    var ngay = d.ngay || [], conSot = 0, homX = 0, homY = 0;
    ngay.forEach(function (r) { ['chot', 'viecCa', 'hd', 'chi', 'cong'].forEach(function (k) { var x = r[k]; if (!x || !x.can) return; var ok = x.xong; if (r.ngay === d.hom) { homY++; if (ok) homX++; } else if (!ok) conSot++; }); });
    var canGT = (d.lech || []).filter(function (x) { return !x.lyDo; }).length, tre = (d.tuan || []).filter(function (x) { return !x.xong && x.han < d.hom; }).length;
    var h = '<div class="vq-kpi">' + [['Hôm nay', homX + '/' + homY, homX < homY], ['Còn sót', conSot, conSot], ['Cần giải trình', canGT, canGT], ['Việc tuần trễ', tre, tre]].map(function (k) {
      return '<div><b class="' + (k[2] ? 'do' : '') + '">' + k[1] + '</b><span>' + k[0] + '</span></div>'; }).join('') + '</div>';
    h += '<p class="cai" style="margin:0 0 8px">Tuần ' + e(d.tuanNhan) + ' · kỳ kiểm kho ' + e(d.kyKho) + ' · chốt tháng ' + e(d.chotThang) + '</p>';
    // 1. việc hằng ngày
    h += '<h2>Việc hằng ngày</h2><div class="the vq-bang"><div class="vq-h"><span></span><span>Chốt ca</span><span>Việc ca</span><span>Hoá đơn</span><span>Chi TM</span><span>Đ.chỉnh công</span></div>' + ngay.map(function (r) {
      var nay = r.ngay === d.hom, sot = !nay && ['chot', 'viecCa', 'hd', 'chi', 'cong'].some(function (k) { return r[k] && r[k].can && !r[k].xong; });
      return '<div class="vq-r' + (sot ? ' sot' : '') + (nay ? ' nay' : '') + '"><span class="vq-ng">' + (nay ? 'Hôm nay' : thu(r.ngay).slice(3)) + '<small>' + e(r.cn) + '</small></span>' +
        o(r.chot, 0, 0, nay) + o(r.viecCa, 0, 0, nay) + o(r.hd, 'hd', r.cn + '|' + r.ngay) + o(r.chi, 'chi', r.cn + '|' + r.ngay) + o(r.cong, 0, 0, nay) + '</div>' +
        (r.ghi ? '<p class="vq-ghi' + (nay ? ' nay' : '') + '">' + e(r.ghi) + '</p>' : '');
    }).join('') + '<p class="cai" style="margin:6px 0 0">' + TU + ' Chốt ca, Việc ca, Đ.chỉnh công app tự điền. Hàng hồng = ngày trước còn sót (7 ngày; Đ.chỉnh công giữ tới chốt tháng).</p></div>';
    // 2. giải trình lệch
    var lech = d.lech || [];
    h += '<h2>Giải trình lệch doanh thu</h2><div class="the">' + (lech.length ? lech.map(function (x) {
      return '<div class="vq-lech"><span class="km" style="color:' + (x.lyDo ? 'var(--phu)' : 'var(--cam)') + '">' + tien(x.lech) + '</span><span class="cai" style="line-height:1.25">' + e(x.cn) + '<br>' + thu(x.ngay) + '</span>' +
        (x.lyDo ? '<span class="vq-ly">' + e(x.lyDo) + '</span>' : '<span class="vq-nhap"><input id="vqL' + x.id + '" placeholder="Lý do lệch" maxlength="150"><button class="kn" data-ly="' + x.id + '">Lưu</button></span>') + '</div>';
    }).join('') : '<p class="cai">✓ Không có ngày lệch.</p>') + '</div>';
    // 3. việc tuần
    h += '<h2>Việc tuần ' + e(d.tuanNhan) + '</h2><div class="the">' + (d.tuan || []).map(function (x) {
      var tr = !x.xong && x.han < d.hom;
      return '<div class="vq-t' + (x.xong ? ' xong' : '') + '">' + (x.tu ? '<span class="vq-o ' + (x.xong ? 'vq-ok' : 'vq-cho') + '">' + (x.xong ? '✓' : '·') + '</span>' : '<label class="vq-o"><input type="checkbox" data-vt="tuan" data-id="' + e(x.id) + '"' + (x.xong ? ' checked' : '') + '></label>') +
        '<span class="vq-tt"><span>' + e(x.ten) + (x.tu ? ' ' + TU : '') + '</span>' + (x.mo ? '<small>' + e(x.mo) + '</small>' : '') + '</span>' +
        '<span class="cai' + (tr ? ' vq-tre' : '') + '">' + (tr ? 'trễ · ' : '') + thu(x.han) + '</span>' + (x.nut ? '<button class="kn2" data-mo="' + e(x.nut[1]) + '">' + e(x.nut[0]) + '</button>' : '<span></span>') + '</div>';
    }).join('') + '</div>';
    // 4. kho
    h += '<h2>Kho · phụ kiện · đặt hàng</h2><div class="the">' + (d.kho || []).map(function (x) {
      var hon = x.han < d.hom && !x.kiemKy;
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b> ' + e(x.loai) + '</span><span class="cai' + (hon ? ' vq-tre' : '') + '">' + (x.kiemKy ? '✓ kiểm ' + e(x.kiem) : 'hạn ' + thu(x.han)) + '</span>' +
        '<span class="cai">' + (x.canDat ? '<span style="color:var(--cam)">cần đặt ' + x.canDat + ' món</span>' : x.dat ? '✓ ' + e(x.dat) : 'không cần đặt') + '</span>' +
        (x.kiemKy ? (x.canDat ? '<button class="kn2" data-vt2="dat" data-id="' + e(x.id) + '">Đã đặt</button>' : '<span></span>') : '<button class="kn" data-mo="kho">Kiểm</button>') + '</div>';
    }).join('') + '<p class="cai" style="margin:6px 0 0">Bấm Kiểm → đếm từng món ngay trên điện thoại, app tự tính món cần đặt (bước 2).</p></div>';
    // 5. lịch tuần sau
    h += '<h2>Lịch ca tuần ' + e(d.tuanSau) + '</h2><div class="the">' + (d.lichSau || []).map(function (x) {
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b></span><span class="cai" style="grid-column:span 2;' + (x.thieu ? 'color:var(--cam)' : '') + '">' + (x.thieu ? x.thieu + ' ca chưa đủ người' + (x.ds ? ' · ' + e(x.ds) : '') : '✓ đủ người') + '</span><button class="kn2" data-mo="lich">Bảng ca</button></div>';
    }).join('') + '<p class="cai" style="margin:6px 0 0">Hạn công bố lịch: ' + e(d.hanLich) + '.</p></div>';
    $('vqlNoi').innerHTML = '<div class="bao" id="vqBao"></div>' + h;
    $('vqlDem').textContent = (homY - homX) + conSot + canGT + tre || '';
    [].forEach.call(document.querySelectorAll('#vqlNoi input[data-vt]'), function (c) { c.onchange = function () { c.disabled = true;
      A.nv('vqlTick', { loai: c.getAttribute('data-vt'), id: c.getAttribute('data-id'), xong: c.checked }).then(mo, function (er) { $('vqBao').textContent = er.message; c.checked = !c.checked; c.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-vt2]'), function (b) { b.onclick = function () { b.disabled = true;
      A.nv('vqlTick', { loai: b.getAttribute('data-vt2'), id: b.getAttribute('data-id'), xong: true }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-ly]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-ly'), v = ($('vqL' + id) || {}).value || ''; if (v.trim().length < 3) { $('vqBao').textContent = 'Ghi lý do lệch trước khi lưu.'; return; } b.disabled = true;
      A.nv('vqlLyDo', { id: id, nd: v.trim() }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-mo]'), function (b) { b.onclick = function () { var m = b.getAttribute('data-mo');
      if (m === 'lich') window.chonTabNV('tabLich'); else $('vqBao').textContent = m === 'kho' ? 'Bản thử: màn kiểm kho làm ở bước 2.' : ''; }; });
  }
  function mo() {
    if (!A || !A.NV || !A.NV.ql) return;
    if (!$('vqlNoi').innerHTML) $('vqlNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    A.nho('viecQL', {}, function (d) { ve(d); }).catch(function (er) { if (!D) $('vqlNoi').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.ViecQL = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
