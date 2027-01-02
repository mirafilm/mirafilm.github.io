// Trang đặt lịch THẬT – giao diện mới (29/11/2026). Logic giống index.html ?view=dat (datForm/datGui/veDat/doi*), chỉ đổi giao diện.
// Quy tắc giờ, cọc, giữ chỗ, dời lịch do máy chủ quyết định (dlThongTin, dlSlots, dlDat…); trang này không tự tính.
(function () {
  var E = MF.esc, api = MF.api, ls = MF.ls;
  // tải trước song song: chi nhánh + phòng/gói của cả 3 chi nhánh (mỗi lần gọi máy chủ ~2 giây, gọi nối tiếp thì khách chờ lâu)
  try { MF.pre('dlChiNhanh', []).catch(function () {}); ['CN1', 'CN2', 'CN3'].forEach(function (c) { MF.pre('dlThongTin', [c]).catch(function () {}); }); } catch (e) {}
  var Q = new URLSearchParams(location.search);
  var S = { st: 'load', ds: null, cn: Q.get('cn') || '', info: null, p: 0, goi: 0, ngay: '', slots: null, hr: null, gio: '', ten: ls('bs_ten') || '', sdt: ls('bs_sdt') || '', ok: false, fe: {}, err: '', busy: false, tim: '', timKq: null, timErr: '', lb: -1, tok: Q.get('t') || '', v: null, tt0: '', moiXN: false, doi: null, doiNgay: '', doiSlots: null, doiGio: '', doiErr: '' };
  var TIMER = 0, INFO = {};
  var THU = { 2: 'Mon', 3: 'Tue', 4: 'Wed', 5: 'Thu', 6: 'Fri', 7: 'Sat' };
  function en() { return MF.L === 'en'; }
  // Dịch nhãn tiếng Việt máy chủ trả về (giống dich() trong index.html)
  function dich(s) { if (!en() || s == null) return s; return String(s).replace(/Hôm nay/g, 'Today').replace(/Ngày mai/g, 'Tomorrow').replace(/Chủ nhật/gi, 'Sun').replace(/(^|[^A-Za-z0-9])CN(?= \d)/g, '$1Sun').replace(/Thứ ([2-7])/gi, function (m, n) { return THU[n]; }).replace(/(^|[^A-Za-z0-9])T([2-7])(?![A-Za-z0-9])/g, function (m, a, n) { return a + THU[n]; }).replace(/(\d+) combo ảnh in/g, function (m, n) { return n + ' print set' + (+n > 1 ? 's' : ''); }).replace(/(\d+) phút/g, '$1 min').replace(/ảnh nhỏ/g, 'small prints').replace(/ảnh lớn/g, 'large prints').replace(/(\d{1,3}(?:\.\d{3})+)đ/g, function (m, n) { return n.replace(/\./g, ',') + ' VND'; }); }
  var LOI = [[/vừa đặt nhiều lần/i, 'Too many attempts with this phone number. Please try again in 10 minutes'], [/Mã dời lịch chưa đúng/i, 'That code does not match this phone number. It has 6 characters and is shown on your booking page'], [/nhập (họ )?tên/i, 'Please enter your name'], [/tick xác nhận/i, 'Please tick the box to confirm the deposit is non-refundable'], [/dời được trước giờ chụp/i, 'It is too late to reschedule this booking'], [/vừa có người/i, 'That time was just taken. Please choose another'], [/điện thoại|SĐT/i, 'Please check the phone number (Vietnamese mobile number, 10 digits)'], [/chọn phòng/i, 'Please choose a room'], [/chọn giờ/i, 'Please choose a time'], [/đang bận/i, 'The system is busy. Please tap again in a few seconds'], [/Mất kết nối/i, 'Connection lost. Please try again'], [/quá nhiều|thử lại sau/i, 'Too many attempts. Please try again later']];
  function loi(e) { var m = String((e && e.message) || e || ''); if (!en()) return m; for (var i = 0; i < LOI.length; i++) if (LOI[i][0].test(m)) return LOI[i][1]; return m; }
  function ttN(v) { return (en() && { cho_ck: 'Awaiting transfer', da_xn: 'Confirmed', het_han: 'Hold expired', huy: 'Cancelled', xong: 'Completed', khong_den: 'No-show' }[v.tt]) || v.ttNhan; }
  var T = {
    vi: { title: 'Đặt lịch', mine: 'Lịch đặt của bạn', s1: '1. Chi nhánh', s2: '2. Phòng', pkg: 'Gói self-booth', s3: '3. Giờ chụp', s4: '4. Thông tin của bạn', samples: function (r) { return 'Ảnh mẫu ' + r; }, soon: 'Sắp mở', from: 'từ ',
      note3: function (h) { return 'Nhận đặt trong tuần này, trước giờ chụp ít nhất ' + h + ' tiếng.'; }, loadT: 'Đang tải giờ trống…', none: 'Ngày này đã kín lịch đặt trước. Bạn vẫn có thể đến tiệm và lấy số chờ.', name: 'Họ và tên', phone: 'Số điện thoại',
      nonref: 'Tiền cọc không được hoàn lại', nonrefM: function (m) { return 'Cọc ' + m + ' không được hoàn lại'; }, cocH: 'Cọc giữ chỗ', cocP: 'Chuyển khoản khi đặt, trừ vào tiền chụp. Phần còn lại trả tại quầy.', nonrefP: function (n, h) { return 'Bạn được dời lịch tối đa ' + n + ' lần (trước giờ chụp ít nhất ' + h + '). Phần còn lại và phụ thu (nếu có) trả tại quầy.'; }, agree: 'Tôi đã hiểu và đồng ý', dlok: 'Tôi đồng ý để Mirafilm dùng tên, số điện thoại của tôi để giữ chỗ, xác nhận cọc và liên hệ về lịch chụp, theo <a href="/chinh-sach/#bao-mat" target="_blank">Chính sách bảo mật</a>. Nếu dưới 16 tuổi, tôi đã được cha mẹ hoặc người giám hộ đồng ý.', eDl: 'Vui lòng đồng ý Chính sách bảo mật để giữ chỗ', 
      hold: function (g) { return 'Chỗ được giữ ' + g + ' phút để bạn chuyển khoản; đặt ngoài giờ làm việc thì tiệm xác nhận sau khi mở cửa.'; }, pay: function (m) { return 'Giữ chỗ | cọc ' + m; }, payN: 'Giữ chỗ', payC: function (m) { return 'cọc ' + m; }, holding: 'Đang giữ chỗ…', pickT: 'Chọn giờ chụp',
      booked: 'Đã đặt lịch?', lookP: 'Nhập SĐT đã đặt để xem lịch sắp tới', look: 'Tìm kiếm', notFound: 'Không thấy lịch sắp tới với SĐT này. Lịch chưa cọc tự nhả khi hết giờ giữ chỗ, bạn đặt lại nhé.', giuDen: function (h) { return 'Chưa nhận được cọc. Chuyển khoản trước <b>' + h + '</b> để giữ lịch này.'; }, choCu: 'Lịch này chưa nhận được cọc. Nhắn Mirafilm để lấy lại mã QR, hoặc đợi hết giờ giữ chỗ rồi đặt lại.', moT: 'Muốn dời lịch?', moP: 'Nhập mã dời lịch 6 ký tự, có trên trang lịch lúc bạn đặt.', moL: 'Mã dời lịch', moB: 'Mở lịch', moD: 'Đang mở…', moSai: 'Mã dời lịch gồm 6 ký tự, ví dụ K7P2XM. Mã bắt đầu bằng MF là mã đặt lịch.', moK: 'Không có mã? Mở lại trang này trên điện thoại đã đặt, hoặc nhắn Mirafilm qua TikTok, Instagram để lấy mã.', maL: 'Mã dời lịch', maP: 'Chụp màn hình lại. Đổi điện thoại, bạn vẫn dời được lịch bằng SĐT và mã này.', hetL: function (n) { return 'Lịch này đã dời đủ ' + n + ' lần nên không dời thêm được.'; }, hetG: function (h) { return 'Đã quá hạn dời lịch (trước giờ chụp ít nhất ' + h + ').'; },
      load: 'Đang tải…', lost: 'Mất kết nối', retry: 'Thử lại', slotErr: 'Không tải được giờ trống, có thể do mạng chập chờn.', formErr: 'Không tải được thông tin đặt lịch.', eTen: 'Vui lòng nhập họ tên', eSdt: 'Số điện thoại gồm 10 số, bắt đầu bằng 0', eOk: 'Vui lòng tick ô xác nhận tiền cọc', depo: 'cọc ', sm: function (n) { return 'Xem ảnh mẫu (' + n + ')'; }, smx: 'Ẩn ảnh mẫu', top: 'Đã đặt lịch? Tra lịch →', payT: function (m) { return 'Chuyển khoản cọc ' + m; }, heldTo: function (h) { return 'Giữ chỗ đến <b>' + h + '</b>. Chuyển khoản xong, lịch <b>tự xác nhận sau 1–2 phút</b>, trang tự cập nhật.'; },
      outH: function (o, h) { return 'Tiệm đang ngoài giờ làm việc. Bạn cứ chuyển khoản, nhân viên sẽ xác nhận sau khi tiệm mở cửa lúc <b>' + o + '</b>. Chỗ được giữ đến <b>' + h + '</b>.'; }, scan: 'Quét bằng app ngân hàng, số tiền và nội dung đã điền sẵn', noQR: 'Mã QR chuyển khoản đang được cập nhật. Vui lòng nhắn Mirafilm.',
      ref: 'Nội dung chuyển khoản', vi: 'Chuyển qua MoMo hoặc ví điện tử có thể mất nội dung này, lịch sẽ phải chờ nhân viên xác nhận.', copy: 'Chép', copied: 'Đã chép ✓', got: 'Đã nhận tiền cọc!', ok: 'Lịch đã được xác nhận', tell: function (c) { return 'Đến tiệm, báo nhân viên mã <b>' + c + '</b> hoặc số điện thoại. Vui lòng có mặt trước giờ hẹn 5–10 phút.'; },
      exp: 'Đã hết thời gian giữ chỗ', expP: 'Nếu bạn đã chuyển khoản, nhân viên sẽ đối soát và xác nhận lại.', room: 'Phòng', time: 'Thời gian', guest: 'Khách', pkgL: 'Gói', dep: 'Tiền cọc', price: 'Giá gói', counter: 'Tại quầy', rest: 'Phần còn lại + phụ thu (nếu có)', moved: 'Đã dời', times: ' lần', min: ' phút',
      move: function (n) { return 'Dời lịch (còn ' + n + ' lần)'; }, cancel: 'Huỷ giữ chỗ', again: 'Bấm lần nữa để huỷ', dir: 'Chỉ đường', newB: 'Đặt lịch mới', notMine: 'Không phải lịch của bạn? Về trang đặt lịch', boX: 'Bấm lần nữa để bỏ lịch này khỏi máy. Lịch không bị huỷ, tra lại bằng SĐT.', mangY: 'Mạng chập chờn, trang đang tự thử lại. Thông tin lịch của bạn không bị mất.', thoat: 'Bạn cứ thoát ra để chuyển khoản. Quay lại mà không thấy lịch, bấm <b>Đã đặt lịch? Tra lịch</b> rồi nhập SĐT.', nhoH: 'Lịch của bạn', nhoX: 'Mở lịch', timXN: 'Lịch đã xác nhận. Đến tiệm chỉ cần báo số điện thoại.', timCho: 'Nếu bạn vừa chuyển khoản, đợi 1–2 phút rồi bấm Tìm kiếm lại. Muốn chọn giờ khác thì chờ hết giờ giữ chỗ rồi đặt lại.', dangGiu: function (g) { return 'SĐT này đang giữ lịch ' + g + ' nhưng chưa cọc. Chuyển khoản ngay bên dưới để giữ lịch đó, không cần mã.'; }, newDay: 'Chọn ngày mới (tới 7 ngày sau ngày đã đặt)', newTime: 'Chọn giờ mới', moveTo: function (g) { return 'Xác nhận dời sang ' + g; }, close: 'Đóng', chuaGio: 'Chưa chọn giờ', gioMo: 'Giờ mờ là không còn đặt được.', nho2: '2 tấm nhỏ', lon2: '2 tấm lớn', conLai: 'Phần còn lại', cocN: 'Chuyển khoản cọc khi đặt, trừ vào tiền chụp.', quet: 'Quét mã để cọc', giuThem: 'Chỗ này được giữ cho bạn thêm', giuToi: function (h) { return 'Chỗ này được giữ cho bạn đến <b>' + h + '</b>'; }, b1: 'Mở app ngân hàng trên điện thoại, quét mã này.', b2: 'Số tiền và nội dung đã điền sẵn, bạn giữ nguyên.', b3: 'Chuyển xong, trang này tự báo <b>Đã nhận tiền cọc</b> sau 1–2 phút.', maDat: 'Mã đặt lịch', boGiu: 'Bỏ giữ chỗ, chọn lại giờ', choTien: 'Đang chờ tiền vào', daBo: 'Đã bỏ giữ chỗ' },
    en: { title: 'Book a session', mine: 'Your booking', s1: '1. Branch', s2: '2. Room', pkg: 'Self-booth package', s3: '3. Time', s4: '4. Your details', samples: function (r) { return r + ' samples'; }, soon: 'Coming soon', from: 'from ',
      note3: function (h) { return 'Bookings are open for this week, at least ' + h + ' hours before the session.'; }, loadT: 'Loading available times…', none: 'This day is fully booked online. You can still walk in and get a queue number.', name: 'Full name', phone: 'Phone number',
      nonref: 'The deposit is non-refundable', nonrefM: function (m) { return 'The ' + m + ' deposit is non-refundable'; }, cocH: 'Booking deposit', cocP: 'Paid by bank transfer when you book and taken off your session price. The rest is paid at the counter.', nonrefP: function (n, h) { return 'You can reschedule up to ' + n + ' times (at least ' + h + ' before your session). The rest and any extras are paid at the counter.'; }, agree: 'I understand and agree', dlok: 'I agree that Mirafilm may use my name and phone number to hold my slot, confirm the deposit and contact me about the booking, as described in the <a href="/chinh-sach/#bao-mat" target="_blank">Privacy Policy</a>. If I am under 16, my parent or guardian has agreed.', eDl: 'Please accept the Privacy Policy to hold your slot', 
      hold: function (g) { return 'Your slot is held for ' + g + ' minutes while you transfer; bookings made outside opening hours are confirmed after we open.'; }, pay: function (m) { return 'Hold my slot | deposit ' + m; }, payN: 'Hold slot', payC: function (m) { return m; }, holding: 'Holding your slot…', pickT: 'Choose a time',
      booked: 'Already booked?', lookP: 'Enter your phone number to see upcoming bookings', look: 'Look up', notFound: 'No upcoming booking found for this phone number. A slot without a deposit is released when the hold ends, so please book again.', giuDen: function (h) { return 'Deposit not received yet. Transfer before <b>' + h + '</b> to keep this booking.'; }, choCu: 'We have not received the deposit for this booking. Message Mirafilm to get the QR code again, or wait until the hold ends and book again.', moT: 'Need to reschedule?', moP: 'Enter the 6-character reschedule code shown on your booking page.', moL: 'Reschedule code', moB: 'Open booking', moD: 'Opening…', moSai: 'The reschedule code has 6 characters, for example K7P2XM. A code starting with MF is your booking number.', moK: 'No code? Reopen this page on the phone you booked with, or message Mirafilm on TikTok or Instagram to get it.', maL: 'Reschedule code', maP: 'Take a screenshot. On another phone, you can still reschedule with your phone number and this code.', hetL: function (n) { return 'This booking has already been rescheduled ' + n + ' times, the maximum.'; }, hetG: function (h) { return 'It is too late to reschedule (at least ' + h + ' before the session).'; },
      load: 'Loading…', lost: 'Connection lost', retry: 'Try again', slotErr: 'Could not load available times. The connection may be unstable.', formErr: 'Could not load booking information.', eTen: 'Please enter your name', eSdt: 'Phone number: 10 digits starting with 0', eOk: 'Please tick the box to confirm the deposit', depo: 'deposit ', sm: function (n) { return 'See sample photos (' + n + ')'; }, smx: 'Hide sample photos', top: 'Already booked? Look it up →', payT: function (m) { return 'Transfer the deposit of ' + m; }, heldTo: function (h) { return 'Slot held until <b>' + h + '</b>. After you transfer, the booking <b>confirms within 1–2 minutes</b> and this page updates itself.'; },
      outH: function (o, h) { return 'We are closed right now. Go ahead and transfer, and staff will confirm after we open at <b>' + o + '</b>. Your slot is held until <b>' + h + '</b>.'; }, scan: 'Scan with a Vietnamese banking app. The amount and reference are pre-filled', noQR: 'The transfer QR code is being updated. Please message Mirafilm.',
      ref: 'Transfer reference', vi: 'MoMo and other e-wallets may drop this note, so staff will need to confirm your booking by hand.', copy: 'Copy', copied: 'Copied ✓', got: 'Deposit received!', ok: 'Booking confirmed', tell: function (c) { return 'At the studio, tell our staff the code <b>' + c + '</b> or your phone number. Please arrive 5–10 minutes early.'; },
      exp: 'The hold on your slot has expired', expP: 'If you have already transferred, don’t worry. Staff will check and confirm it.', room: 'Room', time: 'Time', guest: 'Guest', pkgL: 'Package', dep: 'Deposit', price: 'Package price', counter: 'At the counter', rest: 'The rest + extras (if any)', moved: 'Rescheduled', times: ' times', min: ' min',
      move: function (n) { return 'Reschedule (' + n + ' left)'; }, cancel: 'Cancel this hold', again: 'Tap again to cancel', dir: 'Directions', newB: 'New booking', notMine: 'Not your booking? Back to booking', boX: 'Tap again to remove this booking from this phone. It is not cancelled, and you can look it up by phone number.', mangY: 'The connection is unstable, so this page is retrying. Your booking details are safe.', thoat: 'You can leave this page to make the transfer. If you come back and don’t see your booking, tap <b>Already booked? Look it up</b> and enter your phone number.', nhoH: 'Your booking', nhoX: 'Open', timXN: 'Booking confirmed. Just give your phone number at the studio.', timCho: 'If you have just transferred, wait 1–2 minutes and tap Look up again. For a different time, wait until the hold ends and book again.', dangGiu: function (g) { return 'This phone number is holding a ' + g + ' booking without a deposit. Pay below to keep it, no code needed.'; }, newDay: 'Choose a new date (up to 7 days after the original)', newTime: 'Choose a new time', moveTo: function (g) { return 'Confirm move to ' + g; }, close: 'Close', chuaGio: 'No time yet', gioMo: 'Faded times can no longer be booked.', nho2: '2 small', lon2: '2 large', conLai: 'The rest', cocN: 'The deposit is paid by bank transfer and taken off your session price.', quet: 'Scan to pay the deposit', giuThem: 'Your slot is held for another', giuToi: function (h) { return 'Your slot is held until <b>' + h + '</b>'; }, b1: 'Open your Vietnamese banking app and scan this code.', b2: 'The amount and reference are pre-filled. Please keep them as they are.', b3: 'After you transfer, this page shows <b>Deposit received</b> within 1–2 minutes.', maDat: 'Booking number', boGiu: 'Release this slot, pick another time', choTien: 'Waiting for your transfer', daBo: 'Slot released' }
  };
  // Nhãn ngày máy chủ ("Hôm nay · CN 29/11", "T3 01/12", "Ngày mai · T2 30/11") → [dòng trên ngắn, số ngày]
  // Giờ chụp chia 3 buổi: Sáng (trước 12h), Chiều (12h–17h), Tối (từ 17h)
  function buoi(g) { var x = +String(g).split(':')[0]; return x < 12 ? 'sang' : x < 17 ? 'chieu' : 'toi'; }
  // Lưới giờ chia 3 buổi – dùng chung cho đặt mới và dời lịch (30/11). attr: data-gio / data-dgio; khoa: 'hr' / 'dhr'
  function luoiGio(ds, chon, attr, khoa, mac) {
    if (attr === 'gio' && pc()) return luoiCaNgay(ds, chon);
    var hrs = []; ds.forEach(function (g) { var x = buoi(g); if (hrs.indexOf(x) < 0) hrs.push(x); });
    if (hrs.indexOf(S[khoa]) < 0) { var m = buoi(chon || mac || ''); S[khoa] = (chon || mac) && hrs.indexOf(m) >= 0 ? m : hrs[0]; }
    return '<div class="hrs">' + hrs.map(function (x) { return '<button type="button" class="hr' + (x === S[khoa] ? ' on' : '') + '" aria-pressed="' + (x === S[khoa]) + '" data-' + khoa + '="' + x + '">' + E(tenBuoi(x)) + '</button>'; }).join('') + '</div><div class="slots">' + ds.filter(function (g) { return buoi(g) === S[khoa]; }).map(function (g) { return '<button type="button" class="slot' + (g === chon ? ' on' : '') + '" aria-pressed="' + (g === chon) + '" data-' + attr + '="' + g + '">' + g + '</button>'; }).join('') + '</div>';
  }
  // 02/01/2027 bản máy tính (đang thử, ?pc=1): cả ngày trong một màn, mỗi giờ một hàng. Máy chủ chỉ trả giờ còn trống, ô thiếu trong hàng để mờ
  function luoiCaNgay(ds, chon) {
    var hang = [], phut = [];
    ds.forEach(function (g) { var x = g.split(':'); if (hang.indexOf(x[0]) < 0) hang.push(x[0]); if (phut.indexOf(x[1]) < 0) phut.push(x[1]); });
    phut.sort(); var mo = false;
    var h = hang.map(function (x) { return '<div class="gioH" role="group" aria-label="' + (en() ? x + ':00' : +x + ' giờ') + '"><b aria-hidden="true">' + (+x) + '</b>' + phut.map(function (m) { var g = x + ':' + m;
      if (ds.indexOf(g) < 0) { mo = true; return '<span class="slot no" aria-hidden="true">' + g + '</span>'; }
      return '<button type="button" class="slot' + (g === chon ? ' on' : '') + '" aria-pressed="' + (g === chon) + '" data-gio="' + g + '">' + g + '</button>'; }).join('') + '</div>'; }).join('');
    return '<div class="gioN" style="--p:' + phut.length + ';--h:' + Math.ceil(hang.length / 2) + '">' + h + '</div>' + (mo ? '<div class="xs muted">' + T[MF.L].gioMo + '</div>' : '');
  }
  var RONG = window.matchMedia ? matchMedia('(min-width:1024px)') : { matches: false };
  function doiChu(b, c) { if (window.MF_CD) window.MF_CD.doiChu(b, c); else b.textContent = c; }
  function pc() { return RONG.matches && document.documentElement.classList.contains('pc'); }
  if (RONG.addEventListener) RONG.addEventListener('change', function () { if (document.documentElement.classList.contains('pc') && S.st !== 'load') { grab(); render(); } });
  // Vé cố định bên trái (máy tính): chọn tới đâu điền tới đó, thay cho thanh vé ở đáy và khối Cọc giữ chỗ
  function veD(x, y, k) { return '<div class="veD' + (k ? ' ' + k : '') + '"><span>' + x + '</span><b>' + y + '</b></div>'; }
  function veTrai(t, cn, ten, ng, gio, dong, cuoi) {
    var b = brByCn(cn), a = anhThe(goc(ten))[0];
    return '<div class="sticky-foot veP"><div class="vt veK">' + (a ? '<img src="' + MF.img(a, 'm') + '" alt="">' : '') +
      '<div class="veT"><span class="nm">' + tenP(goc(ten)) + '</span><span class="small muted">' + E(MF.R.loai(kindOf(ten))) + '</span>' + (b ? '<span class="small muted">' + E(MF.tr(b.addr)) + '</span>' : '') + '</div>' +
      '<div class="veG' + (gio ? ' co' : '') + '"><span>' + E(dich(String(ng || '').replace(/\s*·\s*/g, ' '))) + '</span><b>' + (gio ? E(gio) : t.chuaGio) + '</b></div><div class="veC" data-khia></div>' +
      '<div class="veS">' + dong + '</div>' + cuoi + '</div></div>';
  }
  function vePC(t, P, info, nut) {
    var sb = isSB(P), G = MF.CFG.gia[kindOf(P.ten)] || {}, g = P.goi[S.goi], c = coc(P);
    return veTrai(t, S.cn, P.ten, (info.ngay.filter(function (n) { return n.d === S.ngay; })[0] || {}).nhan, S.gio,
      (sb ? veD(g[0] + t.min, money(g[1])) : veD(t.nho2, money(G.nho)) + veD(t.lon2, money(G.lon))) + veD(t.dep, money(c), 'coc') + veD(t.counter, sb ? money(g[1] - c) : t.conLai),
      '<p class="xs muted">' + cau(t.cocN) + '</p>' + nut);
  }
  // Màn quét mã cọc trên máy tính: vé bên trái, mã QR và các bước bên phải (máy tính hiện mã, điện thoại quét)
  function veCoc(t, v, b) {
    var con = conLai(v), nd = E(v.noiDung), b3 = v.ngoaiGio ? t.outH(E(v.moLuc), hanC(v.hanGiu)) : t.b3;
    return '<div class="cocPC"><h2 class="lbl">' + t.quet + '</h2>' + (S.mang ? '<div class="mangY" role="status">' + t.mangY + '</div>' : '') +
      '<div class="cocT">' + (con === null ? lien(t.giuToi(hanC(v.hanGiu))) : t.giuThem + ' <b id="dem">' + demChu(con) + '</b>') + '</div>' +
      '<div class="cocL"><div class="cocQ">' + khoiQR(v, t).replace(/<div class="xs muted cap">.*$/, '') + '<b class="cocM">' + money(v.tien) + '</b><div class="copy"><code id="nd">' + nd + '</code><button type="button" id="cp">' + t.copy + '</button></div><span class="xs muted">' + t.ref + '</span></div>' +
      '<div class="cocP"><ol class="buocC"><li>' + lien(t.b1) + '</li><li>' + lien(t.b2) + '</li><li><span>' + lien(b3) + '</span></li></ol>' +
      '<div class="dl2"><span>' + t.guest + '</span><span>' + cum(E(v.ten) + ' | ' + E(v.sdt), 1) + '</span><span>' + t.maDat + '</span><span>' + E(v.ma) + '</span>' + (v.maDoi && v.duocDoi ? '<span>' + t.maL + '</span><span id="md">' + E(v.maDoi) + '</span>' : '') + (v.doi ? '<span>' + t.moved + '</span><span>' + v.doi + '/' + v.doiMax + t.times + '</span>' : '') + '</div>' +
      '<div class="xs muted">' + lien(t.vi) + '</div><div class="xs" style="color:#F3A196">' + t.nonref + '</div>' + (S.doiErr ? '<div class="err" role="alert">' + E(S.doiErr) + '</div>' : '') +
      '<div class="cocN">' + (v.duocDoi ? '<button type="button" class="lnk" id="doi">' + t.move(v.doiMax - v.doi) + '</button>' : '') + '<button type="button" class="lnk" id="huy">' + t.boGiu + '</button>' + (b ? '<a class="lnk" target="_blank" rel="noopener" href="' + b.map + '">' + t.dir + '</a>' : '') + '<button type="button" class="lnk" id="moi2">' + cau(t.notMine) + '</button></div></div></div></div>' +
      veTrai(t, v.cn || S.cn, v.phong, v.ngayNhan, v.gio, (v.gia ? veD(t.price, E(dich(v.gia)), 'dai') : '') + veD(t.dep, money(v.tien), 'coc') + veD(t.counter, t.conLai), '<div class="veCho" role="status"><i aria-hidden="true"></i>' + t.choTien + '</div>');
  }
  // Số giây còn giữ chỗ, chỉ khi máy chủ trả hạn dạng "17:30" trong hôm nay (giờ Việt Nam). Hạn ngày khác hoặc đồng hồ máy lệch thì trả null, hiện giờ như cũ
  function conLai(v) {
    var m = /^(\d\d):(\d\d)$/.exec(String(v.hanGiu || '').trim()); if (!m || v.ngoaiGio) return null;
    var n = new Date(Date.now() + 7 * 3600000), s = (+m[1] * 60 + +m[2]) * 60 - (n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds());
    return s >= 0 && s <= 3600 ? s : null;
  }
  function demChu(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  setInterval(function () { var x = document.getElementById('dem'); if (!x || !S.v) return; var s = conLai(S.v); x.textContent = demChu(s === null ? 0 : s); }, 1000);
  function tenBuoi(k) { return en() ? { sang: 'Morning', chieu: 'Afternoon', toi: 'Evening' }[k] : { sang: 'Sáng', chieu: 'Chiều', toi: 'Tối' }[k]; }
  function nhanNgay(x) { var s = String(dich(x) || ''), m = s.match(/(\d{1,2}\/\d{1,2})\s*$/), top = s.replace(/\s*\d{1,2}\/\d{1,2}\s*$/, '').trim(); if (/·/.test(top)) top = top.split('·')[0].trim(); return [top, m ? m[1] : '']; }
  function money(n) { return en() ? Number(n || 0).toLocaleString('en-US') + ' VND' : Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function goc(ten) { return String(ten || '').replace(/\s*\(.*?\)\s*$/, '').trim(); }
  function brByCn(cn) { return MF.BR.filter(function (b) { return b.cn === cn; })[0]; }
  function kindOf(ten) { var k = ''; ten = goc(ten); MF.BR.forEach(function (b) { b.rooms.forEach(function (r) { if (r[0] === ten) k = r[1]; }); }); return k || (/self-booth/i.test(ten) ? 'sb' : 'pb'); }
  // Hạn dời lịch do máy chủ trả (doiTruoc, phút); máy chủ bản cũ chưa trả thì vẫn đang áp 2 tiếng
  function phutChu(n) { n = +n || 120; var le = n % 60, s = le ? n : n / 60; return s + (en() ? (le ? ' minutes' : s > 1 ? ' hours' : ' hour') : (le ? ' phút' : ' tiếng')); }
  function room() { return S.info && S.info.phong.filter(function (x) { return x.i === S.p; })[0]; }
  // 17/12 demo: khối "Cọc giữ chỗ" ngay sau bước Chi nhánh – số tiền từng loại phòng của chi nhánh (đọc mirafilm.json › dat_lich.coc), loại đang chọn sáng vàng
  function khoiCoc(t, info, P) {
    var TEN = { pb: 'Photobooth', oh: 'Overhead', sb: 'Self-booth' }, nhom = [], chon = P ? (isSB(P) ? 'sb' : kindOf(P.ten)) : '';
    info.phong.forEach(function (r) { var k = isSB(r) ? 'sb' : kindOf(r.ten), m = MF.R.coc(k) || MF.R.coc('pb'), g = nhom.filter(function (x) { return x.m === m; })[0];
      if (!g) nhom.push(g = { m: m, k: [] }); if (g.k.indexOf(k) < 0) g.k.push(k); });
    return '<div class="cocB" role="note"><div class="cocH">' + t.cocH + '</div><div class="cocR">' + nhom.map(function (g) {
      return '<div class="cocI' + (chon && g.k.indexOf(chon) >= 0 ? ' on' : '') + '"><span>' + g.k.map(function (k) { return TEN[k] || k; }).join(' | ') + '</span><b>' + money(g.m) + '</b></div>'; }).join('') + '</div><p>' + cau(t.cocP) + '</p></div>';
  }
  function isSB(P) { return P && (kindOf(P.ten) === 'sb' || /self-booth/i.test(P.ten)); }
  function coc(P) { var k = isSB(P) ? 'sb' : kindOf(P.ten); return MF.R.coc(k) || MF.R.coc('pb'); }   // 10/12: đọc mirafilm.json › dat_lich.coc (trước ghi cứng) // giống cocP() trong index.html; số thật do máy chủ trả trong dlXem (v.tien)
  function nav(q) { try { history.replaceState(null, '', location.pathname + q); } catch (e) {} }
  // 10/12: vẽ lại cả trang sau mỗi lần chạm → giữ ô đang chọn (bàn phím / trình đọc màn hình không bị mất chỗ)
  function draw(h) {
    var a = document.activeElement, key = null;
    if (a && a.closest && a.closest('#app')) { if (a.id) key = '#' + a.id; else { var d = a.dataset || {}; for (var k in d) { key = '[data-' + k.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }) + '="' + d[k] + '"]'; break; } } }
    var app = document.getElementById('app'); app.classList.toggle('haiCot', h.indexOf('sticky-foot veP') > 0); app.innerHTML = h;
    if (key && !/^#(ten|sdt|ok)$/.test(key)) { try { var n = document.querySelector('#app ' + key); if (n) n.focus({ preventScroll: true }); } catch (e) {} }
  }
  var VE = (function () { try { var u = new URL(document.referrer); return u.origin === location.origin && u.pathname.indexOf('/phong/') === 0 ? u.pathname + u.search : '/'; } catch (e) { return '/'; } })();   // 10/12: đến từ trang phòng thì nút quay lại về đúng phòng đó
  function head(title) { return MF.bar() + MF.header(title, VE); }

  // ===== Khởi động: có lịch đã lưu trên máy → xem lịch; không thì vào form =====
  function start() {
    if (!S.tok && S.cn) S.tok = ls('dl_tok_' + S.cn) || '';
    if (!S.tok && !S.cn) ['CN1', 'CN2', 'CN3'].some(function (c) { var t = ls('dl_tok_' + c); if (t) { S.tok = t; S.cn = c; return true; } });
    if (S.tok) return xem();
    form();
  }
  function form() {
    S.st = 'form'; render(); nhoLich();
    if (!S.ds) api('dlChiNhanh', [], function (ds) { S.ds = ds; if (!S.cn) { var o = ds.filter(function (c) { return c.mo; })[0]; S.cn = o ? o.cn : ds[0].cn; } chonCN(S.cn); }, function (e) { S.err = loi(e); render(); });
    else chonCN(S.cn);
  }
  function chonCN(cn) {
    S.cn = cn; S.info = INFO[cn] || null; S.p = 0; S.slots = null; S.gio = ''; render();
    if (!S.info) api('dlThongTin', [cn], function (info) { INFO[cn] = info; if (S.cn !== cn) return; S.info = info; if (info.loi) { S.err = info.loi; render(); return; } chonPhong(phongDau(info)); }, function (e) { S.err = loi(e); render(); });
    else chonPhong(phongDau(S.info));
  }
  // Phòng chọn sẵn: ?r=<tên phòng> (từ trang /phong/) – chỉ áp dụng lần đầu
  var PHONG_URL = Q.get('r') || '';
  function phongDau(info) {
    var w = PHONG_URL && info.phong.filter(function (x) { return goc(x.ten) === PHONG_URL; })[0]; PHONG_URL = '';
    return w ? w.i : ((info.phong[0] || {}).i || 0);
  }
  function chonPhong(i) { S.p = i; S.goi = 0; S.gio = ''; var P = room(); if (P && isSB(P)) S.goi = Math.min(1, P.goi.length - 1); if (!S.ngay || !S.info.ngay.some(function (n) { return n.d === S.ngay; })) S.ngay = S.info.ngay[0] ? S.info.ngay[0].d : ''; taiGio(); }
  function taiGio() {
    var P = room(); S.slots = null; S.gio = ''; S.giu = ''; render(); if (!P || !S.ngay) return;
    var k = [S.cn, S.ngay, S.p, P.goi[S.goi][0]].join('|'); S._k = k;
    api('dlSlots', [S.cn, S.ngay, S.p, P.goi[S.goi][0], ''], function (s) { if (S._k !== k) return; S.slots = s || []; S.hr = S.slots.length ? buoi(S.slots[0]) : null; S.gio = ''; render(); }, function (e) { if (S._k !== k) return; S.slots = 'loi'; render(); });   // 10/12: lỗi mạng ≠ kín lịch → báo lỗi + nút Thử lại ngay ở bước giờ
  }
  function dat() {
    grab(); var P = room(); S.err = '';
    if (!S.gio) { S.err = T[MF.L].pickT; render(); return; }
    if (!kiemTra(T[MF.L])) return;
    if (!S.dl) { S.err = T[MF.L].eDl; render(); var c = document.getElementById('okdl'); if (c) c.closest('label').scrollIntoView({ block: 'center' }); return; }   // 09/12 Luật BVDLCN: đồng ý xử lý dữ liệu (ô không tích sẵn)
    S.busy = true; render();
    api('dlDat', [S.cn, S.ngay, S.p, S.gio, S.goi, S.ten, S.sdt, S.ok], function (r) {
      S.busy = false; S.tok = r.tok; ls('bs_ten', S.ten); ls('bs_sdt', S.sdt); window.mfSK && mfSK('dl_dat_xong'); ls('dl_tok_' + S.cn, S.tok); nav('?cn=' + S.cn + '&t=' + S.tok); window.scrollTo(0, 0); xem();
    }, function (e) { S.busy = false; if (/đang có lịch.*chờ chuyển khoản/i.test(String(e.message || e))) return dangGiu(String(e.message || e)); S.err = loi(e); if (/vừa có người/.test(String(e.message || e))) taiGio(); else render(); });
  }
  // 25/12: SĐT đang giữ một lịch chưa cọc (khách thoát trang rồi đặt lại) → đưa về đúng lịch đó để cọc, không bắt đi tra hay tìm mã.
  // Máy còn nhớ lịch thì mở thẳng trang lịch (có nút Huỷ giữ chỗ để đặt giờ khác); máy khác thì hiện QR ngay dưới form
  function dangGiu(m) {
    var gio = (m.match(/\d\d:\d\d/) || [''])[0], tok = ls('dl_tok_' + S.cn);
    function traSdt() {
      S.tim = String(S.sdt).replace(/\D/g, ''); S.err = S.giu = T[MF.L].dangGiu(gio); S.timKq = null; S.timErr = ''; S.moErr = '';
      function ve() { render(); var x = document.getElementById('e-dat'); if (x) x.scrollIntoView({ block: 'start' }); }
      api('dlTim', [S.cn, S.tim], function (ds) { S.timKq = ds || []; if (!S.timKq.length) S.timErr = T[MF.L].notFound; ve(); }, function (e) { S.timErr = loi(e); ve(); });
    }
    if (!tok) return traSdt();
    api('dlXem', [tok], function (v) { if (!v || v.tt !== 'cho_ck' || v.gio !== gio) return traSdt(); S.tok = tok; nav('?cn=' + S.cn + '&t=' + tok); window.scrollTo(0, 0); xem(); }, traSdt);
  }
  function tim() {
    grab(); S.timKq = null; S.timErr = ''; S.moErr = ''; S.mdoi = ''; render();
    api('dlTim', ['', S.tim], function (ds) { S.timKq = ds || []; if (!S.timKq.length) S.timErr = T[MF.L].notFound; render(); }, function (e) { S.timErr = loi(e); render(); });
  }
  // 22/12 (Hào OK): đổi điện thoại / mất trang lịch → SĐT + mã dời lịch 6 ký tự mở lại đúng lịch, dời như trên máy đã đặt
  function mo() {
    grab(); var m = String(S.mdoi || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); S.moErr = '';
    if (m.length !== 6) { S.moErr = T[MF.L].moSai; moLoi(); return; }
    S.moBan = true; render();
    api('dlMo', [S.tim, m], function (r) {
      S.moBan = false; S.mdoi = ''; S.timKq = null; S.tok = r.tok; S.cn = r.cn; S.tt0 = ''; S.moiXN = false; S.doi = null; S.doiErr = '';
      ls('dl_tok_' + r.cn, r.tok); nav('?cn=' + r.cn + '&t=' + r.tok); window.scrollTo(0, 0); xem();
    }, function (e) { S.moBan = false; S.moErr = loi(e); moLoi(); });
  }
  // báo lỗi nằm dưới ô, kéo ra giữa màn hình để vé ở chân trang không che
  function moLoi() { render(); var i = document.getElementById('mdoi'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } }
  // ===== Xem lịch: tự cập nhật (chờ CK 10 giây, hết hạn 30 giây) =====
  // 25/12: khách thoát ra app ngân hàng rồi quay lại → hỏi máy chủ ngay (điện thoại dừng đồng hồ của trang chạy nền). Mất mạng thì giữ nguyên lịch đang hiện và tự thử lại.
  var LUOT = 0;
  function quenTok() { if (ls('dl_tok_' + S.cn) === S.tok) ls('dl_tok_' + S.cn, null); S.tok = ''; }   // chỉ quên đúng lịch đang xem, không xoá nhầm lịch mới hơn ở cùng chi nhánh
  function xem() {
    clearTimeout(TIMER); if (S.st !== 'xem') { S.st = 'xem'; S.v = null; S.mang = false; render(); }
    var k = ++LUOT, tok = S.tok, cu = function () { return k !== LUOT || S.st !== 'xem' || S.tok !== tok || S.doi; };   // trả lời cũ (đã hỏi lượt mới, đã rời lịch, đang chọn giờ dời) thì bỏ
    api('dlXem', [tok], function (v) {
      if (cu()) return;
      S.mang = false;
      if (!v || v.tt === 'khong') { quenTok(); nav(S.cn ? '?cn=' + S.cn : ''); form(); return; }
      S.moiXN = S.moiXN || ((S.tt0 === 'cho_ck' || S.tt0 === 'het_han') && v.tt === 'da_xn'); S.tt0 = v.tt; S.cn = v.cn || S.cn; S.v = v;
      if (S.moiXN) try { navigator.vibrate && navigator.vibrate([150, 80, 150]); } catch (e) {}
      render();
      if (v.tt === 'cho_ck') TIMER = setTimeout(xem, 10000); else if (v.tt === 'het_han') TIMER = setTimeout(xem, 30000);
    }, function () {
      if (cu()) return;
      if (S.v && !S.v.loi) S.mang = true; else S.v = { loi: 1 };
      render(); TIMER = setTimeout(xem, 5000);
    });
  }
  function quayLai() { if (document.visibilityState !== 'hidden' && S.st === 'xem' && !S.doi && (!S.v || S.v.loi || S.mang || S.v.tt === 'cho_ck' || S.v.tt === 'het_han')) xem(); }
  document.addEventListener('visibilitychange', quayLai);
  window.addEventListener('pageshow', function (e) { if (e.persisted) quayLai(); });
  window.addEventListener('online', quayLai);
  // 25/12: máy còn nhớ lịch ở chi nhánh khác (vào lại từ trang phòng, trang chủ) → hiện thẻ mở lại, không để khách tưởng mất đơn
  function nhoLich() {
    if (S._nho) return; S._nho = true; S.nho = [];
    ['CN1', 'CN2', 'CN3'].forEach(function (c) {
      var tok = ls('dl_tok_' + c); if (!tok) return;
      api('dlXem', [tok], function (v) { if (!v || ['cho_ck', 'da_xn', 'checkin'].indexOf(v.tt) < 0) return; S.nho.push({ cn: c, tok: tok, v: v }); if (S.st === 'form' && !/^(ten|sdt|tim|mdoi)$/.test((document.activeElement || {}).id || '')) { grab(); render(); } }, function () {});   // khách đang gõ thì thôi, lần vẽ sau sẽ hiện
    });
  }
  function moi() { S.nho = (S.nho || []).filter(function (x) { return x.tok !== S.tok; }); S.mang = false; clearTimeout(TIMER); LUOT++; quenTok(); S.v = null; S.doi = null; S.moiXN = false; nav(S.cn ? '?cn=' + S.cn : ''); form(); }
  function huy() { api('dlHuy', [S.tok], function () {
    S.doi = null; if (!pc()) return xem();
    PHONG_URL = goc((S.v || {}).phong); moi(); if (window.MF_NUT) window.MF_NUT.toast(T[MF.L].daBo, { loai: 'ok' });   // máy tính: về thẳng bảng giờ của đúng phòng vừa bỏ
  }, function (e) { S.doiErr = loi(e); render(); }); }
  function doiMo() { clearTimeout(TIMER); S.doi = { ngay: [] }; S.doiErr = ''; render(); api('dlNgayDoi', [S.tok], function (info) { S.doi = info; doiChonNgay(S.v.ngay || (info.ngay[0] && info.ngay[0].d)); }, function (e) { S.doiErr = loi(e); render(); }); }
  function doiChonNgay(d) { S.doiNgay = d; S.doiSlots = null; S.doiGio = ''; S.dhr = null; render(); api('dlSlots', [S.cn, d, S.v.phongSo, S.v.phut, S.v.ma], function (s) { if (S.doiNgay !== d) return; S.doiSlots = s || []; render(); }, function (e) { S.doiErr = loi(e); S.doiSlots = []; render(); }); }
  function doiGui() { S.busy = true; render(); api('dlDoi', [S.tok, S.doiNgay, S.doiGio], function () { S.busy = false; S.doi = null; xem(); }, function (e) { S.busy = false; S.doiErr = loi(e); render(); }); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'mdoi') { e.preventDefault(); mo(); } else if (e.key === 'Enter' && e.target.id === 'tim') { e.preventDefault(); tim(); } });
  document.addEventListener('change', function (e) { if (e.target.id === 'okdl') S.dl = e.target.checked; else if (e.target.id === 'sdt' && S.giu) { grab(); S.giu = S.err = ''; S.timKq = null; render(); } });
  function grab() { var a = document.getElementById('ten'); if (a) { S.ten = a.value; S.sdt = document.getElementById('sdt').value; S.ok = document.getElementById('ok').checked; var q = document.getElementById('okdl'); S.dl = !!(q && q.checked); } var t = document.getElementById('tim'); if (t) S.tim = t.value; var o = document.getElementById('mdoi'); if (o) S.mdoi = o.value; }

  // ===== Vẽ =====
  function render() { var t = T[MF.L]; if (S.st === 'xem') return veXem(t); if (S.st === 'load') return draw(head(t.title) + '<div class="load">' + t.load + '</div>'); veForm(t); }
  // 10/12 (góp ý Impeccable): lỗi hiện ngay dưới ô sai (kiểm tra trên máy trước khi gửi, khỏi chờ máy chủ ~2 giây)
  function fe(k) { return S.fe[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : ''; }
  function feT(k) { return S.fe[k] ? '<span class="err fe" id="e-' + k + '" role="alert">' + lien(E(S.fe[k])) + '</span>' : ''; }
  function kiemTra(t) {
    S.fe = {};
    if (!String(S.ten).trim()) S.fe.ten = t.eTen;
    if (!/^0\d{9}$/.test(String(S.sdt).replace(/[\s.\-]/g, ''))) S.fe.sdt = t.eSdt;
    if (!S.ok) S.fe.ok = t.eOk;
    var dau = ['ten', 'sdt', 'ok'].filter(function (k) { return S.fe[k]; })[0];
    if (!dau) return true;
    render(); var x = document.getElementById(dau); if (x) { x.scrollIntoView({ block: 'center' }); x.focus({ preventScroll: true }); }
    return false;
  }
  // 16/12 (Hào): chữ nhiều cụm "A | B | C" chỉ xuống dòng giữa các cụm, dòng mới không bắt đầu/kết thúc bằng "|" (CSS .cum)
  function cum(s, phai) { return '<span class="cum' + (phai ? ' phai' : '') + '">' + String(s).split(' | ').map(function (x) { return '<span>' + lien(x) + '</span>'; }).join('') + '</span>'; }
  // 25/12 (Hào): số đi liền đơn vị (30 phút, 3 lần, 80,000 VND), mã đặt lịch không gãy giữa chừng. Chỉ đụng chữ ngoài thẻ HTML
  function lien(s) { return String(s == null ? '' : s).replace(/(^|>)([^<]+)/g, function (m, a, x) { return a + x.replace(/MF\d-\d{4}-\d+|(?:ít nhất |at least )?\d[\d.,:\/]*(?:[–-]\d+)?[ -](?:phút|lần|tiếng|số|ký tự|tuổi|ngày|days|times|min(?:utes)?|hours?|digits|characters?|VND)|TikTok(?: \||,) Instagram|Đã đặt lịch\? Tra lịch|rồi nhập SĐT|Already booked\? Look it up|non-refundable/g, '<span class="lien">$&</span>'); }); }
  function cau(s) { return String(s).replace(/([.?!]) (?=\S)/g, '$1\n').split('\n').map(function (x) { return '<span class="cau">' + lien(x) + '</span>'; }).join(' '); }   // mỗi câu một cụm: chỉ xuống dòng giữa hai câu
  function tenP(ten) { return E(goc(ten)).replace(/^(.+) - (.+)$/, '<span class="lien">$1 -</span> $2'); }   // "The Pop Art - Grunge": chỉ xuống dòng sau dấu gạch
  function lienHe() { return MF.lienHe().replace(/<a .*<\/a>/, '<span class="lien">$&</span>'); }
  function hanC(x) { return E(String(dich(x || '')).replace(/\s*·\s*/g, ', ')); }   // "10:30 Ngày mai, T7 26/12"
  function khoiQR(v, t) {
    if (v.qrData) { var q = qrcode(0, 'M'); q.addData(v.qrData); q.make(); return '<div class="qr">' + q.createSvgTag(5, 0) + '</div><div class="xs muted cap">' + lien(t.scan) + '</div>'; }
    if (v.qr) return '<img src="' + E(v.qr) + '" alt="QR" style="width:220px;margin:0 auto;border-radius:12px;background:#fff">';
    return '<div class="small muted">' + t.noQR + '</div>' + lienHe();
  }
  // 25/12: tra SĐT gặp lịch chưa cọc → hiện lại QR ngay, không đòi mã. Máy chủ bản cũ chưa trả nội dung chuyển khoản thì chỉ cách khác
  function thanhToanLai(v, t) {
    if (!v.noiDung) return '<span class="small">' + t.choCu + '</span>' + lienHe();
    return '<div class="small">' + lien(v.ngoaiGio ? t.outH(E(v.moLuc), hanC(v.hanGiu)) : t.giuDen(hanC(v.hanGiu))) + '</div><b class="tienC">' + lien(t.payT(money(v.tien))) + '</b>' + khoiQR(v, t) +
      '<div class="copy"><code>' + E(v.noiDung) + '</code><button type="button" data-chep="' + E(v.noiDung) + '">' + t.copy + '</button></div><span class="xs muted">' + lien(t.vi) + '</span>';
  }
  function ngayC(x) { return dich(x || '').replace(/\s*·\s*/g, ' | '); }
  // 16/12 (Hào): ảnh thẻ phòng. Ưu tiên mirafilm.json › anh_dai_dien_phong, rồi ảnh ngang đầu tiên; phòng chỉ có ảnh dọc thì đặt 2 ảnh dọc cạnh nhau như 2 khung phim (không cắt mất đầu)
  function anhThe(ten) {
    var a = MF.PH[ten] || [], tl = MF.TL || {}, chon = (MF.CFG.anh_dai_dien_phong || {})[ten];
    if (chon && a.indexOf(chon) >= 0) return [chon];
    var ngang = a.filter(function (id) { return (tl[id] || 1.5) >= 1.1; })[0];
    return ngang ? [ngang] : a.slice(0, 2);
  }
  function veForm(t) {
    var info = S.info, P = room(), sb = isSB(P), h = head(t.title);
    var cnd = (S.ds || MF.BR.map(function (b) { return { cn: b.cn, mo: true }; }));
    h += '<div style="padding:24px 16px 8px;display:flex;flex-direction:column;gap:12px">' + (S.nho || []).map(function (x) { return '<div class="li2 nho"><span><small class="muted">' + cum(t.nhoH + ' | ' + E(ttN(x.v))) + '</small><b>' + cum(E(x.v.gio + ' | ' + ngayC(x.v.ngayNhan))) + '</b><span class="muted">' + cum(tenP(x.v.phong) + ' | ' + E((brByCn(x.cn) || {}).d || '')) + '</span></span><button type="button" class="pill gold" data-nho="' + E(x.tok) + '">' + t.nhoX + '</button></div>'; }).join('') + '<div class="dauB"><h2 class="lbl">' + t.s1 + '</h2><a class="lnk tcl" href="#tra-cuu">' + t.top + '</a></div><div class="seg">' + cnd.map(function (c) { var b = brByCn(c.cn); if (!b) return ''; return '<button type="button" class="choice' + (c.cn === S.cn ? ' on' : '') + '" aria-pressed="' + (c.cn === S.cn) + '" data-cn="' + c.cn + '"' + (c.mo ? '' : ' disabled') + '><b>' + b.dn + '</b><em>' + MF.tp() + '</em><span>' + E(MF.tr(b.street)) + '</span>' + (c.mo ? '' : '<small>' + t.soon + '</small>') + '</button>'; }).join('') + '</div></div>';
    if (info && !(pc() && P)) h += '<div style="padding:4px 16px 0">' + khoiCoc(t, info, room()) + '</div>';
    if (!info) { draw(h + (S.err ? '<div class="box err-box" role="alert"><b>' + t.formErr + '</b><span class="small muted">' + E(S.err) + '</span><button type="button" class="pill line" id="rform">' + t.retry + '</button>' + lienHe() + '</div>' : '<div class="load">' + t.load + '</div>')); return; }
    var ph = P ? (MF.PH[goc(P.ten)] || []) : [];
    h += '<div style="padding:16px 16px 8px;display:flex;flex-direction:column;gap:12px"><h2 class="lbl">' + t.s2 + '</h2><div class="rooms' + (info.phong.length % 3 === 0 ? ' b3c' : '') + '">' + info.phong.map(function (r) {
      var a = anhThe(goc(r.ten));
      return '<button type="button" class="room' + (r.i === S.p ? ' on' : '') + '" aria-pressed="' + (r.i === S.p) + '" data-p="' + r.i + '">' + (a.length ? '<div class="fm' + (a.length > 1 ? ' hai' : '') + '">' + a.map(function (id) { return '<img loading="lazy" src="' + MF.img(id) + '" alt="">'; }).join('') + '</div>' : '') + '<div class="rt"><span class="nm">' + tenP(r.ten) + '</span><span class="k">' + cum(E(MF.R.loai(kindOf(r.ten)))) + '</span></div>' + (r.i === S.p ? '<span class="sp" aria-hidden="true">✦</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (P) { var kd = isSB(P) ? 'sb' : kindOf(P.ten), Gk = MF.CFG.gia[kd]; h += '<div class="giaP"><span class="mt">' + cum(E(MF.R.moTa(kd))) + '</span>' + (Gk && Gk.nho ? '<span>' + cum((en() ? '2 small ' : '2 tấm nhỏ ') + money(Gk.nho) + ' | ' + (en() ? '2 large ' : '2 tấm lớn ') + money(Gk.lon)) + '</span>' : '') + '</div>'; }
    if (ph.length) h += '<button type="button" class="lnk smt" id="smt" aria-expanded="' + !!S.mau + '">' + (S.mau ? t.smx : t.sm(ph.length)) + '</button>';
    if (ph.length && S.mau) h += '<div class="gal" id="gal">' + ph.map(function (id, i) { return '<button type="button" data-lb="' + i + '"><img loading="lazy" src="' + MF.img(id) + '" alt=""' + (MF.TL && MF.TL[id] ? ' style="aspect-ratio:' + MF.TL[id] + '"' : '') + '></button>'; }).join('') + '</div>';
    if (sb) h += '<h2 class="lbl" style="margin-top:8px">' + t.pkg + '</h2><div class="seg" style="--n:' + P.goi.length + '">' + P.goi.map(function (g, k) { var cb = String(g[2] || '').match(/(\d+) combo/); return '<button type="button" class="choice pk' + (k === S.goi ? ' on' : '') + '" aria-pressed="' + (k === S.goi) + '" data-goi="' + k + '"><b>' + g[0] + t.min + '</b><span class="pr">' + money(g[1]) + '</span>' + (cb ? MF.R.bai(+cb[1]) + '<span class="cb">' + (en() ? cb[1] + ' print set' + (+cb[1] > 1 ? 's' : '') : cb[1] + ' combo ảnh') + '</span>' : '') + '</button>'; }).join('') + '</div>' + (MF.R.moTa('combo') ? '<p class="small muted cbT">' + E(MF.R.moTa('combo')) + '</p>' : '');
    h += '</div><div id="b3" style="padding:16px 16px 8px;scroll-margin-top:12px;display:flex;flex-direction:column;gap:12px"><h2 class="lbl">' + t.s3 + '</h2><div class="small muted can" style="margin-top:-4px">' + lien(t.note3(info.dong / 60)) + '</div>' +
      '<div class="days">' + info.ngay.map(function (n) { var m = nhanNgay(n.nhan); return '<button type="button" class="day' + (n.d === S.ngay ? ' on' : '') + '" aria-pressed="' + (n.d === S.ngay) + '" data-ngay="' + n.d + '"><small>' + E(m[0]) + '</small><b>' + E(m[1]) + '</b></button>'; }).join('') + '</div>';
    if (S.slots === null) h += '<div class="slots gioCho" role="status"><span class="sr">' + t.loadT + '</span>' + new Array(19).join('<i class="slot" aria-hidden="true"></i>') + '</div>';
    else if (S.slots === 'loi') h += '<div class="box err-box" role="alert"><span>' + t.slotErr + '</span><button type="button" class="pill line" id="rgio">' + t.retry + '</button>' + lienHe() + '</div>';
    else if (!S.slots.length) h += '<div class="small muted" style="padding:12px;border-radius:10px;background:var(--sunk)">' + t.none + '</div>';
    else {
      h += luoiGio(S.slots, S.gio, 'gio', 'hr');
    }
    h += '</div><div id="b4" style="padding:16px 16px 24px;scroll-margin-top:12px;display:flex;flex-direction:column;gap:12px"><h2 class="lbl">' + t.s4 + '</h2>' +
      '<div class="haiO"><label class="fld"><span class="small muted">' + t.name + '</span><input id="ten" autocomplete="name" maxlength="40" value="' + E(S.ten) + '"' + fe('ten') + '>' + feT('ten') + '</label>' +
      '<label class="fld"><span class="small muted">' + t.phone + '</span><input id="sdt" type="tel" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="09xxxxxxxx" value="' + E(S.sdt) + '"' + fe('sdt') + '>' + feT('sdt') + '</label></div>' +
      '<div class="small muted">' + lien(t.hold(info.giu)) + '</div>' +
      '<div class="warnbox"><div class="wb-h"><span>⚠</span><span>' + lien(P ? t.nonrefM(money(coc(P))) : t.nonref) + '</span></div><div class="small">' + lien(t.nonrefP(info.doiMax, phutChu(info.doiTruoc))) + '</div><label class="chk"><input type="checkbox" id="ok"' + (S.ok ? ' checked' : '') + fe('ok') + '><span>' + t.agree + '</span></label>' + feT('ok') + '</div>' +
      '<label class="chk dlok"><input type="checkbox" id="okdl"' + (S.dl ? ' checked' : '') + '><span class="small">' + lien(t.dlok) + '</span></label>' +
      (S.err ? '<div class="err" id="e-dat" role="alert" style="scroll-margin-top:72px">' + lien(E(S.err)) + '</div>' : '') + '</div>';
    h += '<div class="box" id="tra-cuu" style="margin-bottom:24px;scroll-margin-top:16px"><b>' + t.booked + '</b><span class="xs muted">' + t.lookP + '</span><div style="display:flex;gap:8px"><input id="tim" type="tel" inputmode="numeric" maxlength="11" value="' + E(S.tim) + '" style="flex:1;min-width:0;height:44px;border-radius:12px;border:1px solid rgba(212,169,94,.35);background:rgba(30,3,3,.55);padding:0 12px;font:inherit;color:var(--cream)"><button type="button" class="pill line" id="look" style="height:44px;padding:0 16px">' + t.look + '</button></div>' +
      (S.timErr ? '<span class="err">' + E(S.timErr) + '</span>' : '') + (S.timKq && S.timKq.length ? S.timKq.map(function (v) { return '<div class="li2 kq"><span><b>' + cum(E(v.gio + ' | ' + ngayC(v.ngayNhan))) + '</b><span class="muted">' + tenP(v.phong) + '</span></span><span class="tag ' + v.tt + '">' + E(ttN(v)) + '</span>' + (v.tt === 'cho_ck' ? thanhToanLai(v, t) : '') + '</div>'; }).join('') + S.timKq.map(function (v) { return v.tt; }).filter(function (x, i, a) { return (x === 'da_xn' || x === 'cho_ck') && a.indexOf(x) === i; }).map(function (x) { return '<span class="xs muted timG">' + lien(x === 'da_xn' ? t.timXN : t.timCho) + '</span>'; }).join('') + (S.timKq.every(function (v) { return v.tt === 'cho_ck'; }) ? '' : '<div class="moL"><label for="mdoi"><b>' + t.moT + '</b><span class="xs muted">' + lien(t.moP) + '</span></label><div class="moR"><input id="mdoi" type="text" maxlength="11" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="' + t.moL + '" placeholder="K7P2XM" value="' + E(S.mdoi || '') + '"' + (S.moErr ? ' aria-invalid="true" aria-describedby="e-mdoi"' : '') + '><button type="button" class="pill gold" id="mo"' + (S.moBan ? ' disabled' : '') + '>' + (S.moBan ? t.moD : t.moB) + '</button></div>' + (S.moErr ? '<span class="err" id="e-mdoi" role="alert">' + lien(E(S.moErr)) + '</span>' : '') + '<span class="xs muted">' + lien(t.moK) + '</span>' + lienHe() + '</div>') : '') + '</div>';
    // 02/01/2027 Hào: điện thoại chưa chọn giờ thì bỏ nút "Chọn giờ chụp" cho đỡ chiếm chỗ, chỉ còn vé (bấm vé vẫn tới bước giờ)
    var nutGo = P && pc() && !(S.giu && S.err === S.giu) ? '<button type="button" class="pill ' + (S.gio ? 'gold' : 'line') + '" id="go"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? t.holding : S.gio ? t.pay(money(coc(P))) : t.pickT) + '</button>' : '';
    if (P && pc()) h += vePC(t, P, info, nutGo);
    else if (P && !(S.giu && S.err === S.giu)) {   // 02/01 Hào: vé và nút gom 1 cụm, chọn giờ xong nút cọc hiện ngay trong vé, thay chỗ mã vạch
      var b = brByCn(S.cn), ng = dich((info.ngay.filter(function (n) { return n.d === S.ngay; })[0] || {}).nhan || '').replace(/\s*·\s*/g, ' '), q = b ? b.d : '', ph1 = sb ? '<s>|</s>' + P.goi[S.goi][0] + '′' : '';
      h += '<div class="sticky-foot"><div class="stub vt' + (S.gio ? ' co' : '') + '"><div class="tx"><div class="l1"><i>' + E(goc(P.ten)) + '</i>' + ph1 + (S.gio ? '' : '<s>|</s>' + q) + '</div><div class="l2">' + (S.gio ? '<b>' + E(S.gio) + '</b> | ' + E((ng.match(/\S+ \d+\/\d+$/) || [ng])[0]) + ' | ' + q : E(ng)) + '</div></div>' +
        (S.gio ? '<button type="button" class="pill gold" id="go"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? t.holding : '<span>' + t.payN + '</span><small>' + t.payC(money(coc(P))) + '</small>') + '</button>' : '<span class="bc" aria-hidden="true"></span>') + '</div></div>';
    }
    if (S.lb >= 0 && ph[S.lb]) h += '<div class="lb"><div class="row" style="padding:16px;color:#F1E6CC"><span>' + E(goc(P.ten)) + ' | ' + (S.lb + 1) + '/' + ph.length + '</span><button type="button" class="lbtn" data-lbx aria-label="' + t.close + '" style="font-size:24px">×</button></div><div class="lbK"><img src="' + MF.img(ph[S.lb], true) + '" alt="" draggable="false"></div><div style="display:flex;justify-content:center;gap:24px;padding:16px"><button type="button" class="lbtn" data-lbs="-1" aria-label="' + (en() ? 'Previous photo' : 'Ảnh trước') + '">‹</button><button type="button" class="lbtn" data-lbs="1" aria-label="' + (en() ? 'Next photo' : 'Ảnh sau') + '">›</button></div></div>';
    var gx = document.getElementById('gal'), keep = gx ? gx.scrollLeft : 0;
    draw(h);
    if (location.hash === '#tra-cuu' && !S._tc) { S._tc = true; var tc = document.getElementById('tra-cuu'); if (tc) { tc.scrollIntoView(); var ti = document.getElementById('tim'); if (ti) ti.focus({ preventScroll: true }); } } var g2 = document.getElementById('gal'); if (g2 && S._keep) g2.scrollLeft = keep; S._keep = false;
  }
  function veXem(t) {
    var v = S.v, h = head(t.mine);
    if (!v) { draw(h + '<div class="load">' + t.load + '</div>'); return; }
    if (v.loi) { draw(h + '<div class="box" style="margin-top:20px"><b>' + t.lost + '</b><button type="button" class="pill line" id="retry">' + t.retry + '</button></div>'); return; }
    var b = brByCn(v.cn || S.cn);
    if (pc() && v.tt === 'cho_ck' && !S.doi) { draw(h + veCoc(t, v, b)); return; }
    h += '<div style="padding:20px 0 32px;display:flex;flex-direction:column;gap:16px">';
    if (S.mang) h += '<div class="mangY" role="status">' + t.mangY + '</div>';
    var inVe = S.moiXN && !S.daIn ? ' inVe' : ''; S.daIn = S.moiXN;
    if (v.tt === 'da_xn') h += '<div class="okt vt' + inVe + '"><div class="a">' + (S.moiXN ? '<small>🎉 ' + t.got + '</small>' : '') + '<b>' + t.ok + '&nbsp;✓</b><span>' + lien(t.tell(E(v.ma))) + '</span></div><div class="cut" data-khia></div><div class="b"><div><div class="xs" style="color:#5A3A2C">' + E(b ? MF.tr(b.addr) + ' (' + b.dtp + ')' : v.tenCN) + '</div><div class="nm">' + tenP(v.phong) + '</div><div class="small" style="color:#4A2A1E">' + cum(E(ngayC(v.ngayNhan)) + ' | ' + E(v.gio)) + '</div></div><span class="ma">' + E(v.ma) + '</span></div></div>';
    else {
      h += '<div class="box"><div class="row maH"><b>' + E(v.ma) + '</b><span class="tag ' + v.tt + '">' + E(ttN(v)) + '</span></div>';
      if (v.tt === 'cho_ck') {
        h += '<h3>' + lien(t.payT(money(v.tien))) + '</h3><div class="small muted">' + lien(v.ngoaiGio ? t.outH(E(v.moLuc), hanC(v.hanGiu)) : t.heldTo(hanC(v.hanGiu))) + '</div>';
        h += khoiQR(v, t);
        h += '<div><div class="xs muted" style="margin-bottom:6px">' + t.ref + '</div><div class="copy"><code id="nd">' + E(v.noiDung) + '</code><button type="button" id="cp">' + t.copy + '</button></div><div class="xs muted ghi">' + lien(t.vi) + '</div><div class="xs muted ghi thoat">' + lien(t.thoat) + '</div></div>';
      } else if (v.tt === 'het_han') h += '<h3>' + t.exp + '</h3><div class="small muted">' + t.expP + '</div>';
      h += '</div>';
    }
    h += '<div class="box"><div class="dl2"><span>' + t.room + '</span><span>' + tenP(v.phong) + '</span><span>' + t.time + '</span><span>' + cum(E(v.gio) + ' | ' + E(ngayC(v.ngayNhan)) + ' | ' + v.phut + t.min, 1) + '</span><span>' + t.guest + '</span><span>' + cum(E(v.ten) + ' | ' + E(v.sdt), 1) + '</span>' + (v.goi ? '<span>' + t.pkgL + '</span><span>' + cum(E(ngayC(v.goi)), 1) + '</span>' : '') + '<span>' + t.dep + '</span><span>' + money(v.tien) + '</span>' + (v.gia ? '<span>' + t.price + '</span><span>' + E(dich(v.gia)) + '</span>' : '') + '<span>' + t.counter + '</span><span>' + t.rest + '</span>' + (v.doi ? '<span>' + t.moved + '</span><span>' + v.doi + '/' + v.doiMax + t.times + '</span>' : '') + '</div><div class="xs" style="color:#F3A196">' + t.nonref + '</div></div>';
    if (v.maDoi && v.duocDoi && !S.doi) h += '<div class="box maD"><div class="copy"><span><small>' + t.maL + '</small><code id="md">' + E(v.maDoi) + '</code></span><button type="button" id="cpmd">' + t.copy + '</button></div><span class="xs muted">' + t.maP + '</span></div>';
    if (!v.duocDoi && (v.tt === 'da_xn' || v.tt === 'cho_ck')) h += '<div class="small muted hetD">' + lien(v.doi >= v.doiMax ? t.hetL(v.doiMax) : t.hetG(phutChu(v.doiTruoc))) + '</div>';
    if (S.doi) {
      h += '<div class="box"><b>' + lien(t.newDay) + '</b><div class="days">' + (S.doi.ngay || []).map(function (n) { var m = nhanNgay(n.nhan); return '<button type="button" class="day' + (n.d === S.doiNgay ? ' on' : '') + '" data-dngay="' + n.d + '"><small>' + E(m[0]) + '</small><b>' + E(m[1]) + '</b></button>'; }).join('') + '</div>';
      if (S.doiNgay) h += '<b>' + t.newTime + '</b>' + (S.doiSlots === null ? '<div class="small muted">' + t.loadT + '</div>' : !S.doiSlots.length ? '<div class="small muted">' + t.none + '</div>' : luoiGio(S.doiSlots, S.doiGio, 'dgio', 'dhr', S.v && S.v.gio));
      if (S.doiGio) h += '<button type="button" class="pill gold" id="doigui"' + (S.busy ? ' disabled' : '') + '>' + t.moveTo(S.doiGio) + '</button>';
      h += '<button type="button" class="lnk" id="doix">' + t.close + '</button></div>';
    }
    if (S.doiErr) h += '<div class="err" style="margin:0 16px">' + E(S.doiErr) + '</div>';
    h += '<div class="acts2">';
    if (v.duocDoi && !S.doi) h += '<button type="button" class="pill line" id="doi">' + t.move(v.doiMax - v.doi) + '</button>';
    if (v.tt === 'cho_ck') h += '<button type="button" class="pill red" id="huy">' + t.cancel + '</button>';
    if (b) h += '<a class="pill line" target="_blank" rel="noopener" href="' + b.map + '">' + t.dir + '</a>';
    if (['huy', 'het_han', 'xong', 'khong_den'].indexOf(v.tt) >= 0) h += '<button type="button" class="pill gold" id="moi">' + t.newB + '</button>';
    else h += '<button type="button" class="lnk" id="moi2">' + cau(t.notMine) + '</button>';
    draw(h + '</div></div>');
  }

  // 05/12: Clarity thấy khách bấm vào vé ở chân trang (mã vạch) khi chưa chọn giờ mà không có gì xảy ra → dẫn tới bước còn thiếu
  function denBuoc(id) { var x = document.getElementById(id); if (!x) return; x.scrollIntoView({ behavior: 'smooth', block: 'start' }); x.classList.remove('nhac'); void x.offsetWidth; x.classList.add('nhac'); }
  function huongDan() { if (!S.gio) { window.mfSK && mfSK('dl_nhac_chon_gio'); denBuoc('b3'); return true; } return false; }
  document.addEventListener('click', function (e) {
    if (e.target.closest('.sticky-foot .stub') && !e.target.closest('button')) { if (!huongDan()) denBuoc('b4'); return; }
    var b = e.target.closest('button'); if (!b || b.disabled) return; var d = b.dataset, t = T[MF.L];
    if (d.cn) { grab(); S.err = ''; chonCN(d.cn); }
    else if (d.p) { grab(); S.err = ''; S.lb = -1; chonPhong(+d.p); }
    else if (d.goi) { grab(); S.goi = +d.goi; taiGio(); }
    else if (d.ngay) { grab(); S.ngay = d.ngay; taiGio(); }
    else if (d.hr) { grab(); S.hr = d.hr; render(); }
    else if (d.gio) { grab(); S.gio = d.gio; S.err = ''; render(); var f = document.getElementById('b4'); if (f && pc()) f.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); else if (f && f.getBoundingClientRect().top > innerHeight * .75) setTimeout(function () { denBuoc('b4'); }, 120); }   // máy tính: chỉ cuộn vừa đủ thấy ô điền, bảng giờ vẫn còn trên màn
    else if (d.lb) { grab(); S.lb = +d.lb; S._keep = true; render(); }
    else if (d.lbx !== undefined) { S.lb = -1; S._keep = true; render(); }
    else if (d.lbs) { var n = (MF.PH[goc((room() || {}).ten)] || []).length; S.lb = (S.lb + +d.lbs + n) % n; S._keep = true; render(); }
    else if (b.id === 'go') { if (!huongDan()) dat(); }
    else if (b.id === 'look') tim();
    else if (b.id === 'mo') mo();
    else if (b.id === 'cpmd') { try { navigator.clipboard.writeText(document.getElementById('md').textContent).then(function () { doiChu(b, t.copied); }); } catch (x) {} }
    else if (b.id === 'retry') xem();
    else if (b.id === 'rgio') taiGio();
    else if (b.id === 'rform') { S.err = ''; S.ds = null; INFO = {}; form(); }
    else if (b.id === 'smt') { grab(); S.mau = !S.mau; render(); }
    else if (b.id === 'cp') { try { navigator.clipboard.writeText(document.getElementById('nd').textContent).then(function () { doiChu(b, t.copied); }); } catch (x) {} }
    else if (d.chep) { try { navigator.clipboard.writeText(d.chep).then(function () { doiChu(b, t.copied); }); } catch (x) {} }
    else if (b.id === 'huy') { if (b.dataset.ok) huy(); else { b.dataset.ok = 1; b.textContent = t.again; setTimeout(function () { if (b.isConnected) { delete b.dataset.ok; b.textContent = pc() ? t.boGiu : t.cancel; } }, 3000); } }
    else if (b.id === 'doi') doiMo();
    else if (b.id === 'doix') { S.doi = null; S.doiErr = ''; xem(); }
    else if (d.dngay) doiChonNgay(d.dngay);
    else if (d.dgio) { S.doiGio = d.dgio; render(); }
    else if (d.dhr) { S.dhr = d.dhr; render(); }
    else if (b.id === 'doigui') doiGui();
    else if (b.id === 'moi') moi();
    else if (b.id === 'moi2') { if (b.dataset.ok) moi(); else { b.dataset.ok = 1; b.innerHTML = cau(t.boX); setTimeout(function () { if (b.isConnected) { delete b.dataset.ok; b.innerHTML = cau(t.notMine); } }, 5000); } }
    else if (d.nho) { var nh = S.nho.filter(function (x) { return x.tok === d.nho; })[0]; if (nh) { S.cn = nh.cn; S.tok = nh.tok; S.tt0 = ''; S.moiXN = false; nav('?cn=' + S.cn + '&t=' + S.tok); window.scrollTo(0, 0); xem(); } }
  });
  MF.page(function () { if (S.st === 'load' && !S._started) { S._started = true; start(); } else render(); });
})();
