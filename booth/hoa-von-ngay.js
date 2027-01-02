// 02/01/2027 (Hào): hoà vốn từng ngày, dùng chung cho Tổng quan (hoa-von.js) và màn Hôm nay (ban-do/so-tq.js). Số từng ngày do máy chủ tính (tcHvThang, trường ngay), ở đây chỉ vẽ.
// Mỗi chi nhánh một hàng, cột = doanh thu trừ mức hoà vốn của chính ngày đó. 3 hàng chung một thước đo để so được với nhau.
/* exported hvnVe, hvnBam */
var HVN_NHAN = { le: 'Lễ', bu: 'Nghỉ bù', dong: 'Nghỉ' }, HVN_THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
function hvnCo(d) { var n = d && d.ngay; return !!(n && Array.isArray(n.loai) && /^\d{4}-\d\d$/.test(d.th) && String(d.hom).slice(0, 7) === d.th && n.loai.length === new Date(+d.th.slice(0, 4), +d.th.slice(5), 0).getDate() && n.cn && ['CN1', 'CN2', 'CN3'].every(function (c) { return Array.isArray(n.cn[c]) && n.cn[c].length === n.loai.length && n.cn[c].every(function (x) { return Array.isArray(x) && isFinite(x[0]) && typeof x[0] === 'number' && (x[1] === null || typeof x[1] === 'number'); }); })); }
function hvnNgay(d, i) { var s = d.th + '-' + ('0' + i).slice(-2); return HVN_THU[new Date(s + 'T12:00').getDay()] + ' ' + s.slice(8) + '/' + s.slice(5, 7); }
function hvnTr(v) { return '<span class="tien">' + (v / 1e6).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'tr</span>'; }
function hvnHomNay() { return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); }   // giờ Việt Nam
function hvnTron(v) { return Math.round(v / 1e5) * 1e5; }   // làm tròn trước khi trừ, để cột Chênh khớp với hai số đang hiện
// o = { d: kết quả tcHvThang, cns: chi nhánh đang xem, mau: {CN: màu}, song: {CN: doanh thu hôm nay trang đang hiện}, chon: ngày đang xem }
function hvnVe(o) {
  var d = o.d; if (!hvnCo(d)) return '';
  var n = d.ngay, so = n.loai.length, nay = +d.hom.slice(8), chon = o.chon >= 1 && o.chon <= so ? o.chon : nay > 1 ? nay - 1 : 0;
  // hôm nay: ca đang chạy có trên trang mà máy chủ chưa tính, lấy số lớn hơn
  var thu = function (c, i) { var t = n.cn[c][i - 1][1]; return i === nay && o.song && o.song[c] > (t || 0) ? o.song[c] : t; };
  var ho = function (c, i) { return i < nay && !!n.cn[c][i - 1][3]; };   // ngày đã qua mà Ca 3 chưa chốt: chưa kết luận lãi lỗ
  var chenh = function (c, i) { var t = thu(c, i); return t == null || ho(c, i) ? null : t - n.cn[c][i - 1][0]; };
  var tren = 1e6, duoi = 6e5; o.cns.forEach(function (c) { for (var i = 1; i <= nay; i++) { var x = chenh(c, i) || 0; tren = Math.max(tren, x); duoi = Math.max(duoi, -x); } });
  var bang = function (i) {
    if (n.loai[i - 1] === 'dong' && !o.cns.some(function (c) { return thu(c, i); })) return '<p class="hvnG">Ngày đóng cửa.</p>';
    return '<div class="hvnB hvnDau"><span></span><span>Doanh thu</span><span>Hoà vốn</span><span>Chênh</span></div>' + o.cns.map(function (c) {
      var t = thu(c, i), h = n.cn[c][i - 1][0], x = t == null ? 0 : t - h, lech = Math.abs(hvnTron(t) - hvnTron(h)), chu = i === nay ? (x < 0 ? 'còn thiếu ' : 'vượt ') : x < 0 ? 'lỗ ' : 'lãi ';
      return '<div class="hvnB"><span><i style="background:' + o.mau[c] + '"></i><b>' + c + '</b></span><span>' + (t == null ? '–' : hvnTr(t)) + '</span><span>' + hvnTr(h) + '</span><span class="' + (t == null || !x || ho(c, i) ? '' : x < 0 ? 'hvnLo' : 'hvnLai') + '">' +
        (t == null ? (i > nay ? 'chưa tới' : 'chưa có số') : ho(c, i) ? 'chưa đủ Ca 3' : !x ? 'vừa đủ' : chu + (lech ? hvnTr(lech) : '<span class="tien">&lt;0,1tr</span>')) + '</span></div>';
    }).join('');
  };
  var hang = o.cns.map(function (c) {
    var lai = 0, dem = 0, don = 0, cot = '';
    for (var i = 1; i <= so; i++) {
      var x = chenh(c, i), l = n.loai[i - 1], cao = x == null ? 0 : Math.max(2.5, Math.abs(x) / (tren + duoi) * 100);
      if (i < nay && x != null) { dem++; don += x; if (x >= 0) lai++; }
      cot += '<span class="' + (i === chon ? 'chon' : '') + '">' + (l === 'dong' || (x == null && i < nay) ? '<i class="hvnTrong"></i>' : x == null ? '' :
        '<i class="' + (x < 0 ? 'lo' : 'lai') + (i === nay ? ' nay' : '') + '" style="height:' + cao.toFixed(1) + '%"></i>') + '</span>';
    }
    return '<div class="hvnT"><span><i style="background:' + o.mau[c] + '"></i><b>' + c + '</b>' + (dem ? ' lãi ' + lai + '/' + dem + ' ngày' : ' chưa có ngày nào trọn') + '</span>' + (dem ? '<span>cộng dồn <b>' + (don < 0 ? '−' : '+') + hvnTr(Math.abs(don)) + '</b></span>' : '') + '</div>' +
      '<div class="hvnC" data-hvn aria-hidden="true" style="--khong:' + (tren / (tren + duoi) * 100).toFixed(1) + '%">' + cot + '</div>';
  }).join('');
  var vt = function (i) { return ((i - .5) / so * 100).toFixed(2) + '%'; }, moc = [1, 5, 10, 15, 20, 25, so].filter(function (i) { return Math.abs(i - nay) > 1; }).concat(nay);
  var dai = '', i = 1, j, t;   // các ngày đặc biệt liền nhau chung một vạch, một nhãn, để chữ không đè nhau
  while (i <= so) { if (!n.loai[i - 1]) { i++; continue; } for (t = [], j = i; j <= so && n.loai[j - 1]; j++) { var l = n.loai[j - 1] === 'bu' ? 'Bù' : HVN_NHAN[n.loai[j - 1]]; if (t.indexOf(l) < 0) t.push(l); } dai += '<em style="left:' + ((i - 1) / so * 100).toFixed(2) + '%;width:' + ((j - i) / so * 100).toFixed(2) + '%"><u' + (i < 3 ? ' class="hvnT1"' : j > so - 1 ? ' class="hvnT2"' : '') + '>' + t.join(', ') + '</u></em>'; i = j; }
  var lc = chon ? n.loai[chon - 1] : '', tam = chon && chon < nay && o.cns.some(function (c) { return n.cn[c][chon - 1][2]; });
  var cu = d.hom !== hvnHomNay();   // qua nửa đêm mà chưa lấy được số mới: đừng gọi số hôm trước là hôm nay
  return '<div class="hvn"><div class="hvnS">' + (cu ? 'Số cũ, ' : 'Hôm nay, ') + hvnNgay(d, nay) + (n.loai[nay - 1] ? hvnNhan(n.loai[nay - 1]) : '') + '</div>' + bang(nay) + '<div class="hvnS hvnS2">Từng ngày trong tháng ' + +d.th.slice(5) + '</div>' + hang +
    '<div class="hvnX" aria-hidden="true">' + moc.map(function (i) { return '<span style="left:' + vt(i) + '">' + (i === nay ? '<b>' + i + '</b>' : i) + '</span>'; }).join('') + dai + '</div>' +
    (chon ? '<div class="hvnO"><div class="hvnS"><button type="button" data-hvn-buoc="-1" aria-label="Ngày trước"' + (chon > 1 ? '' : ' disabled') + '>‹</button><span>' + hvnNgay(d, chon) + (lc ? hvnNhan(lc) : '') + '</span><button type="button" data-hvn-buoc="1" aria-label="Ngày sau"' + (chon < so ? '' : ' disabled') + '>›</button></div>' +
      (bang(chon) + (tam && lc !== 'dong' ? '<p class="hvnG">Lương tạm tính theo định mức, bảng công chưa đủ.</p>' : '')) + '</div>' : '<button type="button" class="hvnMo" data-hvn-buoc="1">Xem mức hoà vốn ngày khác</button>') +
    '<p class="hvnG"><span><i class="lai"></i>lãi</span><span><i class="lo"></i>lỗ</span><span>Cột nét đứt: ' + (cu ? 'ngày lấy số' : 'hôm nay') + '</span>' + (hang.indexOf('hvnTrong') < 0 ? '' : '<span><i class="hvnTrong"></i>nghỉ hoặc chưa đủ số</span>') + '<span>Cột = doanh thu trừ mức hoà vốn của ngày đó. Cộng dồn tính tới ' + (cu ? 'trước ngày lấy số' : 'hôm qua') + '.</span>' + (chon ? '<span>Bấm vào cột để xem ngày khác.</span>' : '') + '</p></div>';
}
function hvnNhan(l) { return '<small class="hvnNhan">' + HVN_NHAN[l] + (l === 'le' ? ', lương ×3' : l === 'bu' ? ', lương ×2' : '') + '</small>'; }
// bấm vào hàng cột hoặc nút ‹ ›: trả ngày mới, 0 nếu bấm chỗ khác
function hvnBam(ev, d, chon) {
  if (!hvnCo(d)) return 0; var so = d.ngay.loai.length, nay = +d.hom.slice(8), b = ev.target.closest('[data-hvn-buoc]'), c = ev.target.closest('[data-hvn]');
  if (b) return Math.min(so, Math.max(1, (chon || Math.max(1, nay - 1)) + +b.dataset.hvnBuoc));
  if (!c) return 0; var r = c.getBoundingClientRect(); return Math.min(so, Math.max(1, Math.ceil((ev.clientX - r.left) / r.width * so)));
}
