// 15/12 /booth › Nhân viên › Thông báo NV (Hào): đăng thông báo cho app NV mỗi khi đổi quy trình, tính năng; xem ai đã đọc, ai chưa.
// Admin gửi mọi chi nhánh hoặc 1 chi nhánh; quản lý chỉ chi nhánh mình. Máy chủ: btQL tbQL / tbDang {tieu, nd, cn, day} / tbThuHoi {id, mo}
/* global $, esc, goi, bao, TOI, CN, thuNgay, ngay */
/* exported veTb, tbDang, tbThuHoi, tbMo, tbXem */
var TB_D = null, TB_MO = {}, TB_NHAP = { tieu: '', nd: '', cn: '', day: true }, TB_XEM = false;
// 15/12 (Hào): nút Xem trước – vẽ bài đúng như thẻ trên app NV (nền xám, vàng sáng, xuống dòng + link giữ nguyên), cập nhật khi gõ
function tbLink(t) { return esc(t).replace(/(https?:\/\/[^\s<]+|\bmirafilm\.vn\/[^\s<]*)/g, function (u) { return '<a href="' + (/^http/.test(u) ? u : 'https://' + u).replace(/[.,)]+$/, '') + '" target="_blank" rel="noopener">' + u + '</a>' }); }
function tbXemHTML() {
  var bay = new Date(), gio = ('0' + bay.getHours()).slice(-2) + ':' + ('0' + bay.getMinutes()).slice(-2);
  return '<div class="tbXemDau"><span>Xem trước trên app NV</span><span class="nho">' + (TB_NHAP.cn || 'Mọi chi nhánh') + '</span></div>' +
    '<div class="tbApp"><div class="tbAppDau"><b>Thông báo mới</b><span>1 chưa đọc</span></div>' +
    '<div class="tbAppT"><i></i>' + (esc(TB_NHAP.tieu.trim()) || '<span style="color:#A89E95">(chưa có tiêu đề)</span>') + '</div>' +
    '<div class="tbAppP">' + esc(TOI && TOI.vai === 'admin' ? 'Anh Hào' : (TOI && TOI.ten) || '') + ' | ' + esc(thuNgay(ngay(bay))) + ' ' + gio + ' | ' + esc(TB_NHAP.cn || 'Mọi chi nhánh') + '</div>' +
    '<div class="tbAppNd">' + (tbLink(TB_NHAP.nd.trim()) || '<span style="color:#A89E95">(chưa có nội dung)</span>') + '</div>' +
    '<div class="tbAppCuoi"><span></span><b>Đã đọc</b></div></div>' +
    '<p class="nho" style="margin:8px 0 0">Thẻ đầu tab Ca chỉ hiện 4 dòng đầu, nhân viên bấm "Xem hết" để đọc cả bài. Đường dẫn bấm được.</p>';
}
function tbXem() { TB_XEM = !TB_XEM; var k = $('tbXem'); if (k) { k.hidden = !TB_XEM; if (TB_XEM) k.innerHTML = tbXemHTML(); } var b = $('tbNutXem'); if (b) b.textContent = TB_XEM ? 'Ẩn xem trước' : 'Xem trước'; }
function tbGo() { if (TB_XEM && $('tbXem')) $('tbXem').innerHTML = tbXemHTML(); }
function veTb() {
  if (!TB_D) $('tb').innerHTML = '<p class="nho">Đang tải…</p>';
  goi('tbQL', {}).then(function (d) { TB_D = d; veTb2(); }, function (e) { $('tb').innerHTML = ''; bao(e.message) });
}
function tbGio(l) { return thuNgay(String(l).slice(0, 10)) + ' ' + String(l).slice(11, 16); }
function veTb2() {
  var admin = TOI && TOI.vai === 'admin', ds = (TB_D && TB_D.ds) || [], pv = (TB_D && TB_D.pv) || CN;
  var chon = (pv.length >= 3 ? [['', 'Mọi chi nhánh']] : []).concat(pv.map(function (c) { return [c, c] }));
  if (!chon.some(function (x) { return x[0] === TB_NHAP.cn })) TB_NHAP.cn = chon[0][0];
  var h = '<h2>Thông báo nhân viên</h2><p class="nho" style="margin:-8px 0 14px">Đăng khi đổi quy trình, tính năng, giờ giấc. Nhân viên thấy chấm vàng trên app NV, đọc xong bấm Đã đọc. ' + (admin ? '' : 'Quản lý đăng cho chi nhánh mình phụ trách.') + '</p>' +
    '<div class="the tbForm"><input id="tbTieu" maxlength="90" placeholder="Tiêu đề (VD: Khách hàng thân thiết)" value="' + esc(TB_NHAP.tieu) + '" oninput="TB_NHAP.tieu=this.value;tbGo()">' +
    '<textarea id="tbNd" rows="8" maxlength="4000" placeholder="Nội dung. Xuống dòng, đánh số 1. 2. 3. thoải mái, app giữ nguyên." oninput="TB_NHAP.nd=this.value;tbGo()">' + esc(TB_NHAP.nd) + '</textarea>' +
    '<div class="tbHang"><select aria-label="Gửi tới" onchange="TB_NHAP.cn=this.value;tbGo()">' + chon.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === TB_NHAP.cn ? ' selected' : '') + '>Gửi tới: ' + x[1] + '</option>' }).join('') + '</select>' +
    '<label class="tbDay"><input type="checkbox"' + (TB_NHAP.day ? ' checked' : '') + ' onchange="TB_NHAP.day=this.checked"> Gửi thông báo đẩy</label>' +
    '<button class="n" id="tbNutXem" onclick="tbXem()">' + (TB_XEM ? 'Ẩn xem trước' : 'Xem trước') + '</button><button class="n chinh" id="tbNut" onclick="tbDang(this)">Đăng</button></div>' +
    '<div id="tbXem" class="tbXem"' + (TB_XEM ? '>' + tbXemHTML() : ' hidden>') + '</div></div>';
  h += '<h3 style="margin:18px 0 8px">Đã đăng (90 ngày)</h3>' + (ds.map(function (x) {
    var tong = x.daDoc.length + x.chuaDoc.length, pt = tong ? Math.round(x.daDoc.length / tong * 100) : 0, mo = TB_MO[x.id];
    return '<div class="the tbThe' + (x.an ? ' tbAn' : '') + '"><div class="tbDau"><b>' + esc(x.tieu) + '</b>' + (x.an ? '<span class="nho">Đã thu hồi</span>' : '') + '</div>' +
      '<p class="nho" style="margin:2px 0 8px">' + esc(x.boi) + ' | ' + esc(tbGio(x.luc)) + ' | ' + esc(x.cn || 'Mọi chi nhánh') + '</p>' +
      '<div class="tbNd' + (mo ? '' : ' gon') + '">' + esc(x.nd) + '</div>' +
      '<div class="tbDoc"><span>Đã đọc ' + x.daDoc.length + '/' + tong + '</span><i><b style="width:' + pt + '%"></b></i><button class="n" onclick="tbMo(' + x.id + ')">' + (mo ? 'Thu gọn' : 'Ai đã đọc') + '</button></div>' +
      (mo ? '<p class="tbTen"><span class="nho">Chưa đọc:</span> ' + (x.chuaDoc.length ? '<span style="color:var(--do)">' + esc(x.chuaDoc.join(', ')) + '</span>' : 'không còn ai') + '</p>' +
        '<p class="tbTen"><span class="nho">Đã đọc:</span> ' + (x.daDoc.map(function (y) { return esc(y.ten) + ' <span class="nho">' + esc(String(y.luc).slice(11, 16) + ' ' + String(y.luc).slice(8, 10) + '/' + String(y.luc).slice(5, 7)) + '</span>' }).join(', ') || '<span class="nho">chưa ai</span>') + '</p>' +
        (admin || x.cuaToi ? '<p style="margin:10px 0 0"><button class="n' + (x.an ? '' : ' do') + '" onclick="tbThuHoi(' + x.id + ',' + (x.an ? 1 : 0) + ')">' + (x.an ? 'Hiện lại trên app' : 'Thu hồi') + '</button></p>' : '') : '') + '</div>';
  }).join('') || '<p class="nho">Chưa đăng thông báo nào.</p>');
  $('tb').innerHTML = h;
}
function tbMo(id) { TB_MO[id] = !TB_MO[id]; veTb2(); }
function tbDang(b) {
  if (!b.getAttribute('data-chac')) {   // bấm 2 lần: tránh đăng nhầm (đăng xong gửi tới điện thoại nhân viên)
    if (TB_NHAP.tieu.trim().length < 3 || TB_NHAP.nd.trim().length < 5) { bao('Nhập tiêu đề và nội dung'); return; }
    b.setAttribute('data-chac', '1'); b.textContent = 'Bấm lần nữa để đăng'; setTimeout(function () { b.removeAttribute('data-chac'); b.textContent = 'Đăng'; }, 4000); return;
  }
  b.disabled = true;
  goi('tbDang', TB_NHAP).then(function (r) { bao('Đã đăng.' + (TB_NHAP.day ? ' Đã gửi tới ' + r.gui + ' điện thoại có bật thông báo.' : '')); TB_NHAP = { tieu: '', nd: '', cn: TB_NHAP.cn, day: true }; TB_XEM = false; veTb(); },
    function (e) { bao(e.message); b.disabled = false; });
}
function tbThuHoi(id, mo) { goi('tbThuHoi', { id: id, mo: !!mo }).then(function () { bao(mo ? 'Đã hiện lại.' : 'Đã thu hồi. Nhân viên không còn thấy thông báo này.'); veTb(); }, function (e) { bao(e.message) }); }
