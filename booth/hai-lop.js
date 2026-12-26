// 25/12 /booth › Tài khoản › Đăng nhập 2 lớp (chỉ admin). Mã QR vẽ ngay trên máy, khoá không gửi đi đâu.
/* global $, esc, goi, bao, luuTok, mgTom */
/* exported hlVe, hlTom, hlTao, hlBat, hlCapLai, hlTat, hlChep, hlTai, hlXong, hlQuen */
var HL = null, HL_MA = [];
function hlTom() {
  if (!HL) return { tt: '', chu: 'Đang tải…' };
  if (HL.hong) return { tt: '', chu: 'Chưa đọc được' };
  if (HL.tam_tat) return { tt: 'do', chu: 'Đang tạm tắt trên máy chủ' };
  return HL.bat ? { tt: HL.con < 3 ? 'vang' : 'la', chu: 'Đang bật | còn ' + HL.con + ' mã dự phòng' } : { tt: 'vang', chu: 'Chưa bật, đang chỉ có mật khẩu' };
}
function hlVe() {
  goi('haiLop').then(function (d) { HL = d; hlKhung(); }, function (e) { HL = { hong: 1 }; if ($('tkHaiLop')) $('tkHaiLop').innerHTML = '<h3>Đăng nhập 2 lớp</h3><p class="nho">' + esc(e.message) + '</p>'; mgTom('tk'); });
}
function hlO(id, nhan, them) { return '<label for="' + id + '">' + nhan + '<input id="' + id + '" ' + them + '></label>'; }
var HL_MK = 'type="password" autocomplete="current-password"', HL_SO = 'type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12"';
function hlKhung() {
  var el = $('tkHaiLop'); if (!el) return; mgTom('tk');
  el.innerHTML = '<h3>Đăng nhập 2 lớp</h3>' + (HL.tam_tat ? '<p class="hlCanh">Lớp thứ 2 đang tạm tắt trên máy chủ. Tắt ở đây, bật lại bằng điện thoại mới, rồi bỏ cài đặt tạm tắt.</p>' : '') + (HL.bat ?
    '<p class="nho">Đăng nhập /booth, Văn phòng, app nhân viên bằng tài khoản quản trị, đặt lại mật khẩu qua email và nối Claude đều cần thêm mã. Còn <b>' + HL.con + '</b> mã dự phòng.</p>' +
      '<div class="hang hlO">' + hlO('hlMk', 'Mật khẩu', HL_MK) + hlO('hlMa', 'Mã 6 số hoặc mã dự phòng', 'type="text" autocomplete="one-time-code" maxlength="12"') + '</div>' +
      '<div class="hang"><button class="n" onclick="hlCapLai()">Cấp lại mã dự phòng</button><button class="n do" onclick="hlTat()">Tắt 2 lớp</button></div>' +
      '<p class="nho">Đổi điện thoại: tắt ở máy đang dùng rồi bật lại bằng điện thoại mới.</p>' :
    '<p class="nho">Bật lên thì ai biết mật khẩu cũng chưa vào được, phải có thêm mã 6 số trên điện thoại của anh. Cần một app xác thực: Mật khẩu của iPhone, Google Authenticator hoặc Microsoft Authenticator.</p>' +
      '<div class="hang hlO">' + hlO('hlMk', 'Mật khẩu hiện tại', HL_MK) + '<button class="n chinh" onclick="hlTao()">Tạo mã QR</button></div>');
}
function hlTao() {
  goi('haiLopTao', { mk: $('hlMk').value }).then(function (d) {
    $('tkHaiLop').innerHTML = '<h3>Bật đăng nhập 2 lớp</h3><ol class="hlBuoc"><li>Mở app xác thực trên điện thoại, quét mã này.<div class="hlQr" id="hlQr" role="img" aria-label="Mã QR cho app xác thực"></div>' +
      '<a class="n hlMo" href="' + esc(d.link) + '">Mở app xác thực</a><p class="nho">Không quét được thì nhập tay khoá: <span class="mono hlKhoa">' + esc(d.khoa.replace(/(.{4})/g, '$1 ').trim()) + '</span></p></li>' +
      '<li>Nhập 6 số app đang hiện.<div class="hang hlO">' + hlO('hlMa', 'Mã 6 số', HL_SO) + '<button class="n chinh" onclick="hlBat()">Bật</button></div></li></ol><p class="nho">Mã QR hết hạn sau 15 phút. Chưa bấm Bật thì cách đăng nhập chưa đổi.</p>';
    var ve = function () { var q = qrcode(0, 'M'); q.addData(d.link); q.make(); if ($('hlQr')) $('hlQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); };
    if (typeof qrcode !== 'undefined') return ve();
    var s = document.createElement('script'); s.src = '/chon-anh/qrcode.min.js?v=2a18288f'; s.onload = ve; s.onerror = function () { if ($('hlQr')) $('hlQr').textContent = 'Không tải được mã QR, nhập tay khoá bên dưới'; }; document.head.appendChild(s);
  }, function (e) { bao(e.message); });
}
function hlHienMa(ds, d) {
  HL = { bat: true, con: ds.length, tam_tat: HL && HL.tam_tat }; HL_MA = ds; if (d && d.vai) luuTok(d); mgTom('tk');
  $('tkHaiLop').innerHTML = '<h3>Lưu 10 mã dự phòng</h3><p class="nho">Mất điện thoại thì dùng mã này để vào, mỗi mã một lần. <b>Chỉ hiện lần này.</b> Cất ở nơi khác điện thoại, ví dụ in ra giấy.' + (d ? ' Các máy khác đang mở /booth sẽ phải đăng nhập lại.' : '') + '</p>' +
    '<ul class="hlDs mono">' + ds.map(function (m) { return '<li>' + esc(m) + '</li>' }).join('') + '</ul><div class="hang"><button class="n" onclick="hlChep()">Sao chép</button><button class="n" onclick="hlTai()">Tải về</button><button class="n chinh" onclick="hlXong()">Đã cất mã</button></div>';
}
function hlBat() { goi('haiLopBat', { ma: $('hlMa').value }).then(function (d) { bao('Đã bật đăng nhập 2 lớp', true); hlHienMa(d.ma_du_phong, d); }, function (e) { bao(e.message); }); }
function hlGui() { return { mk: $('hlMk').value, ma: $('hlMa').value }; }
function hlCapLai() { goi('haiLopMa', hlGui()).then(function (d) { bao('Đã cấp 10 mã mới, mã cũ hết dùng', true); hlHienMa(d.ma_du_phong); }, function (e) { bao(e.message); }); }
function hlTat() { if (!confirm('Tắt đăng nhập 2 lớp? Sau đó chỉ cần mật khẩu là vào được.')) return; goi('haiLopTat', hlGui()).then(function () { bao('Đã tắt đăng nhập 2 lớp', true); hlVe(); }, function (e) { bao(e.message); }); }
function hlChep() { navigator.clipboard.writeText(HL_MA.join('\n')).then(function () { bao('Đã sao chép 10 mã', true); }, function () { bao('Không sao chép được, bấm Tải về'); }); }
function hlTai() {
  var a = document.createElement('a'), u = URL.createObjectURL(new Blob(['Mã dự phòng Mirafilm /booth, mỗi mã dùng 1 lần\n\n' + HL_MA.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }));
  a.href = u; a.download = 'ma-du-phong-mirafilm.txt'; a.click(); setTimeout(function () { URL.revokeObjectURL(u) }, 5000);
}
function hlQuen() { HL = null; HL_MA = []; if ($('tkHaiLop')) $('tkHaiLop').innerHTML = ''; }   // đăng xuất, hết phiên, cất mã xong: xoá ngay mã QR và mã dự phòng khỏi trang
function hlXong() { hlQuen(); hlVe(); }
