// 15/12 /booth › Ảnh & khách › Khách thân thiết (Hào "ok"): báo cáo chương trình Khách hàng thân thiết.
// 27/12: thêm ô tra 1 số (lượt, quà, các lượt gần nhất), lệnh kqTra. Báo cáo bên dưới vẫn
// Chỉ số đếm, không hiện số điện thoại / tên. Admin xem mọi chi nhánh, quản lý chỉ chi nhánh mình (máy chủ lọc).
// Máy chủ: btQL kq { tu, den, cn } → { tong, ky{kh,moi,quay,luot,pb,sb,nguon,cn}, tuan[12], bac[5], qua{phat,tao,cho,het} }
/* global $, esc, goi, bao, tien, CN, MAU_CN, thuNgay, ngay, khoang, cauHinh, rong, cao, bdBat, cotChong, mucGon */
/* exported veKq, kqQuen */
var KQ_KY = '30', KQ_CN = '', KQ_MAU = { moi: '#6B5A55', quay: '#C9607F' };
function kqQuen() { if (window.MF_TRA_KQ) window.MF_TRA_KQ.quen(); $('kq').innerHTML = ''; }   // đăng xuất: người sau không thấy khách vừa tra
function kqKy() {
  if (KQ_KY === '7' || KQ_KY === '30') { var d = new Date(), t = new Date(d); t.setDate(d.getDate() - (KQ_KY === '7' ? 6 : 29)); return { tu: ngay(t), den: ngay(d) }; }
  return khoang(KQ_KY);
}
function kqTenQua(ck, q) {   // tên quà lấy từ mirafilm.json › loyalty (moc_pb / moc_sb) theo loại + mốc
  var ds = ((ck || {})['moc_' + q.loai] || []), m = ds.filter(function (x) { return x.luot === q.moc })[0];
  var ten = m && m.ten ? (m.ten.vi || m.ten) : (q.ma === 'giam' ? 'Giảm ' + tien(q.tien) : q.ma);
  return (q.loai === 'sb' ? 'SB' : 'PB') + ' mốc ' + q.moc + ': ' + ten;
}
function veKq() {
  var k = kqKy(), op = function (ds, v) { return ds.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') };
  $('kq').innerHTML = '<p class="nho">Đang tải…</p>';
  Promise.all([goi('kq', { tu: k.tu, den: k.den, cn: KQ_CN }), cauHinh()]).then(function (r) {
    var hep = innerWidth < 600, d = r[0], ck = (r[1] || {}).loyalty || {}, ky = d.ky, pv = d.cn, nCn = pv.length;
    var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0 };
    var phat = d.qua.phat, nPhat = 0, giam = 0, mk = 0; phat.forEach(function (q) { nPhat += q.n; giam += q.giam; if (q.mk) mk += q.n; });
    var h = '<h2>Khách hàng thân thiết</h2><div class="chip locTq"><select aria-label="Thời gian" onchange="KQ_KY=this.value;veKq()">' + op([['7', '7 ngày'], ['30', '30 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']], KQ_KY) + '</select>' +
      (CN.length > 1 ? '<select aria-label="Chi nhánh" onchange="KQ_CN=this.value;veKq()">' + op([['', 'Tất cả chi nhánh']].concat(CN.map(function (c) { return [c, c] })), KQ_CN) + '</select>' : '') + '</div>' +
      '<p class="nho" style="margin:-6px 0 12px">' + esc(thuNgay(d.tu)) + ' đến ' + esc(thuNgay(d.den)) + ' | ' + esc(pv.join(', ')) + '. Báo cáo chỉ đếm số, không hiện số điện thoại. Khách 12 tháng không quay lại máy chủ tự xoá.</p>';
    h += '<div class="the"><h3>Tra 1 khách</h3><div id="kqTra"></div></div>';
    h += '<div class="kpi kqKpi"><div><span>Khách đang lưu</span><b>' + d.tong + '</b><span>đã tích ở ' + (nCn > 1 ? 'các chi nhánh này' : esc(pv[0])) + '</span></div>' +
      '<div><span>Khách mới</span><b>' + ky.moi + '</b><span>tích lượt đầu trong kỳ</span></div>' +
      '<div><span>Khách quay lại</span><b>' + ky.quay + '</b><span>' + pt(ky.quay, ky.kh) + '% khách đến trong kỳ</span></div>' +
      '<div><span>Lượt tích</span><b>' + ky.luot + '</b><span>PB ' + ky.pb + ' | SB ' + ky.sb + '</span></div>' +
      '<div><span>Quà đã phát</span><b>' + nPhat + '</b><span>giảm ' + tien(giam) + (mk ? ' | ' + mk + ' móc khoá' : '') + '</span></div></div>';
    // 1. theo tuần
    h += '<div class="the"><h3>1. Khách theo tuần, 12 tuần</h3><div class="chuGiai"><span><i style="background:' + KQ_MAU.quay + '"></i>Khách quay lại</span><span><i style="background:' + KQ_MAU.moi + '"></i>Khách mới</span></div><div class="bd" id="kqBd"></div>' +
      '<p class="nho" style="margin:10px 0 0">Đếm khách, không đếm lượt: 1 khách đến 2 lần trong tuần tính 1. Khách quay lại = đã từng tích ở bất kì chi nhánh nào.</p></div>';
    h += '<div class="hai kqHai">';
    // 2. theo chi nhánh
    if (nCn > 1) h += '<div class="the"><h3>2. Theo chi nhánh</h3><table class="gyBang kqBang"><tr><th>CN</th><th class="r">Khách</th><th class="r">Mới</th><th class="r">Quay lại</th><th class="r">Lượt</th></tr>' +
      pv.map(function (c) { var x = ky.cn[c] || { kh: 0, moi: 0, quay: 0, luot: 0 }; return '<tr><td><i class="kqCham" style="background:' + MAU_CN[c] + '"></i>' + esc(c) + '</td><td class="r">' + x.kh + '</td><td class="r">' + x.moi + '</td><td class="r">' + x.quay + '</td><td class="r">' + x.luot + '</td></tr>' }).join('') + '</table></div>';
    // 3. tích ở đâu
    var ng = [['may', 'Máy chụp'], ['album', 'Album'], ['quay', 'Quầy CN2']], mxN = Math.max(1, ky.luot);
    h += '<div class="the"><h3>' + (nCn > 1 ? 3 : 2) + '. Khách tích ở đâu</h3>' + ng.map(function (x) { var v = ky.nguon[x[0]] || 0; return '<div class="thanh"><span>' + x[1] + '</span><i><em style="width:' + pt(v, mxN) + '%"></em></i><small>' + v + ' | ' + pt(v, ky.luot) + '%</small></div>' }).join('') +
      '<p class="nho" style="margin:10px 0 0">Máy chụp = màn thanh toán | Album = khách nhập sau khi chụp | Quầy CN2 = selfbooth.</p>' + ((ky.nguon.album || 0) > (ky.nguon.may || 0) ? '<p class="nho" style="margin:6px 0 0">Album nhiều hơn máy chụp: có thể khách chưa thấy mục này ở màn thanh toán.</p>' : '') + '</div>';
    // 4. số lượt mỗi khách
    var bacT = ['1 lượt', '2 lượt', '3–4 lượt', '5–9 lượt', '10 lượt trở lên'], mxB = Math.max.apply(null, d.bac.concat([1]));
    h += '<div class="the"><h3>' + (nCn > 1 ? 4 : 3) + '. Khách đã tích bao nhiêu lượt</h3>' + d.bac.map(function (v, i) { return '<div class="thanh"><span>' + bacT[i] + '</span><i><em style="width:' + pt(v, mxB) + '%"></em></i><small>' + v + ' khách</small></div>' }).join('') +
      '<p class="nho" style="margin:10px 0 0">Tính mọi lượt từ lúc khách tham gia. Quà đầu tiên ở lượt 3.</p></div>';
    // 5. quà theo chi nhánh
    var dong = {}; phat.forEach(function (q) { var t = kqTenQua(ck, q), o = dong[t] = dong[t] || { k: (q.loai === 'sb' ? 1000 : 0) + q.moc, c: {} }; o.c[q.cn] = (o.c[q.cn] || 0) + q.n; });
    var ten = Object.keys(dong).sort(function (a, b) { return dong[a].k - dong[b].k }), tongCn = function (c) { return phat.filter(function (q) { return q.cn === c }) };
    h += '<div class="the"><h3>' + (nCn > 1 ? 5 : 4) + '. Quà đã phát theo chi nhánh</h3>' + (ten.length ? '<table class="gyBang kqBang"><tr><th>' + (hep ? '' : 'Quà') + '</th>' + pv.map(function (c) { return '<th class="r">' + esc(c) + '</th>' }).join('') + (nCn > 1 ? '<th class="r">Tổng</th>' : '') + '</tr>' +
      ten.map(function (t) { var o = dong[t], s = 0; return (hep ? '<tr class="kqTenDong"><td colspan="' + (pv.length + 2) + '">' + esc(t) + '</td></tr><tr class="kqSoDong"><td></td>' : '<tr><td class="kqTen">' + esc(t) + '</td>') + pv.map(function (c) { s += o.c[c] || 0; return '<td class="r">' + (o.c[c] || '<span class="nho">–</span>') + '</td>' }).join('') + (nCn > 1 ? '<td class="r"><b style="font-weight:600">' + s + '</b></td>' : '') + '</tr>' }).join('') +
      (hep ? '<tr class="kqTenDong"><td colspan="' + (pv.length + 2) + '" class="nho">Tiền đã giảm</td></tr><tr class="kqSoDong"><td></td>' : '<tr><td class="nho">Tiền đã giảm</td>') + pv.map(function (c) { return '<td class="r">' + tien(tongCn(c).reduce(function (s, q) { return s + q.giam }, 0)).replace('.000đ', 'k').replace(/^0đ$/, '–') + '</td>' }).join('') + (nCn > 1 ? '<td class="r">' + tien(giam).replace('.000đ', 'k') + '</td>' : '') + '</tr></table>' : '<p class="nho">Chưa phát quà nào trong kỳ này.</p>') +
      '<div class="kqQua"><span>Quà mới tạo trong kỳ <b>' + d.qua.tao + '</b></span><span>Đang chờ khách dùng <b>' + d.qua.cho.reduce(function (s, q) { return s + q.n }, 0) + '</b></span><span>Hết hạn chưa dùng <b' + (d.qua.het ? ' style="color:var(--do)"' : '') + '>' + d.qua.het + '</b></span></div>' +
      (d.qua.cho.length ? '<p class="nho" style="margin:8px 0 0">Đang chờ: ' + esc(d.qua.cho.map(function (q) { return kqTenQua(ck, q).replace(/^(PB|SB) mốc \d+: /, '$1 ') + ' ' + q.n }).join(' | ')) + '</p>' : '') + '</div>';
    h += '</div>';
    $('kq').innerHTML = h;
    if (!window.MF_TRA_KQ) $('kqTra').textContent = 'Chưa tải được ô tra. Tải lại trang nhé.'; else window.MF_TRA_KQ.gan($('kqTra'), function (s) { return goi('kqTra', { sdt: s }); });
    // 24/12: điện thoại giữ số chính + biểu đồ tuần, 4 bảng chi tiết thành 4 dòng (muc-gon.js)
    var the = [].slice.call($('kq').querySelectorAll('.kqHai > .the')); if (nCn < 2) the.unshift(null);
    mucGon('kq', [
      { k: 'cn', ten: 'Theo chi nhánh', el: [the[0]], tom: function () { return { chu: pv.map(function (c) { return c + ' ' + ((ky.cn[c] || {}).kh || 0) }).join(' | ') + ' khách' } } },
      { k: 'nguon', ten: 'Khách tích ở đâu', el: [the[1]], tom: function () { return { chu: ng.map(function (x) { return x[1] + ' ' + pt(ky.nguon[x[0]] || 0, ky.luot) + '%' }).join(' | ') } } },
      { k: 'luot', ten: 'Khách đã tích bao nhiêu lượt', el: [the[2]], tom: function () { return { chu: d.bac[0] + ' khách 1 lượt | ' + (d.bac[2] + d.bac[3] + d.bac[4]) + ' khách từ 3 lượt' } } },
      { k: 'qua', ten: 'Quà đã phát', el: [the[3]], tom: function () { return { chu: nPhat + ' quà, giảm ' + tien(giam) + (d.qua.het ? ' | ' + d.qua.het + ' hết hạn' : '') } } }], { chiHep: true, truoc: $('kq').querySelector('.kqHai') });
    kqBd(d.tuan);
  }, function (e) { $('kq').innerHTML = ''; bao(e.message) });
}
function kqBd(tuan) {
  var W = rong('kqBd'), H = cao(230), L = 34, R = 8, T = 14, B = 26, mx = Math.max.apply(null, tuan.map(function (t) { return t.kh }).concat([4]));
  var buoc = mx <= 8 ? 2 : mx <= 20 ? 5 : mx <= 50 ? 10 : mx <= 100 ? 20 : 50, top = buoc * Math.ceil(mx / buoc), y = function (v) { return T + (H - T - B) * (1 - v / top) };
  var k = { W: W, H: H, L: L, R: R, T: T, B: B, y: y }, cw = (W - L - R) / 12, bw = Math.min(cw * .62, 40), s = '<g class="luoi">';
  for (var v = 0; v <= top; v += buoc) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="truc" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
  s += '</g>';
  tuan.forEach(function (t, i) {
    var x = L + cw * i + (cw - bw) / 2;
    s += cotChong(x, bw, k, [[t.quay, KQ_MAU.quay], [t.moi, KQ_MAU.moi]]);
    if ((11 - i) % (W < 520 ? 3 : 2) === 0) s += '<text class="truc" x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + thuNgay(t.tu).slice(3) + '</text>';
    if (i === 11 && t.kh) s += '<text class="truc" x="' + (x + bw / 2) + '" y="' + (y(t.kh) - 6) + '" text-anchor="middle" style="fill:var(--chu)">' + t.kh + '</text>';
  });
  $('kqBd').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Khách mới và khách quay lại theo tuần, 12 tuần">' + s + '<rect id="kqBdHl" fill="rgba(233,230,215,.06)" width="0" height="0"/></svg>';
  bdBat('kqBd', 12, k, function (i) {
    var hl = $('kqBdHl'); if (i < 0) { hl.setAttribute('width', 0); return; } hl.setAttribute('x', L + cw * i); hl.setAttribute('y', T); hl.setAttribute('width', cw); hl.setAttribute('height', H - T - B);
    var t = tuan[i], dn = new Date(Date.parse(t.tu + 'T00:00:00')); dn.setDate(dn.getDate() + 6);
    var dongK = function (m, ten, v) { return '<div><span><i style="background:' + m + '"></i>' + ten + '</span><span>' + v + '</span></div>' };
    return '<b>Tuần ' + thuNgay(t.tu) + ' – ' + thuNgay(ngay(dn)) + (i === 11 ? ' (đang chạy)' : '') + '</b>' + dongK(KQ_MAU.quay, 'Khách quay lại', t.quay) + dongK(KQ_MAU.moi, 'Khách mới', t.moi) + '<div class="tong"><span>Lượt tích</span><span>' + t.luot + '</span></div>';
  });
}
