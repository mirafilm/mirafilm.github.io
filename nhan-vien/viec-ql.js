// Tab Quản lý › Việc quản lý (09/12, bản thử): thay "Bảng điều hành" của sheet Tổng hợp tuần.
// Việc nào app đã có dữ liệu thì tự đánh dấu (nhãn "tự"): ca đã chốt, việc trong ca, điều chỉnh công, giải trình lệch,
// lịch tuần sau đủ người. Quản lý chỉ tick phần máy không biết: hoá đơn, chi tiền mặt, ảnh khách, kiểm kho, đặt hàng.
// Máy chủ: btNV 'viecQL' (đọc) · 'vqlTick' {loai, id, xong} · 'vqlLyDo' {id, nd}. Chỉ chi nhánh quản lý phụ trách.
(function () {
  var A = null, D = null, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  // ảnh món: ảnh thật (quản lý chụp 1 lần, dùng chung 3 CN) hoặc hình vẽ theo loại khi chưa có ảnh
  var HV = { chai: '<path d="M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z"/><path d="M8 13h8"/>', hop: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    cuon: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>', xap: '<rect x="5" y="7" width="14" height="10" rx="1"/><path d="M7 5h10M7 19h10"/>',
    thu: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M3 7l9 6 9-6"/>', cai: '<path d="M5 16a7 7 0 0 1 14 0"/><path d="M7 11L5 5l5 3M17 11l2-6-5 3"/>',
    mu: '<path d="M4 17h16M7 17c0-5 2-9 5-9s5 4 5 9"/>', hoa: '<circle cx="12" cy="9" r="2"/><path d="M12 5a2 2 0 1 1 0 0M8 9a4 4 0 0 0 8 0M12 11v9M12 16l-3-2"/>' };
  function anh(m) { return m.anh ? '<img class="vq-anh" src="' + e(m.anh) + '" alt="" loading="lazy">' : '<span class="vq-anh vq-hv"><svg viewBox="0 0 24 24">' + (HV[m.hv] || HV.hop) + '</svg></span>'; }
  function sl(n) { return String(n).replace('.', ','); }   // số lẻ kiểu VN: 0,5
  var TU = '<span class="vq-tu" title="App tự đánh dấu từ dữ liệu">tự</span>';
  // ô trong bảng việc hằng ngày: o = {can, xong, tu, so, ghi}
  function o(x, loai, id, nay) {
    var thieu = nay ? 'vq-cho' : 'vq-thieu';   // hôm nay chưa hết ngày → chưa tô đỏ
    if (!x || !x.can) return '<span class="vq-o vq-khong">–</span>';
    if (x.so != null) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + e(x.so) + '</span>';
    if (x.tu) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + (x.xong ? '✓' : nay ? '·' : '!') + '</span>';
    return '<label class="vq-o"><input type="checkbox" data-key="' + e(x.key) + '"' + (x.xong ? ' checked' : '') + '></label>';
  }
  function ve(d) {
    D = d;
    var ngay = d.ngay || [], conSot = 0, homX = 0, homY = 0;
    ngay.forEach(function (r) { ['chot', 'viecCa', 'hd', 'chi', 'cong'].forEach(function (k) { var x = r[k]; if (!x || !x.can) return; var ok = x.xong; if (r.ngay === d.hom) { homY++; if (ok) homX++; } else if (!ok) conSot++; }); });
    var canGT = (d.lech || []).filter(function (x) { return !x.lyDo; }).length, tre = (d.tuan || []).filter(function (x) { return !x.xong && x.han < d.hom; }).length;
    var h = '<div class="vq-kpi">' + [['Hôm nay', homX + '/' + homY, homX < homY], ['Còn sót', conSot, conSot], ['Cần giải trình', canGT, canGT], ['Việc tuần trễ', tre, tre]].map(function (k) {
      return '<div><b class="' + (k[2] ? 'do' : '') + '">' + k[1] + '</b><span>' + k[0] + '</span></div>'; }).join('') + '</div>';
    h += '<p class="cai" style="margin:0 0 8px">' + (d.luc ? 'Cập nhật ' + e(String(d.luc).slice(11, 16)) + ' · ' : '') + 'Tuần ' + e(d.tuanNhan) + ' · kỳ kiểm kho ' + e(d.kyKho) + ' · chốt tháng ' + e(d.chotThang) + '</p>';
    // 1. việc hằng ngày
    h += '<h2>Việc hằng ngày</h2><div class="the vq-bang"><div class="vq-h"><span></span><span>Chốt ca</span><span>Việc ca</span><span>Hoá đơn</span><span>Chi TM</span><span>Đ.chỉnh công</span></div>' + ngay.map(function (r) {
      var nay = r.ngay === d.hom, sot = !nay && ['chot', 'viecCa', 'hd', 'chi', 'cong'].some(function (k) { return r[k] && r[k].can && !r[k].xong; });
      return '<div class="vq-r' + (sot ? ' sot' : '') + (nay ? ' nay' : '') + '"><span class="vq-ng">' + (nay ? 'Hôm nay' : thu(r.ngay).slice(3)) + '<small>' + e(r.cn) + '</small></span>' +
        o(r.chot, 0, 0, nay) + o(r.viecCa, 0, 0, nay) + o(r.hd) + o(r.chi) + o(r.cong, 0, 0, nay) + '</div>' +
        (r.ghi ? '<p class="vq-ghi' + (nay ? ' nay' : '') + '">' + e(r.ghi) + '</p>' : '');
    }).join('') + '<p class="cai" style="margin:6px 0 0">' + TU + ' Chốt ca, Việc ca app tự điền. Hàng hồng = ngày trước còn sót (7 ngày; Đ.chỉnh công giữ tới chốt tháng).</p></div>';
    // 1b. chi từ két (10/12): quản lý ghi khoản chi trong ca / ngoài ca – danh sách 3 ngày nạp sau (chiKet)
    h += '<h2>Chi từ két<button class="kn2" id="vqChiThem" style="float:right;padding:4px 10px;font-size:12px">+ Khoản chi</button></h2><div class="the" id="vqChi"><p class="cai" style="margin:0">Đang tải…</p></div>';
    // 2. giải trình lệch
    var lech = d.lech || [];
    h += '<h2>Giải trình lệch doanh thu</h2><div class="the">' + (lech.length ? lech.map(function (x, i) {
      return '<div class="vq-lech"><span class="km" style="color:' + (x.lyDo ? 'var(--phu)' : 'var(--cam)') + '">' + tien(x.lech) + '</span><span class="cai" style="line-height:1.25">' + e(x.cn) + '<br>' + thu(x.ngay) + '</span>' +
        (x.lyDo ? '<span class="vq-ly">' + e(x.lyDo) + '</span>' : '<span class="vq-nhap"><input id="vqL' + i + '" placeholder="Lý do lệch" maxlength="150"><button class="kn" data-ly="' + i + '">Lưu</button></span>') + '</div>';
    }).join('') : '<p class="cai">✓ Không có ngày lệch.</p>') + '</div>';
    // 3. việc tuần
    h += '<h2>Việc tuần ' + e(d.tuanNhan) + '</h2><div class="the">' + (d.tuan || []).map(function (x) {
      var tr = !x.xong && x.han < d.hom;
      return '<div class="vq-t' + (x.xong ? ' xong' : '') + '">' + (x.tu ? '<span class="vq-o ' + (x.xong ? 'vq-ok' : 'vq-cho') + '">' + (x.xong ? '✓' : '·') + '</span>' : '<label class="vq-o"><input type="checkbox" data-key="' + e(x.key) + '"' + (x.xong ? ' checked' : '') + '></label>') +
        '<span class="vq-tt"><span>' + e(x.ten) + (x.tu ? ' ' + TU : '') + '</span>' + (x.mo ? '<small>' + e(x.mo) + '</small>' : '') + '</span>' +
        '<span class="cai' + (tr ? ' vq-tre' : '') + '">' + (tr ? 'trễ · ' : '') + thu(x.han) + '</span>' + (x.nut ? '<button class="kn2" data-mo="' + e(x.nut[1]) + '">' + e(x.nut[0]) + '</button>' : '<span></span>') + '</div>';
    }).join('') + '</div>';
    // 4. kho – 09/12: ảnh nhỏ từng món (dải ảnh món cần đặt; màn Kiểm có ảnh cạnh ô đếm)
    h += '<h2>Kho | Phụ kiện | Đặt hàng</h2><div class="the">' + (d.kho || []).map(function (x) {
      var hon = x.han < d.hom && !x.kiemKy, can = (x.mon || []).filter(function (m) { return m.dat > 0; });
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b> ' + e(x.ten) + '</span><span class="cai' + (hon ? ' vq-tre' : '') + '">' + (x.kiemKy ? '✓ kiểm ' + e(x.kiem) : 'hạn ' + thu(x.han)) + '</span>' +
        '<span class="cai">' + (x.dat ? '✓ ' + e(x.dat) : can.length ? '<span style="color:var(--cam)">cần đặt ' + can.length + ' món</span>' : 'không cần đặt') + '</span>' +
        (x.kiemKy ? (can.length && !x.dat ? '<button class="kn2" data-dat="' + e(x.dKey) + '">Đã đặt</button>' : '<span></span>') : '<button class="kn" data-kiem="' + e(x.key) + '">Kiểm</button>') + '</div>' +
        (can.length && !x.dat ? '<div class="vq-dai">' + can.slice(0, 6).map(function (m) { return '<span class="vq-mon">' + anh(m) + '<b>' + sl(m.dat) + '</b></span>'; }).join('') + (can.length > 6 ? '<span class="vq-them">+' + (can.length - 6) + '</span>' : '') + '<span class="vq-dai-ten">' + can.map(function (m) { return e(m.ten); }).join(', ') + '</span></div>' : '');
    }).join('') + '<p class="cai" style="margin:6px 0 0">Ảnh nhỏ = món cần đặt, số vàng = số lượng. Bấm Kiểm → đếm từng món cạnh ảnh, app ghi số vào tab Tồn kho / Phụ kiện.</p></div>';
    // 5. lịch tuần sau
    h += '<h2>Lịch ca tuần ' + e(d.tuanSau) + '</h2><div class="the">' + (d.lichSau || []).map(function (x) {
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b></span><span class="cai" style="grid-column:span 2;' + (x.thieu ? 'color:var(--cam)' : '') + '">' + (x.thieu ? x.thieu + ' ca chưa đủ người' + (x.ds ? ' · ' + e(x.ds) : '') : '✓ đủ người') + '</span><button class="kn2" data-mo="lich">Bảng ca</button></div>';
    }).join('') + '<p class="cai" style="margin:6px 0 0">Hạn công bố lịch: ' + e(d.hanLich) + '.</p></div>';
    $('vqlNoi').innerHTML = '<div class="bao" id="vqBao"></div>' + h;
    $('vqlDem').textContent = (homY - homX) + conSot + canGT + tre || '';
    [].forEach.call(document.querySelectorAll('#vqlNoi input[data-key]'), function (c) { c.onchange = function () { c.disabled = true;
      A.nv('vqlTick', { key: c.getAttribute('data-key'), xong: c.checked }).then(mo, function (er) { $('vqBao').textContent = er.message; c.checked = !c.checked; c.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-dat]'), function (b) { b.onclick = function () { b.disabled = true;
      A.nv('vqlTick', { key: b.getAttribute('data-dat'), xong: true }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-ly]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-ly'), v = ($('vqL' + i) || {}).value || ''; if (v.trim().length < 3) { $('vqBao').textContent = 'Ghi lý do lệch trước khi lưu.'; return; } b.disabled = true;
      A.nv('vqlLyDo', { key: D.lech[i].key, nd: v.trim() }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    $('vqChiThem').onclick = function () { window.ChiKet.mo({ goi: function (l, a) { return A.nv(l, a); }, xong: function () { A.bao('Đã lưu khoản chi.', true); veChi(); } }); };
    veChi();
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-kiem]'), function (b) { b.onclick = function () { moKiem(b.getAttribute('data-kiem')); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-mo]'), function (b) { b.onclick = function () { var m = b.getAttribute('data-mo');
      if (m === 'lich') window.chonTabNV('tabLich'); else $('vqBao').textContent = m === 'kho' ? 'Bản thử: màn kiểm kho làm ở bước 2.' : ''; }; });
  }
  // danh sách chi từ két 3 ngày (mọi khoản: nhân viên ghi trong chốt ca + quản lý / admin), xoá được
  function veChi() {
    A.nv('chiKet', {}).then(function (k) {
      var ds = k.ds || [], el = $('vqChi'); if (!el) return;
      el.innerHTML = (ds.length ? ds.slice(0, 8).map(function (x) {
        return '<div class="vq-chi"><span><b>' + e(thu(x.ngay)) + '</b> ' + e(x.cn) + '<small>' + e(window.ChiKet.nhanCa(x.ca)) + '</small></span><span>' + e(x.khoan) + (x.nd ? '<small>' + e(x.nd) + '</small>' : '<small>' + e(x.nguoi) + '</small>') + '</span><span class="vq-chi-so">' + tien(-x.so) + (x.anh ? '' : '<small class="vq-thieu-anh">chưa ảnh</small>') + '</span><button class="kn2" data-xchi="' + x.id + '|' + x.cn + '">xoá</button></div>';
      }).join('') + (ds.length > 8 ? '<p class="cai" style="margin:6px 0 0">+' + (ds.length - 8) + ' khoản nữa – xem ở /booth › Hoá đơn chi.</p>' : '') : '<p class="cai" style="margin:0">3 ngày qua chưa có khoản chi nào.</p>') +
        '<p class="cai" style="margin:6px 0 0">Chi lúc tiệm đang mở: chọn "Trong ca". Lấy tiền két sau khi ca trước bàn giao (vd sau giờ đóng): chọn "Ngoài ca" – ca sau nhận két ít hơn mà không bị báo lệch.</p>';
      [].forEach.call(el.querySelectorAll('[data-xchi]'), function (b) { b.onclick = function () { window.hai(b, 'Xoá?', function () { var p = b.getAttribute('data-xchi').split('|'); b.disabled = true;
        A.nv('chiKetXoa', { id: +p[0], cn: p[1] }).then(veChi, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }); }; });
    }, function (er) { var el = $('vqChi'); if (el) el.innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
  }
  // màn Kiểm: bảng trượt từ dưới, mỗi món 1 dòng – ảnh 40px | tên + tối thiểu | − số +
  function moKiem(id) {
    var k = (D.kho || []).filter(function (x) { return x.key === id; })[0]; if (!k) return;
    var o = $('vqO'); if (!o) { o = document.createElement('div'); o.id = 'vqO'; o.className = 'oca'; o.innerHTML = '<div class="oca-nen"></div><div class="oca-the"></div>'; document.body.appendChild(o); o.firstChild.onclick = function () { o.remove(); }; }
    var so = {}, nhom = '';
    var h = '<div class="oca-dau"><div><b>Kiểm ' + e(k.ten.toLowerCase()) + ' ' + e(k.cn) + '</b><p class="cai" style="margin:2px 0 0">Đếm món nào sửa số món đó. Món chưa có ảnh: chạm ô ảnh để chụp.</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      (k.mon || []).map(function (m, i) { so[i] = Number(m.ton) || 0; var dn = m.nhom !== nhom ? '<p class="vq-nhom">' + e(nhom = m.nhom) + '</p>' : '';
        return dn + '<div class="vq-dem-r"><button class="vq-chup" data-chup="' + i + '" aria-label="Ảnh ' + e(m.ten) + '">' + anh(m) + '</button><span class="vq-tt"><span>' + e(m.ten) + '</span><small>' + e(k.nhanMin || 'tối thiểu') + ' ' + e(sl(m.min)) + ' ' + e(m.dvt) + '</small></span>' +
          '<span class="vq-sl"><button data-tr="' + i + '">−</button><b id="vqS' + i + '" class="' + (typeof m.min === 'number' && m.ton < m.min ? 'thieu' : '') + '">' + sl(m.ton) + '</b><button data-co="' + i + '">+</button></span></div>'; }).join('') +
      '<button class="chinh" id="vqXongKiem">Xong kiểm</button>';
    o.lastChild.innerHTML = h; $('vqDong').onclick = function () { o.remove(); };
    function dat(i, v) { var m = k.mon[i]; so[i] = Math.max(0, v); var b = $('vqS' + i); b.textContent = sl(so[i]); b.className = typeof m.min === 'number' && so[i] < m.min ? 'thieu' : ''; }
    [].forEach.call(o.querySelectorAll('[data-tr]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-tr'); dat(i, so[i] - 1); }; });
    [].forEach.call(o.querySelectorAll('[data-co]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-co'); dat(i, so[i] + 1); }; });
    [].forEach.call(o.querySelectorAll('[data-chup]'), function (b) { b.onclick = function () { $('vqBao').textContent = 'Ảnh lấy từ cột Hình ảnh tab Phụ kiện (sheet Tổng hợp tuần). Món chưa có ảnh: dán ảnh vào ô đó, app tự cập nhật trong ngày.'; }; });
    $('vqXongKiem').onclick = function () { this.disabled = true; A.nv('vqlKiem', { loai: k.loai, cn: k.cn, so: (function () { var g = {}; (k.mon || []).forEach(function (m, i) { g[m.dong] = so[i]; }); return g; })() }).then(function () { o.remove(); mo(); }, function (er) { $('vqBao').textContent = er.message; }); };
  }
  window.vqMoKiem = moKiem;
  function mo() {
    if (!A || !A.NV || !A.NV.ql) return;
    if (!$('vqlNoi').innerHTML) $('vqlNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    A.nho('viecQL', {}, function (d) { ve(d); }).catch(function (er) { if (!D) $('vqlNoi').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.ViecQL = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
