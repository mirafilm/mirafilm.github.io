// 01/01/2027 (Hào): thẻ "Hoà vốn tháng" ở Tổng quan. Chỉ quản trị và vai điều hành; quản lý không có thẻ, máy chủ cũng từ chối lệnh tcHvThang.
// Mọi phép tính nằm ở máy chủ, ở đây chỉ vẽ. Số tải riêng, không bắt Tổng quan chờ, 10 phút mới tải lại 1 lần (Tổng quan vẽ lại mỗi 2 phút).
/* global $, esc, tien, trieu, api, ra, thuNgay, TOI, TQC, TQD, MAU_CN, gom, hvnCo, hvnVe, hvnBam */
/* exported hvonO, hvonTai, hvonQuen, hvonBam, HVON_MO */
var HVON_CN = ['CN1', 'CN2', 'CN3'];   // danh sách riêng: biến CN của trang bị thu hẹp khi quản lý đăng nhập trước trên cùng máy
var HVON_D = null, HVON_LUC = 0, HVON_DANG = 0, HVON_LOI = '', HVON_DN = 0, HVON_MO = false, HVON_CHO = 3e4, HVON_CHON = 0, HVON_HONG = 0;   // HVON_DN đổi khi đăng xuất hoặc tải lại: kết quả đang tải của người trước bị bỏ
function hvonXem() { return !!(TOI && TOI.vai === 'admin'); }   // vai điều hành được coi như admin ở trang này (moVo)
function hvonQuen() { HVON_DN++; HVON_D = null; HVON_LUC = 0; HVON_DANG = 0; HVON_LOI = ''; HVON_MO = false; HVON_CHON = 0; HVON_HONG = 0; ['tqHv', 'tqHvN'].forEach(function (i) { var e = $(i); if (e) e.remove(); }); }
setInterval(function () { if (hvonXem() && $('tqHv') && !$('tq').hidden) hvonTai(); }, 120000);   // kỳ nào cũng làm mới, Tổng quan chỉ tự vẽ lại khi xem Hôm nay
function hvonO() { return hvonXem() ? '<div class="the hvonThe" id="tqHv">' + hvonTrong() + '</div><div class="the" id="tqHvN" onclick="hvonBam(event)"' + (hvonCoNgay() ? '' : ' hidden') + '>' + hvonNgay() + '</div>' : ''; }
function hvonVe() { var e = $('tqHv'); if (e) e.innerHTML = hvonTrong(); hvonVeNgay(); }
function hvonVeNgay() { var e = $('tqHvN'); if (e) { e.innerHTML = hvonNgay(); e.hidden = !hvonCoNgay(); } }
function hvonCoNgay() { return hvnCo(HVON_D); }   // máy chủ cũ hoặc thiếu khoản lớn thì không có số từng ngày, thẻ tháng đã nói thiếu gì
function hvonSong() {   // doanh thu hôm nay trang đang hiện, gồm ca đang chạy
  var o = {}; (TQD && HVON_D ? HVON_CN : []).forEach(function (c) { o[c] = gom(TQD.filter(function (p) { return p.cn === c && p.luc.slice(0, 10) === HVON_D.hom; })).dt; }); return o;
}
function hvonNgay() { return hvonCoNgay() ? '<h3>Hoà vốn theo ngày <span class="hvonUoc">ước tính</span></h3>' + hvnVe({ d: HVON_D, cns: HVON_CN.indexOf(TQC) < 0 ? HVON_CN : [TQC], mau: MAU_CN, song: hvonSong(), chon: HVON_CHON }) : ''; }
function hvonBam(ev) { var i = hvnBam(ev, HVON_D, HVON_CHON); if (!i) return; var b = ev.target.closest('[data-hvn-buoc]'); HVON_CHON = i; hvonVeNgay(); if (b && (b = $('tqHvN').querySelector('[data-hvn-buoc="' + b.dataset.hvnBuoc + '"]'))) b.focus(); }
function hvonTai(ep) {
  if (!hvonXem() || HVON_DANG || (!ep && Date.now() - HVON_HONG < 6e4)) return;   // vừa hỏng thì chờ 1 phút mới tự hỏi lại, không hỏi dồn theo mỗi lần vẽ
  if (!ep && HVON_D && HVON_D.hom === new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) && Date.now() - HVON_LUC < 6e5) return;
  var dn = ++HVON_DN; HVON_DANG = Date.now();   // treo quá 30 giây thì báo và cho bấm tải lại, câu trả lời về muộn bị bỏ
  if (ep) { HVON_LOI = ''; hvonVe(); }
  setTimeout(function () { if (dn !== HVON_DN || !HVON_DANG) return; HVON_DN++; HVON_DANG = 0; HVON_HONG = Date.now(); HVON_LOI = 'máy chủ trả lời chậm'; hvonVe(); }, HVON_CHO);
  // gọi api thẳng, không qua goi(): câu báo hết phiên của người trước về muộn thì không đăng xuất người mới
  api('btQL', ['', 'tcHvThang', {}]).then(function (d) { if (dn !== HVON_DN) return; if (HVON_D && d && d.th !== HVON_D.th) HVON_CHON = 0; HVON_D = d; HVON_LUC = Date.now(); HVON_LOI = ''; HVON_DANG = 0; hvonVe(); },
    function (e) { if (dn !== HVON_DN) return; if (/Phiên đăng nhập đã hết/.test(e.message)) { ra(); $('baoDN').textContent = e.message; return; } HVON_DANG = 0; HVON_HONG = Date.now(); HVON_LOI = e.message || 'Lỗi'; hvonVe(); });
}
function hvonPt(da, hv) { return hv > 0 ? Math.floor(da * 100 / hv) : 100; }
function hvonThanh(pt, mau) { return '<span class="hvonThanh" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(0, pt)) + '%;background:' + mau + '"></i></span>'; }
function hvonPhan(x) { return (x * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'; }
function hvonTrong() {
  var d = HVON_D; if (!d) return '<h3>Hoà vốn tháng này</h3>' + (HVON_LOI ? '<p class="nho hvonCau">Chưa tải được: ' + esc(HVON_LOI) + '</p><button class="n" onclick="hvonTai(1)">Tải lại</button>' : '<p class="nho hvonCau">Đang tính…</p>');
  var cuLoi = HVON_LOI ? '<p class="nho hvonCau">Chưa cập nhật được số mới: ' + esc(HVON_LOI) + '</p><button class="n" onclick="hvonTai(1)">Tải lại</button>' : '';
  var ks = HVON_CN.indexOf(TQC) < 0 ? HVON_CN : [TQC], mot = ks.length === 1, x = mot ? d.cn[TQC] || { da: 0 } : d, thieu = d.thieu || [], canh = (d.canh || []).filter(function (t) { var c = HVON_CN.filter(function (k) { return t.indexOf(k) >= 0; })[0]; return !c || ks.indexOf(c) >= 0; }), pt = hvonPt(x.da, x.hv), con = Math.max(0, x.hv - x.da);
  if (thieu.length || !(d.hv > 0) || ks.some(function (c) { return !((d.cn[c] || {}).hv > 0); })) return '<h3>Hoà vốn tháng ' + (+d.th.slice(5)) + '</h3><p class="nho hvonCau">Chưa đủ số để tính' + (thieu.length ? '. Thiếu: ' + esc(thieu.join(', ')) : '') + '.</p>' +
    '<div class="hvonCau">Đã thu <b>' + tien(x.da) + '</b></div>' + cuLoi;
  var h = '<h3>Hoà vốn tháng ' + (+d.th.slice(5)) + (mot ? ' | ' + esc(TQC) : '') + ' <span class="hvonUoc">ước tính</span></h3><div class="hvonTo">' + tien(x.hv) + '</div>' + hvonThanh(pt, mot ? MAU_CN[TQC] : 'var(--vang)') +
    '<div class="hvonCau"><span class="cum">Đã thu <b>' + tien(x.da) + '</b></span> <span class="cum">(' + pt + '%)</span></div>';
  if (!con) h += '<div class="hvonCau hvonDat">' + (!mot && d.ngayDat ? 'Đã hoà vốn từ ' + esc(thuNgay(d.ngayDat)) : 'Đã hoà vốn') + '</div>';
  else h += '<div class="hvonCau"><span class="cum">Còn thiếu <b>' + tien(con) + '</b>' + (d.con && x.moiNgay ? ',' : '') + '</span>' + (d.con && x.moiNgay ? ' <span class="cum">cần <b>' + tien(x.moiNgay) + '</b> mỗi ngày</span> <span class="cum">trong ' + d.con + ' ngày còn lại</span>' : '') + '</div>';
  if (!mot && d.duBao != null) h += '<div class="hvonCau">Dự báo cả tháng <b>' + trieu(d.duBao) + '</b>' + (!con ? '' : d.ngayDat ? ', hoà vốn khoảng <b>' + esc(thuNgay(d.ngayDat)) + '</b>' : d.hv - d.duBao < 1e5 ? ', vừa sát mức hoà vốn' : ', <b class="hvonThieu">còn thiếu ' + trieu(d.hv - d.duBao) + '</b>') + '</div>';
  if (canh.length) h += '<div class="hvonCau hvonCanh">Chưa có số: ' + esc(canh.join(', ')) + '. Kết quả có thể lệch.</div>';
  if (!mot) h += '<div class="hvonDs">' + ks.map(function (c) {
    var y = d.cn[c], p = hvonPt(y.da, y.hv); return '<div class="hvonDong"><i style="background:' + MAU_CN[c] + '"></i><b>' + c + '</b>' + hvonThanh(p, MAU_CN[c]) + '<span class="hvonSo">' + trieu(y.da) + ' / ' + trieu(y.hv) + '</span></div>';
  }).join('') + '</div>';
  return h + hvonCach(d, ks) + cuLoi;
}
function hvonCach(d, ks) {
  var cot = function (r) { return ks.reduce(function (s, c) { return s + (r[HVON_CN.indexOf(c) + 1] || 0); }, 0); }, ds = d.chi.map(function (r) { return [r[0], cot(r)]; }).filter(function (r) { return r[1]; });
  var tong = ds.reduce(function (s, r) { return s + r[1]; }, 0), bien = d.giay + d.boc;
  var thue = d.ghi.map(function (g) { return g.split('|'); }).filter(function (g) { return g[0] === 'thue' && ks.indexOf(g[1]) >= 0; });
  var uoc = d.ghi.map(function (g) { return g.split('|'); }).filter(function (g) { return g[0] === 'uoc' && ks.indexOf(g[1]) >= 0; }), dien = uoc.filter(function (g) { return g[2] === 'Điện nước'; }).map(function (g) { return g[1]; }), wings = uoc.some(function (g) { return g[2] === 'Wings trả lại'; });
  return '<details class="loiKt hvonCach" ontoggle="HVON_MO=this.open"' + (HVON_MO ? ' open' : '') + '><summary>Cách tính</summary>' +
    ds.map(function (r) { return '<div class="hvonKhoan"><span>' + esc(r[0]) + '</span><span>' + tien(r[1]) + '</span></div>'; }).join('') +
    '<div class="hvonKhoan hvonTong"><span>Chi phí cả tháng</span><span>' + tien(tong) + '</span></div>' +
    '<p class="nho">Mỗi 100.000đ thu vào, giấy in và bọc ảnh hết khoảng ' + tien(Math.round(bien * 1000) * 100) + ' (' + hvonPhan(bien) + '). Hoà vốn = chi phí cả tháng chia cho ' + hvonPhan(1 - bien) + '.</p>' +
    '<p class="nho">Lương gồm ca đã làm và ca còn lại trong tháng. Các khoản khác lấy theo tab Dòng tiền' + (d.thangNguon ? ' tháng ' + esc(d.thangNguon.slice(5).replace(/^0/, '') + '/' + d.thangNguon.slice(0, 4)) : '') +
    (thue.length ? ', đã cộng giá thuê mới của ' + thue.map(function (g) { return esc(g[1]); }).join(', ') : '') + '.' + (d.cap ? ' Số lấy lúc ' + esc(d.cap) + '.' : '') + '</p>' +
    (uoc.length ? '<p class="nho">Hoá đơn điện kỳ này chưa có nên đang ước: ' + esc([dien.length ? 'điện nước ' + dien.join(', ') + ' theo trung bình 3 tháng gần nhất' : '', wings ? 'tiền Wings trả lại theo hợp đồng' : ''].filter(Boolean).join('; ')) + '. Có hoá đơn thì số tự đổi theo.</p>' : '') +
    '<p class="nho">Đã thu gồm cả cọc online, chưa gồm ca đang chạy.</p>' +
    '<p class="nho">Chưa tính: tiền mở tiệm, mua máy và thuế phải nộp (VAT đang được khấu trừ).</p></details>';
}
