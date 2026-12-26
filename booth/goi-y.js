// 17/12 (Hào): "Gợi ý tuần này" đầu tab Analytics – giống Việc gấp nhưng theo tuần: máy tự đọc số liệu 4 tuần gần nhất
// (phiên máy booth từ lúc go live + doanh thu chốt ca) rồi đưa tối đa 5 việc nên làm, mỗi việc kèm con số làm căn cứ.
// Tick "Đã làm" → ẩn tới hết tuần (T2 sau hiện lại nếu số liệu vẫn vậy). Tick lưu ở máy chủ (lệnh gyDaAn, bo_nho gyan|tuần|id) → chung mọi máy.
// Luật (đọc kỹ trước khi sửa ngưỡng):
//  mùa vụ  – hệ số mùa tuần tới (du-bao.js) ≥ +12% hoặc ≤ −12% → chuẩn bị người/giấy hoặc chạy ưu đãi
//  phòng   – phiên 7 ngày qua so với TB/tuần 3 tuần trước: giảm ≥ 25% (TB ≥ 10 phiên/tuần) → kiểm tra phòng; tăng ≥ 30% → giữ cách đang làm
//  giờ vắng – mỗi CN: khung 3 giờ × thứ có TB/tuần ≤ 40% TB các khung của CN (CN ≥ 2 phiên/khung) → giờ vàng / đăng story khung đó
//  màu     – phòng ≥ 40 phiên in, 1 màu ảnh dưới 8% → đổi ảnh mẫu / preset màu đó
//  album   – CN ≥ 30 phiên có album, khách mở dưới 55% → nhắc nhân viên đưa QR
// 18/12 (Hào: Hành vi là một phần Analytics → khuyến nghị chung) thêm luật từ hành vi chạm 14 ngày (lệnh hanhVi, chỉ từ go live):
//  bỏ ngang – bước rơi nhiều nhất trong phễu ≥ 10% lượt khách (≥ 10 lượt) → sửa đúng màn đó
//  chạm trượt – màn có ≥ 100 lần chạm, ≥ 15% không trúng nút → xem bản đồ chạm, nút cần to/dời
//  hết giờ chọn ảnh ≥ 10% lượt tới màn Chọn ảnh (≥ 30) → tăng giây chọn ảnh ở Cài đặt máy
//  phòng bỏ ngang cao hơn TB ≥ 8 điểm (≥ 30 lượt) → nếu phòng đó cũng đang giảm phiên thì GỘP vào 1 gợi ý (2 căn cứ), không thì gợi ý riêng
/* global vgMo, $, esc, goi, bao, DT_HEP, cauHinh, soDo, laSb, laTest, laInQuay, tenKieu, ngay, nd, cong, thuNgay, TQ, duBao, dbT2, dbKhoa, tab, pxO, pxTai, gyTk */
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
var GY_HV_TEN = { may: 'Chọn máy ảnh', mau: 'Ảnh mẫu', kho: 'Chọn khổ', sl: 'Số lượng', tt: 'Thanh toán', ck: 'Chuyển khoản', khung: 'Chọn khung', cb: 'Chuẩn bị', chup: 'Chụp', chonanh: 'Chọn ảnh', kq: 'Xem ảnh', xong: 'Màn cuối' };
var GY_HV_LAM = { may: 'Nhắc ca đón khách ở màn đầu, chỉ cách chọn máy ảnh. Xem ảnh mẫu có làm khách rối không.', kho: 'Xem lại màn chọn khổ: giá 2 khổ có rõ không.', sl: 'Xem lại màn số lượng: giá in thêm có làm khách ngại không.',
  tt: 'Xem lại màn thanh toán: giá, nút Chuyển khoản, ô mã ưu đãi. Nhắc ca đứng gần hỗ trợ khách lúc trả tiền.', khung: 'Khung nhiều quá hoặc khó lật trang: xem bản đồ chạm màn Chọn khung.', chonanh: 'Khách chưa kịp chọn ảnh: tăng giây chọn ảnh hoặc nhắc ca hướng dẫn.' };
