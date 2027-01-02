// 23/12 (Hào): báo cáo ngắn Self-booth CN2 – thẻ 1 dòng ở Tổng quan + tab Ảnh & khách › Self-booth.
// Trạng thái sau chụp do app quầy gửi (phien.sau): '' → Chờ chọn ảnh → Khách đã chọn ảnh → Chờ lấy ảnh → Hoàn thành.
// Máy chủ: btQL sbBC → { bay, giu, giuChon (ngày giữ Drive: khách thường | khách chưa chọn ảnh), phong: [{ten, tt, khach, con}], ds: [{id, luc, phong, khach, goi, thu, soAnh, sau, sauLuc, chonLuc, sdt (chỉ khách ngày trước chưa xong)}] } (8 ngày + khách cũ hơn chưa xong, bỏ lượt test).
/* global $, esc, goi, bao, tien, ngay, cong, thuNgay, tab, dangTai, kemDuoc, moKem, PH_GIO:writable, PH_PHONG:writable, PH_KY:writable, PH_TIM:writable */
/* exported veSb, veSbThe, sbMoPh, sbQuen */
var SB_NHO = null, SB_DN = 0;   // đổi khi đăng xuất: kết quả đang tải của người trước bị bỏ
function sbQuen() { SB_DN++; SB_NHO = null; $('sb').innerHTML = ''; var t = $('sbThe'); if (t) t.remove(); }   // 25/12: tab có SĐT khách, người đăng nhập sau không được thấy
var SB_BUOC = [
  ['chup', 'Đang chụp', 'khách trong phòng', '#8E8379'],
  ['chon', 'Chờ khách chọn ảnh', 'nhắc khách quét QR', '#D4A95E'],
  ['in', 'Khách đã chọn', 'làm Canva, in ảnh', '#4F9FC4'],
  ['lay', 'Đã in, chờ khách lấy', 'giao ảnh cho khách', '#C9607F']];
