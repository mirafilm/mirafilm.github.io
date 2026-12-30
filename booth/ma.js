// ================= MÃ ƯU ĐÃI (13/12, Hào yêu cầu thiết kế lại) =================
// 3 phần: Theo dõi (kho theo mệnh giá, cần xem, thống kê chi nhánh / nhân viên / lý do) · Lý do cấp mã (admin sửa, app NV đọc) · Danh sách mã (tra, in, xoá).
// Máy chủ: maTQ (số liệu kỳ), maLyDo (lưu lý do), maNguong (ngưỡng báo hết), ma / taoMa / xoaMa / maPhat (in phiếu = cấp "Phiếu in").
/* global moiNhat, lkKem, kyThem, $, esc, tien, ngay, goi, bao, khoang, thuNgay, CN, TOI, inPhieu */
var MA_PHAN = 'td', MA_KY = 'thang', MA_CN = '', MA_TT = 'Trong kho', MA_Q = '', MA_DS = [], MA_D = null, MA_LY = null;
var MA_GIA = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
var MA_GIU = 3;   // cấp quá 3 ngày mà khách chưa dùng → đưa vào "Cần xem"
function maLaAdmin() { return TOI && TOI.vai === 'admin'; }
function maK(n) { return (n / 1000) + 'k'; }
function maOp(ds, v) { return ds.map(function (x) { return '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>' }).join(''); }
function maNgay(l) { return l ? thuNgay(l.slice(0, 10)) + ' ' + l.slice(11, 16) : ''; }

function veMa() {
  var h = '<h2>Mã ưu đãi</h2><div class="maHang"><div class="chip maPhan">' + [['td', 'Theo dõi'], ['ly', 'Lý do cấp mã'], ['ds', 'Danh sách mã']].map(function (x) {
    return '<button class="' + (x[0] === MA_PHAN ? 'on' : '') + '" onclick="MA_PHAN=\'' + x[0] + '\';veMa()">' + x[1] + '</button>' }).join('') + '</div>' + (MA_PHAN === 'td' ? maLoc() : '') + '</div><div id="maNoi"><p class="nho">Đang tải…</p></div>';
  $('ma').innerHTML = h;
  ({ td: maTheoDoi, ly: maLyDoVe, ds: maDsVe })[MA_PHAN]();
}

