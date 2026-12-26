// 15/12 /booth › Nhân viên › Thông báo NV (Hào): đăng thông báo cho app NV mỗi khi đổi quy trình, tính năng; xem ai đã đọc, ai chưa.
// Admin gửi mọi chi nhánh hoặc 1 chi nhánh; quản lý chỉ chi nhánh mình. Máy chủ: btQL tbQL / tbDang {tieu, nd, cn, day} / tbThuHoi {id, mo}
// 23/12 (Hào): hẹn giờ đăng. tbHen {id?, gio, tieu, nd, cn, day} (có id = sửa bài đang hẹn), tbHenHuy {id}; danh sách đang hẹn nằm trong tbQL › hen. Giờ là giờ VN.
/* global $, esc, goi, bao, TOI, CN, thuNgay, mucGon, mgDat */
/* exported veTb, tbDang, tbThuHoi, tbMo, tbXem, tbLuc, tbHenSua, tbHenHuy, tbBoSua */
var TB_D = null, TB_MO = {}, TB_NHAP = tbTrong(''), TB_XEM = false;
function tbTrong(cn) { return { tieu: '', nd: '', cn: cn, day: true, hen: false, gio: '', id: 0 }; }
function tbBay(ms) { return new Date(Date.now() + 7 * 36e5 + (ms || 0)).toISOString().slice(0, 16); }   // giờ VN 'YYYY-MM-DDTHH:MM', khỏi phụ thuộc múi giờ của máy
function tbGioMac() { var b = tbBay(); return (b.slice(11) < '20:25' ? b.slice(0, 10) : tbBay(864e5).slice(0, 10)) + 'T20:30'; }   // mặc định 20:30 tối nay (ca tối đang làm), quá giờ thì tối mai
function tbNgayGio(g) {   // '20:30 hôm nay' đọc nhanh hơn ngày tháng
  var d = String(g).slice(0, 10), h = String(g).slice(11, 16), n = d === tbBay().slice(0, 10) ? 'hôm nay' : d === tbBay(864e5).slice(0, 10) ? 'ngày mai' : thuNgay(d);
  return h + ' ' + n;
}
// 15/12 (Hào): nút Xem trước – vẽ bài đúng như thẻ trên app NV (nền xám, vàng sáng, xuống dòng + link giữ nguyên), cập nhật khi gõ
function tbLink(t) { return esc(t).replace(/(https?:\/\/[^\s<]+|\bmirafilm\.vn\/[^\s<]*)/g, function (u) { return '<a href="' + (/^http/.test(u) ? u : 'https://' + u).replace(/[.,)]+$/, '') + '" target="_blank" rel="noopener">' + u + '</a>' }); }
function tbXemHTML() {
  var luc = TB_NHAP.hen && TB_NHAP.gio ? TB_NHAP.gio : tbBay();
  return '<div class="tbXemDau"><span>Xem trước trên app NV</span><span class="nho">' + (TB_NHAP.cn || 'Mọi chi nhánh') + '</span></div>' +
    '<div class="tbApp"><div class="tbAppDau"><b>Thông báo mới</b><span>1 chưa đọc</span></div>' +
    '<div class="tbAppT"><i></i>' + (esc(TB_NHAP.tieu.trim()) || '<span style="color:#A89E95">(chưa có tiêu đề)</span>') + '</div>' +
    '<div class="tbAppP">' + esc(TOI && TOI.vai === 'admin' && !TOI.dh ? 'Anh Hào' : (TOI && TOI.ten) || '') + ' | ' + esc(thuNgay(luc.slice(0, 10))) + ' ' + esc(luc.slice(11, 16)) + ' | ' + esc(TB_NHAP.cn || 'Mọi chi nhánh') + '</div>' +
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
  var admin = TOI && TOI.vai === 'admin', ds = (TB_D && TB_D.ds) || [], hen = (TB_D && TB_D.hen) || [], pv = (TB_D && TB_D.pv) || CN;
  var chon = (pv.length >= 3 ? [['', 'Mọi chi nhánh']] : []).concat(pv.map(function (c) { return [c, c] }));
  if (!chon.some(function (x) { return x[0] === TB_NHAP.cn })) TB_NHAP.cn = chon[0][0];
  var h = '<h2>Thông báo nhân viên</h2><p class="nho" style="margin:-8px 0 14px">Đăng khi đổi quy trình, tính năng, giờ giấc. Nhân viên thấy chấm vàng trên app NV, đọc xong bấm Đã đọc. ' + (admin ? '' : 'Quản lý đăng cho chi nhánh mình phụ trách.') + '</p>' +
    '<div class="the tbForm">' + (TB_NHAP.id ? '<div class="tbSua"><b>Đang sửa bài hẹn</b><button class="n" onclick="tbBoSua()">Thôi sửa</button></div>' : '') + '<input id="tbTieu" maxlength="90" placeholder="Tiêu đề (VD: Khách hàng thân thiết)" value="' + esc(TB_NHAP.tieu) + '" oninput="TB_NHAP.tieu=this.value;tbGo()">' +
    '<textarea id="tbNd" rows="8" maxlength="4000" placeholder="Nội dung. Xuống dòng, đánh số 1. 2. 3. thoải mái, app giữ nguyên." oninput="TB_NHAP.nd=this.value;tbGo()">' + esc(TB_NHAP.nd) + '</textarea>' +
    '<div class="tbHang"><select aria-label="Gửi tới" onchange="TB_NHAP.cn=this.value;tbGo()">' + chon.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === TB_NHAP.cn ? ' selected' : '') + '>Gửi tới: ' + x[1] + '</option>' }).join('') + '</select>' +
    '<label class="tbDay"><input type="checkbox"' + (TB_NHAP.day ? ' checked' : '') + ' onchange="TB_NHAP.day=this.checked"> Gửi thông báo đẩy</label>' +
    '</div><div class="tbHang"><div class="tbLuc" role="group" aria-label="Đăng lúc"><button type="button" id="tbNgay" aria-pressed="' + !TB_NHAP.hen + '" onclick="tbLuc(false)"' + (TB_NHAP.id ? ' disabled' : '') + '>Đăng ngay</button><button type="button" id="tbHenN" aria-pressed="' + !!TB_NHAP.hen + '" onclick="tbLuc(true)">Hẹn giờ</button></div>' +
    '<input type="datetime-local" id="tbGio" aria-label="Ngày giờ đăng" value="' + esc(TB_NHAP.gio) + '" min="' + tbBay() + '" max="' + tbBay(60 * 864e5) + '" oninput="TB_NHAP.gio=this.value;tbNhan();tbGo()"' + (TB_NHAP.hen ? '' : ' hidden') + '></div>' +
    '<div class="tbHang tbNuts"><button class="n" id="tbNutXem" onclick="tbXem()">' + (TB_XEM ? 'Ẩn xem trước' : 'Xem trước') + '</button><button class="n chinh" id="tbNut" onclick="tbDang(this)">' + esc(tbChuNut()) + '</button></div>' +
    '<div id="tbXem" class="tbXem"' + (TB_XEM ? '>' + tbXemHTML() : ' hidden>') + '</div></div>';
  if (hen.length) h += '<h3 style="margin:18px 0 8px">Đang hẹn</h3>' + hen.map(function (x) {
    var lo = x.tt === 'lo';
    return '<div class="the tbThe' + (x.id === TB_NHAP.id ? ' tbDangSua' : '') + '"><div class="tbDau"><b>' + esc(x.tieu) + '</b><span class="tbGioHen' + (lo ? ' lo' : '') + '">' + (lo ? 'Chưa đăng được' : esc(tbNgayGio(x.gio))) + '</span></div>' +
      '<p class="nho" style="margin:2px 0 8px">' + esc(x.boi) + (x.nguon === 'claude' ? ' (nhờ Claude)' : '') + ' | ' + esc(x.cn || 'Mọi chi nhánh') + ' | ' + (x.day ? 'Có gửi điện thoại' : 'Không gửi điện thoại') + (lo ? ' | Hẹn ' + esc(tbGio(x.gio)) : '') + '</p>' +
      (lo ? '<p class="tbTen" style="margin:0 0 8px;color:var(--do)">' + esc(x.lyDo) + '. Bài này chưa tới nhân viên.</p>' : '') +
      '<div class="tbNd">' + esc(x.nd) + '</div>' +
      (admin || x.cuaToi ? '<div class="tbHang tbNuts" style="margin-top:12px">' + (lo ? '' : '<button class="n" onclick="tbHenSua(' + x.id + ')">Sửa</button>') + '<button class="n do" onclick="tbHenHuy(this,' + x.id + ',' + (lo ? 1 : 0) + ')">' + (lo ? 'Xoá khỏi danh sách' : 'Huỷ hẹn') + '</button></div>' : '') + '</div>';
  }).join('');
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
  // 24/12: Soạn | Đang hẹn | Đã đăng, mỗi mục 1 dòng (muc-gon.js). Bấm Sửa một bài hẹn thì mục Soạn mở sẵn
  var the = [].slice.call($('tb').querySelectorAll(':scope > .the')), lo = hen.filter(function (x) { return x.tt === 'lo' }).length, dau = hen.filter(function (x) { return x.tt !== 'lo' }).sort(function (a, b) { return a.gio < b.gio ? -1 : 1 })[0], moi = ds.filter(function (x) { return !x.an })[0];
  var viet = function () { return !!(TB_NHAP.id || TB_NHAP.tieu.trim() || TB_NHAP.nd.trim()) }, tong = moi ? moi.daDoc.length + moi.chuaDoc.length : 0;
  mucGon('tb', [
    { k: 'soan', ten: TB_NHAP.id ? 'Sửa bài hẹn' : 'Soạn thông báo', el: [the[0]], tom: function () { return { tt: viet() ? 'vang' : '', chu: viet() ? 'Đang viết dở: ' + (TB_NHAP.tieu.trim() || 'chưa có tiêu đề') : 'Đăng ngay hoặc hẹn giờ' } } },
    { k: 'hen', ten: 'Đang hẹn', el: the.slice(1, 1 + hen.length), tom: function () { return { tt: lo ? 'do' : 'la', chu: lo ? lo + ' bài chưa đăng được' + (hen.length > lo ? ' | ' + (hen.length - lo) + ' bài chờ tới giờ' : '') : dau.tieu + ' | ' + tbNgayGio(dau.gio) + (hen.length > 1 ? ' | thêm ' + (hen.length - 1) + ' bài' : '') } } },
    { k: 'dang', ten: 'Đã đăng (90 ngày)', el: ds.length ? the.slice(1 + hen.length) : [$('tb').lastElementChild], tom: function () { return { tt: '', chu: moi ? moi.tieu + ' | đã đọc ' + moi.daDoc.length + '/' + tong : ds.length ? 'Không còn bài nào đang hiện' : 'Chưa đăng bài nào' } } }],
    { bo: [].slice.call($('tb').querySelectorAll(':scope > h3')) });
}
function tbMo(id) { TB_MO[id] = !TB_MO[id]; veTb2(); }
function tbChuNut() { return !TB_NHAP.hen ? 'Đăng' : (TB_NHAP.id ? 'Lưu, đăng ' : 'Hẹn ') + (TB_NHAP.gio ? tbNgayGio(TB_NHAP.gio) : 'giờ'); }
function tbNhan() { var b = $('tbNut'); if (b && !b.disabled) { b.removeAttribute('data-chac'); b.textContent = tbChuNut(); } }
function tbLuc(hen) {
  TB_NHAP.hen = hen; if (hen && !TB_NHAP.gio) TB_NHAP.gio = tbGioMac();
  $('tbNgay').setAttribute('aria-pressed', !hen); $('tbHenN').setAttribute('aria-pressed', hen);
  $('tbGio').hidden = !hen; $('tbGio').value = TB_NHAP.gio; tbNhan(); tbGo();
}
function tbHenSua(id) {
  var x = ((TB_D && TB_D.hen) || []).filter(function (y) { return y.id === id })[0]; if (!x) return;
  if (!TB_NHAP.id && (TB_NHAP.tieu.trim() || TB_NHAP.nd.trim())) { bao('Ô soạn đang có bài viết dở. Đăng hoặc xoá bài đó rồi sửa.'); return; }
  TB_NHAP = { tieu: x.tieu, nd: x.nd, cn: x.cn, day: !!x.day, hen: true, gio: x.gio.replace(' ', 'T'), id: id }; mgDat('tb', 'soan'); veTb2(); $('tbTieu').scrollIntoView({ block: 'center' }); $('tbTieu').focus({ preventScroll: true });
}
function tbBoSua() { TB_NHAP = tbTrong(TB_NHAP.cn); veTb2(); }
function tbHenHuy(b, id, lo) {
  if (!lo && !b.getAttribute('data-chac')) { b.setAttribute('data-chac', '1'); b.textContent = 'Bấm lần nữa để huỷ'; setTimeout(function () { b.removeAttribute('data-chac'); b.textContent = 'Huỷ hẹn'; }, 4000); return; }
  b.disabled = true;
  goi('tbHenHuy', { id: id }).then(function () { bao(lo ? 'Đã xoá khỏi danh sách.' : 'Đã huỷ hẹn. Bài này sẽ không đăng.', true); if (TB_NHAP.id === id) TB_NHAP = tbTrong(TB_NHAP.cn); veTb(); }, function (e) { bao(e.message); veTb(); });
}
function tbDang(b) {
  if (TB_NHAP.hen) {   // hẹn giờ: 1 lần bấm (sửa, huỷ được tới lúc đăng)
    if (TB_NHAP.tieu.trim().length < 3 || TB_NHAP.nd.trim().length < 5) { bao('Nhập tiêu đề và nội dung'); return; }
    if (!TB_NHAP.gio || TB_NHAP.gio <= tbBay()) { bao('Chọn giờ đăng sau bây giờ'); $('tbGio').focus(); return; }
    b.disabled = true; var sua = TB_NHAP.id;
    goi('tbHen', { id: sua || undefined, gio: TB_NHAP.gio, tieu: TB_NHAP.tieu, nd: TB_NHAP.nd, cn: TB_NHAP.cn, day: TB_NHAP.day }).then(function (r) { bao((sua ? 'Đã lưu. Sẽ đăng ' : 'Đã hẹn. Sẽ đăng ') + tbNgayGio(r.gio) + '.', true); TB_NHAP = tbTrong(TB_NHAP.cn); TB_XEM = false; veTb(); },
      function (e) { bao(e.message); b.disabled = false; });
    return;
  }
  if (!b.getAttribute('data-chac')) {   // bấm 2 lần: tránh đăng nhầm (đăng xong gửi tới điện thoại nhân viên)
    if (TB_NHAP.tieu.trim().length < 3 || TB_NHAP.nd.trim().length < 5) { bao('Nhập tiêu đề và nội dung'); return; }
    b.setAttribute('data-chac', '1'); b.textContent = 'Bấm lần nữa để đăng'; setTimeout(function () { b.removeAttribute('data-chac'); b.textContent = tbChuNut(); }, 4000); return;
  }
  b.disabled = true;
  goi('tbDang', { tieu: TB_NHAP.tieu, nd: TB_NHAP.nd, cn: TB_NHAP.cn, day: TB_NHAP.day }).then(function (r) { bao('Đã đăng.' + (TB_NHAP.day ? ' Đã gửi tới ' + r.gui + ' điện thoại có bật thông báo.' : '')); TB_NHAP = tbTrong(TB_NHAP.cn); TB_XEM = false; veTb(); },
    function (e) { bao(e.message); b.disabled = false; });
}
function tbThuHoi(id, mo) { goi('tbThuHoi', { id: id, mo: !!mo }).then(function () { bao(mo ? 'Đã hiện lại.' : 'Đã thu hồi. Nhân viên không còn thấy thông báo này.'); veTb(); }, function (e) { bao(e.message) }); }
