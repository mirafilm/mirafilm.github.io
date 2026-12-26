/* global $, esc, api, bao, trieu, soPT, dmy */
/* exported veTc, taiTC, tcMo, tcTip, tcTat, tcThem, tcSuaMo, tcGui */
// 22/12 Văn phòng › Tài chính (Hào: "báo cáo chi tiết về tài chính, nhất là dashboard sổ thu chi, báo cáo tài chính các chi nhánh, báo cáo chung. Tổng hợp vận hành thì có trong booth rồi").
// 5 phần: Chung (3 CN cộng lại) · Chi nhánh (BCTC theo tháng) · Sổ (từng khoản chi, ai trả, vốn chủ nộp/lấy) · Dự báo (tháng sau, theo nhóm giờ khách + lịch học) · Kế toán (hoá đơn còn thiếu, BHXH, hợp đồng).
// Nguồn duy nhất: Google Sheets "Sổ thu chi MIRAFILM" (BCTC CN1–3, VAT, Sổ giao dịch, _gd_ngoai, Phong bì). Trang chỉ đọc, không tính lại quy tắc nào.
// Máy chủ (may-chu src/tai-chinh-vp.js): btQL 'vpTaiChinh' (đọc) + 'vpTcSua' (ghi nộp bảo hiểm, hợp đồng, đánh dấu hoá đơn), chỉ admin. Dòng "Cá nhân" / "Loại trừ" trong sổ KHÔNG được gửi lên (chỉ Loại = Mirafilm + tổng vốn chủ nộp).
// Dạng dữ liệu TC: { luc, homNay, ky:['2025-07',…], dong:'yyyy-mm' (tháng gần nhất đã đủ chi phí), cn:{CN1:{'Doanh thu':[…theo ky], …}}, vat:{ky:[ra,vao,phainop,du]},
//   gd:[[ngày, kỳ, nguồn mb|rieng|ket, khoản mục, CN, nội dung, số chi, cần xác nhận 0|1]], chu:{ky:[nộp MB, phong bì đã nhận]}, duBao:{dt,cp,ln}, tyGiay }
var TC = null, TC_LAY = 0, TC_PHAN = 'chung', TC_KY = '', TC_CN = 'CN1', TC_PT = false, TC_MO = {}, TC_LOC = { cn: '', km: '', ng: '', tim: '', het: false };
var TC_CNS = ['CN1', 'CN2', 'CN3'], TC_MAU = { CN1: '#C08A2E', CN2: '#1E9C8A', CN3: '#8A6FE0' };
var TC_NG = { mb: 'TK công ty', rieng: 'TK riêng của anh', ket: 'Tiền mặt két' };
var TC_NHOM = [['Mặt bằng', ['Thuê mặt bằng', 'Điện', 'Nước', 'Rác', 'Sửa chữa & Bảo trì']], ['Nhân sự', ['Lương nhân viên & quản lý', 'Thưởng lợi nhuận', 'Lương bảo vệ']],
  ['Vận hành', ['Giấy in ảnh', 'Bọc ảnh/phong bì/seal wax', 'Mua hàng Shopee', 'Phần mềm & server', 'Wifi', 'Marketing', 'Khác']], ['Đầu tư', ['Thiết kế, thi công', 'Nội thất & trang trí', 'Máy chụp & thiết bị']]];
