// 17/12 (Hào): "Gợi ý tuần này" đầu tab Analytics – giống Việc gấp nhưng theo tuần: máy tự đọc số liệu 4 tuần gần nhất
// (phiên máy booth từ lúc go live + doanh thu chốt ca) rồi đưa tối đa 5 việc nên làm, mỗi việc kèm con số làm căn cứ.
// Tick "Đã làm" → ẩn tới hết tuần (T2 sau hiện lại nếu số liệu vẫn vậy). Tick lưu ở máy chủ (lệnh gyDaAn, bo_nho gyan|tuần|id) → chung mọi máy.
// Luật (đọc kỹ trước khi sửa ngưỡng):
//  mùa vụ  – hệ số mùa tuần tới (du-bao.js) ≥ +12% hoặc ≤ −12% → chuẩn bị người/giấy hoặc chạy ưu đãi
//  phòng   – phiên 7 ngày qua so với TB/tuần 3 tuần trước: giảm ≥ 25% (TB ≥ 10 phiên/tuần) → kiểm tra phòng; tăng ≥ 30% → giữ cách đang làm
//  giờ vắng – mỗi CN: khung 3 giờ × thứ có TB/tuần ≤ 40% TB các khung của CN (CN ≥ 2 phiên/khung) → giờ vàng / đăng story khung đó
//  màu     – phòng ≥ 40 phiên in, 1 màu ảnh dưới 8% → đổi ảnh mẫu / preset màu đó
//  album   – CN ≥ 30 phiên có album, khách mở dưới 55% → nhắc nhân viên đưa QR
/* global $, esc, goi, bao, DT_HEP, cauHinh, soDo, laSb, laTest, tenKieu, ngay, nd, cong, thuNgay, TQ, duBao, dbT2, dbKhoa, tab */
/* exported veGoiY, gyAn, gyThem */
var GY = null, GY_LUC = 0, GY_THEM = false, GY_AN = {};
function gyTuan() { return dbT2(ngay(new Date())); }
function gyDaAn(id) { return !!GY_AN[gyTuan() + '|' + id]; }
function gyAn(id) { var k = gyTuan() + '|' + id; GY_AN[k] = 1; veGoiYVe(); goi('gyDaAn', { tuan: gyTuan(), id: id }).catch(function (e) { delete GY_AN[k]; veGoiYVe(); bao(e.message); }); }
function gyThem() { GY_THEM = !GY_THEM; veGoiYVe(); }
var GY_DIP = { w52: 'Noel', w01: 'năm mới', w02: 'thi học kỳ I', w03: 'thi học kỳ I', w36: 'lễ 2/9', w18: 'lễ 30/4 + 1/5', w47: '20/11', w07: 'Valentine', w11: 'thi giữa kỳ II', w22: 'nghỉ hè' };
function gyTenDip(k) { if (/^tet/.test(k)) { var o = +k.slice(3); return o === 0 ? 'tuần Tết' : o < 0 ? (-o) + ' tuần trước Tết' : o + ' tuần sau Tết'; } return GY_DIP[k] || ''; }
var GY_KHUNG = [[9, 12, 'sáng'], [12, 15, 'trưa'], [15, 18, 'chiều'], [18, 21, 'tối'], [21, 24, 'khuya']];
var GY_THU = ['thứ 2', 'thứ 3', 'thứ 4', 'thứ 5', 'thứ 6', 'thứ 7', 'chủ nhật'];
function gyTinh(ph, cfg, tq) {
  var sd = soDo(cfg || {}), hom = ngay(new Date()), tu28 = cong(hom, -27), live = {}, out = [];
  sd.cn.forEach(function (c) { live[c.ma] = c.live; });
  var ds = ph.filter(function (p) { if (laSb(p) || laTest(p)) return false; p._ph = p.phong || p.may; p._cn = p.cn || sd.phongCn[p._ph] || ''; return live[p._cn] && p.luc >= live[p._cn] && p.luc.slice(0, 10) >= tu28; });
  var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  // 1. mùa vụ tuần tới
  if (tq && tq.dt && tq.dt.length) {
    var DT = {}; tq.dt.forEach(function (r) { (DT[r.ngay] = DT[r.ngay] || {})[r.cn] = r.tong; });
    var db = duBao(DT, tq.hom || hom), t2 = cong(gyTuan(), 7), h = db.hs(t2), k = dbKhoa(t2), x = db.heSo[k], dip = gyTenDip(k), lech = Math.round((h - 1) * 100);
    var tong = 0; Object.keys(db.nen).forEach(function (c) { tong += db.tuanDb(t2, c); });
    if (h >= 1.12) out.push({ id: 'mua|' + t2, muc: 'vang', nhom: 'Mùa vụ', tieu: 'Tuần ' + thuNgay(t2).slice(3) + ' dự báo cao hơn bình thường ' + lech + '%' + (dip ? ' (' + dip + ')' : ''),
      nd: 'Dự báo khoảng ' + Math.round(tong / 1e6) + 'tr cả 3 chi nhánh. Hệ số mùa ' + h.toFixed(2).replace('.', ',') + ', từ ' + x.n + ' năm dữ liệu.', lam: 'Xếp thêm người ca tối T6 đến CN, kiểm giấy in và mực trước thứ 6.', tab: 'cc', w: 90 });
    else if (h <= 0.88) out.push({ id: 'mua|' + t2, muc: 'cam', nhom: 'Mùa vụ', tieu: 'Tuần ' + thuNgay(t2).slice(3) + ' dự báo thấp hơn bình thường ' + (-lech) + '%' + (dip ? ' (' + dip + ')' : ''),
      nd: 'Dự báo khoảng ' + Math.round(tong / 1e6) + 'tr cả 3 chi nhánh. Hệ số mùa ' + h.toFixed(2).replace('.', ',') + ', từ ' + x.n + ' năm dữ liệu.', lam: 'Chạy ưu đãi cho học sinh hoặc đẩy quảng cáo từ cuối tuần này, cân nhắc bớt ca.', tab: 'cc', w: 85 });
  }
  // 2. phòng tăng / giảm (cần ≥ 14 ngày dữ liệu)
  var tu7 = cong(hom, -6), phong = {};
  ds.forEach(function (p) { var r = phong[p._ph] = phong[p._ph] || { cn: p._cn, nay: 0, truoc: 0, dau: p.luc }; if (p.luc.slice(0, 10) >= tu7) r.nay++; else r.truoc++; if (p.luc < r.dau) r.dau = p.luc; });
  Object.keys(phong).forEach(function (t) {
    var r = phong[t], soTuan = Math.min(3, Math.floor((nd(tu7) - nd(r.dau.slice(0, 10))) / 6048e5)); if (soTuan < 1) return;
    var tb = r.truoc / soTuan, d = tb ? (r.nay - tb) / tb : 0;
    if (tb >= 10 && d <= -0.25) out.push({ id: 'phong|' + t, muc: 'do', nhom: r.cn, tieu: t + ' giảm ' + Math.round(-d * 100) + '% so với ' + soTuan + ' tuần trước', nd: r.nay + ' phiên 7 ngày qua, trước đó TB ' + Math.round(tb) + ' phiên/tuần.', lam: 'Kiểm tra máy, đèn và khung mới của phòng, đọc góp ý khách tuần này.', tab: 'ph', w: 80 + Math.round(-d * 10) });
    else if (tb >= 10 && d >= 0.3) out.push({ id: 'phong|' + t, muc: 'la', nhom: r.cn, tieu: t + ' tăng ' + Math.round(d * 100) + '% so với ' + soTuan + ' tuần trước', nd: r.nay + ' phiên 7 ngày qua, trước đó TB ' + Math.round(tb) + ' phiên/tuần.', lam: 'Ghi lại khung và màu đang chạy ở phòng này, thử áp sang phòng đang giảm.', w: 40 });
  });
  // 3. giờ vắng theo chi nhánh
  var soTuanCn = {}; sd.cn.forEach(function (c) { if (live[c.ma]) soTuanCn[c.ma] = Math.max(1, Math.min(4, (nd(hom) - nd((live[c.ma] > tu28 ? live[c.ma] : tu28).slice(0, 10))) / 6048e5)); });
  var o = {}; ds.forEach(function (p) { var dd = nd(p.luc.slice(0, 10)), th = (dd.getDay() + 6) % 7, g = +p.luc.slice(11, 13), kk = -1; GY_KHUNG.forEach(function (x, i) { if (g >= x[0] && g < x[1]) kk = i; }); if (kk < 0) return; var key = p._cn + '|' + th + '|' + kk; o[key] = (o[key] || 0) + 1; });
  var vang = [];
  Object.keys(soTuanCn).forEach(function (c) {
    if (soTuanCn[c] < 1.5) return;   // chưa đủ 2 tuần dữ liệu thì chưa kết luận giờ vắng
    var tongC = 0, cac = []; for (var th = 0; th < 7; th++) for (var kk = 0; kk < GY_KHUNG.length - 1; kk++) { var v = (o[c + '|' + th + '|' + kk] || 0) / soTuanCn[c]; tongC += v; cac.push([th, kk, v]); }
    var tb = tongC / cac.length; if (tb < 2) return;
    cac.sort(function (a, b) { return a[2] - b[2]; }); var m = cac[0]; if (m[2] > tb * 0.4) return;
    vang.push({ id: 'gio|' + c + '|' + m[0] + '|' + m[1], muc: 'cam', nhom: c, tieu: c + ' vắng ' + GY_KHUNG[m[1]][2] + ' ' + GY_THU[m[0]] + ' (' + GY_KHUNG[m[1]][0] + 'h–' + GY_KHUNG[m[1]][1] + 'h)',
      nd: 'TB ' + m[2].toFixed(1).replace('.', ',') + ' phiên/tuần, thấp hơn ' + pt(tb - m[2], tb) + '% so với khung giờ trung bình của ' + c + ' (' + tb.toFixed(1).replace('.', ',') + ').', lam: 'Thử mã giờ vàng hoặc đăng story mời khách đúng khung này, xem lại số người trong ca.', tab: 'ma', w: 60 + pt(tb - m[2], tb) / 5 });
  });
  vang.sort(function (a, b) { return b.w - a.w; }); out = out.concat(vang.slice(0, 2));
  // 4. màu ảnh ít chọn
  var mau = {}; ds.forEach(function (p) { if (!(p.to > 0) || /⚠/.test(p.ghi || '')) return; var r = mau[p._ph] = mau[p._ph] || { cn: p._cn, n: 0, k: {} }; r.n++; var kk = tenKieu(p.kieu); r.k[kk] = (r.k[kk] || 0) + 1; });
  Object.keys(mau).forEach(function (t) { var r = mau[t]; if (r.n < 40) return; Object.keys(r.k).forEach(function (kk) { var v = r.k[kk] / r.n; if (v < 0.08) out.push({ id: 'mau|' + t + '|' + kk, muc: 'vang', nhom: r.cn, tieu: 'Màu ' + kk + ' ở ' + t + ' chỉ ' + pt(r.k[kk], r.n) + '%', nd: r.k[kk] + '/' + r.n + ' phiên in trong 4 tuần chọn màu này.', lam: 'Đổi ảnh mẫu hoặc preset của màu này ở màn chọn máy ảnh.', w: 35 }); }); });
  // 5. khách mở album
  var al = {}; ds.forEach(function (p) { if (!p.al) return; var r = al[p._cn] = al[p._cn] || { n: 0, mo: 0 }; r.n++; if (p.mo > 0) r.mo++; });
  Object.keys(al).forEach(function (c) { var r = al[c]; if (r.n >= 30 && r.mo / r.n < 0.55) out.push({ id: 'album|' + c, muc: 'vang', nhom: c, tieu: 'Chỉ ' + pt(r.mo, r.n) + '% khách ' + c + ' mở album', nd: r.mo + '/' + r.n + ' phiên có album trong 4 tuần.', lam: 'Nhắc nhân viên đưa QR và mời khách quét thử trước khi về.', w: 45 }); });
  out.sort(function (a, b) { return b.w - a.w; });
  return { ds: out, n: ds.length, tu: tu28, den: hom };
}
function veGoiYVe() {
  var el = $('goiY'); if (!el || !GY) return;
  var con = GY.ds.filter(function (x) { return !gyDaAn(x.id); }), an = GY.ds.length - con.length, dau = con.slice(0, GY_THEM ? 99 : 5);
  var dong = function (x) {
    return '<div class="vgDong vg-' + (x.muc === 'la' ? 'la' : x.muc) + (x.tab ? ' coMo' : '') + '"><div class="vgNd"' + (x.tab ? ' onclick="if(DT_HEP.matches)tab(\'' + x.tab + '\')"' : '') + '><div class="vgTieu">' + esc(x.tieu) + '<span class="vgNhom">' + esc(x.nhom) + '</span></div>' +
      '<div class="nho">' + esc(x.nd) + '</div><div class="vgLam">' + esc(x.lam) + '</div></div><div class="vgNut">' + (x.tab ? '<button class="n" onclick="tab(\'' + x.tab + '\')">Mở</button>' : '') +
      '<button class="n nhat" onclick="gyAn(\'' + esc(x.id).replace(/'/g, '\\\'') + '\')" title="Đã làm: ẩn tới hết tuần, tuần sau số liệu vẫn vậy thì hiện lại" aria-label="Đã làm">✓<span class="vgChu"> Đã làm</span></button></div></div>';
  };
  if (!con.length) { el.innerHTML = '<div class="vgOn"><i></i><b>Tuần này chưa có gợi ý mới' + (an ? ' | ' + an + ' việc đã làm' : '') + '</b><span>' + GY.n + ' phiên</span></div>'; return; }
  el.innerHTML = '<div class="the vgHop gyHop"><h3>Gợi ý tuần này<span class="nho vgLuc">' + (an ? an + ' đã làm | ' : '') + 'từ ' + GY.n + ' phiên, 4 tuần</span></h3>' + dau.map(dong).join('') +
    (con.length > 5 ? '<button class="vgThem" onclick="gyThem()">' + (GY_THEM ? 'Thu gọn' : 'Xem thêm ' + (con.length - 5) + ' gợi ý') + '</button>' : '') + '</div>';
}
function veGoiY() {
  var el = $('goiY'); if (!el) return;
  if (GY && Date.now() - GY_LUC < 300e3) { veGoiYVe(); return; }
  el.innerHTML = '<div class="vgOn"><i></i><b>Đang đọc số liệu 4 tuần…</b></div>';
  var hom = ngay(new Date());
  Promise.all([goi('phien', { tu: cong(hom, -27), den: hom }), cauHinh(), TQ ? Promise.resolve(TQ) : goi('tongQuan').catch(function () { return null; }), goi('gyDaAn', { tuan: gyTuan() }).catch(function () { return []; })]).then(function (r) {
    (r[3] || []).forEach(function (id) { GY_AN[gyTuan() + '|' + id] = 1; });
    GY = gyTinh(r[0], r[1], r[2]); GY_LUC = Date.now(); veGoiYVe();
  }, function (e) { el.innerHTML = '<div class="vgOn vgLoi"><i></i><b>Không đọc được số liệu gợi ý: ' + esc(e.message) + '</b></div>'; });
}