// ---------- Theo dõi
function maLoc() {
  return '<div class="chip locTq"><select aria-label="Thời gian" onchange="MA_KY=this.value;veMa()">' + maOp(kyThem([['nay', 'Hôm nay'], ['7', '7 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']], MA_KY), MA_KY) + '</select>' +
    '<select aria-label="Chi nhánh" onchange="MA_CN=this.value;veMa()">' + maOp((CN.length > 1 ? [['', 'Tất cả chi nhánh']] : []).concat(CN.map(function (c) { return [c, c] })), MA_CN) + '</select></div>';
}
function maTheoDoi() {
  var k = khoang(MA_KY);
  moiNhat('ma', goi('maTQ', { tu: k.tu, den: k.den })).then(function (d) { MA_D = d; maTheoDoiVe(); }, function (e) { $('maNoi').innerHTML = ''; bao(e.message); });
}
function maLyTen(x) { var l = (MA_D.lyDo || []).filter(function (y) { return y.id === x.lyId })[0]; return l ? l.ten : (x.ly || '').split(' – ')[0] || 'Không ghi'; }
function maTheoDoiVe() {
  var d = MA_D, k = khoang(MA_KY), cn = MA_CN, la = maLaAdmin();
  var trongKy = function (l) { return l && l.slice(0, 10) >= k.tu && l.slice(0, 10) <= k.den; };
  // 13/12 (Hào): nhân viên có thể bấm nhầm chi nhánh khi lấy mã → mã đã dùng tính theo chi nhánh của máy khách dùng
  d.ds.forEach(function (x) { x.cnTK = (x.tt === 'Đã dùng' && x.mayCn) || x.cn || x.mayCn; });
  var ds = d.ds.filter(function (x) { return !cn || x.cnTK === cn; });
  var cap = ds.filter(function (x) { return x.cap && trongKy(x.cap); }), dung = ds.filter(function (x) { return x.tt === 'Đã dùng' && trongKy(x.dung); });
  var tienGiam = dung.reduce(function (s, x) { return s + (x.giam || x.gia); }, 0);
  var giu = ds.filter(function (x) { return x.cap && x.tt === 'Chưa dùng' && x.ly !== 'Phiếu in' && (Date.parse(d.bay.replace(' ', 'T')) - Date.parse(x.cap.replace(' ', 'T'))) > MA_GIU * 864e5; });
  var lot = dung.filter(function (x) { return !x.cap; }), lech = dung.filter(function (x) { return x.cap && x.mayCn && x.cn && x.mayCn !== x.cn; });

  // 1. Kho theo mệnh giá (kho dùng chung mọi chi nhánh)
  var h = '<div class="the"><div class="maDauThe"><h3>Kho mã theo mệnh giá</h3><span class="nho">Dùng chung 3 chi nhánh</span></div>' +
    '<table class="maKho ph"><tr><th>Mệnh giá</th><th class="r">Còn trong kho</th><th class="r">Đã cấp, chưa dùng</th><th class="r">Dùng 4 tuần qua</th><th>Đủ dùng khoảng</th><th class="r">Báo khi còn</th><th></th></tr>' +
    d.kho.map(function (g) {
      var ngayDu = g.dung28 ? Math.floor(g.con / (g.dung28 / 28)) : -1, it = g.con <= g.nguong;
      var du = ngayDu < 0 ? '<span class="nho">chưa dùng</span>' : '<span class="' + (ngayDu <= 7 ? 'maCam' : '') + '">' + (ngayDu > 90 ? 'hơn 3 tháng' : ngayDu + ' ngày') + '</span>';
      return '<tr><td><b>' + maK(g.gia) + '</b></td><td class="r"><b class="' + (it ? 'maCam' : '') + '">' + g.con + '</b>' + (it ? ' <span class="nhan do">sắp hết</span>' : '') + '</td><td class="r">' + g.cap + '</td><td class="r">' + g.dung28 + '</td><td>' + du + (g.sapHet ? '<div class="nho">' + g.sapHet + ' mã hết hạn trong 30 ngày</div>' : '') + '</td>' +
        '<td class="r">' + (la ? '<input class="maNg" type="number" min="0" max="500" value="' + g.nguong + '" onchange="maNguong(' + g.gia + ',this.value)" aria-label="Báo khi còn">' : g.nguong) + '</td>' +
        '<td><button class="n" onclick="maTaoNhanh(' + g.gia + ')">+ Tạo thêm</button></td></tr>';
    }).join('') + '</table><div class="maKhoDT">' + d.kho.map(function (g) {
      var ngayDu = g.dung28 ? Math.floor(g.con / (g.dung28 / 28)) : -1, it = g.con <= g.nguong;
      return '<div class="maKhoDong"><b class="maKhoGia">' + maK(g.gia) + '</b><div><div><b class="' + (it ? 'maCam' : '') + '">Còn ' + g.con + '</b>' + (it ? ' <span class="nhan do">sắp hết</span>' : '') +
        (ngayDu >= 0 ? ' <span class="nho">| đủ ' + (ngayDu > 90 ? 'hơn 3 tháng' : ngayDu + ' ngày') + '</span>' : '') + '</div>' +
        '<div class="nho"><span class="cum">' + g.cap + ' đã cấp chưa dùng</span> <span class="cum">| ' + g.dung28 + ' dùng trong 4 tuần</span>' + (g.sapHet ? ' <span class="cum">| ' + g.sapHet + ' sắp hết hạn</span>' : '') + '</div>' +
        '<div class="nho">Báo khi còn ' + (la ? '<input class="maNg" type="number" min="0" max="500" value="' + g.nguong + '" onchange="maNguong(' + g.gia + ',this.value)" aria-label="Báo khi còn">' : g.nguong) + '</div></div>' +
        '<button class="n" onclick="maTaoNhanh(' + g.gia + ')" aria-label="Tạo thêm mã ' + maK(g.gia) + '">+ Tạo</button></div>';
    }).join('') + '</div>' +
    '<div class="hang maTao" id="maTao"><label>Mệnh giá<select id="mGia">' + maOp(MA_GIA.map(function (x) { return [x * 1000, x + '.000đ'] }), 50000) + '</select></label>' +
    '<label>Số lượng<input id="mSl" type="number" min="1" max="200" value="20" style="width:90px"></label>' +
    '<label>Hết hạn<input id="mHet" type="date" value="' + (function () { var x = new Date(); x.setFullYear(x.getFullYear() + 1); return ngay(x) })() + '"></label>' +
    '<button class="n chinh" onclick="taoMa()">Tạo mã</button></div><div id="mMoi"></div>' +
    '<p class="nho ghiChu" style="margin:0">Còn trong kho là mã chưa ai lấy. Khi một mệnh giá xuống tới mức “Báo khi còn”, app gửi thông báo cho quản lý. Mã 6 chữ số, dùng 1 lần trên mọi máy chạy app MirafilmBooth.</p></div>';

  // 2. Cần xem
  var can = [];
  // 30/12 (Hào): lý do không khớp phần ghi thêm (Máy lỗi mà ghi "reviewer"…) → sửa ngay, bảng thống kê bên dưới đúng theo
  var saiLy = cap.filter(function (x) { return x.nghi; });
  if (saiLy.length) can.push(['vang', saiLy.length + ' mã có lý do không khớp phần ghi thêm', 'Bấm Đổi để sửa lý do. Lý do nhân viên chọn ban đầu vẫn được giữ lại để tra.', [], saiLy.map(function (x) {
    return '<div class="maSai"><div><b class="maSo">' + esc(x.ma) + '</b> ' + esc(x.ly) + '<div class="nho">' + maK(x.gia) + ' | ' + esc(x.cnTK || '') + ' | ' + esc(x.boi) + ' | ' + maNgay(x.cap) + '</div></div><div class="maSaiNut"><button class="n chinh" data-ma="' + esc(x.ma) + '" onclick="maDoiNhanh(this)">Đổi thành ' + esc(x.nghi.ten) + '</button><button class="n" data-ma="' + esc(x.ma) + '" onclick="maSuaLy(this,{ma:this.dataset.ma,dung:1})">Giữ nguyên</button></div></div>'; }).join('')]);
  if (lot.length) can.push(['do', lot.length + ' mã dùng ở máy mà không ai lấy trên app NV', 'Mã chỉ nên đến tay khách qua app NV hoặc phiếu in. Mã lọt ra ngoài là dấu hiệu lộ danh sách.', lot.map(function (x) { return x.ma + ' (' + maK(x.gia) + ', ' + (x.mayCn || '') + ' ' + maNgay(x.dung) + ')' })]);
  if (giu.length) can.push(['vang', giu.length + ' mã cấp quá ' + MA_GIU + ' ngày mà khách chưa dùng', 'Hỏi lại người lấy: khách chưa quay lại hay lấy nhầm. Lấy nhầm thì trả mã về kho.', giu.map(function (x) { return x.ma + ' (' + maK(x.gia) + ', ' + x.boi + ', ' + x.cn + ', ' + maNgay(x.cap) + ')' })]);
  if (lech.length) can.push(['vang', lech.length + ' mã chọn chi nhánh khác với máy khách dùng', 'Thường là nhân viên bấm nhầm chi nhánh khi lấy mã, hoặc khách sang chi nhánh khác. Thống kê đã tính theo chi nhánh của máy.', lech.map(function (x) { return x.ma + ' (' + x.boi + ' chọn ' + x.cn + ', dùng ở ' + x.mayCn + ')' })]);
  var theoNv = {}; cap.forEach(function (x) { var o = theoNv[x.boi] || (theoNv[x.boi] = { ten: x.boi, cn: {}, n: 0, tien: 0, dung: 0, chua: 0, ly: {} }); o.n++; if (x.cnTK) o.cn[x.cnTK] = 1; o.ly[maLyTen(x)] = (o.ly[maLyTen(x)] || 0) + 1; if (x.tt === 'Đã dùng') { o.dung++; o.tien += x.giam || x.gia; } else if (x.tt === 'Chưa dùng') o.chua++; });
  var nvDs = Object.keys(theoNv).map(function (t) { return theoNv[t] }).sort(function (a, b) { return b.n - a.n });
  var tb = nvDs.length ? cap.length / nvDs.length : 0, nhieu = nvDs.filter(function (o) { return o.n >= 5 && o.n > tb * 2; });
  if (nhieu.length) can.push(['vang', nhieu.map(function (o) { return o.ten }).join(', ') + ' cấp nhiều gấp đôi mức trung bình', 'Trung bình ' + tb.toFixed(1) + ' mã một người trong kỳ. Xem lý do từng mã ở bảng nhân viên bên dưới.', []]);
  var khac = cap.filter(function (x) { return maLyTen(x) === 'Khác' });
  if (cap.length >= 10 && khac.length / cap.length > 0.2) can.push(['vang', Math.round(khac.length / cap.length * 100) + '% mã cấp với lý do “Khác”', 'Lý do “Khác” nhiều thường là danh sách lý do chưa sát thực tế. Xem phần ghi thêm để tách thành lý do mới.', khac.slice(0, 12).map(function (x) { return (x.ly || '').replace(/^Khác – /, '') || '(không ghi)' })]);
  h += '<div class="the"><h3>Cần xem' + (can.length ? ' (' + can.length + ')' : '') + '</h3>' + (can.length ? can.map(function (c, i) {
    return '<details class="maCan"' + (i ? '' : ' open') + '><summary><span class="nhan ' + c[0] + '">' + (c[0] === 'do' ? 'Gấp' : 'Xem') + '</span> ' + esc(c[1]) + '</summary><p class="nho">' + esc(c[2]) + '</p>' + (c[3].length ? '<div class="maMa">' + c[3].slice(0, 30).map(function (t) { return '<div>' + esc(t) + '</div>' }).join('') + (c[3].length > 30 ? '<div>…</div>' : '') + '</div>' : '') + (c[4] || '') + '</details>';
  }).join('') : '<p class="nho" style="margin:0">Không có gì bất thường trong kỳ này.</p>') + '</div>';

  // 3. Thống kê kỳ
  var tl = cap.length ? Math.round(cap.filter(function (x) { return x.tt === 'Đã dùng' }).length / cap.length * 100) : 0;
  h += '<div class="kpi"><div><span>Mã đã cấp</span><b>' + cap.length + '</b><span>' + nvDs.length + ' người cấp</span></div>' +
    '<div><span>Khách đã dùng</span><b>' + (dung.length ? '<a class="lk" href="javascript:void 0" onclick="nganMaNhom(\'dung\')">' + dung.length + '</a>' : 0) + '</b><span>' + (cap.length ? tl + '% mã cấp trong kỳ' : 'chưa cấp mã nào') + '</span></div>' +
    '<div><span>Tiền đã giảm</span><b>' + tien(tienGiam) + '</b><span>theo phiên đã trả tiền</span></div>' +
    '<div><span>Khách chưa dùng</span><b>' + cap.filter(function (x) { return x.tt === 'Chưa dùng' }).length + '</b><span>trong số mã cấp trong kỳ</span></div></div>';
  var theoCn = {}; cap.forEach(function (x) { var o = theoCn[x.cnTK || '?'] || (theoCn[x.cnTK || '?'] = { n: 0, dung: 0, tien: 0, ly: {} }); o.n++; o.ly[maLyTen(x)] = (o.ly[maLyTen(x)] || 0) + 1; if (x.tt === 'Đã dùng') { o.dung++; o.tien += x.giam || x.gia; } });
  var top = function (ly) { var t = Object.keys(ly).sort(function (a, b) { return ly[b] - ly[a] })[0]; return t ? esc(t) + ' <span class="nho">(' + ly[t] + ')</span>' : ''; };
  h += '<div class="hai"><div class="the"><h3>Theo chi nhánh</h3><table><tr><th>Chi nhánh</th><th class="r">Cấp</th><th class="r">Đã dùng</th><th class="r">Tiền giảm</th><th>Lý do nhiều nhất</th></tr>' +
    (Object.keys(theoCn).sort().map(function (c) { var o = theoCn[c]; return '<tr class="lkDong" data-g="' + esc(c) + '" onclick="nganMaNhom(\'cn\',this.dataset.g)"><td><b>' + esc(c) + '</b></td><td class="r">' + o.n + '</td><td class="r">' + o.dung + '</td><td class="r">' + tien(o.tien) + '</td><td>' + top(o.ly) + '</td></tr>' }).join('') || '<tr><td colspan="5" class="nho">Chưa cấp mã nào trong kỳ.</td></tr>') + '</table></div>';
  var theoLy = {}; cap.forEach(function (x) { var t = maLyTen(x); theoLy[t] = (theoLy[t] || 0) + 1; });
  var lyMax = Math.max.apply(null, [1].concat(Object.keys(theoLy).map(function (t) { return theoLy[t] })));
  h += '<div class="the maTheoLy"><h3>Theo lý do</h3>' + (Object.keys(theoLy).sort(function (a, b) { return theoLy[b] - theoLy[a] }).map(function (t) {
    return '<div class="thanh lkDong" role="button" tabindex="0" data-g="' + esc(t) + '" onclick="nganMaNhom(\'ly\',this.dataset.g)"><span>' + esc(t) + '</span><i><em style="width:' + Math.round(theoLy[t] / lyMax * 100) + '%"></em></i><small>' + theoLy[t] + ' mã</small></div>' }).join('') || '<p class="nho">Chưa có.</p>') + '</div></div>';
  h += '<div class="the"><h3>Theo nhân viên</h3><table><tr><th>Nhân viên</th><th class="r">Cấp</th><th class="r">Đã dùng</th><th class="r">Chưa dùng</th><th class="r">Tiền giảm</th><th>Lý do nhiều nhất</th></tr>' +
    (nvDs.map(function (o) { var nn = nhieu.indexOf(o) >= 0; return '<tr class="lkDong" data-g="' + esc(o.ten) + '" onclick="nganMaNhom(\'nv\',this.dataset.g)"><td><b>' + esc(o.ten) + '</b> <span class="nho">' + esc(Object.keys(o.cn).join(', ')) + '</span></td><td class="r"><span class="' + (nn ? 'maCam' : '') + '">' + o.n + '</span></td><td class="r">' + o.dung + '</td><td class="r">' + o.chua + '</td><td class="r">' + tien(o.tien) + '</td><td>' + top(o.ly) + '</td></tr>' }).join('') || '<tr><td colspan="6" class="nho">Chưa cấp mã nào trong kỳ.</td></tr>') + '</table></div>';
  $('maNoi').innerHTML = h;
}
function maGhi(ly) { var i = String(ly).indexOf(' – '); return i < 0 ? '' : ly.slice(i + 3); }
function maSuaLy(b, a) {
  b.disabled = true;
  return goi('maSuaLy', a).then(function (r) { bao(a.dung ? 'Đã giữ lý do cũ' : 'Đã sửa lý do mã ' + r.ma + (r.tich ? '. Lượt này đã tích cho khách thân thiết số cuối ' + r.tich + ', app không tự trừ' : ''), true); if (MA_PHAN === 'td') maTheoDoi(); else if (MA_PHAN === 'ds') maTai(); }, function (e) { b.disabled = false; bao(e.message); });
}
function maDoiNhanh(b) { var x = MA_D.ds.filter(function (y) { return y.ma === b.dataset.ma; })[0]; maSuaLy(b, { ma: x.ma, lyId: x.nghi.id, ghi: maGhi(x.ly) }); }
function maMoSua(b) {   // Danh sách mã › Sửa lý do: ô chọn ngay trong dòng
  var m = MA_DS.filter(function (y) { return y.ma === b.dataset.ma; })[0], o = b.parentNode; b.disabled = true;
  var k = khoang('nay'); goi('maTQ', { tu: k.tu, den: k.den }).then(function (d) {
    var ly = d.lyDo.filter(function (x) { return x.bat; });
    o.innerHTML = '<div class="maSuaO"><select aria-label="Lý do">' + maOp((ly.some(function (x) { return x.id === m.lyId; }) ? [] : [[0, 'Chọn lý do']]).concat(ly.map(function (x) { return [x.id, esc(x.ten)]; })), m.lyId) + '</select><input aria-label="Ghi thêm" placeholder="Ghi thêm" maxlength="90" value="' + esc(maGhi(m.capLy)) + '"><button class="n chinh">Lưu</button><button class="n" onclick="maTai()">Huỷ</button></div>';
    o.querySelector('.chinh').onclick = function () { maSuaLy(this, { ma: m.ma, lyId: +o.querySelector('select').value, ghi: o.querySelector('input').value }); };
  }, function (e) { b.disabled = false; bao(e.message); });
}
function maTaoNhanh(gia) { $('maTao').classList.add('mo'); $('mGia').value = gia; $('mSl').focus(); $('maTao').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
function maNguong(gia, n) { goi('maNguong', { gia: gia, n: +n }).then(function () { bao(''); maTheoDoi(); }, function (e) { bao(e.message) }); }
function taoMa() {
  var a = { gia: +$('mGia').value, sl: +$('mSl').value, het: $('mHet').value };
  if (!confirm('Tạo ' + a.sl + ' mã ' + tien(a.gia) + (a.het ? ', hết hạn ' + a.het.split('-').reverse().join('/') : '') + '?')) return;
  bao(''); $('mMoi').innerHTML = '<p class="nho">Đang tạo…</p>';
  goi('taoMa', a).then(function (r) {
    $('mMoi').innerHTML = '<p>Đã thêm ' + r.ma.length + ' mã ' + tien(r.gia) + ' vào kho. Nhân viên lấy mã trong app NV › Ưu đãi.</p>';
    setTimeout(maTheoDoi, 1500);
  }, function (e) { $('mMoi').innerHTML = ''; bao(e.message) });
}

// ---------- Lý do cấp mã (app NV đọc danh sách này; chỉ admin sửa)
function maLyDoVe() {
  var k = khoang('thang');
  goi('maTQ', { tu: k.tu, den: k.den }).then(function (d) { MA_D = d; MA_LY = d.lyDo.map(function (x) { return Object.assign({}, x) }); maLyDoBang(); }, function (e) { $('maNoi').innerHTML = ''; bao(e.message); });
}
function maLyDoBang() {
  var la = maLaAdmin(), dem = {};
  MA_D.ds.forEach(function (x) { if (x.cap && x.lyId) dem[x.lyId] = (dem[x.lyId] || 0) + 1; });
  var h = '<div class="the"><div class="maDauThe"><h3>Lý do nhân viên chọn khi lấy mã</h3><span class="nho">Số mã: tháng này</span></div>' +
    '<p class="nho" style="margin:-4px 0 10px">Nhân viên chọn 1 lý do trong app NV › Ưu đãi, dòng nhỏ bên dưới tên giúp chọn đúng. Lý do tắt sẽ ẩn khỏi app nhưng vẫn giữ trong thống kê cũ. ' + (la ? '' : 'Chỉ quản trị sửa được danh sách này.') + '</p>' +
    '<table class="maLy ph"><tr><th>Lý do</th><th>Mệnh giá tối đa</th><th>Bắt ghi thêm</th><th>Đang dùng</th><th class="r">Số mã</th>' + (la ? '<th></th>' : '') + '</tr>' +
    MA_LY.map(function (x, i) {
      if (!la) return '<tr class="' + (x.bat ? '' : 'maTat') + '"><td><b>' + esc(x.ten) + '</b>' + (x.mo ? '<div class="nho">' + esc(x.mo) + '</div>' : '') + '</td><td>' + (x.toiDa ? maK(x.toiDa) : 'Không giới hạn') + '</td><td>' + (x.ghi ? 'Có' : 'Không') + '</td><td>' + (x.bat ? '<span class="nhan la">Đang dùng</span>' : '<span class="nhan">Đã tắt</span>') + '</td><td class="r">' + (dem[x.id] || 0) + '</td></tr>';
      return '<tr class="' + (x.bat ? '' : 'maTat') + '"><td><input value="' + esc(x.ten) + '" maxlength="60" oninput="MA_LY[' + i + '].ten=this.value" aria-label="Tên lý do"><input class="maMo" value="' + esc(x.mo || '') + '" maxlength="80" placeholder="Khi nào chọn lý do này" oninput="MA_LY[' + i + '].mo=this.value" aria-label="Giải thích cho nhân viên"></td>' +
        '<td><select onchange="MA_LY[' + i + '].toiDa=+this.value" aria-label="Mệnh giá tối đa">' + maOp([[0, 'Không giới hạn']].concat(MA_GIA.map(function (g) { return [g * 1000, g + 'k'] })), x.toiDa || 0) + '</select></td>' +
        '<td><label class="maO"><input type="checkbox"' + (x.ghi ? ' checked' : '') + ' onchange="MA_LY[' + i + '].ghi=this.checked?1:0"> Bắt ghi thêm</label></td>' +
        '<td><label class="maO"><input type="checkbox"' + (x.bat ? ' checked' : '') + ' onchange="MA_LY[' + i + '].bat=this.checked?1:0;maLyDoBang()"> Hiện trong app</label></td>' +
        '<td class="r">' + (dem[x.id] || 0) + '</td><td class="maNutLen"><button class="n" onclick="maLyDoi(' + i + ',-1)" aria-label="Lên"' + (i ? '' : ' disabled') + '>↑</button><button class="n" onclick="maLyDoi(' + i + ',1)" aria-label="Xuống"' + (i < MA_LY.length - 1 ? '' : ' disabled') + '>↓</button></td></tr>';
    }).join('') + '</table>' +
    (la ? '<div class="hang" style="margin:12px 0 0"><button class="n" onclick="MA_LY.push({id:0,ten:\'\',toiDa:0,ghi:0,bat:1});maLyDoBang()">+ Thêm lý do</button><button class="n chinh" onclick="maLyLuu()">Lưu danh sách</button><span class="nho" id="maLyBao"></span></div>' : '') + '</div>';
  h += '<div class="the"><h3>Không cần mã ưu đãi</h3><ul class="maGoiY">' +
    '<li>In lại ảnh lỗi: nhân viên vào màn Nội bộ trên máy booth › Lượt gần đây › In lại (miễn phí, cần PIN nhân viên). Lý do in lại: Máy in lỗi / kẹt giấy | Ảnh in bị lỗi màu | Khách làm hỏng ảnh | Lý do khác.</li>' +
    '<li>Mã ưu đãi chỉ dùng khi khách cần chụp lại 1 lượt mới hoặc được khuyến mãi.</li></ul></div>';
  $('maNoi').innerHTML = h;
}
function maLyDoi(i, b) { var x = MA_LY.splice(i, 1)[0]; MA_LY.splice(i + b, 0, x); maLyDoBang(); }
function maLyLuu() {
  var ds = MA_LY.filter(function (x) { return x.ten.trim() });
  if (!ds.some(function (x) { return x.bat })) { $('maLyBao').textContent = 'Phải có ít nhất 1 lý do đang dùng'; return; }
  goi('maLyDo', { ds: ds }).then(function () { $('maLyBao').textContent = 'Đã lưu. App NV dùng danh sách mới từ lần mở tab Ưu đãi kế tiếp.'; maLyDoVe(); }, function (e) { $('maLyBao').textContent = e.message; });
}

// ---------- Danh sách mã (tra cứu, in phiếu, xoá)
function maDsVe() {
  $('maNoi').innerHTML = '<div class="the"><div class="hang"><label>Tìm mã<input id="mQ" inputmode="numeric" placeholder="6 số hoặc vài số cuối" value="' + esc(MA_Q) + '" style="width:190px"></label>' +
    '<label>Trạng thái<select id="mTt" onchange="MA_TT=this.value;maTai()">' + maOp(['Trong kho', 'Đã cấp, chưa dùng', 'Đã dùng', 'Đã xoá', 'Tất cả'].map(function (x) { return [x, x] }), MA_TT) + '</select></label>' +
    '<span class="maNutDs"><button class="n" onclick="inDs()">In phiếu mã đã chọn</button><button class="n do" onclick="xoaMa()">Xoá mã đã chọn</button></span><span class="nho" id="mDem"></span></div>' +
    '<p class="nho" style="margin:-4px 0 10px">In phiếu là phát mã cho khách không qua app NV, nên mã in ra được ghi là đã cấp với lý do “Phiếu in”.</p><div class="cuon" id="mBang"></div></div>';
  var t; $('mQ').oninput = function () { MA_Q = this.value.replace(/\D/g, ''); clearTimeout(t); t = setTimeout(maTai, 300); };
  maTai();
}
function maTai() {
  $('mBang').innerHTML = '<p class="nho">Đang tải…</p>';
  goi('ma', { tt: MA_TT, q: MA_Q }).then(function (ds) {
    MA_DS = ds; $('mDem').textContent = ds.length + ' mã';
    $('mBang').innerHTML = '<table class="maDs ph"><tr><th><input type="checkbox" aria-label="Chọn hết" onclick="[].forEach.call(document.querySelectorAll(\'.mChon\'),function(c){c.checked=this.checked}.bind(this))"></th><th>Mã</th><th class="r">Mệnh giá</th><th>Trạng thái</th><th>Cấp cho</th><th>Dùng</th><th>Tạo, hết hạn</th></tr>' +
      (ds.map(function (m) {
        var c = m.tt === 'Đã dùng' ? 'vang' : m.tt === 'Đã xoá' ? 'do' : m.cap ? '' : 'la', tt = m.tt === 'Chưa dùng' ? (m.cap ? 'Đã cấp' : 'Trong kho') : m.tt;
        return '<tr><td>' + (m.tt === 'Chưa dùng' ? '<input type="checkbox" class="mChon" value="' + esc(m.ma) + '">' : '') + '</td><td class="maSo">' + esc(m.ma) + '</td><td class="r">' + tien(m.gia) + '</td><td><span class="nhan ' + c + '">' + esc(tt) + '</span></td>' +
          '<td>' + (m.cap ? '<span class="maDT nho">Cấp: </span>' + esc(m.capBoi) + ' | ' + esc(m.capCn) + '<div class="nho"><span class="cum">' + esc(maNgay(m.cap)) + '</span> | ' + esc(m.capLy) + '</div>' + (m.lyCu ? '<div class="nho">Đã sửa. Trước là: ' + esc(m.lyCu) + '</div>' : '') + (m.capLy !== 'Phiếu in' ? '<div><button class="n maSuaNut" data-ma="' + esc(m.ma) + '" onclick="maMoSua(this)">Sửa lý do</button></div>' : '') : '') + '</td>' +
          '<td>' + (m.dung ? '<span class="maDT nho">Dùng: </span><span class="cum">' + lkKem('ph', { ma: m.ma, ngay: m.dung.slice(0, 10) }, esc(maNgay(m.dung))) + '</span><div class="nho">' + esc(m.mayTen || m.may) + '</div>' : '') + '</td><td class="nho"><span class="maDT">Tạo </span>' + esc(m.tao.slice(0, 10).split('-').reverse().join('/')) + (m.het ? ' → ' + esc(m.het.split('-').reverse().join('/')) : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="nho">Không có mã</td></tr>') + '</table>';
  }, function (e) { $('mBang').innerHTML = ''; bao(e.message) });
}
function chon() { return [].map.call(document.querySelectorAll('.mChon:checked'), function (c) { return c.value }); }
function xoaMa() {
  var ds = chon(); if (!ds.length) { bao('Chưa chọn mã nào'); return; }
  if (!confirm('Xoá ' + ds.length + ' mã? Chỉ xoá được mã chưa dùng. Mã đã xoá không dùng lại được.')) return;
  goi('xoaMa', { ds: ds }).then(function (r) { bao('Đã xoá ' + r.xoa + ' mã'); maTai(); }, function (e) { bao(e.message) });
}
function inDs() {
  var ds = chon(); if (!ds.length) { bao('Chưa chọn mã nào'); return; }
  if (!confirm('In ' + ds.length + ' phiếu? Các mã này sẽ ghi là đã cấp với lý do “Phiếu in”.')) return;
  var m = {}; MA_DS.forEach(function (x) { m[x.ma] = x });
  goi('maPhat', { ds: ds }).then(function () { inPhieu(ds.map(function (x) { return m[x] })); maTai(); }, function (e) { bao(e.message) });
}