var TC_TEN = { 'Bọc ảnh/phong bì/seal wax': 'Bọc ảnh, phong bì', 'Lương nhân viên & quản lý': 'Lương NV, quản lý', 'Lãi vay & phí ngân hàng': 'Lãi vay' };
function taiTC() {
  if (window.VP_TC) { TC = window.VP_TC; return Promise.resolve(TC); }
  return api('btQL', ['', 'vpTaiChinh', {}]).then(function (d) { TC = d; TC_LAY = Date.now(); return d; });
}
function tcT(k) { return !/^\d{4}-\d\d$/.test(k) ? k : 'T' + (+k.slice(5)) + '/' + k.slice(2, 4); }
function tcSo(n) { n = Math.round((Number(n) || 0) / 1e5) / 10; return n ? n.toLocaleString('vi-VN', { minimumFractionDigits: 1 }).replace('-', '−') : '–'; }
function tcDs() { return TC.ky.filter(function (k) { return k <= TC.homNay.slice(0, 7) }); }
// kỳ: 'yyyy-mm' | 'yyyy-Qn' | 'yyyy' → các tháng (chỉ tới tháng đã đủ chi phí nếu là quý/năm)
function tcThang(ky) {
  if (/^\d{4}-\d\d$/.test(ky)) return [ky];
  var q = /Q(\d)/.exec(ky), n = ky.slice(0, 4);
  return tcDs().filter(function (k) { return k <= TC.dong && k.slice(0, 4) === n && (!q || Math.ceil(+k.slice(5) / 3) === +q[1]) });
}
function tcTruoc(th) { var ds = tcDs(), i = ds.indexOf(th[0]); return i >= th.length ? ds.slice(i - th.length, i) : []; }
function tcTen(ky) { var q = /Q(\d)/.exec(ky), t = tcThang(ky); return /^\d{4}-\d\d$/.test(ky) ? 'Tháng ' + (+ky.slice(5)) + '/' + ky.slice(0, 4) : (q ? 'Quý ' + q[1] + '/' : 'Năm ') + ky.slice(0, 4) + (t.length ? ' (' + tcT(t[0]).split('/')[0] + '–' + tcT(t[t.length - 1]).split('/')[0] + ')' : ''); }
function tcL(cn, dong, th) { var ds = cn === 'ALL' ? TC_CNS : [cn]; return ds.reduce(function (s, c) { var r = TC.cn[c][dong] || []; return s + th.reduce(function (a, k) { return a + (r[TC.ky.indexOf(k)] || 0) }, 0) }, 0); }
function tcN(cn, nhom, th) { return TC_NHOM.filter(function (x) { return x[0] === nhom })[0][1].reduce(function (s, d) { return s + tcL(cn, d, th) }, 0); }
function tcTinh(cn, th) {
  var o = { dt: tcL(cn, 'Doanh thu', th), vat: tcL(cn, 'VAT phải nộp', th), mb: tcN(cn, 'Mặt bằng', th), ns: tcN(cn, 'Nhân sự', th), vh: tcN(cn, 'Vận hành', th), dau: tcN(cn, 'Đầu tư', th), lai: tcL(cn, 'Lãi vay & phí ngân hàng', th) };
  o.cp = o.mb + o.ns + o.vh; o.hd = o.dt - o.vat - o.cp; o.thuan = o.hd - o.lai - o.dau; return o;
}
// hoàn vốn như Dashboard Sổ thu chi: vốn = đầu tư + mọi chi phí trước tháng đầu có doanh thu; thu về = LN hoạt động sau lãi vay từ tháng đó
function tcVon(cn, den) {
  var ds = tcDs().filter(function (k) { return k <= den }), dau = ds.filter(function (k) { return tcL(cn, 'Doanh thu', [k]) > 0 })[0], von = 0, ve = 0;
  ds.forEach(function (k) { var t = tcTinh(cn, [k]); von += t.dau; if (!dau || k < dau) von += t.cp + t.lai; else ve += t.hd - t.lai; });
  var g = ds.filter(function (k) { return dau && k >= dau }).slice(-3), tb = g.length ? g.reduce(function (s, k) { var t = tcTinh(cn, [k]); return s + t.hd - t.lai }, 0) / g.length : 0;
  return { von: von, ve: ve, pt: von ? ve / von : 0, tb: tb, so: g.length, con: ve >= von ? 0 : tb > 0 ? Math.ceil((von - ve) / tb) : null };
}
function tcPT(a, b) { return b ? Math.round((a - b) / Math.abs(b) * 100) : null; }
function tcMo(n) { TC_MO[n] = !TC_MO[n]; veTc(); }
// ---------- khung chung ----------
function veTc() {
  var el = $('tc');
  if (!TC) { el.innerHTML = '<h2>Tài chính</h2><p class="nho">Đang tải…</p>'; taiTC().then(veTc, function (e) { el.innerHTML = '<h2>Tài chính</h2><p>' + esc(e.message) + '</p>'; }); return; }
  if (TC_LAY && !TC_SUA && Date.now() - TC_LAY > 6e5) { TC_LAY = Date.now(); taiTC().then(function () { if (!el.hidden && !TC_SUA) veTc(); }, function () { }); }   // app mở sẵn lâu: lấy số mới ngầm
  if (!TC_KY) TC_KY = TC.dong;
  var rieng = TC_PHAN === 'db' || TC_PHAN === 'kt';   // 2 phần này không theo kỳ đang chọn
  var gdKy = tcGdKy(), so = TC_PHAN === 'so'; if (so && gdKy.indexOf(TC_KY) < 0) TC_KY = gdKy.indexOf(TC.dong) >= 0 ? TC.dong : gdKy[0];
  var th = tcDs().slice().reverse(), op = function (v, t) { return '<option value="' + v + '"' + (TC_KY === v ? ' selected' : '') + '>' + t + '</option>' }, chon;
  if (so) chon = gdKy.map(function (k) { return op(k, tcTen(k)) }).join('');
  else {
    var nam = {}, quy = {}; th.forEach(function (k) { if (k <= TC.dong) { nam[k.slice(0, 4)] = 1; quy[k.slice(0, 4) + '-Q' + Math.ceil(+k.slice(5) / 3)] = 1; } });
    chon = '<optgroup label="Tháng">' + th.map(function (k) { return op(k, tcTen(k) + (k > TC.dong ? ' (chưa đủ)' : '')) }).join('') + '</optgroup><optgroup label="Quý">' + Object.keys(quy).map(function (q) { return op(q, tcTen(q)) }).join('') + '</optgroup><optgroup label="Năm">' + Object.keys(nam).reverse().map(function (n) { return op(n, tcTen(n)) }).join('') + '</optgroup>';
  }
  var h = '<div class="vpDau tcDau"><h2>Tài chính</h2>' + (rieng ? '' : '<select aria-label="Kỳ báo cáo" onchange="TC_KY=this.value;veTc()">' + chon + '</select>') + '</div>' +
    '<div class="vpPhan tcPhan" role="tablist">' + [['chung', 'Chung'], ['cn', 'Chi nhánh'], ['so', 'Sổ chi'], ['db', 'Dự báo'], ['kt', 'Kế toán']].map(function (x) { return '<button role="tab" aria-selected="' + (TC_PHAN === x[0]) + '" class="' + (TC_PHAN === x[0] ? 'on' : '') + '" onclick="TC_PHAN=\'' + x[0] + '\';veTc()">' + x[1] + '</button>' }).join('') + '</div>';
  if (!rieng && TC_KY > TC.dong && /^\d{4}-\d\d$/.test(TC_KY)) h += '<div class="the tcKe">' + tcTen(TC_KY) + ' chưa đủ chi phí: tiền thuê, lương, điện nước ghi vào sổ cuối tháng. Lãi bên dưới vì vậy cao hơn thật.</div>';
  el.innerHTML = h + ({ chung: tcChung, cn: tcChiNhanh, so: tcSoGD, db: tcDuBao, kt: tcKeToan })[TC_PHAN]() + '<p class="nho tcNguon">Lấy từ Sổ thu chi MIRAFILM, cập nhật ' + esc(TC.luc) + '. Số tiền tính bằng triệu đồng.' + (TC.link ? ' <a href="' + esc(TC.link) + '" target="_blank" rel="noopener">Mở Sheets</a>' : '') + '</p>';
}
function tcKpi(ds) { return '<div class="the tcKpi">' + ds.map(function (x) { return '<div><span>' + x[0] + '</span><b' + (x[1] < 0 ? ' class="do"' : '') + '>' + tcSo(x[1]) + '</b><small>' + (x[2] || '') + '</small></div>' }).join('') + '</div>'; }
function tcSs(a, b, ten) { var p = tcPT(a, b); return p == null ? '' : soPT(p) + ' so ' + ten; }
function tcSsNho(a, b, ten) { var p = tcPT(a, b); return p == null ? '' : (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '% so ' + ten; }   // chi phí: không tô màu tốt/xấu
function tcTenTruoc(tr) { return tr.length === 1 ? tcT(tr[0]).split('/')[0] : tr.length ? tcT(tr[0]).split('/')[0] + '–' + tcT(tr[tr.length - 1]).split('/')[0] : ''; }
function tcKpiKQ(cn, th) {
  var a = tcTinh(cn, th), tr = tcTruoc(th), b = tr.length ? tcTinh(cn, tr) : null, t = tcTenTruoc(tr);
  return tcKpi([['Doanh thu', a.dt, b && tcSs(a.dt, b.dt, t)], ['Chi phí hoạt động', a.cp, b && tcSsNho(a.cp, b.cp, t)], ['Lãi hoạt động', a.hd, (a.dt ? String(Math.round(a.hd / a.dt * 100)).replace('-', '−') + '% doanh thu' : '') + (b ? ' | ' + t + ': ' + tcSo(b.hd) : '')], ['Còn lại sau đầu tư', a.thuan, 'đầu tư ' + tcSo(a.dau) + (a.lai ? ', lãi vay ' + tcSo(a.lai) : '')]]);
}
// ---------- bảng lãi lỗ: cột = CN (Chung) hoặc tháng (Chi nhánh) ----------
function tcBang(cot, coPT) {   // cot: [{ten, cn, th}]
  var dt = cot.map(function (c) { return tcL(c.cn, 'Doanh thu', c.th) });
  var o = function (v, i, chi) { return '<td class="' + (v < 0 && !chi ? 'do' : '') + '">' + (coPT && TC_PT ? (dt[i] ? Math.round(v / dt[i] * 100) + '%' : '–') : tcSo(v)) + '</td>' };
  var hang = function (ten, f, lop, chi, mo) { var v = cot.map(f); if (lop === 'con' && !v.some(function (x) { return Math.abs(x) >= 1 })) return ''; return '<tr class="' + lop + '"><th scope="row">' + (mo ? '<button onclick="tcMo(\'' + mo + '\')" aria-expanded="' + !!TC_MO[mo] + '"><i>' + (TC_MO[mo] ? '−' : '+') + '</i>' + ten + '</button>' : ten) + '</th>' + v.map(function (x, i) { return o(x, i, chi) }).join('') + '</tr>'; };
  var T = cot.map(function (c) { return tcTinh(c.cn, c.th) }), lay = function (k) { return function (c, i) { return T[i][k] } };
  var nhom = function (n, k) { var h = hang(n, lay(k), 'nh', true, n); if (TC_MO[n]) TC_NHOM.filter(function (x) { return x[0] === n })[0][1].forEach(function (d) { h += hang(TC_TEN[d] || d, function (c) { return tcL(c.cn, d, c.th) }, 'con', true); }); return h; };
  return '<table class="tcLl"><thead><tr><th></th>' + cot.map(function (c) { return '<th scope="col">' + (c.mau ? '<i style="background:' + c.mau + '"></i>' : '') + c.ten + '</th>' }).join('') + '</tr></thead><tbody>' +
    hang('Doanh thu', lay('dt'), 'tg') + (T.some(function (t) { return t.vat }) ? hang('VAT phải nộp', lay('vat'), 'nh', true) : '') + nhom('Mặt bằng', 'mb') + nhom('Nhân sự', 'ns') + nhom('Vận hành', 'vh') + hang('Tổng chi phí', lay('cp'), 'tg', true) + hang('Lãi hoạt động', lay('hd'), 'kq') +
    (T.some(function (t) { return t.lai }) ? hang('Lãi vay', lay('lai'), 'nh', true) : '') + nhom('Đầu tư', 'dau') + hang('Còn lại', lay('thuan'), 'kq') + '</tbody></table>';
}
function tcNut2() { return '<div class="tcSeg"><button class="' + (TC_PT ? '' : 'on') + '" onclick="TC_PT=false;veTc()">Triệu</button><button class="' + (TC_PT ? 'on' : '') + '" onclick="TC_PT=true;veTc()">% DT</button></div>'; }
// ---------- 1. Chung ----------
function tcChung() {
  var th = tcThang(TC_KY), den = th[th.length - 1], m12 = tcDs().filter(function (k) { return k <= (den > TC.dong ? den : TC.dong) }).slice(-12);
  var h = tcKpiKQ('ALL', th) + tcDeY(th);
  h += '<div class="the"><div class="tcTieu"><h3>Lãi lỗ theo chi nhánh</h3>' + tcNut2() + '</div>' + tcBang(TC_CNS.map(function (c) { return { ten: c, cn: c, th: th, mau: TC_MAU[c] } }).concat([{ ten: 'Cộng', cn: 'ALL', th: th }]), true) + '</div>';
  var chu = '<div class="tcChu">' + TC_CNS.map(function (c) { return '<span><i style="background:' + TC_MAU[c] + '"></i>' + c + '</span>' }).join('') + '</div>';
  h += '<div class="tcHai"><div class="the"><h3>Doanh thu 12 tháng</h3>' + chu + tcCot(m12, TC_CNS.map(function (c) { return { ten: c, mau: TC_MAU[c], v: m12.map(function (k) { return tcL(c, 'Doanh thu', [k]) }) } }), true) + '</div>' +
    '<div class="the"><h3>Lãi hoạt động 12 tháng</h3>' + chu + tcDuong(m12.filter(function (k) { return k <= TC.dong }), TC_CNS.map(function (c) { return { ten: c, mau: TC_MAU[c], v: m12.filter(function (k) { return k <= TC.dong }).map(function (k) { return tcL(c, 'Doanh thu', [k]) ? tcTinh(c, [k]).hd : null }) } })) + '</div></div>';
  var hv = TC_CNS.concat(['ALL']).map(function (c) { var v = c === 'ALL' ? null : tcVon(c, den > TC.dong ? TC.dong : den); return [c, v]; });
  var t = { von: 0, ve: 0 }; hv.forEach(function (x) { if (x[1]) { t.von += x[1].von; t.ve += x[1].ve; } });
  h += '<div class="tcHai"><div class="the"><h3>Hoàn vốn đến ' + tcT(den > TC.dong ? TC.dong : den) + '</h3><div class="tcHv">' + hv.map(function (x) {
    var v = x[1] || { von: t.von, ve: t.ve, pt: t.ve / t.von }, p = Math.round(v.pt * 100);
    return '<div><div class="d"><b>' + (x[0] === 'ALL' ? 'Cả 3 chi nhánh' : x[0]) + '</b><span>' + tcSo(v.ve) + ' / ' + tcSo(v.von) + ' <b>' + p + '%</b></span></div><div class="t"><i style="width:' + Math.max(0, Math.min(100, p)) + '%;background:' + (TC_MAU[x[0]] || 'var(--phu)') + '"></i></div>' + (x[1] ? '<small>' + (v.con === 0 ? 'Đã hoàn vốn' : v.con == null ? 'Đang lỗ, chưa ước được' : v.con > 120 ? 'Với mức lãi này còn hơn 10 năm' : 'Còn khoảng ' + v.con + ' tháng') + ' | lãi TB ' + v.so + ' tháng gần nhất ' + tcSo(v.tb) + '</small>' : '') + '</div>' }).join('') + '</div></div>';
  var kv = th.filter(function (k) { return TC.vat[k] }), cuoi = TC.vat[kv[kv.length - 1]] || [0, 0, 0, 0], cg = function (i) { return kv.reduce(function (s, k) { return s + TC.vat[k][i] }, 0) };
  var b = TC.duBao;
  h += '<div>' + (b ? '<div class="the"><h3>Dự báo cả tháng ' + (+TC.homNay.slice(5, 7)) + '</h3><table class="tcDong"><tr><td>Doanh thu</td><td>' + tcSo(b.dt) + '</td></tr><tr><td>Chi phí</td><td>' + tcSo(b.cp) + '</td></tr><tr class="kq"><td>Lãi hoạt động</td><td>' + tcSo(b.ln) + '</td></tr></table></div>' : '') +
    '<div class="the"><h3>VAT cả công ty</h3><table class="tcDong"><tr><td>Đầu ra trong kỳ</td><td>' + tcSo(cg(0)) + '</td></tr><tr><td>Đầu vào trong kỳ</td><td>' + tcSo(cg(1)) + '</td></tr><tr><td>Phải nộp</td><td>' + (cg(2) ? tcSo(cg(2)) : '0') + '</td></tr><tr class="kq"><td>Còn được khấu trừ</td><td>' + tcSo(cuoi[3]) + '</td></tr></table><p class="nho">Theo sổ Easybooks, chưa đối chiếu tờ khai.</p></div></div></div>';
  return h;
}
// nhận xét tính bằng luật (không dùng model)
function tcDeY(th) {
  if (th.length !== 1 || th[0] > TC.dong) return '';
  var k = th[0], ds = tcDs(), i = ds.indexOf(k), v = [];
  TC_CNS.forEach(function (c) {
    var t = tcTinh(c, th); if (!t.dt) return;
    var n = 0, s = 0; for (var j = i; j >= 0; j--) { var x = tcTinh(c, [ds[j]]); if (x.hd >= 0 || !x.dt) break; n++; s += x.hd; }
    if (n) v.push(['do', c + ' lỗ hoạt động ' + (n > 1 ? n + ' tháng liền, cộng ' : '') + tcSo(-s) + ' triệu', 'Mặt bằng ' + Math.round(t.mb / t.dt * 100) + '%, nhân sự ' + Math.round(t.ns / t.dt * 100) + '% doanh thu']);
    else if (t.mb / t.dt > .35) v.push(['cam', c + ': mặt bằng chiếm ' + Math.round(t.mb / t.dt * 100) + '% doanh thu', 'Nhân sự ' + Math.round(t.ns / t.dt * 100) + '%, lãi còn ' + tcSo(t.hd)]);
  });
  var g = TC_CNS.filter(function (c) { return tcL(c, 'Doanh thu', th) && !tcL(c, 'Giấy in ảnh', th) });
  if (g.length) v.push(['vang', g.join(', ') + ' không có tiền giấy in trong tháng', 'Giấy ghi theo tháng mua. Tính theo mức dùng ' + (TC.tyGiay * 100).toLocaleString('vi-VN') + '% doanh thu thì lãi thấp hơn khoảng ' + tcSo(g.reduce(function (s, c) { return s + tcL(c, 'Doanh thu', th) }, 0) * TC.tyGiay) + ' triệu']);
  return v.length ? '<div class="the"><h3>Cần để ý</h3><div class="vpDs">' + v.map(function (x) { return '<div class="vpViec m-' + x[0] + '"><b>' + x[1] + '</b><span class="nho">' + x[2] + '</span></div>' }).join('') + '</div></div>' : '';
}
// ---------- 2. Chi nhánh ----------
function tcChiNhanh() {
  var th = tcThang(TC_KY), den = th[th.length - 1], rong = window.innerWidth, n = rong < 700 ? 4 : rong < 1200 ? 6 : 9, c = TC_CN;
  var ds = tcDs().filter(function (k) { return k <= den }), m = ds.slice(-n), m12 = ds.slice(-12), a = tcTinh(c, th), v = tcVon(c, den);
  var h = '<div class="chip">' + TC_CNS.map(function (x) { return '<button class="' + (x === c ? 'on' : '') + '" onclick="TC_CN=\'' + x + '\';veTc()">' + x + '</button>' }).join('') + '</div>' + tcKpiKQ(c, th);
  if (a.dt) h += '<div class="the"><h3>100 đồng doanh thu đi đâu</h3>' + tcPhanBo(a) + '</div>';
  h += '<div class="the"><div class="tcTieu"><h3>Báo cáo ' + c + ' theo tháng</h3>' + tcNut2() + '</div>' + tcBang(m.map(function (k) { return { ten: tcT(k), cn: c, th: [k] } }), true) + '</div>';
  var lk = 0, lkv = ds.map(function (k) { lk += tcTinh(c, [k]).thuan; return lk }).slice(-12);
  h += '<div class="tcHai"><div class="the"><h3>Doanh thu và lãi hoạt động</h3><div class="tcChu"><span><i style="background:' + TC_MAU[c] + '"></i>Doanh thu</span><span><i style="background:var(--phu)"></i>Lãi hoạt động</span></div>' + tcCot(m12, [{ ten: 'Doanh thu', mau: TC_MAU[c], v: m12.map(function (k) { return tcL(c, 'Doanh thu', [k]) }) }, { ten: 'Lãi hoạt động', mau: 'var(--phu)', v: m12.map(function (k) { return tcTinh(c, [k]).hd }) }]) + '</div>' +
    '<div class="the"><h3>Tiền còn lại cộng dồn từ ngày mở</h3><p class="nho">Dưới 0 là chưa thu hồi hết vốn. Đã thu về ' + tcSo(v.ve) + ' trên ' + tcSo(v.von) + ' (' + Math.round(v.pt * 100) + '%).</p>' + tcDuong(m12, [{ ten: 'Cộng dồn', mau: TC_MAU[c], v: lkv }]) + '</div></div>';
  return h;
}
function tcPhanBo(a) {
  var ds = [['Mặt bằng', a.mb, '#C9607F'], ['Nhân sự', a.ns, '#5B86C9'], ['Vận hành', a.vh, '#9A8468'], ['Lãi', a.hd, 'var(--la)']], tong = Math.max(a.dt, a.cp);
  return '<div class="tcPb">' + ds.map(function (x) { return x[1] > 0 ? '<i style="width:' + x[1] / tong * 100 + '%;background:' + x[2] + '"></i>' : '' }).join('') + '</div><div class="tcChu">' + ds.map(function (x) { return '<span>' + (x[1] > 0 ? '<i style="background:' + x[2] + '"></i>' : '') + (x[1] < 0 ? 'Lỗ' : x[0]) + ' <b' + (x[1] < 0 ? ' class="do"' : '') + '>' + Math.round(Math.abs(x[1]) / a.dt * 100) + '</b></span>' }).join('') + '</div>';
}
// ---------- 3. Sổ thu chi ----------
function tcGdKy() { var o = {}; TC.gd.forEach(function (r) { o[r[1]] = 1 }); return Object.keys(o).filter(function (k) { return k >= TC.gdTu && k <= TC.homNay.slice(0, 7) }).sort().reverse(); }
function tcSoGD() {
  var k = TC_KY, ds = TC.gd.filter(function (r) { return r[1] === k }), ky = tcGdKy(), kt = ky[ky.indexOf(k) + 1], tr = kt ? TC.gd.filter(function (r) { return r[1] === kt }) : [];
  var cong = function (d, i, v) { return d.reduce(function (s, r) { return s + (i == null || r[i] === v ? r[6] : 0) }, 0) }, tong = cong(ds), chu = TC.chu[k] || [0, 0], rieng = cong(ds, 2, 'rieng');
  var h = tcKpi([['Tổng chi', tong, kt ? tcSsNho(tong, cong(tr), tcT(kt).split('/')[0]) : '']].concat(['mb', 'rieng', 'ket'].map(function (n) { var x = cong(ds, 2, n); return [TC_NG[n], x, tong ? Math.round(x / tong * 100) + '% tổng chi' : ''] })));
  var bc = tcTinh('ALL', [k]), tb = bc.cp + bc.lai + bc.dau, lech = Math.round(tong - tb);
  h += '<div class="tcHai"><div class="the"><h3>Chi vào việc gì</h3>' + tcKhoan(ds, tr, kt) + '</div><div><div class="the"><h3>Tiền của anh với công ty</h3><table class="tcDong"><tr><td>Nộp vào TK công ty</td><td>' + tcSo(chu[0]) + '</td></tr><tr><td>Trả hộ từ TK riêng</td><td>' + tcSo(rieng) + '</td></tr><tr><td>Phong bì tiền mặt đã nhận</td><td>' + (chu[1] == null ? 'chưa có số' : tcSo(-chu[1])) + '</td></tr>' + (chu[1] == null ? '' : '<tr class="kq"><td>' + (chu[0] + rieng - chu[1] >= 0 ? 'Anh bỏ thêm vào' : 'Anh nhận về') + '</td><td>' + tcSo(Math.abs(chu[0] + rieng - chu[1])) + '</td></tr>') + '</table><p class="nho">Chưa gồm khách chuyển khoản vào TK riêng của anh.</p></div>' +
    '<div class="the"><h3>Chi theo chi nhánh</h3><table class="tcDong">' + TC_CNS.concat(['Chung']).map(function (c) { var x = cong(ds, 4, c); return x ? '<tr><td>' + (c === 'Chung' ? 'Chung (BCTC chia 3)' : c) + '</td><td>' + tcSo(x) + '</td></tr>' : '' }).join('') + '</table><p class="' + (Math.abs(lech) < 1e4 ? 'la' : 'cam') + '">' + (Math.abs(lech) < 1e4 ? 'Khớp tổng chi trong BCTC' : 'Lệch BCTC ' + tcSo(lech) + ' triệu') + '</p></div></div></div>';
  h += '<div class="the"><h3 id="tcGdH">Từng khoản chi</h3>' + tcLocGD(ds) + '<div id="tcGd">' + tcDsGD(ds) + '</div></div>';
  return h;
}
function tcKhoan(ds, tr, kt) {
  var a = {}, b = {}; ds.forEach(function (r) { a[r[3]] = (a[r[3]] || 0) + r[6] }); tr.forEach(function (r) { b[r[3]] = (b[r[3]] || 0) + r[6] });
  var ks = Object.keys(a).sort(function (x, y) { return a[y] - a[x] }), mx = Math.max.apply(null, ks.map(function (k) { return a[k] }));
  return '<div class="tcKm"><div class="dau"><span></span><span>' + tcT(TC_KY).split('/')[0] + '</span><span>' + (kt ? tcT(kt).split('/')[0] : '') + '</span></div>' + ks.map(function (k) { return '<button class="' + (TC_LOC.km === k ? 'on' : '') + '" onclick="TC_LOC.km=TC_LOC.km===\'' + esc(k) + '\'?\'\':\'' + esc(k) + '\';veTc();$(\'tcGdH\').scrollIntoView({block:\'start\'})"><span>' + esc(TC_TEN[k] || k) + '<i style="width:' + Math.max(1, a[k] / mx * 100) + '%"></i></span><b>' + tcSo(a[k]) + '</b><small>' + (kt ? tcSo(b[k] || 0) : '') + '</small></button>' }).join('') + '</div>';
}
function tcLocGD(ds) {
  var km = {}; ds.forEach(function (r) { km[r[3]] = 1 });
  var s = function (k, ten, o) { return '<select aria-label="' + ten + '" onchange="TC_LOC.' + k + '=this.value;veTc()"><option value="">' + ten + '</option>' + o.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (TC_LOC[k] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>' }).join('') + '</select>' };
  return '<div class="tcLoc">' + s('cn', 'Mọi chi nhánh', TC_CNS.concat(['Chung']).map(function (x) { return [x, x] })) + s('ng', 'Mọi nguồn tiền', Object.keys(TC_NG).map(function (x) { return [x, TC_NG[x]] })) + s('km', 'Mọi khoản mục', Object.keys(km).sort().map(function (x) { return [x, TC_TEN[x] || x] })) +
    '<input type="search" placeholder="Tìm nội dung" aria-label="Tìm nội dung" value="' + esc(TC_LOC.tim) + '" oninput="TC_LOC.tim=this.value;tcThem(false)"></div>';
}
function tcThem(het) { TC_LOC.het = het; $('tcGd').innerHTML = tcDsGD(TC.gd.filter(function (r) { return r[1] === TC_KY })); }
function tcDsGD(ds) {
  var t = TC_LOC.tim.toLowerCase(), d = ds.filter(function (r) { return (!TC_LOC.cn || r[4] === TC_LOC.cn) && (!TC_LOC.ng || r[2] === TC_LOC.ng) && (!TC_LOC.km || r[3] === TC_LOC.km) && (!t || (r[5] + ' ' + r[3]).toLowerCase().indexOf(t) >= 0) }).sort(function (a, b) { return a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : b[6] - a[6] });
  var n = TC_LOC.het ? d.length : 12;
  return '<p class="nho">' + d.length + ' khoản, tổng ' + tcSo(d.reduce(function (s, r) { return s + r[6] }, 0)) + ' triệu</p>' + d.slice(0, n).map(function (r) {
    return '<div class="tcGdD"><span class="ng">' + dmy(r[0]) + '</span><div><div>' + esc(r[5]) + '</div><small>' + r[4] + ' | ' + esc(TC_TEN[r[3]] || r[3]) + ' | ' + TC_NG[r[2]] + (r[7] ? ' <span class="nhan vang">Cần xác nhận</span>' : '') + '</small></div><b>' + (r[6] < 0 ? '+' : '') + Math.abs(r[6]).toLocaleString('vi-VN') + '</b></div>' }).join('') + (d.length > n ? '<button class="n" onclick="tcThem(true)">Xem cả ' + d.length + ' khoản</button>' : '');
}
// ---------- 4. Dự báo tháng sau ----------
// Khách chưa có số tuổi, nên chia theo giờ đến: ban ngày ngày thường (học sinh, sinh viên nhiều), tối ngày thường (lẫn cả hai), cuối tuần (mọi nhóm).
// Mỗi nhóm giờ có hệ số riêng cho từng giai đoạn lịch học, nhân với mức 4 tuần gần nhất; ngày lễ có hệ số ngày riêng.
function tcDuBao() {
  var b = TC.sau; if (!b) return '<div class="the"><p>Chưa có dự báo.</p></div>';
  var th = 'tháng ' + (+b.ky.slice(5)), dt = b.dt.CN1 + b.dt.CN2 + b.dt.CN3, cp = 0, cn = {};
  TC_CNS.forEach(function (c) { cn[c] = b.cp.reduce(function (s, r) { return s + r[1][c] }, 0); cp += cn[c]; });
  var o = function (v) { return '<td class="' + (v < 0 ? 'do' : '') + '">' + tcSo(v) + '</td>' }, hang = function (ten, f, lop) { var v = TC_CNS.map(f); return '<tr class="' + lop + '"><th scope="row">' + ten + '</th>' + v.map(o).join('') + o(v[0] + v[1] + v[2]) + '</tr>' };
  var h = '<div class="the tcKpi"><div><span>Doanh thu ' + th + '</span><b>' + tcSo(dt) + '</b><small>thường lệch ±' + b.sai + '%</small></div><div><span>Khoảng có thể</span><b class="nhoB">' + Math.round(dt * (1 - b.sai / 100) / 1e6) + '–' + Math.round(dt * (1 + b.sai / 100) / 1e6) + '</b><small>triệu đồng</small></div><div><span>Chi phí hoạt động</span><b>' + tcSo(cp) + '</b><small>' + tcSsNho(cp, b.cpTr, tcT(TC.dong).split('/')[0]) + '</small></div><div><span>Lãi hoạt động</span><b' + (dt < cp ? ' class="do"' : '') + '>' + tcSo(dt - cp) + '</b><small>' + Math.round((dt - cp) / dt * 100) + '% doanh thu</small></div></div>';
  h += '<div class="tcHai"><div class="the"><h3>Doanh thu theo tuần</h3><div class="tcChu">' + TC_CNS.map(function (c) { return '<span><i style="background:' + TC_MAU[c] + '"></i>' + c + '</span>' }).join('') + '</div>' + tcCot(b.tuan.map(function (t) { return t[0] }), TC_CNS.map(function (c, j) { return { ten: c, mau: TC_MAU[c], v: b.tuan.map(function (t) { return t[1][j] }) } }), true) + '<p class="nho">' + esc(b.tuanGhi) + '</p></div>' +
    '<div class="the"><h3>Lịch ảnh hưởng tới khách</h3><div class="tcLich">' + b.lich.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><div>' + esc(x[1]) + '<small>' + esc(x[2]) + '</small></div></div>' }).join('') + '</div></div></div>';
  h += '<div class="the"><h3>Lãi lỗ dự kiến</h3><table class="tcLl"><thead><tr><th></th>' + TC_CNS.map(function (c) { return '<th scope="col"><i style="background:' + TC_MAU[c] + '"></i>' + c + '</th>' }).join('') + '<th scope="col">Cộng</th></tr></thead><tbody>' + hang('Doanh thu', function (c) { return b.dt[c] }, 'tg') + b.cp.map(function (r) { return hang(esc(r[0]), function (c) { return r[1][c] }, 'nh') }).join('') + hang('Lãi hoạt động', function (c) { return b.dt[c] - cn[c] }, 'kq') + '</tbody></table><p class="nho">' + b.cpGhi.map(esc).join('<br>') + '</p></div>';
  h += '<div class="tcHai"><div class="the"><h3>Khách đến thay đổi theo lịch học</h3><table class="tcLl tcHs"><thead><tr><th></th><th scope="col">Ngày thường, sáng và chiều</th><th scope="col">Ngày thường, tối</th><th scope="col">Cuối tuần</th></tr></thead><tbody>' + b.heSo.map(function (r) { return '<tr' + (r[4] ? ' class="kq"' : '') + '><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1, 4).map(function (v) { var p = Math.round((v - 1) * 100); return '<td class="' + (p <= -5 ? 'do' : p >= 5 ? 'la' : '') + '">' + (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%</td>' }).join('') + '</tr>' }).join('') + '</tbody></table><p class="nho">' + esc(b.heSoGhi) + '</p></div>' +
    '<div class="the"><h3>Doanh thu đến từ giờ nào</h3>' + TC_CNS.map(function (c) { var g = b.gio[c]; return '<div class="tcGio"><span>' + c + '</span><div class="tcPb">' + ['#5B86C9', '#C9607F', '#9A8468'].map(function (m, i) { return '<i style="width:' + g[i] + '%;background:' + m + '">' + g[i] + '%</i>' }).join('') + '</div></div>' }).join('') + '<div class="tcChu"><span><i style="background:#5B86C9"></i>Ngày thường, sáng và chiều</span><span><i style="background:#C9607F"></i>Ngày thường, tối</span><span><i style="background:#9A8468"></i>Cuối tuần</span></div><p class="nho">Từ ' + esc(b.gioTu) + ' đến nay.</p>' +
    '<h3 class="tcCach">Đã thử trên số cũ</h3><table class="tcDong"><tr><td></td><td>Cách mới</td><td>Cách ở booth</td></tr>' + b.thu.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>' }).join('') + '</table></div></div>';
  return h;
}
// ---------- 5. Kế toán cần gì ----------
var TC_HD = { co: ['Có', 'la'], mail: ['Trong mail', 'cam'], thieu: ['Thiếu', 'do'], cho: ['Chưa tới', 'mo'], khong: ['Không có', 'mo'] }, TC_SUA = '';
function tcSuaMo(k) { TC_SUA = TC_SUA === k ? '' : k; veTc(); var f = $('tcForm'); if (f) f.scrollIntoView({ block: 'nearest' }); }
function tcGui(nut, a) {
  if (window.VP_TC) return;
  nut.disabled = true;
  api('btQL', ['', 'vpTcSua', a]).then(function (d) { TC = d; TC_LAY = Date.now(); TC_SUA = ''; veTc(); bao('Đã lưu', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
function tcO(id, ten, kieu, v) { return '<label for="' + id + '">' + ten + '<input id="' + id + '" type="' + kieu + '"' + (kieu === 'text' ? ' maxlength="40"' : '') + (id === 'tcLg' ? ' inputmode="numeric"' : '') + ' value="' + esc(v) + '"></label>'; }
function tcFormHD(k, ds) {
  var q = k.split('|'), loai = q[1] + '|' + q[2], th = q[3], ten = ds.filter(function (r) { return r[2] === loai })[0][0], g = function (key, tt) { return "tcGui(this,{viec:'hoa',k:'" + key + "',tt:'" + tt + "'})" };
  return '<div class="tcForm" id="tcForm"><b>Hoá đơn ' + esc(ten.charAt(0).toLowerCase() + ten.slice(1)) + ' ' + tcT(th).split('/')[0] + '</b><div class="vpNut"><button class="n chinh" onclick="' + g(loai + '|' + th, 'co') + '">Đã có</button><button class="n" onclick="' + g(loai + '|' + th, 'khong') + '">Tháng này không có</button><button class="n" onclick="' + g(loai, 'khong') + '">Không bao giờ có</button><button class="n" onclick="' + g(loai + '|' + th, '') + '">Bỏ đánh dấu</button></div></div>';
}
function tcKeToan() {
  var k = TC.keToan; if (!k) return '<div class="the"><p>Chưa có dữ liệu.</p></div>';
  var dem = function (t) { return k.hd.reduce(function (s, r) { return s + r[1].filter(function (x) { return x === t }).length }, 0) }, mail = dem('mail');
  var h = '<div class="the"><h3>Cần làm</h3>' + (k.viec.length ? '<div class="vpDs">' + k.viec.map(function (v) { return '<div class="vpViec m-' + v[0] + '"><b>' + esc(v[1]) + '</b><span class="nho">' + esc(v[2]) + '</span></div>' }).join('') + '</div>' : '<p class="nho">Không còn việc nào.</p>') + '</div>';
  h += '<div class="the"><h3>Hoá đơn cho kế toán</h3><p class="nho">Thiếu ' + dem('thieu') + (mail ? ' | còn trong mail ' + mail : '') + '. Bấm vào ô để đánh dấu.</p><table class="tcLl tcMt"><thead><tr><th></th>' + k.hdKy.map(function (x) { return '<th scope="col">' + tcT(x).split('/')[0] + '</th>' }).join('') + '</tr></thead><tbody>' +
    k.hd.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r[1].map(function (x, i) { var id = 'hoa|' + r[2] + '|' + k.hdKy[i]; return '<td><button class="' + TC_HD[x][1] + (TC_SUA === id ? ' on' : '') + '" aria-label="' + esc(r[0]) + ' ' + tcT(k.hdKy[i]) + ': ' + TC_HD[x][0] + '" onclick="tcSuaMo(\'' + id + '\')">' + TC_HD[x][0] + '</button></td>' }).join('') + '</tr>' }).join('') + '</tbody></table>' + (/^hoa/.test(TC_SUA) ? tcFormHD(TC_SUA, k.hd) : '') +
    '<p class="nho">"Có" lấy từ tệp hoá đơn trong Drive. Thuê CN1, CN2 là nhà của cá nhân, không có hoá đơn.</p></div>';
  h += '<div class="tcHai"><div class="the"><h3>Bảo hiểm 2 quản lý</h3><table class="tcDong">' + k.bh.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + tcSo(r[1]) + '</td><td class="' + r[3] + '">' + esc(r[2]) + (r[4] ? '<button class="link tcGhi" onclick="tcSuaMo(\'bh|' + r[4] + '\')">Ghi đã nộp</button>' : '') + '</td></tr>' }).join('') + '</table>' +
    (/^bh/.test(TC_SUA) ? '<div class="tcForm" id="tcForm"><b>Bảo hiểm ' + tcT(TC_SUA.slice(3)) + '</b><div class="tcOs">' + tcO('tcNgay', 'Ngày nộp', 'date', TC.homNay) + '</div><div class="vpNut"><button class="n chinh" onclick="tcGui(this,{viec:\'bh\',ky:\'' + TC_SUA.slice(3) + '\',ngay:$(\'tcNgay\').value})">Lưu</button><button class="n" onclick="tcSuaMo(TC_SUA)">Đóng</button></div></div>' : '') +
    '<p class="nho">Hạn nộp là ngày cuối tháng sau. Trang này chỉ ghi lại, không chuyển tiền.</p></div>';
  h += '<div class="the"><h3>Hợp đồng quản lý</h3><table class="tcDong">' + k.hdld.map(function (r) { return '<tr><td>' + esc(r[0]) + '<small>' + esc(r[1]) + '</small></td><td class="' + r[3] + '">' + esc(r[2]) + '<button class="link tcGhi" onclick="tcSuaMo(\'hd|' + r[4].id + '\')">Sửa</button></td></tr>' }).join('') + '</table>';
  if (/^hd/.test(TC_SUA)) { var x = k.hdld.filter(function (r) { return r[4].id === TC_SUA.slice(3) })[0][4];
    h += '<div class="tcForm" id="tcForm"><b>Hợp đồng ' + esc(x.ten) + '</b><div class="tcOs">' + tcO('tcSh', 'Số hợp đồng', 'text', x.so) + tcO('tcLg', 'Lương ghi trong hợp đồng', 'text', (x.luong || 0).toLocaleString('vi-VN')) + tcO('tcTu', 'Từ ngày', 'date', x.tu) + tcO('tcDen', 'Đến ngày', 'date', x.den) + '</div><label class="tcCk"><input type="checkbox" id="tcKy"' + (x.ky ? ' checked' : '') + '> Đã ký hai bên</label><div class="vpNut"><button class="n chinh" onclick="tcGui(this,{viec:\'hd\',id:\'' + x.id + '\',so:$(\'tcSh\').value,luong:+$(\'tcLg\').value.replace(/\\D/g,\'\'),tu:$(\'tcTu\').value,den:$(\'tcDen\').value,ky:$(\'tcKy\').checked?1:0})">Lưu</button><button class="n" onclick="tcSuaMo(TC_SUA)">Đóng</button></div></div>'; }
  return h + '<p class="nho">Nhắc trước 30, 7 và 1 ngày qua thông báo và email.</p></div></div>';
}
// ---------- biểu đồ (SVG, 1 trục, chạm/di chuột để xem số) ----------
function tcTruc(vs) {
  var mx = Math.max.apply(null, vs.concat([0])), mn = Math.min.apply(null, vs.concat([0])), b = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].map(function (x) { return x * 1e6 }).filter(function (x) { return (mx - mn) / x <= 5 })[0] || 1e9;
  return { mx: Math.ceil(mx / b) * b || b, mn: Math.floor(mn / b) * b, b: b };
}
function tcKhung(m, vs, ve, tip) {
  var W = 560, H = 220, L = 42, B = 24, T = 10, t = tcTruc(vs), y = function (v) { return T + (t.mx - v) / (t.mx - t.mn) * (H - T - B) }, bw = (W - L) / m.length, s = '';
  for (var v = t.mn; v <= t.mx + 1; v += t.b) s += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="' + (Math.abs(v) < 1 ? 'k0' : 'k') + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v / 1e6).toLocaleString('vi-VN').replace('-', '−') + '</text>';
  m.forEach(function (k, i) { if (i % 2 === (m.length - 1) % 2 || m.length < 8) s += '<text x="' + (L + bw * (i + .5)) + '" y="' + (H - 6) + '" text-anchor="middle">' + tcT(k) + '</text>'; });
  s += ve(function (i) { return L + bw * (i + .5) }, y, bw);
  m.forEach(function (k, i) { s += '<rect class="cham" x="' + (L + bw * i) + '" y="0" width="' + bw + '" height="' + (H - B) + '" data-tip="' + esc(tip(i)) + '" onpointerenter="tcTip(this)" onpointerdown="tcTip(this)" onpointerleave="tcTat(event)"/>'; });
  return '<div class="tcSvg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ theo tháng">' + s + '</svg><div class="tip" hidden></div></div>';
}
function tcTipChu(m, sr, tong) { return function (i) { var s = 0; return tcT(m[i]) + '|' + sr.map(function (x) { s += x.v[i] || 0; return x.v[i] == null ? '' : x.ten + ': ' + tcSo(x.v[i]) }).filter(Boolean).join('|') + (tong ? '|Cộng: ' + tcSo(s) : ''); } }
function tcCot(m, sr, chong) {
  var vs = chong ? m.map(function (k, i) { return sr.reduce(function (s, x) { return s + x.v[i] }, 0) }) : [].concat.apply([], sr.map(function (x) { return x.v }));
  return tcKhung(m, vs, function (x, y, bw) {
    var h = '', w = chong ? Math.min(24, bw * .6) : Math.min(14, bw * .36);
    m.forEach(function (k, i) {
      var s = 0; sr.forEach(function (r, j) {
        var v = r.v[i]; if (!v) return;
        var a = chong ? y(s + v) : y(Math.max(0, v)), b = chong ? y(s) : y(Math.min(0, v)), cuoi = !chong || sr.slice(j + 1).every(function (z) { return !z.v[i] }); s += v;
        h += '<rect x="' + (x(i) + (chong ? -w / 2 : (j - 1) * (w + 1) + 1)) + '" y="' + a + '" width="' + w + '" height="' + Math.max(1, b - a - (chong && !cuoi ? 0 : 0) - (chong && j ? 2 : 0)) + '" rx="' + (cuoi ? 3 : 0) + '" fill="' + r.mau + '"/>';
      });
    }); return h;
  }, tcTipChu(m, sr, chong));
}
function tcDuong(m, sr) {
  return tcKhung(m, [].concat.apply([], sr.map(function (x) { return x.v.filter(function (v) { return v != null }) })), function (x, y) {
    return sr.map(function (r) { var p = r.v.map(function (v, i) { return v == null ? null : [x(i), y(v)] }).filter(Boolean); if (!p.length) return ''; var c = p[p.length - 1]; return '<path d="M' + p.map(function (q) { return q.join(' ') }).join('L') + '" fill="none" stroke="' + r.mau + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="4.5" fill="' + r.mau + '" class="ch"/>'; }).join('');
  }, tcTipChu(m, sr));
}
function tcTip(r) {
  var k = r.closest('.tcSvg'), t = k.querySelector('.tip'), a = r.getBoundingClientRect(), b = k.getBoundingClientRect(), d = r.dataset.tip.split('|');
  t.innerHTML = '<b>' + esc(d[0]) + '</b>' + d.slice(1).map(function (x) { return '<span>' + esc(x) + '</span>' }).join(''); t.hidden = false;
  t.style.left = Math.max(0, Math.min(b.width - t.offsetWidth, a.left - b.left + a.width / 2 - t.offsetWidth / 2)) + 'px';
}
function tcTat(e) { if (e.pointerType === 'mouse') e.target.closest('.tcSvg').querySelector('.tip').hidden = true; }