function sbBuoc(p) { return p.sau === 'Hoàn thành' ? 'xong' : p.sau === 'Chờ lấy ảnh' ? 'lay' : p.sau === 'Khách đã chọn ảnh' ? 'in' : p.sau === 'Chờ chọn ảnh' || p.soAnh ? 'chon' : 'chup'; }
function sbPhut(a, b) { return Math.max(0, Math.round((new Date(b.replace(' ', 'T')) - new Date(a.replace(' ', 'T'))) / 6e4)); }
function sbLau(p) { return p < 60 ? p + ' phút' : Math.floor(p / 60) + ' giờ' + (p % 60 ? ' ' + p % 60 + ' phút' : ''); }
function sbXoa(p, d) {   // ngày app quầy xoá ảnh trên Drive (giống Engine.cleanup): chưa chọn = giuChon; vừa chọn trễ = thêm giu ngày, tối đa giuChon
  var n = p.luc.slice(0, 10), max = cong(n, d.giuChon || d.giu), x = cong(n, d.giu), t = p.chonLuc ? cong(p.chonLuc.slice(0, 10), d.giu) : '';
  return p.sau === 'Chờ chọn ảnh' ? max : t > x && p.chonLuc.slice(0, 10) >= x ? (t < max ? t : max) : x;
}
function sbGom(d) {
  var hn = d.bay.slice(0, 10), nay = [], ton = [], xong = [];
  d.ds.forEach(function (p) { var b = sbBuoc(p); p._b = b; if (p.luc.slice(0, 10) === hn) (b === 'xong' ? xong : nay).push(p); else if (b !== 'xong') ton.push(p); });
  ton.forEach(function (p) { p._xoa = sbXoa(p, d); p._con = Math.round((new Date(p._xoa) - new Date(hn)) / 864e5); });
  ton.sort(function (a, b) { return a.luc < b.luc ? -1 : 1 });
  return { hn: hn, nay: nay, ton: ton, xong: xong };
}
function sbMoPh(phong) { if (kemDuoc()) { moKem('ph', { ky: '7', phong: phong }); return; } PH_GIO = null; PH_PHONG = phong; PH_KY = '7'; PH_TIM = ''; tab('ph'); }
// 25/12 (Hào): SĐT khách để lại ở quầy hoặc trong đơn đặt lịch, chỉ để nhắc chọn ảnh / lấy ảnh. Bấm = gọi, giữ = chép số
function sbSdt(s) { return /^0\d{9}$/.test(s || '') ? '<a class="sbGoi" href="tel:' + s + '" onclick="event.stopPropagation()">' + s.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') + '</a>' : '<span class="sbKo">chưa có SĐT</span>'; }
function sbDong(p, phai, phu, gap) {
  return '<div class="sbDong" role="button" tabindex="0" data-p="' + esc(p.phong) + '" onclick="sbMoPh(this.getAttribute(\'data-p\'))"><span class="sbT"><b>' + esc(p.khach) + '</b><small>' + phu + '</small></span><span class="sbP' + (gap ? ' gap' : '') + '">' + phai + '</span></div>';
}
function sbPhu(p, coNgay) { return '<span class="cum">' + (coNgay ? esc(thuNgay(p.luc)) + ' ' : '') + p.luc.slice(11, 16) + '</span> <span class="cum">| ' + esc(p.phong.replace(/^The /, '')) + '</span> <span class="cum">| ' + p.goi + ' phút</span>'; }
function veSbThe(san) {   // Tổng quan: 1 dòng, bấm mở tab. san = số lần trước: Tổng quan vẽ lại mỗi 2 phút, hiện lại thẻ cũ ngay để trang không nhảy, số mới về thì thay
  if (SB_NHO && !san) veSbThe(SB_NHO);
  var dn = SB_DN; (san ? Promise.resolve(san) : goi('sbBC').catch(function (e) { if (dn === SB_DN) { SB_NHO = null; var t = $('sbThe'); if (t) t.remove(); } throw e; })).then(function (d) {   // không lấy được số mới thì bỏ thẻ cũ
    if (dn !== SB_DN) return; SB_NHO = d;
    var g = sbGom(d), n = g.nay.length + g.xong.length, cu = $('sbThe'); if (cu) cu.remove();
    if (!n && !g.ton.length) return;
    var e = document.createElement('button'); e.id = 'sbThe'; e.className = 'the sbThe'; e.setAttribute('onclick', "kemDuoc()?moKem('sb',{},this):tab('sb')");
    e.innerHTML = '<span class="sbT"><b>Self-booth hôm nay</b><small><span class="cum">' + n + ' khách</span> <span class="cum">| ' + g.xong.length + ' xong</span> <span class="cum">| ' + g.nay.length + ' đang làm</span></small></span>' +
      (g.ton.length ? '<span class="nhan do">' + g.ton.length + ' cần nhắc</span>' : '<span class="nhan la">Không sót khách</span>') + '<span class="sbMui" aria-hidden="true">›</span>';
    var t = $('tqHv') || document.querySelector('#tq .tqTrai .tqHero'); if (t) t.insertAdjacentElement('afterend', e);
  }, function () { });
}
function veSb() {
  var dn = SB_DN; dangTai('sb');
  goi('sbBC').then(function (d) {
    if (dn !== SB_DN) return;
    var g = sbGom(d), h = '<h2>Self-booth</h2>';
    h += '<div class="sbPhong">' + d.phong.map(function (r) { return '<div class="the"><b>' + esc(r.ten) + '</b><small' + (r.tt === 'mat' ? ' class="gap"' : '') + '>' + (r.tt === 'chup' ? esc(r.khach) + '<br>đang chụp, còn ' + r.con : r.tt === 'cho' ? esc(r.khach) + '<br>chờ mở phòng' : r.tt === 'mat' ? 'Mất kết nối' : 'Trống') + '</small></div>' }).join('') + '</div>';
    var nhac = '<div class="the sbNhac"><div class="sbDau"><b>Cần nhắc khách</b><span>' + g.ton.length + '</span></div>' + (g.ton.length ? g.ton.map(function (p) {
      var b = p._b === 'lay' ? 'đã in, chưa lấy' : p._b === 'in' ? 'đã chọn, chưa in' : 'chưa chọn ảnh';
      return sbDong(p, (p._con < 0 ? 'Ảnh đã xoá' : !p._con ? 'Xoá ảnh hôm nay' : 'Còn ' + p._con + ' ngày') + '<small>' + (p._con > 0 ? 'ảnh xoá ' + esc(thuNgay(p._xoa)) : p._con ? 'trên Drive' : 'nhắc ngay') + '</small>', sbPhu(p, 1) + '<br><span>' + b + '</span><br>' + sbSdt(p.sdt), p._con <= 2);
    }).join('') : '<p class="nho">Khách các ngày trước đều đã xong.</p>') + '</div>';
    var nay = '<div class="the"><div class="sbDau"><b>Đang làm hôm nay</b><span>' + g.nay.length + '</span></div>' + (g.nay.length ? SB_BUOC.map(function (b) {
      var ds = g.nay.filter(function (p) { return p._b === b[0] }).sort(function (x, y) { return x.luc < y.luc ? -1 : 1 }); if (!ds.length) return '';
      return '<div class="sbNhom"><i style="background:' + b[3] + '"></i>' + b[1] + ' <small>' + b[2] + '</small></div>' + ds.map(function (p) { var c = sbPhut(p.sauLuc || p.luc, d.bay); return sbDong(p, (b[0] === 'chup' ? '' : 'chờ ') + sbLau(c), sbPhu(p), b[0] !== 'chup' && c >= 60) }).join('');
    }).join('') : '<p class="nho">Không còn khách nào đang chờ.</p>') + '</div>';
    var xong = '<details class="the sbXong"><summary class="sbDau"><b>Đã xong hôm nay</b><span>' + g.xong.length + '</span></summary>' + g.xong.map(function (p) { return sbDong(p, tien(p.thu), sbPhu(p)) }).join('') + '</details>';
    var tuan = d.ds.filter(function (p) { return p.luc.slice(0, 10) >= cong(g.hn, -6) }), thu = tuan.reduce(function (s, p) { return s + p.thu }, 0), x7 = tuan.filter(function (p) { return p._b === 'xong' }).length;
    var tk = '<div class="the sbTuan"><div class="sbDau"><b>7 ngày qua</b></div><div class="sbKpi"><div><small>Khách</small><b>' + tuan.length + '</b></div><div><small>Đã xong</small><b>' + x7 + '</b></div><div><small>Doanh thu</small><b>' + tien(thu) + '</b></div><div><small>TB mỗi khách</small><b>' + tien(tuan.length ? Math.round(thu / tuan.length / 1000) * 1000 : 0) + '</b></div></div></div>';
    $('sb').innerHTML = h + '<div class="sbLuoi"><div>' + nhac + tk + '</div><div>' + nay + xong + '</div></div>';
  }, function (e) { if (dn !== SB_DN) return; $('sb').innerHTML = ''; bao(e.message) });
}
