// 27/12 (Hào): tra 1 số khách hàng thân thiết: mấy lượt, còn quà gì, hôm nay tích mấy lượt. Dùng chung cho app NV (Ưu đãi › Thân thiết) và /booth (Khách thân thiết).
// Máy chủ: lệnh kqTra { sdt } (btNV / btQL). Chỉ đọc. Quà áp ở màn Payment của booth hoặc ô số điện thoại khách ở app quầy CN2.
(function () {
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function ngay(s) { s = String(s || ''); return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function so(s) { var d = String(s || '').replace(/\D/g, ''); return /^84\d{9}$/.test(d) ? '0' + d.slice(2) : d; }
  var LOAI = { pb: 'Photobooth', sb: 'Self-booth' }, NGUON = { may: 'máy chụp', album: 'album', quay: 'quầy CN2' };
  function tenQua(q) { return (q.ten || (q.ma === 'giam' ? 'Giảm ' + tien(q.tien) : 'Quà mốc ' + q.moc)) + (q.mk && !/móc khoá/i.test(q.ten || '') ? ' + 1 móc khoá' : ''); }
  function html(d) {
    if (!d.co) return '<p class="tkqBao">Số này chưa tham gia. Khách nhập số ở màn Payment, hoặc quét QR album để tích lượt.</p>';
    var con = d.qua.filter(function (q) { return q.tt === 'con'; }), cu = d.qua.filter(function (q) { return q.tt !== 'con'; }), h = '';
    h += '<div class="tkqDau"><b>' + e(d.ten || 'Khách chưa để tên') + '</b><span>••• ' + e(d.sdt3) + '</span></div>';
    h += '<div class="tkqLuot">' + ['pb', 'sb'].map(function (l) {
      var x = d[l], k = x.ke, t = k && k.ten && (k.ten.vi || k.ten);
      return '<div><span>' + LOAI[l] + '</span><b>' + x.n + ' lượt</b>' + (k ? '<small>còn ' + k.con + ' lượt tới quà' + (t ? ': ' + e(t) : '') + '</small>' : '') + '</div>';
    }).join('') + '</div>';
    h += '<h3 class="tkqH">Quà dùng được</h3>';
    h += con.length ? con.map(function (q) { return '<div class="tkqQua"><b>' + e(tenQua(q)) + '</b><span>' + LOAI[q.loai] + ', hạn ' + ngay(q.het) + '</span></div>'; }).join('') +
      '<p class="tkqNho">Khách nhập số này ở màn Payment rồi bấm Dùng quà' + (con.some(function (q) { return q.loai === 'sb'; }) ? ' (self-booth: ô số điện thoại khách ở app quầy)' : '') + '. Chưa muốn dùng thì bấm Để lần sau, lượt khác nhập lại số là có.</p>' +
      (con.some(function (q) { return q.ma === 'in_them'; }) ? '<p class="tkqNho">Quà in thêm chỉ trừ tiền khi khách chọn in thêm tấm. Chưa chọn thì bấm Quay lại, thêm tấm rồi nhập lại số.</p>' : '')
      : '<p class="tkqNho">Chưa có quà nào dùng được.</p>';
    if (d.homNay >= d.toiDa) h += '<p class="tkqBao">Hôm nay số này đã tích đủ ' + d.toiDa + ' lượt, lượt chụp tiếp theo hôm nay không tích thêm.' + (con.length ? ' Quà vẫn dùng được.' : '') + '</p>';
    else h += '<p class="tkqNho">Hôm nay đã tích ' + d.homNay + '/' + d.toiDa + ' lượt.</p>';
    if (cu.length) h += '<details class="tkqCu"><summary>Quà đã dùng, hết hạn (' + cu.length + ')</summary>' + cu.map(function (q) {
      return '<div><span>' + e(tenQua(q)) + '</span><span>' + (q.tt === 'dung' ? 'Dùng ' + ngay(q.dung) + (q.cn ? ', ' + e(q.cn) : '') : 'Hết hạn ' + ngay(q.het)) + '</span></div>'; }).join('') + '</details>';
    if (d.luot && d.luot.length) h += '<details class="tkqCu"><summary>Các lượt gần nhất' + (d.loc ? ' ở ' + e(d.loc.join(', ')) : '') + ' (' + d.luot.length + ')</summary>' + d.luot.map(function (x) {
      return '<div><span>' + e(String(x.luc).slice(11, 16)) + ' ' + ngay(x.luc) + '</span><span>' + e(x.cn) + (x.phong ? ', ' + e(x.phong) : '') + ', tích ở ' + (NGUON[x.nguon] || e(x.nguon)) + '</span></div>'; }).join('') + '</details>';
    return h;
  }
  var LUOT = 0;
  // gan(ô chứa, hàm gọi máy chủ (sdt) → Promise): vẽ ô nhập + kết quả. Gõ đủ 10 số là tra, không cần bấm nút
  function gan(o, goi) {
    o.innerHTML = '<label class="tkqO"><span>Số điện thoại khách</span><input type="tel" inputmode="numeric" maxlength="16" autocomplete="off" placeholder="Nhập đủ 10 số"></label><div class="tkqKq" aria-live="polite"></div>';
    var i = o.querySelector('input'), k = o.querySelector('.tkqKq'), cu = '';
    i.oninput = function () {
      var s = so(i.value); if (s === cu) return; cu = s; var lan = ++LUOT; k.innerHTML = '';
      if (s.length < 10) return;
      if (!/^0\d{9}$/.test(s)) { k.innerHTML = '<p class="tkqBao">Số điện thoại cần 10 chữ số, bắt đầu bằng 0.</p>'; return; }
      k.innerHTML = '<p class="tkqNho">Đang tra…</p>';
      goi(s).then(function (d) { if (lan === LUOT) k.innerHTML = html(d); }, function (er) { if (lan === LUOT) { cu = ''; k.innerHTML = '<p class="tkqBao">' + e(er.message) + '</p>'; } });
    };
    return i;
  }
  var st = document.createElement('style');
  st.textContent = '.tkqO{display:block;margin:0}.tkqO span{display:block;font-size:13px;color:var(--phu);margin-bottom:6px}.tkqO input{width:100%;max-width:320px;min-height:44px;font-size:18px;font-variant-numeric:tabular-nums}' +
    '.tkqKq{max-width:560px}.tkqDau{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin:16px 0 10px;font-size:17px}.tkqDau b{font-weight:600;overflow-wrap:anywhere}.tkqDau span{color:var(--phu);white-space:nowrap;font-size:14px}' +
    '.tkqLuot{display:grid;grid-template-columns:1fr 1fr;gap:16px}.tkqLuot span,.tkqLuot small{display:block;font-size:13px;line-height:1.4;color:var(--phu)}.tkqLuot b{display:block;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;margin:2px 0}' +
    '.tkqH{font:600 15px/1.3 inherit;font-size:15px;margin:18px 0 4px}.tkqQua{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;padding:10px 0;border-top:1px solid var(--vien)}.tkqQua b{font-weight:600}.tkqQua span{color:var(--phu);font-size:14px}' +
    '.tkqNho{font-size:14px;line-height:1.5;color:var(--phu);margin:8px 0 0}.tkqBao{font-size:14px;line-height:1.5;color:var(--cam,#F08A7E);margin:10px 0 0}.tkqCu{margin-top:12px;font-size:14px}.tkqCu summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--phu)}.tkqCu summary::before{content:"▸";margin-right:8px}.tkqCu[open] summary::before{content:"▾"}' +
    '.tkqCu div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;padding:8px 0;border-top:1px solid var(--vien);font-variant-numeric:tabular-nums}.tkqCu div span+span{color:var(--phu)}';
  document.head.appendChild(st);
  window.MF_TRA_KQ = { gan: gan, quen: function () { LUOT++; } };   // quen: đăng xuất → bỏ kết quả đang tải
})();