function gyHv(hv, out) {   // luật từ hành vi chạm (18/12) – trả mảng gợi ý, có thể sửa gợi ý phòng trong out
  var r = [], n = hv && hv.luot || 0; if (n < 40) return r;
  var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var ids = Object.keys(hv.man), thu = ['may', 'mau', 'kho', 'sl', 'tt', 'khung', 'cb', 'chup', 'chonanh', 'tai', 'kq', 'xong'];
  ids.sort(function (a, b) { return thu.indexOf(a) - thu.indexOf(b); });
  // bỏ ngang: bước rơi nhiều nhất
  var bo = {}; Object.keys(hv.bo || {}).forEach(function (k) { var m = k.split('|')[0]; bo[m] = (bo[m] || 0) + hv.bo[k]; });
  var mx = Object.keys(bo).sort(function (a, b) { return bo[b] - bo[a]; })[0];
  if (mx && bo[mx] >= 10 && bo[mx] / n >= 0.1) r.push({ id: 'hvbo|' + mx, muc: mx === 'tt' || mx === 'ck' ? 'do' : 'cam', nhom: 'Hành vi', tieu: pt(bo[mx], n) + '% khách bỏ về ở màn ' + (GY_HV_TEN[mx] || mx),
    nd: bo[mx] + '/' + n + ' lượt khách 14 ngày qua dừng ở màn này rồi về màn chờ.' + (mx === 'tt' ? ' Đây là tiền mất ngay trước lúc trả.' : ''), lam: GY_HV_LAM[mx] || 'Xem bản đồ chạm của màn này.', tab: 'hv', w: 70 + pt(bo[mx], n) });
  // chạm trượt
  var tr = ids.filter(function (id) { var m = hv.man[id]; return ['xong', 'chup', 'tai', 'cb'].indexOf(id) < 0 && m.cham >= 100 && m.chet / m.cham >= 0.15; }).sort(function (a, b) { return hv.man[b].chet / hv.man[b].cham - hv.man[a].chet / hv.man[a].cham; })[0];
  if (tr) { var m = hv.man[tr]; r.push({ id: 'hvtruot|' + tr, muc: 'vang', nhom: 'Hành vi', tieu: pt(m.chet, m.cham) + '% lần chạm ở màn ' + (GY_HV_TEN[tr] || tr) + ' không trúng nút', nd: m.chet + '/' + m.cham + ' lần chạm. Khách ở màn này trung vị ' + m.giay + ' giây.', lam: 'Mở bản đồ chạm (Chỉ chạm chết): vùng khách chạm nhiều mà không có nút thì làm nút to hơn hoặc dời nút tới đó.', tab: 'hv', w: 55 + pt(m.chet, m.cham) / 2 }); }
  // hết giờ chọn ảnh
  var ca = hv.man.chonanh ? hv.man.chonanh.luot : 0, het = (hv.het || {}).chonanh || 0;
  if (ca >= 30 && het / ca >= 0.1) r.push({ id: 'hvhet|chonanh', muc: 'vang', nhom: 'Hành vi', tieu: pt(het, ca) + '% khách hết giờ ở màn Chọn ảnh', nd: het + '/' + ca + ' lượt hết đếm ngược trước khi chọn xong, máy tự chọn ảnh.', lam: 'Tăng giây chọn ảnh ở Máy & giá › Cài đặt máy (thử thêm 15 giây), tuần sau xem lại.', tab: 'may', phan: 'cd', w: 58 + pt(het, ca) / 2 });
  // phòng bỏ ngang cao – gộp với gợi ý phòng giảm phiên nếu có
  var ph = hv.phong || {}, tl = 0, tn = 0; Object.keys(ph).forEach(function (p) { tl += ph[p].luot - ph[p].xong; tn += ph[p].luot; }); var tb = tn ? tl / tn : 0;
  Object.keys(ph).forEach(function (p) { var x = ph[p]; if (x.luot < 30) return; var v = (x.luot - x.xong) / x.luot; if (v - tb < 0.08) return;
    var c = out.filter(function (o) { return o.id === 'phong|' + p && o.muc === 'do'; })[0], cau = pt(x.luot - x.xong, x.luot) + '% khách ở phòng này bỏ ngang (TB các phòng ' + Math.round(tb * 100) + '%).';
    if (c) { c.nd += ' ' + cau; c.lam = 'Hai dấu hiệu cùng lúc: kiểm tra màn cảm ứng, máy ảnh và đèn phòng này trước, rồi xem bản đồ chạm của phòng.'; c.tab = 'hv'; c.hai = 1; c.w += 10; return; }
    r.push({ id: 'hvphong|' + p, muc: 'cam', nhom: 'Hành vi', tieu: p + ': ' + cau.split(' (')[0], nd: cau + ' ' + (x.luot - x.xong) + '/' + x.luot + ' lượt.', lam: 'Thử màn cảm ứng và máy ảnh phòng này, xem bản đồ chạm lọc riêng phòng.', tab: 'hv', w: 50 + Math.round((v - tb) * 100) }); });
  return r;
}
function gyTinh(ph, cfg, tq, hv, tk) {
  var sd = soDo(cfg || {}), hom = ngay(new Date()), tu28 = cong(hom, -27), live = {}, out = [];
  sd.cn.forEach(function (c) { live[c.ma] = c.live; });
  var ds = ph.filter(function (p) { if (laSb(p) || laTest(p) || laInQuay(p)) return false; p._ph = p.phong || p.may; p._cn = p.cn || sd.phongCn[p._ph] || ''; return live[p._cn] && p.luc >= live[p._cn] && p.luc.slice(0, 10) >= tu28; });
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
  out = out.concat(gyHv(hv, out));
  if (typeof gyTk === 'function') out = out.concat(gyTk(tk));   // 23/12 Google Tìm kiếm (tim-kiem.js)
  out.sort(function (a, b) { return b.w - a.w; });
  return { ds: out, n: ds.length, hv: hv && hv.luot || 0, tu: tu28, den: hom };
}
function veGoiYVe() {
  var el = $('goiY'); if (!el || !GY) return;
  var con = GY.ds.filter(function (x) { return !gyDaAn(x.id); }), an = GY.ds.length - con.length, dau = con.slice(0, GY_THEM ? 99 : 5);
  var dong = function (x) {
    return '<div class="vgDong vg-' + (x.muc === 'la' ? 'la' : x.muc) + (x.tab ? ' coMo' : '') + '"><div class="vgNd"' + (x.tab ? ' onclick="if(DT_HEP.matches)tab(\'' + x.tab + '\')"' : '') + '><div class="vgTieu">' + esc(x.tieu) + '<span class="vgNhom">' + esc(x.nhom) + (x.hai ? ' + Hành vi' : '') + '</span></div>' +
      '<div class="nho">' + esc(x.nd) + '</div><div class="vgLam">' + esc(x.lam) + '</div></div><div class="vgNut">' + (x.tab ? '<button class="n" onclick="vgMo(\'' + x.tab + '\',\'' + (x.phan || '') + '\')">Mở</button>' : '') +
      '<button class="n nhat" onclick="gyAn(\'' + esc(x.id).replace(/'/g, '\\\'') + '\')" title="Đã làm: ẩn tới hết tuần, tuần sau số liệu vẫn vậy thì hiện lại" aria-label="Đã làm">✓<span class="vgChu"> Đã làm</span></button></div></div>' + pxO('gy', x);   // 23/12 phương án agent soạn (phuong-an.js)
  };
  if (!con.length) { el.innerHTML = '<div class="vgOn"><i></i><b>Tuần này chưa có gợi ý mới' + (an ? ' | ' + an + ' việc đã làm' : '') + '</b><span>' + GY.n + ' phiên</span></div>'; return; }
  el.innerHTML = '<div class="the vgHop gyHop"><h3>Gợi ý tuần này<span class="nho vgLuc">' + (an ? an + ' đã làm | ' : '') + 'từ ' + GY.n + ' phiên 4 tuần' + (GY.hv ? ' + ' + GY.hv + ' lượt chạm 14 ngày' : '') + '</span></h3>' + dau.map(dong).join('') +
    (con.length > 5 ? '<button class="vgThem" onclick="gyThem()">' + (GY_THEM ? 'Thu gọn' : 'Xem thêm ' + (con.length - 5) + ' gợi ý') + '</button>' : '') + '</div>';
  pxTai('gy', dau, function (x) { return x.muc !== 'la'; });
}
function veGoiY() {
  var el = $('goiY'); if (!el) return;
  if (GY && Date.now() - GY_LUC < 300e3) { veGoiYVe(); return; }
  el.innerHTML = '<div class="vgOn"><i></i><b>Đang đọc số liệu 4 tuần…</b></div>';
  var hom = ngay(new Date());
  var hvP = cauHinh().then(function (c) { var live = {}; soDo(c).cn.forEach(function (x) { if (x.live) live[x.ma] = x.live; }); return goi('hanhVi', { tu: cong(hom, -13), den: hom, live: live }); }).catch(function () { return null; });   // 18/12 hành vi 14 ngày
  Promise.all([goi('phien', { tu: cong(hom, -27), den: hom }), cauHinh(), TQ ? Promise.resolve(TQ) : goi('tongQuan').catch(function () { return null; }), goi('gyDaAn', { tuan: gyTuan() }).catch(function () { return []; }), hvP, goi('tkXem', {}).catch(function () { return null; })]).then(function (r) {
    (r[3] || []).forEach(function (id) { GY_AN[gyTuan() + '|' + id] = 1; });
    GY = gyTinh(r[0], r[1], r[2], r[4], r[5]); GY_LUC = Date.now(); veGoiYVe();
  }, function (e) { el.innerHTML = '<div class="vgOn vgLoi"><i></i><b>Không đọc được số liệu gợi ý: ' + esc(e.message) + '</b></div>'; });
}
