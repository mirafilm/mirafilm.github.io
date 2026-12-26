// 17/12 (Hào): tab Chốt ca = bản gọn của Dashboard DT (Tổng hợp tháng) + dự báo theo tuần có mùa vụ.
// Cách dự báo (đọc kỹ trước khi sửa):
//  1. Gom doanh thu chốt ca theo tuần (T2–CN) cho từng chi nhánh, bỏ 8 tuần đầu sau khi chi nhánh mở (khách tò mò, số cao bất thường).
//  2. Hệ số mùa của 1 tuần = DT tuần ÷ trung bình 9 tuần quanh nó (của chính chi nhánh đó) → tách mùa vụ khỏi xu hướng tăng/giảm.
//     Gộp mọi chi nhánh + mọi năm có số, lấy trung vị theo "khoá tuần": tuần ISO trong năm, riêng ±3 tuần quanh Tết tính theo khoảng cách tới Tết
//     (Tết đổi ngày mỗi năm). Khoá chỉ có 1 mẫu thì kéo hệ số về 1 một nửa (chưa đủ chắc).
//  3. Mức nền mỗi chi nhánh = TB 4 tuần đủ gần nhất sau khi chia hệ số mùa. Dự báo tuần = mức nền × hệ số mùa tuần đó.
//  4. Tuần/tháng đang chạy = số đã chốt + phần còn lại theo tỉ trọng thứ trong tuần (8 tuần gần nhất).
/* global lkKem, $, esc, tien, trieu, soHai, ngay, nd, cong, thuNgay, CN, MAU_CN, TQ, TQ_CN, bangDT, khungSvg, rong, cao, cotChong, bdBat, buocNhan, dongTip, ptDoi, chuGiai, veBd2, veBd3 */
/* exported bdDoi, bdKy, bdTu, veTqNoi, ccCaMo, ccCaHet, CC_KY */
var TET = ['2025-01-29', '2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03'];   // mùng 1 Tết âm lịch
function dbT2(s) { var x = nd(s); return cong(s, -((x.getDay() + 6) % 7)); }
function dbKhoa(t2) {   // khoá mùa vụ của tuần bắt đầu t2
  for (var i = 0; i < TET.length; i++) { var off = Math.round((nd(t2) - nd(dbT2(TET[i]))) / 6048e5); if (off >= -3 && off <= 3) return 'tet' + off; }
  var d = nd(t2); d.setDate(d.getDate() + 3); var y = new Date(d.getFullYear(), 0, 4); return 'w' + (1 + Math.round(((d - y) / 864e5 - 3 + (y.getDay() + 6) % 7) / 7));
}
function duBao(DT, cuoi) {
  var tuan = {}, mo = {}, ngays = Object.keys(DT).sort();
  ngays.forEach(function (n) { CN.forEach(function (c) { var v = DT[n][c]; if (v == null) return; if (!mo[c] && v > 0) mo[c] = n; if (!mo[c]) return; var t = dbT2(n), x = tuan[c] = tuan[c] || {}; x[t] = (x[t] || 0) + v; }); });
  var t2Nay = dbT2(cuoi), tile = {}, mau = {};
  CN.forEach(function (c) {
    var ser = tuan[c] || {}, ks = Object.keys(ser).sort().filter(function (k) { return k < t2Nay && k >= cong(mo[c], 56) });
    ks.forEach(function (k, i) { var win = ks.slice(Math.max(0, i - 4), i + 5); if (win.length < 5) return; var tb = win.reduce(function (s, x) { return s + ser[x] }, 0) / win.length; if (tb > 0) (mau[dbKhoa(k)] = mau[dbKhoa(k)] || []).push(ser[k] / tb); });
    // tỉ trọng thứ trong tuần (T2..CN), 8 tuần đủ gần nhất
    var w = [0, 0, 0, 0, 0, 0, 0], tg = 0; Object.keys(ser).sort().filter(function (k) { return k < t2Nay }).slice(-8).forEach(function (k) { for (var j = 0; j < 7; j++) { var v = (DT[cong(k, j)] || {})[c] || 0; w[j] += v; tg += v; } });
    tile[c] = tg ? w.map(function (x) { return x / tg }) : [1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7];
  });
  var heSo = {}; Object.keys(mau).forEach(function (k) { var a = mau[k].slice().sort(function (x, y) { return x - y }), m = a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; heSo[k] = { h: 1 + (m - 1) * a.length / (a.length + 1), n: a.length }; });
  var hs = function (t2) { var x = heSo[dbKhoa(t2)]; return x ? x.h : 1; };
  var nen = {}; CN.forEach(function (c) {
    var ser = tuan[c] || {}, ks = Object.keys(ser).sort().filter(function (k) { return k < t2Nay && k >= cong(mo[c], 21) }).slice(-4);
    nen[c] = ks.length ? ks.reduce(function (s, k) { return s + ser[k] / hs(k) }, 0) / ks.length : 0;
  });
  var tuanDb = function (t2, c) { return nen[c] * hs(t2); };
  var ngayDb = function (n, c) { var t2 = dbT2(n); return tuanDb(t2, c) * tile[c][Math.round((nd(n) - nd(t2)) / 864e5)]; };
  return { tuan: tuan, heSo: heSo, hs: hs, nen: nen, tuanDb: tuanDb, ngayDb: ngayDb, mo: mo };
}
function veTqNoi() {
  var d = TQ, DT = bangDT(), i;
  var tong = function (n, cn) { var x = DT[n]; if (!x) return 0; return cn ? (x[cn] || 0) : CN.reduce(function (s, c) { return s + (x[c] || 0) }, 0); };
  var sum = function (tu, den, cn) { var s = 0, n = tu; while (n <= den) { s += tong(n, cn); n = cong(n, 1); } return s; };
  var cuoi = Object.keys(DT).sort().pop() || d.hom, hom = d.hom, dn = nd(cuoi), t2 = dbT2(cuoi), db = duBao(DT, cuoi);
  var dauT = cuoi.slice(0, 8) + '01', dTr = nd(dauT); dTr.setMonth(dTr.getMonth() - 1); var dauTr = ngay(dTr), nTr = cong(dauTr, dn.getDate() - 1); if (nTr.slice(0, 7) !== dauTr.slice(0, 7)) nTr = cong(dauT, -1);
  var cuoiThang = ngay(new Date(dn.getFullYear(), dn.getMonth() + 1, 0)), namTr = function (s) { return String(+s.slice(0, 4) - 1) + s.slice(4) };
  var thang = sum(dauT, cuoi), thangTr = sum(dauTr, nTr), namT = sum(namTr(dauT), namTr(cuoi)), conLai = 0, n;
  for (n = cong(cuoi, 1); n <= cuoiThang; n = cong(n, 1)) CN.forEach(function (c) { conLai += db.ngayDb(n, c) });
  var dbThang = thang + conLai, coNamTr = Object.keys(DT).some(function (x) { return x <= namTr(cuoi) && x >= namTr(dauT) });
  // 1. Nhanh: hôm nay | tuần này | tháng này, so cùng số ngày kỳ trước (như mục 1 Dashboard DT)
  var dong = function (c, ten) {
    var hn = tong(hom, c), tu = sum(t2, cuoi, c), tuTr = sum(cong(t2, -7), cong(cuoi, -7), c), th = sum(dauT, cuoi, c), thTr = sum(dauTr, nTr, c);
    return '<tr' + (c ? '' : ' class="ccTong"') + '><td>' + (c ? '<i class="ccCham" style="background:' + MAU_CN[c] + '"></i>' : '') + ten + '</td><td class="r">' + (DT[hom] && (c ? DT[hom][c] != null : 1) ? soHai(hn) : '<span class="nho">chưa chốt</span>') + '</td>' +
      '<td class="r">' + soHai(tu) + '<small>' + ptDoi(tu, tuTr) + '</small></td><td class="r">' + soHai(th) + '<small>' + ptDoi(th, thTr) + '</small></td></tr>';
  };
  var h = '<h2>Doanh thu chốt ca</h2><p class="nho ghiChu" style="margin:-8px 0 14px">Số chốt ca của 3 chi nhánh (booth, self-booth, in thêm, phụ kiện), cập nhật vài phút sau khi ca chốt' + (d.cap ? ', lần cuối ' + esc(d.cap.slice(11, 16) + ' ' + thuNgay(d.cap)) : '') + '. % so với cùng số ngày của kỳ trước.</p>';
  h += '<div class="the ccNhanh"><table class="tdtSo"><tr><th></th><th class="r">Hôm nay</th><th class="r">Tuần này</th><th class="r">Tháng ' + (dn.getMonth() + 1) + '</th></tr>' + CN.map(function (c) { return dong(c, c) }).join('') + (CN.length > 1 ? dong('', 'Tổng') : '') + '</table></div>';
  h += '<div class="kpi ccKpi"><div><span>Tháng ' + (dn.getMonth() + 1) + ' đến ' + thuNgay(cuoi).slice(3) + '</span><b>' + trieu(thang) + '</b><span>' + ptDoi(thang, thangTr) + ' so cùng kỳ tháng trước</span></div>' +
    '<div><span>Dự báo cả tháng</span><b>' + trieu(dbThang) + '</b><span>còn ' + trieu(conLai) + ' | theo mùa vụ</span></div>' +
    (coNamTr ? '<div class="pc2"><span>Cùng kỳ năm trước</span><b>' + trieu(namT) + '</b><span>' + ptDoi(thang, namT) + ' năm nay</span></div>' : '') + '</div>';
  h += '<div class="the"><div id="bdDau"></div><div id="bdGiai"></div><div class="bd" id="bd1"></div><div id="ccTuanDb"></div></div>';
  h += '<div class="the" id="ccNgay"></div>';
  h += '<details class="the ccThem"' + (window.CC_THEM ? ' open' : '') + ' ontoggle="CC_THEM=this.open;if(this.open){veBd2(CC_DT,CC_CUOI);veBd3(CC_DT,CC_CUOI)}"><summary><h3>Từng chi nhánh: theo ngày, theo máy</h3></summary>' +
    '<div class="chip" style="margin-top:12px">' + CN.map(function (c) { return '<button class="' + (TQ_CN === c ? 'on' : '') + '" onclick="TQ_CN=\'' + c + '\';veTqNoi()"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:7px;background:' + MAU_CN[c] + '"></i>' + c + '</button>' }).join('') + '</div>' +
    '<h3>' + TQ_CN + ': doanh thu ngày, 30 ngày</h3>' + chuGiai([[MAU_CN[TQ_CN], 'Doanh thu ngày'], ['gach', 'Cùng thứ tuần trước']]) + '<div class="bd" id="bd2"></div>' +
    '<h3 style="margin-top:18px">' + TQ_CN + ': từng máy, 14 ngày</h3><div id="cg3"></div><div class="bd" id="bd3"></div></details>';
  h += '<p class="nho ghiChu ccCach">Cách dự báo: mỗi tuần trong năm có 1 hệ số mùa (lễ, Tết, thi học kì, nghỉ hè) tính từ số thật các năm trước của mọi chi nhánh, bỏ 8 tuần đầu khi chi nhánh mới mở. Dự báo = mức 4 tuần gần nhất (đã bỏ mùa) × hệ số tuần cần dự báo. Tuần chỉ có 1 năm số liệu thì hệ số giảm một nửa cho chắc. Dự báo ngày = dự báo tuần chia theo thứ của 8 tuần gần nhất, dự báo tháng = cộng các ngày.</p>';
  $('cc').innerHTML = h; veCcNgay();
  window.CC_DT = DT; window.CC_CUOI = cuoi;
  BD_D = { DT: DT, cuoi: cuoi, tong: tong, db: db, dau: Object.keys(DT).sort()[0] || cuoi }; veBdDau(); veBd1Db();
  if (window.CC_THEM) { veBd2(DT, cuoi); veBd3(DT, cuoi); }
}
// 26/12 (Hào: xem doanh thu theo ca, từng ngày, từng chi nhánh): bảng ngày.
//   Cả 3 chi nhánh: mỗi ngày 1 hàng, bấm ngày thì bung Ca 1, 2, 3 ngay bên dưới. Chọn 1 chi nhánh: 3 ca thành 3 cột.
//   Số từng ca (c1–c3) cùng nguồn với số ngày nên cộng 3 ca luôn bằng cả ngày. Máy chủ chưa gửi (null) thì không bung, không coi là 0đ.
var CC_CN = '', CC_KY = '14', CC_MO = {};
function ccCaMo(n) { CC_MO[n] = !CC_MO[n]; veCcNgay('[data-ngay="' + n + '"]'); }
function ccCaHet(mo) { CC_MO = {}; if (mo) [].forEach.call(document.querySelectorAll('#ccNgay [data-ngay]'), function (b) { CC_MO[b.getAttribute('data-ngay')] = true }); veCcNgay('.ccHet'); }
function veCcNgay(giu) {
  var el = $('ccNgay'); if (!el) return;
  var M = {}, ph = {}, hom = TQ.hom, cuoi = hom, i, n, ds = [], mot = CN.length === 1 ? CN[0] : CN.indexOf(CC_CN) >= 0 ? CC_CN : '';
  TQ.dt.forEach(function (r) { (M[r.ngay] = M[r.ngay] || {})[r.cn] = { t: r.tong, ca: r.c1 == null ? null : [r.c1, r.c2, r.c3] }; });
  TQ.may.forEach(function (r) { if (!mot || r.cn === mot) ph[r.ngay] = (ph[r.ngay] || 0) + r.so; });
  if (!M[hom]) cuoi = Object.keys(M).sort().pop() || hom;
  var dau = hom.slice(0, 8) + '01', tu = CC_KY === '14' ? cong(cuoi, -13) : CC_KY === 'thang' ? dau : cong(dau, -1).slice(0, 8) + '01';
  for (n = CC_KY === 'truoc' ? cong(dau, -1) : CC_KY === 'thang' ? hom : cuoi; n >= tu; n = cong(n, -1)) ds.push(n);
  var o = function (n, c, k) { var x = (M[n] || {})[c]; return !x ? null : k == null ? x.t : x.ca ? x.ca[k] : null; };
  var gom = function (n, k) { var s = null; CN.forEach(function (c) { var v = o(n, c, k); if (v != null) s = (s || 0) + v; }); return s; };
  var so = function (v, d) { return '<td class="r">' + (v == null ? '<span class="nho">–</span>' : !v ? '<span class="nho">0</span>' : d ? lkKem('ds', d, soHai(v)) : soHai(v)) + '</td>'; };
  var dam = function (v, d) { return so(v, d).replace('class="r"', 'class="r ccT"'); };
  var oPh = function (n) { return '<td class="r">' + (ph[n] ? lkKem('ph', mot ? { cn: mot, ngay: n } : { ngay: n }, ph[n]) : '') + '</td>'; };
  var lop = function (n) { var w = nd(n).getDay(); return w === 0 || w === 6 ? ' class="cuoiTuan"' : ''; };
  // trung bình 1 ngày: bỏ hôm nay (ca chưa chốt đủ) và ngày không có số
  var tb = function (f) { var s = 0, m = 0; ds.forEach(function (n) { if (n === hom) return; var v = f(n); if (v != null) { s += v; m++; } }); return m ? Math.round(s / m / 1e4) * 1e4 : null; };
  var coCa = ds.some(function (n) { return mot ? o(n, mot, 0) != null : gom(n, 0) != null }), r = '', cot;
  if (mot) {
    cot = ['Ca 1', 'Ca 2', 'Ca 3', 'Tổng'];
    r += '<tr class="ccTb"><td>TB ngày</td>' + [0, 1, 2].map(function (k) { return so(tb(function (n) { return o(n, mot, k) })) }).join('') + dam(tb(function (n) { return o(n, mot) })) + '<td></td></tr>';
    r += ds.map(function (n) { return '<tr' + lop(n) + '><td class="thu">' + thuNgay(n) + '</td>' + [0, 1, 2].map(function (k) { return so(o(n, mot, k), { cn: mot, ngay: n, ca: 'Ca ' + (k + 1) }) }).join('') + dam(o(n, mot), { cn: mot, ngay: n }) + oPh(n) + '</tr>' }).join('');
  } else {
    cot = CN.concat(['Tổng']);
    r += '<tr class="ccTb"><td>TB ngày</td>' + CN.map(function (c) { return so(tb(function (n) { return o(n, c) })) }).join('') + dam(tb(function (n) { return gom(n) })) + '<td></td></tr>';
    ds.forEach(function (n) {
      var bung = gom(n, 0) != null, mo = bung && CC_MO[n];
      r += '<tr' + lop(n) + '><td class="thu">' + (bung ? '<button class="ccNut" data-nut="tu-do" data-ngay="' + n + '" aria-expanded="' + !!mo + '" onclick="ccCaMo(\'' + n + '\')">' + thuNgay(n) + '</button>' : thuNgay(n)) + '</td>' +
        CN.map(function (c) { return so(o(n, c), { cn: c, ngay: n }) }).join('') + dam(gom(n)) + oPh(n) + '</tr>';
      if (mo) for (i = 0; i < 3; i++) r += '<tr class="ccCa"><td>Ca ' + (i + 1) + '</td>' + CN.map(function (c) { return so(o(n, c, i), { cn: c, ngay: n, ca: 'Ca ' + (i + 1) }) }).join('') + dam(gom(n, i)) + '<td></td></tr>';
    });
  }
  var chon = function (ten, bien, d, v) { return '<select aria-label="' + ten + '" onchange="' + bien + '=this.value;veCcNgay()">' + d.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select>'; };
  var het = Object.keys(CC_MO).some(function (n) { return CC_MO[n] && ds.indexOf(n) >= 0 });
  el.innerHTML = '<div class="ccDau"><h3>Theo ngày, theo ca</h3>' + (!mot && coCa ? '<button class="n ccHet" data-nut="tu-do" onclick="ccCaHet(' + !het + ')">' + (het ? 'Thu gọn' : 'Mở hết ca') + '</button>' : '') + '</div>' +
    '<div class="chip locTq">' + (CN.length > 1 ? chon('Chi nhánh', 'CC_CN', [['', 'Cả ' + CN.length + ' chi nhánh']].concat(CN.map(function (c) { return [c, c] })), mot) : '') +
    chon('Thời gian', 'CC_KY', [['14', '14 ngày'], ['thang', 'Tháng này'], ['truoc', 'Tháng trước']], CC_KY) + '</div>' +
    '<table class="tdtSo ccBang"><tr><th>Ngày</th>' + cot.map(function (x) { return '<th class="r">' + x + '</th>' }).join('') + '<th class="r"><span class="soDai">Phiên máy booth</span><span class="soNgan">Phiên</span></th>' + '</tr>' + r + '</table>' +
    '<p class="nho ccGhi">' + (coCa ? (mot ? '' : 'Bấm vào ngày để xem từng ca. ') + 'Ca chưa chốt mới có tiền cọc đặt lịch. TB ngày không tính hôm nay.' : 'Chưa có số từng ca.') + '</p>';
  if (giu) { var f = el.querySelector(giu); if (f) f.focus({ preventScroll: true }); }
}
// 26/12 (Hào: đổi biểu đồ ngày | tuần | tháng, tự chọn khoảng, giữ dự báo). Mỗi cột = 1 kỳ {tu, den}.
//   Dự báo 1 kỳ = tổng db.ngayDb các ngày sau ngày chốt cuối, nên cộng ngày = tuần = tháng = thẻ "Dự báo cả tháng".
//   BD_TOI: số kỳ dự báo thêm. Tuần giữ 6 như cũ; tháng chỉ 2 vì mức nền là 4 tuần gần nhất, xa hơn nữa thì đoán mò.
var BD_KIEU = 'tuan', BD_KY = { ngay: '30', tuan: '12', thang: '12' }, BD_R = {}, BD_TOI = { ngay: 7, tuan: 6, thang: 2 }, BD_DAI = 92, BD_D = null;
var BD_TEN = { ngay: 'ngày', tuan: 'tuần', thang: 'tháng' };
var BD_CHON = {
  ngay: [['14', '14 ngày'], ['30', '30 ngày'], ['90', '90 ngày'], ['nay', 'Tháng này'], ['truoc', 'Tháng trước'], ['tu', 'Tự chọn']],
  tuan: [['12', '12 tuần'], ['26', '26 tuần'], ['52', '52 tuần'], ['tu', 'Tự chọn']],
  thang: [['12', '12 tháng'], ['nam', 'Năm nay'], ['het', 'Tất cả'], ['tu', 'Tự chọn']]
};
function bdDau(kieu, n) { return kieu === 'tuan' ? dbT2(n) : kieu === 'thang' ? n.slice(0, 8) + '01' : n; }   // ngày đầu của kỳ chứa n
function bdNhay(kieu, a, k) { if (kieu !== 'thang') return cong(a, k * (kieu === 'tuan' ? 7 : 1)); var d = nd(a); return ngay(new Date(d.getFullYear(), d.getMonth() + k, 1)); }
function bdThang(a) { return 'T' + +a.slice(5, 7) + '/' + a.slice(2, 4); }
function bdXa(kieu) { return bdNhay(kieu, bdDau(kieu, BD_D.cuoi), BD_TOI[kieu]); }
function bdHan(kieu) { var x = bdXa(kieu); return [bdDau(kieu, BD_D.dau), kieu === 'ngay' ? [x, cong(bdNhay('thang', TQ.hom, 1), -1)].sort()[1] : x]; }   // kỳ sớm nhất có số, kỳ xa nhất dự báo được (theo ngày: ít nhất tới hết tháng này)
function bdKhoang(kieu) {   // [kỳ đầu, kỳ cuối, có bị cắt bớt?]; chi nhánh mới mở thì bắt đầu từ kỳ đầu tiên có số
  var r = bdKhoang0(kieu), dau = bdHan(kieu)[0]; if (r[0] < dau) r[0] = dau < r[1] ? dau : r[1]; return r;
}
function bdKhoang0(kieu) {
  var ky = BD_KY[kieu], han = bdHan(kieu), nay = bdDau(kieu, BD_D.cuoi), hom = TQ.hom, r;
  if (ky === 'tu' && BD_R[kieu]) { r = BD_R[kieu].slice().sort(); if (kieu === 'ngay' && cong(r[0], BD_DAI - 1) < r[1]) return [cong(r[1], 1 - BD_DAI), r[1], 1]; return r; }
  if (ky === 'nay') return [bdDau('thang', hom), cong(bdNhay('thang', hom, 1), -1)];
  if (ky === 'truoc') return [bdNhay('thang', hom, -1), cong(bdDau('thang', hom), -1)];
  if (ky === 'nam') return [hom.slice(0, 5) + '01-01', [hom.slice(0, 5) + '12-01', han[1]].sort()[0]];
  if (ky === 'het') return han;
  return [bdNhay(kieu, nay, 1 - +ky), bdXa(kieu)];
}
function bdDoi(kieu) { BD_KIEU = kieu; veBdDau('[data-kieu="' + kieu + '"]'); veBd1Db(); }
function bdKy(v) { if (v === 'tu') BD_R[BD_KIEU] = bdKhoang(BD_KIEU).slice(0, 2); BD_KY[BD_KIEU] = v; veBdDau('.bdKy'); veBd1Db(); }
function bdTu(i, v) {   // ô ngày đang gõ dở (năm 0002…) hoặc ngoài khoảng có số thì chưa vẽ
  var han = bdHan(BD_KIEU); if (!v || v < han[0] || v > han[1]) return;
  BD_R[BD_KIEU][i] = v; veBd1Db();
}
function veBdDau(giu) {
  var el = $('bdDau'), k = BD_KIEU, han = bdHan(k), r = BD_R[k], o = function (i) {
    var ten = i ? 'Đến ' : 'Từ ', ds = '', a;
    if (k === 'ngay') return '<label>' + ten + '<input type="date" value="' + r[i] + '" min="' + han[0] + '" max="' + han[1] + '" onchange="bdTu(' + i + ',this.value)" onblur="this.value=BD_R.ngay[' + i + ']"></label>';
    for (a = han[1]; a >= han[0]; a = bdNhay(k, a, -1)) ds += '<option value="' + a + '"' + (a === r[i] ? ' selected' : '') + '>' + (k === 'thang' ? 'Tháng ' + +a.slice(5, 7) + '/' + a.slice(0, 4) : thuNgay(a).slice(3) + ' – ' + thuNgay(cong(a, 6)).slice(3) + '/' + cong(a, 6).slice(2, 4)) + '</option>';
    return '<label>' + ten + '<select onchange="bdTu(' + i + ',this.value)">' + ds + '</select></label>';
  };
  el.innerHTML = '<h3>Doanh thu theo ' + BD_TEN[k] + ' | ' + (CN.length > 1 ? CN.length + ' chi nhánh' : CN[0]) + ' + dự báo</h3><div class="bdLoc"><div class="bdKieu" role="group" aria-label="Xem theo">' +
    ['ngay', 'tuan', 'thang'].map(function (x) { return '<button data-nut="tu-do" data-kieu="' + x + '" aria-pressed="' + (x === k) + '" onclick="bdDoi(\'' + x + '\')">' + BD_TEN[x].charAt(0).toUpperCase() + BD_TEN[x].slice(1) + '</button>' }).join('') + '</div>' +
    '<select class="bdKy" aria-label="Khoảng thời gian" onchange="bdKy(this.value)">' + BD_CHON[k].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === BD_KY[k] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select></div>' +
    (BD_KY[k] === 'tu' ? '<div class="bdTu">' + o(0) + o(1) + '</div>' : '');
  if (giu) { var f = el.querySelector(giu); if (f) f.focus({ preventScroll: true }); }
}
// cột đặc = đã chốt; viền nét đứt = dự báo (phần còn lại của kỳ đang chạy + các kỳ tới); chấm xám = cùng kỳ năm trước
function veBd1Db() {
  var DT = BD_D.DT, cuoi = BD_D.cuoi, tong = BD_D.tong, db = BD_D.db, kieu = BD_KIEU, ten = BD_TEN[kieu], kh = bdKhoang(kieu), ds = [], a, n, i;
  var gom = function (tu, den, co) { var s = 0; for (var n = tu; n <= den; n = cong(n, 1)) if (DT[n]) { co.co = 1; s += tong(n); } return s; };
  var cung = function (tu, den) { var c = {}, s = tu < BD_D.dau && kieu !== 'ngay' ? 0 : gom(tu, den, c); return c.co ? s : null; };   // kỳ chỉ có số nửa chừng thì không so
  for (a = kh[0]; a <= kh[1]; a = bdNhay(kieu, a, 1)) {
    var x = { tu: a, den: cong(bdNhay(kieu, a, 1), -1), v: {}, t: 0, db: 0, toi: a > cuoi }; x.dang = !x.toi && x.den >= cuoi;
    CN.forEach(function (c) { x.v[c] = 0; for (n = a; n <= x.den; n = cong(n, 1)) if (n <= cuoi) x.v[c] += tong(n, c); else if (x.toi) x.v[c] += db.ngayDb(n, c); else x.db += db.ngayDb(n, c); x.t += x.v[c]; });
    x.ca = x.t + x.db; x.xong = x.den <= cuoi && x.den < TQ.hom && x.tu >= BD_D.dau;   // kỳ đủ ngày: hôm nay còn ca chưa chốt nên kỳ chứa hôm nay chưa tính là xong
    x.nt = kieu === 'thang' ? cung(bdNhay('thang', a, -12), cong(bdNhay('thang', a, -11), -1)) : cung(cong(a, -364), cong(x.den, -364));
    if (x.xong) { var tr = kieu === 'thang' ? bdNhay('thang', a, -1) : cong(a, -7); x.tr = cung(tr, kieu === 'thang' ? cong(a, -1) : cong(x.den, -7)); }
    ds.push(x);
  }
  var qua = ds.filter(function (t) { return !t.toi }), toi = ds.filter(function (t) { return t.toi }), xong = qua.filter(function (t) { return t.xong }), coDb = toi.length || qua.some(function (t) { return t.db });
  var N = ds.length, cham = (rong('bd1') - 54) / N >= 4;   // cột quá mảnh thì bỏ chấm năm trước, bấm vào cột vẫn thấy số
  $('bdGiai').innerHTML = chuGiai(CN.map(function (c) { return [MAU_CN[c], c] }).concat(coDb ? [['db', 'Dự báo']] : [], cham && ds.some(function (t) { return t.nt != null }) ? [['nt', kieu === 'ngay' ? 'Năm trước (cùng thứ)' : 'Cùng ' + ten + ' năm trước']] : []));
  var mx = Math.max.apply(null, ds.map(function (t) { return Math.max(t.ca, cham && t.nt || 0) }).concat([1])), k = khungSvg('bd1', rong('bd1'), cao(260), mx), cw = (k.W - k.L - k.R) / N, bw = Math.min(cw * .62, 36), s = '';
  var vien = bw < 5 ? 'fill="rgba(212,169,94,.38)"' : 'fill="rgba(212,169,94,.10)" stroke="rgba(212,169,94,.55)" stroke-dasharray="3 3"', bo = Math.min(4, bw / 2), nhan = kieu === 'thang' ? 48 : 44;
  // ghi số trên 1 cột: tuần/tháng đang chạy; xem ngày hoặc khoảng đã qua thì cột đã chốt cao nhất
  var noi = kieu === 'ngay' ? -1 : ds.findIndex(function (t) { return t.dang }); if (noi < 0) noi = (qua.length ? qua : ds).reduce(function (m, t, i) { return t.ca > ds[m].ca ? i : m }, 0);
  if (toi.length) s += '<rect x="' + (k.L + cw * qua.length) + '" y="' + k.T + '" width="' + cw * toi.length + '" height="' + (k.H - k.T - k.B) + '" fill="rgba(233,230,215,.03)"/>';
  ds.forEach(function (t, i) {
    var x = k.L + cw * i + (cw - bw) / 2, w = nd(t.tu).getDay(), neo = N - 1 - i;
    if (kieu === 'ngay' && (w === 0 || w === 6)) s += '<rect x="' + (k.L + cw * i) + '" y="' + k.T + '" width="' + cw + '" height="' + (k.H - k.T - k.B) + '" fill="rgba(212,169,94,.045)"/>';
    if (t.toi) s += '<rect x="' + x + '" y="' + k.y(t.t) + '" width="' + bw + '" height="' + Math.max(0, k.y(0) - k.y(t.t)) + '" rx="' + bo + '" ' + vien + '/>';
    else s += cotChong(x, bw, k, CN.map(function (c) { return [t.v[c], MAU_CN[c]] }));
    if (t.db) s += '<rect x="' + x + '" y="' + k.y(t.ca) + '" width="' + bw + '" height="' + Math.max(0, k.y(t.t) - k.y(t.ca) - 2) + '" rx="' + bo + '" ' + vien + '/>';
    if (cham && t.nt != null) s += '<circle cx="' + (x + bw / 2) + '" cy="' + k.y(t.nt) + '" r="' + Math.max(1.2, Math.min(3.2, cw * .3)).toFixed(1) + '" fill="#B9AEA6" stroke="#1F0E0B" stroke-width="' + (cw < 8 ? .8 : 1.5) + '"/>';
    if (neo % buocNhan(N, k.W, nhan) === 0) s += '<text class="truc" x="' + (x + bw / 2) + '" y="' + (k.H - 8) + '" text-anchor="' + (neo * cw < 14 ? 'end' : 'middle') + '"' + (neo * cw < 14 ? ' dx="' + (bw / 2 + 6) + '"' : '') + '>' + (kieu === 'thang' ? bdThang(t.tu) : thuNgay(t.tu).slice(3)) + '</text>';
  });
  var tn = ds[noi], xn = k.L + cw * (noi + .5), sat = xn > k.W - 34; if (tn && tn.ca) s += '<text class="truc" x="' + (sat ? k.W - k.R : Math.max(xn, k.L + 18)) + '" y="' + (Math.min(k.y(tn.ca), cham && tn.nt != null ? k.y(tn.nt) - 4 : 1e4) - 6) + '" text-anchor="' + (sat ? 'end' : 'middle') + '" style="fill:var(--chu);paint-order:stroke;stroke:#1F0E0B;stroke-width:4px">' + trieu(tn.ca) + '</text>';
  $('bd1').innerHTML = '<svg viewBox="0 0 ' + k.W + ' ' + k.H + '" role="img" aria-label="Doanh thu theo ' + ten + ', cột chồng theo chi nhánh' + (toi.length ? ', kèm dự báo ' + toi.length + ' ' + ten + ' tới' : '') + '">' + k.luoi + s + '<rect id="bd1Hl" fill="rgba(233,230,215,.06)" width="0" height="0"/></svg>';
  bdBat('bd1', N, k, function (i) {
    var hl = $('bd1Hl'); if (i < 0) { hl.setAttribute('width', 0); return; } hl.setAttribute('x', k.L + cw * i); hl.setAttribute('y', k.T); hl.setAttribute('width', cw); hl.setAttribute('height', k.H - k.T - k.B);
    var t = ds[i], hsx = kieu === 'tuan' && db.heSo[dbKhoa(t.tu)], tron = function (v) { return Math.round(v / 1e4) * 1e4 }, nam = t.den.slice(0, 4) !== TQ.hom.slice(0, 4) ? '/' + t.den.slice(0, 4) : '';
    var dau = kieu === 'ngay' ? thuNgay(t.tu) + nam : kieu === 'tuan' ? 'Tuần ' + thuNgay(t.tu) + ' – ' + thuNgay(t.den) + nam : 'Tháng ' + +t.tu.slice(5, 7) + '/' + t.tu.slice(0, 4);
    return '<b>' + dau + (t.toi ? ' (dự báo)' : kieu === 'ngay' ? t.tu === TQ.hom ? ' (hôm nay, ca đã chốt)' : '' : t.dang && t.den >= TQ.hom ? ' (đang chạy)' : '') + '</b>' + CN.slice().reverse().map(function (c) { return dongTip(MAU_CN[c], c, tron(t.v[c])) }).join('') +
      (t.db ? dongTip('', 'Dự báo phần còn lại', tron(t.db)) : '') + '<div class="tong"><span>Tổng</span><span>' + tien(tron(t.ca)) + '</span></div>' +
      (t.tr && t.t ? '<div><span>So ' + (kieu === 'ngay' ? thuNgay(cong(t.tu, -7)) : ten + ' trước') + '</span><span>' + ptDoi(t.t, t.tr) + '</span></div>' : '') +
      (t.nt != null ? dongTip('', kieu === 'ngay' ? thuNgay(cong(t.tu, -364)) + '/' + cong(t.tu, -364).slice(0, 4) : 'Cùng ' + ten + ' năm trước', t.nt) : '') + (hsx ? '<div><span>Hệ số mùa</span><span>' + hsx.h.toFixed(2).replace('.', ',') + ' <small class="nho">' + hsx.n + ' mẫu</small></span></div>' : '');
  });
  // dòng chữ dưới biểu đồ: đã chốt trong khoảng đang xem, rồi phần dự báo; tuần nào cao/thấp bất thường
  var cg = function (d) { return d.reduce(function (s, t) { return s + t.t }, 0) }, dong = [];
  if (qua.length) dong.push('Đã chốt: ' + trieu(cg(qua)) + (xong.length > 1 ? ' | TB ' + trieu(cg(xong) / xong.length) + '/' + ten : ''));
  var phu = kieu === 'tuan' ? toi.map(function (t) { var x = db.heSo[dbKhoa(t.tu)]; return x && Math.abs(x.h - 1) >= .12 ? thuNgay(t.tu).slice(3) + ' ' + (x.h > 1 ? '▲' : '▼') + Math.round(Math.abs(x.h - 1) * 100) + '%' : '' }).filter(Boolean) : [];
  if (toi.length) dong.push(toi.length + ' ' + ten + ' tới: ' + trieu(cg(toi)) + (phu.length ? ' | mùa vụ: ' + phu.join(', ') : kieu === 'thang' && toi.length > 1 ? ' | ' + toi.map(function (t) { return bdThang(t.tu) + ' ' + trieu(t.t) }).join(', ') : ''));
  if (kh[2]) dong.push('Xem theo ngày tối đa ' + BD_DAI + ' ngày, đang hiện từ ' + thuNgay(kh[0]).slice(3) + '. Khoảng dài hơn thì chọn Tuần hoặc Tháng.');
  $('ccTuanDb').innerHTML = dong.map(function (x) { return '<p class="nho ccDbDong">' + x + '</p>' }).join('');
}
