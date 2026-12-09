/* Trang /chinh-sach/ (09/12/2026): Chính sách bảo mật + Thanh toán, cọc & hoàn tiền. Số liệu đọc từ MF.CFG (cau-hinh/mirafilm.json). */
(function () {
  var E = MF.esc;
  function so(n, f) { n = +n; return n >= 1 ? n : f; }
  function noiDung(c, L) {
    var d = c.doanh_nghiep || {}, la = c.luu_anh || {}, dl = c.dat_lich || {}, coc = dl.coc || {};
    var ten = E(d.ten || 'Mirafilm Photobooth'), mail = E(d.email_du_lieu || (c.thuong_hieu || {}).email || 'contact@mirafilm.vn');
    var mailA = '<a href="mailto:' + mail + '">' + mail + '</a>', ng = d.chinh_sach_cap_nhat ? d.chinh_sach_cap_nhat.split('-').reverse().join('/') : '';
    var aN = so(la.album_booth_ngay, 7), sbN = so(la.self_booth_ngay, 7), cvN = so(la.canva_ngay, 30), blN = so(la.bella_ngay, 30), dkT = so(la.don_khach_thang, 12);
    var giu = so(dl.giu_cho_phut, 30), doi = so(dl.doi_lich_toi_da, 3), truoc = Math.round(so(dl.doi_lich_truoc_phut, 120) / 60);
    var m = function (n) { return MF.money(+n || 0); }, cocPb = m(coc.pb), cocSb = m(coc.sb);
    var dn = [ten];
    if (d.ma_so_thue) dn.push((L === 'vi' ? 'MST/ĐKDN ' : 'Tax/Business ID ') + E(d.ma_so_thue));
    if (d.dia_chi) dn.push(E(d.dia_chi));
    dn = dn.join(' · ');
    if (L === 'en') return '' +
      '<nav class="muc"><a href="#bao-mat">Privacy</a><a href="#cookie">Cookies</a><a href="#thanh-toan">Payment &amp; refunds</a></nav>' +
      '<h2 id="bao-mat">Privacy Policy</h2><p class="cn">' + (ng ? 'Updated ' + ng + '. ' : '') + 'Under Vietnam’s Personal Data Protection Law 2025.</p>' +
      '<h3>Who we are</h3><p>' + dn + '. Contact for anything about your data: ' + mailA + '.</p>' +
      '<h3>What we collect and why</h3><ul>' +
      '<li><b>Online booking:</b> name, phone number, branch, room, time, package, deposit and transfer details (the transfer note contains your phone number and name). Used to hold your slot, confirm the deposit, contact you and let you reschedule.</li>' +
      '<li><b>Queue number at the counter:</b> name and phone number, only to call you when it’s your turn.</li>' +
      '<li><b>Photos and videos taken in our rooms:</b> to print them and send your album by QR code. Self-booth photos are used to let you pick and frame your shots.</li>' +
      '<li><b>Album feedback:</b> rating, reasons and comments. Used to improve service and to review the service of the shift that served you; it is not linked to your name or phone number.</li>' +
      '<li><b>Messages</b> you send us on Facebook, Instagram or Zalo: to reply to you.</li>' +
      '<li><b>Website analytics</b> (only if you accept cookies): Microsoft Clarity records taps, scrolls and device type. Name and phone fields are always masked.</li>' +
      '<li><b>Security cameras</b> in our shops: for safety, handling complaints and checking service quality. Footage is overwritten automatically after a few days.</li></ul>' +
      '<h3>Legal basis</h3><p>Your consent, performing the service you ask for, and legal duties (invoices, accounting).</p>' +
      '<h3>How long we keep it</h3><ul>' +
      '<li>QR album photos and videos: permanently deleted after ' + aN + ' days.</li>' +
      '<li>Self-booth photos: ' + sbN + ' days; framed designs: ' + cvN + ' days; photos from older booth machines: ' + blN + ' days.</li>' +
      '<li>Name and phone number on bookings and queue tickets: masked after ' + dkT + ' months (we keep only the amount and status for bookkeeping).</li>' +
      '<li>Invoices and accounting records: as long as accounting law requires.</li></ul>' +
      '<h3>Who can see it</h3><p>Only staff who need it for their shift. We never sell or rent your data. We use these service providers, some with servers outside Vietnam: Cloudflare (our booking server and album storage), Google (reports and self-booth photo storage), Microsoft Clarity (analytics, only if you accept), MB Bank, SePay and Lark (deposit notifications), Canva (self-booth frames), Meta and Zalo (messages).</p>' +
      '<h3>Your rights</h3><p>You can ask to see, correct or delete your data, restrict or object to its use, withdraw consent, or complain. Email ' + mailA + ' (for an album, include the album code). We reply within 2 working days. Withdrawing consent does not affect what was done before; if you withdraw it for an upcoming booking we may not be able to hold the slot.</p>' +
      '<h3>Security</h3><p>HTTPS everywhere, encrypted staff passwords, limits on lookups, two-step sign-in for admin accounts and automatic deletion on schedule. If a data breach happens we notify the authorities and affected people as the law requires.</p>' +
      '<h3>Children</h3><p>If you are under 16, please book with a parent’s or guardian’s agreement.</p>' +
      '<h2 id="cookie">Cookies</h2><p>The site only stores what it needs to work (your language, your booking and queue number on this device). Analytics cookies from Microsoft Clarity are set only after you tap Accept. You can change your choice at any time.</p><button type="button" class="ck" data-mfck>Change cookie choice</button>' +
      '<h2 id="thanh-toan">Payment, deposit &amp; refunds</h2>' +
      '<h3>Prices</h3><p>Prices are shown on our home page and at the counter, in VND.</p>' +
      '<h3>Online booking</h3><ul><li>Deposit: ' + cocPb + ' for Photobooth and Overhead, ' + cocSb + ' for Self-booth, paid by bank transfer to the company account using the QR code shown when you book. Please use the transfer note we show.</li>' +
      '<li>Your slot is held for ' + giu + ' minutes while you transfer. If no deposit arrives in time, the slot is released.</li>' +
      '<li>The deposit is deducted from your bill. The rest and any extras are paid at the counter, in cash or by bank transfer.</li></ul>' +
      '<h3>Rescheduling and refunds</h3><ul>' + (dl.coc_khong_hoan !== false ? '<li>The deposit is non-refundable, including when you do not show up.</li>' : '') +
      '<li>You can reschedule up to ' + doi + ' times, at least ' + truoc + ' hours before your session, from your booking page.</li>' +
      '<li>If Mirafilm has to cancel your session (for example a machine fault), we offer a full refund of the deposit or a new time, whichever you prefer.</li></ul>' +
      '<h3>Walk-in queue</h3><p>Getting a queue number is free; you pay at the counter.</p>' +
      '<h3>Invoices and complaints</h3><p>Need a company invoice? Tell our staff when you pay. For complaints, email ' + mailA + (d.dien_thoai ? ' or call ' + E(d.dien_thoai) : '') + '.</p>';
    return '' +
      '<nav class="muc"><a href="#bao-mat">Bảo mật</a><a href="#cookie">Cookie</a><a href="#thanh-toan">Thanh toán &amp; hoàn tiền</a></nav>' +
      '<h2 id="bao-mat">Chính sách bảo mật</h2><p class="cn">' + (ng ? 'Cập nhật ' + ng + '. ' : '') + 'Theo Luật Bảo vệ dữ liệu cá nhân 2025.</p>' +
      '<h3>Bên xử lý dữ liệu</h3><p>' + dn + '. Mọi yêu cầu về dữ liệu của bạn gửi tới ' + mailA + '.</p>' +
      '<h3>Dữ liệu thu thập và mục đích</h3><ul>' +
      '<li><b>Đặt lịch online:</b> tên, số điện thoại, chi nhánh, phòng, giờ, gói, tiền cọc và thông tin chuyển khoản (nội dung chuyển khoản có số điện thoại và tên). Dùng để giữ chỗ, xác nhận cọc, liên hệ và cho bạn dời lịch.</li>' +
      '<li><b>Lấy số chờ tại quầy:</b> tên, số điện thoại, chỉ để gọi bạn khi đến lượt.</li>' +
      '<li><b>Ảnh, video chụp tại phòng:</b> để in và gửi album qua mã QR. Ảnh self-booth dùng để bạn chọn ảnh và ghép khung.</li>' +
      '<li><b>Góp ý trên album:</b> mức hài lòng, lý do, ghi chú. Dùng để cải thiện dịch vụ và đánh giá chất lượng phục vụ của ca làm đã phục vụ bạn; không gắn với tên hay số điện thoại của bạn.</li>' +
      '<li><b>Tin nhắn</b> bạn gửi qua Facebook, Instagram, Zalo: để trả lời bạn.</li>' +
      '<li><b>Đo lường web</b> (chỉ khi bạn đồng ý cookie): Microsoft Clarity ghi thao tác bấm, cuộn, loại thiết bị. Ô nhập tên, số điện thoại luôn được che.</li>' +
      '<li><b>Camera an ninh</b> tại tiệm: để bảo đảm an toàn, giải quyết khiếu nại và kiểm tra chất lượng phục vụ. Hình tự ghi đè sau vài ngày.</li></ul>' +
      '<h3>Cơ sở xử lý</h3><p>Sự đồng ý của bạn, việc thực hiện dịch vụ bạn yêu cầu, và nghĩa vụ theo pháp luật (hoá đơn, kế toán).</p>' +
      '<h3>Thời gian lưu</h3><ul>' +
      '<li>Ảnh, video album QR: xoá hẳn sau ' + aN + ' ngày.</li>' +
      '<li>Ảnh self-booth: ' + sbN + ' ngày; bản ghép khung: ' + cvN + ' ngày; ảnh từ máy chụp đời cũ: ' + blN + ' ngày.</li>' +
      '<li>Tên, số điện thoại trên đơn đặt lịch và vé chờ: che sau ' + dkT + ' tháng (chỉ giữ số tiền, trạng thái để làm sổ sách).</li>' +
      '<li>Hoá đơn, chứng từ kế toán: theo thời hạn của luật kế toán.</li></ul>' +
      '<h3>Ai được xem</h3><p>Chỉ nhân viên cần cho ca làm. Mirafilm không bán, không cho thuê dữ liệu. Mirafilm dùng các nhà cung cấp dịch vụ sau, một số có máy chủ ở nước ngoài: Cloudflare (máy chủ đặt lịch, lưu album), Google (báo cáo, kho ảnh self-booth), Microsoft Clarity (đo lường, chỉ khi bạn đồng ý), ngân hàng MB, SePay và Lark (báo nhận cọc), Canva (ghép khung self-booth), Meta và Zalo (tin nhắn).</p>' +
      '<h3>Quyền của bạn</h3><p>Bạn có quyền xem, sửa, xoá dữ liệu, hạn chế hoặc phản đối việc xử lý, rút lại sự đồng ý và khiếu nại. Gửi email tới ' + mailA + ' (với album, ghi kèm mã album). Mirafilm trả lời trong 2 ngày làm việc. Rút đồng ý không ảnh hưởng việc đã làm trước đó; rút đồng ý với lịch sắp tới thì Mirafilm có thể không giữ chỗ được.</p>' +
      '<h3>Bảo mật</h3><p>Toàn bộ web dùng HTTPS, mật khẩu nhân viên được mã hoá, giới hạn lượt tra cứu, đăng nhập 2 lớp cho tài khoản quản trị, tự xoá dữ liệu đúng hạn. Nếu xảy ra sự cố lộ dữ liệu, Mirafilm báo cơ quan chức năng và người bị ảnh hưởng theo quy định.</p>' +
      '<h3>Trẻ em</h3><p>Nếu bạn dưới 16 tuổi, hãy đặt lịch khi đã có cha mẹ hoặc người giám hộ đồng ý.</p>' +
      '<h2 id="cookie">Cookie</h2><p>Web chỉ lưu những gì cần để chạy (ngôn ngữ, lịch đã đặt và số chờ trên máy bạn). Cookie đo lường Microsoft Clarity chỉ được đặt sau khi bạn bấm Đồng ý. Bạn đổi lựa chọn bất cứ lúc nào.</p><button type="button" class="ck" data-mfck>Đổi lựa chọn cookie</button>' +
      '<h2 id="thanh-toan">Thanh toán, cọc &amp; hoàn tiền</h2>' +
      '<h3>Giá</h3><p>Giá niêm yết trên trang chủ và tại quầy, tính bằng VNĐ.</p>' +
      '<h3>Đặt lịch online</h3><ul><li>Cọc ' + cocPb + ' cho Photobooth và Overhead, ' + cocSb + ' cho Self-booth, chuyển khoản vào tài khoản công ty bằng mã QR hiện khi đặt. Vui lòng ghi đúng nội dung chuyển khoản được hướng dẫn.</li>' +
      '<li>Chỗ được giữ ' + giu + ' phút để bạn chuyển khoản. Hết thời gian chưa nhận cọc thì chỗ tự mở lại cho khách khác.</li>' +
      '<li>Tiền cọc được trừ vào hoá đơn. Phần còn lại và phần in thêm trả tại quầy bằng tiền mặt hoặc chuyển khoản.</li></ul>' +
      '<h3>Dời lịch và hoàn tiền</h3><ul>' + (dl.coc_khong_hoan !== false ? '<li>Tiền cọc không được hoàn lại, kể cả khi bạn không đến.</li>' : '') +
      '<li>Bạn được dời lịch tối đa ' + doi + ' lần, trước giờ chụp ít nhất ' + truoc + ' tiếng, ngay trên trang lịch của bạn.</li>' +
      '<li>Nếu Mirafilm phải huỷ buổi chụp (ví dụ máy hỏng), bạn được chọn hoàn lại toàn bộ tiền cọc hoặc đổi sang giờ khác.</li></ul>' +
      '<h3>Lấy số chờ</h3><p>Lấy số miễn phí, thanh toán tại quầy.</p>' +
      '<h3>Hoá đơn và khiếu nại</h3><p>Cần hoá đơn công ty, vui lòng báo nhân viên khi thanh toán. Khiếu nại gửi ' + mailA + (d.dien_thoai ? ' hoặc gọi ' + E(d.dien_thoai) : '') + '.</p>';
  }
  function render() {
    var L = MF.L;
    document.getElementById('app').innerHTML = MF.bar() + MF.header(L === 'vi' ? 'Chính sách' : 'Policies', '/') + '<div class="cs">' + noiDung(MF.CFG || {}, L) + '</div>';
    if (location.hash && !render.da) { render.da = 1; var x = document.getElementById(location.hash.slice(1)); if (x) setTimeout(function () { x.scrollIntoView(); }, 0); }
  }
  MF.page(render);
})();
