// 17/12 (Hào): tab Chốt ca = bản gọn của Dashboard DT (Tổng hợp tháng) + dự báo theo tuần có mùa vụ.
// Cách dự báo (đọc kỹ trước khi sửa):
//  1. Gom doanh thu chốt ca theo tuần (T2–CN) cho từng chi nhánh, bỏ 8 tuần đầu sau khi chi nhánh mở (khách tò mò, số cao bất thường).
//  2. Hệ số mùa của 1 tuần = DT tuần ÷ trung bình 9 tuần quanh nó (của chính chi nhánh đó) → tách mùa vụ khỏi xu hướng tăng/giảm.
//     Gộp mọi chi nhánh + mọi năm có số, lấy trung vị theo "khoá tuần": tuần ISO trong năm, riêng ±3 tuần quanh Tết tính theo khoảng cách tới Tết
//     (Tết đổi ngày mỗi năm). Khoá chỉ có 1 mẫu thì kéo hệ số về 1 một nửa (chưa đủ chắc).
//  3. Mức nền mỗi chi nhánh = TB 4 tuần đủ gần nhất sau khi chia hệ số mùa. Dự báo tuần = mức nền × hệ số mùa tuần đó.
//  4. Tuần/tháng đang chạy = số đã chốt + phần còn lại theo tỉ trọng thứ trong tuần (8 tuần gần nhất).
/* global lkKem, $, esc, tien, trieu, soHai, ngay, nd, cong, thuNgay, CN, MAU_CN, TQ, TQ_CN, bangDT, khungSvg, rong, cao, cotChong, bdBat, buocNhan, dongTip, ptDoi, chuGiai, veBd2, veBd3 */
/* exported veTqNoi, ccCaMo, ccCaHet, CC_KY */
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
  h += '<div class="the"><h3>Doanh thu theo tuần | 3 chi nhánh + dự báo</h3>' + chuGiai(CN.map(function (c) { return [MAU_CN[c], c] }).concat([['db', 'Dự báo'], ['nt', 'Cùng tuần năm trước']])) + '<div class="bd" id="bd1"></div><div id="ccTuanDb"></div></div>';
  h += '<div class="the" id="ccNgay"></div>';
  h += '<details class="the ccThem"' + (window.CC_THEM ? ' open' : '') + ' ontoggle="CC_THEM=this.open;if(this.open){veBd2(CC_DT,CC_CUOI);veBd3(CC_DT,CC_CUOI)}"><summary><h3>Từng chi nhánh: theo ngày, theo máy</h3></summary>' +
    '<div class="chip" style="margin-top:12px">' + CN.map(function (c) { return '<button class="' + (TQ_CN === c ? 'on' : '') + '" onclick="TQ_CN=\'' + c + '\';veTqNoi()"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:7px;background:' + MAU_CN[c] + '"></i>' + c + '</button>' }).join('') + '</div>' +
    '<h3>' + TQ_CN + ': doanh thu ngày, 30 ngày</h3>' + chuGiai([[MAU_CN[TQ_CN], 'Doanh thu ngày'], ['gach', 'Cùng thứ tuần trước']]) + '<div class="bd" id="bd2"></div>' +
    '<h3 style="margin-top:18px">' + TQ_CN + ': từng máy, 14 ngày</h3><div id="cg3"></div><div class="bd" id="bd3"></div></details>';
  h += '<p class="nho ghiChu ccCach">Cách dự báo: mỗi tuần trong năm có 1 hệ số mùa (lễ, Tết, thi học kì, nghỉ hè) tính từ số thật các năm trước của mọi chi nhánh, bỏ 8 tuần đầu khi chi nhánh mới mở. Dự báo = mức 4 tuần gần nhất (đã bỏ mùa) × hệ số tuần cần dự báo. Tuần chỉ có 1 năm số liệu thì hệ số giảm một nửa cho chắc.</p>';
  $('cc').innerHTML = h; veCcNgay();
  window.CC_DT = DT; window.CC_CUOI = cuoi;
  veBd1Db(DT, cuoi, tong, db);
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
    cot = ['Ca 1', 'Ca 2', 'Ca 3', 'Cả ngày'];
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
// 12 tuần đã qua + tuần đang chạy (phần còn lại dự báo, viền nét đứt) + 6 tuần tới; chấm xám = cùng tuần năm trước
function veBd1Db(DT, cuoi, tong, db) {
  var t2 = dbT2(cuoi), tuan = [], i, SO = 12, TOI = 6;
  for (i = SO - 1; i >= 0; i--) { var a = cong(t2, -7 * i), v = {}; CN.forEach(function (c) { v[c] = 0; for (var j = 0; j < 7; j++) v[c] += tong(cong(a, j), c); });
    var x = { tu: a, den: i ? cong(a, 6) : cuoi, v: v, t: CN.reduce(function (s, c) { return s + v[c] }, 0), dang: !i };
    if (!i) { x.db = 0; CN.forEach(function (c) { for (var j = 0; j < 7; j++) { var n = cong(a, j); if (n > cuoi) x.db += db.ngayDb(n, c); } }); }
    tuan.push(x); }
  for (i = 1; i <= TOI; i++) { var b = cong(t2, 7 * i), vv = {}; CN.forEach(function (c) { vv[c] = db.tuanDb(b, c) }); tuan.push({ tu: b, den: cong(b, 6), v: vv, t: CN.reduce(function (s, c) { return s + vv[c] }, 0), toi: 1 }); }
  tuan.forEach(function (x) { var a = cong(x.tu, -364), s = 0, co = 0; for (var j = 0; j < 7; j++) { var n = cong(a, j); if (DT[n]) { co = 1; s += tong(n); } } x.nt = co ? s : null; });
  var N = tuan.length, mx = Math.max.apply(null, tuan.map(function (t) { return Math.max(t.t + (t.db || 0), t.nt || 0) }).concat([1])), k = khungSvg('bd1', rong('bd1'), cao(260), mx), cw = (k.W - k.L - k.R) / N, bw = Math.min(cw * .62, 36), s = '';
  s += '<rect x="' + (k.L + cw * SO) + '" y="' + k.T + '" width="' + cw * TOI + '" height="' + (k.H - k.T - k.B) + '" fill="rgba(233,230,215,.03)"/>';
  tuan.forEach(function (t, i) {
    var x = k.L + cw * i + (cw - bw) / 2;
    if (t.toi) s += '<rect x="' + x + '" y="' + k.y(t.t) + '" width="' + bw + '" height="' + Math.max(0, k.y(0) - k.y(t.t)) + '" rx="4" fill="rgba(212,169,94,.10)" stroke="rgba(212,169,94,.55)" stroke-dasharray="3 3"/>';
    else s += cotChong(x, bw, k, CN.map(function (c) { return [t.v[c], MAU_CN[c]] }));
    if (t.db) s += '<rect x="' + x + '" y="' + k.y(t.t + t.db) + '" width="' + bw + '" height="' + Math.max(0, k.y(t.t) - k.y(t.t + t.db) - 2) + '" rx="4" fill="rgba(212,169,94,.10)" stroke="rgba(212,169,94,.55)" stroke-dasharray="3 3"/>';
    if (t.nt != null) s += '<circle cx="' + (x + bw / 2) + '" cy="' + k.y(t.nt) + '" r="3.2" fill="#B9AEA6" stroke="#1F0E0B" stroke-width="1.5"/>';
    if ((N - 1 - i) % buocNhan(N, k.W, 44) === 0) s += '<text class="truc" x="' + (x + bw / 2) + '" y="' + (k.H - 8) + '" text-anchor="middle">' + thuNgay(t.tu).slice(3) + '</text>';
    if (t.dang) s += '<text class="truc" x="' + (x + bw / 2) + '" y="' + (k.y(t.t + t.db) - 6) + '" text-anchor="middle" style="fill:var(--chu)">' + trieu(t.t + t.db) + '</text>';
  });
  $('bd1').innerHTML = '<svg viewBox="0 0 ' + k.W + ' ' + k.H + '" role="img" aria-label="Doanh thu theo tuần, cột chồng theo chi nhánh, kèm dự báo 6 tuần tới">' + k.luoi + s + '<rect id="bd1Hl" fill="rgba(233,230,215,.06)" width="0" height="0"/></svg>';
  bdBat('bd1', N, k, function (i) {
    var hl = $('bd1Hl'); if (i < 0) { hl.setAttribute('width', 0); return; } hl.setAttribute('x', k.L + cw * i); hl.setAttribute('y', k.T); hl.setAttribute('width', cw); hl.setAttribute('height', k.H - k.T - k.B);
    var t = tuan[i], tr = tuan[i - 1], hsx = db.heSo[dbKhoa(t.tu)];
    return '<b>Tuần ' + thuNgay(t.tu) + ' – ' + thuNgay(t.den) + (t.dang ? ' (đang chạy)' : t.toi ? ' (dự báo)' : '') + '</b>' + CN.slice().reverse().map(function (c) { return dongTip(MAU_CN[c], c, Math.round(t.v[c] / 1e4) * 1e4) }).join('') +
      (t.db ? dongTip('', 'Dự báo phần còn lại', Math.round(t.db / 1e4) * 1e4) : '') + '<div class="tong"><span>Tổng</span><span>' + tien(Math.round((t.t + (t.db || 0)) / 1e4) * 1e4) + (tr && !t.dang && !t.toi ? ' ' + ptDoi(t.t, tr.t) : '') + '</span></div>' +
      (t.nt != null ? dongTip('', 'Cùng tuần năm trước', t.nt) : '') + (hsx ? '<div><span>Hệ số mùa</span><span>' + hsx.h.toFixed(2).replace('.', ',') + ' <small class="nho">' + hsx.n + ' mẫu</small></span></div>' : '');
  });
  // dòng chữ dưới biểu đồ: 6 tuần tới, tuần nào cao/thấp bất thường
  var toi = tuan.filter(function (t) { return t.toi }), nh = toi.map(function (t) { var x = db.heSo[dbKhoa(t.tu)]; return x && Math.abs(x.h - 1) >= .12 ? thuNgay(t.tu).slice(3) + ' ' + (x.h > 1 ? '▲' : '▼') + Math.round(Math.abs(x.h - 1) * 100) + '%' : '' }).filter(Boolean);
  $('ccTuanDb').innerHTML = '<p class="nho ccDbDong">6 tuần tới: ' + trieu(toi.reduce(function (s, t) { return s + t.t }, 0)) + (nh.length ? ' | mùa vụ: ' + nh.join(', ') : '') + '</p>';
}
