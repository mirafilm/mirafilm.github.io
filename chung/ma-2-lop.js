/* 25/12 đăng nhập 2 lớp: ô nhập mã dùng chung cho các trang đăng nhập (/booth, Văn phòng, app nhân viên).
   Máy chủ trả can = 'ma2' khi mật khẩu đúng nhưng tài khoản cần thêm mã → hiện ô mã ngay trên nút, bấm lại thì gửi kèm mã.
   MF_2LOP(api, 'btDN', [email, mk], nút) – thay cho api('btDN', [email, mk]). Tài khoản không bật 2 lớp: không thấy gì khác.
   27/12: đổi số phiên bản, vì địa chỉ cũ bị bộ nhớ đệm giữ bản "không tìm thấy" (gọi thử trước khi trang xuất bản xong). */
window.MF_2LOP = function (api, fn, args, nut) {
  var id = 'ma2-' + fn, o = document.getElementById(id), ma = o ? o.value.trim() : '';
  function bo() { var h = document.getElementById(id + '-h'); if (h) h.remove(); }
  return api(fn, ma ? args.concat([ma]) : args).then(function (d) { bo(); return d; }, function (e) {
    if (e.can !== 'ma2') throw e;
    if (!o && (o = document.getElementById(id))) { o.focus(); e.message = ''; throw e; }   // bấm 2 lần liền: ô mã đã hiện rồi, không thêm ô thứ hai
    if (o) { o.value = ''; o.focus(); throw e; }
    var h = document.createElement('div'); h.id = id + '-h';
    h.innerHTML = '<label for="' + id + '">Mã 6 số trong app xác thực</label><input id="' + id + '" type="text" inputmode="numeric" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="12">' +
      '<button type="button" style="display:block;min-height:44px;margin:-6px 0 6px;padding:0;background:none;border:0;color:inherit;font:inherit;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer">Không có điện thoại? Dùng mã dự phòng</button>';
    nut.parentNode.insertBefore(h, nut); o = h.querySelector('input');
    o.addEventListener('keydown', function (k) { if (k.key === 'Enter') { k.preventDefault(); nut.click(); } });
    h.querySelector('button').onclick = function () { h.querySelector('label').textContent = 'Mã dự phòng (10 ký tự)'; o.inputMode = 'text'; o.value = ''; this.remove(); o.focus(); };
    o.focus(); e.message = ''; throw e;   // lần đầu chỉ hiện ô nhập, chưa phải lỗi
  });
};
