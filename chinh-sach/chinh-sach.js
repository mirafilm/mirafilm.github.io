/* Trang /chinh-sach/ (09/12/2026): Chính sách bảo mật + Thanh toán, cọc & hoàn tiền. 12/12: + Điều khoản dịch vụ (quyền/nghĩa vụ, giao nhận ảnh, khiếu nại – Luật TMĐT 122/2025 Điều 11). Số liệu đọc từ MF.CFG (cau-hinh/mirafilm.json). */
(function () {
  var E = MF.esc;
  function so(n, f) { n = +n; return n >= 1 ? n : f; }
  function noiDung(c, L) {
    var d = c.doanh_nghiep || {}, la = c.luu_anh || {}, dl = c.dat_lich || {}, coc = dl.coc || {};
    var ten = E(d.ten || 'Mirafilm Photobooth'), mail = E(d.email_du_lieu || (c.thuong_hieu || {}).email || 'contact@mirafilm.vn');
    var mailA = '<a href="mailto:' + mail + '">' + mail + '</a>', ng = d.chinh_sach_cap_nhat ? d.chinh_sach_cap_nhat.split('-').reverse().join('/') : '';
    var stN = so(la.story_ngay, 30), aN = so(la.album_booth_ngay, 7), sbN = so(la.self_booth_ngay, 7), scN = so(la.self_booth_cho_chon_ngay, 30), cvN = so(la.canva_ngay, 30), blN = so(la.bella_ngay, 30), dkT = so(la.don_khach_thang, 12), gyN = so(la.goi_y_ngay, 180);
    var giu = so(dl.giu_cho_phut, 30), doi = so(dl.doi_lich_toi_da, 3), truocP = so(dl.doi_lich_truoc_phut, 30), truoc = truocP % 60 ? truocP + ' phút' : truocP / 60 + ' tiếng', truocE = truocP % 60 ? truocP + ' minutes' : truocP / 60 + (truocP > 60 ? ' hours' : ' hour');
    var m = function (n) { return MF.money(+n || 0); }, cocPb = m(coc.pb), cocSb = m(coc.sb);
    var ig = ((c.thuong_hieu || {}).mang_xa_hoi || {}).instagram, igA = ig ? '<a target="_blank" rel="noopener" href="' + E(ig) + '">Instagram</a>' : '';
    var kq = c.loyalty || {}, coKq = kq.bat === true, kqT = so(kq.xoa_sau_thang, 12), kqH = so(kq.han_qua_ngay, 60), kqN = so(kq.toi_da_ngay, 3);
    var kqMoc = function (ds) { return (Array.isArray(ds) ? ds : []).map(function (x) { var t = x.ten || {}; return x.luot + ': ' + E(t[L] || t.vi || ''); }).join(' | '); };
    var dn = [ten];
    if (d.ma_so_thue) dn.push((L === 'vi' ? 'MST/ĐKDN ' : 'Tax/Business ID ') + E(d.ma_so_thue));
    if (d.dia_chi) dn.push(E(d.dia_chi));
    dn = dn.join(' | ');
    if (L === 'en') return '' +
      '<nav class="muc"><a href="#bao-mat">Privacy</a><a href="#cookie">Cookies</a><a href="#thanh-toan">Payment &amp; refunds</a><a href="#dieu-khoan">Terms</a>' + (coKq ? '<a href="#khach-than-thiet">Loyalty Program</a>' : '') + '</nav>' +
      '<h2 id="bao-mat">Privacy Policy</h2><p class="cn">' + (ng ? 'Updated ' + ng + '. ' : '') + 'Under Vietnam’s Personal Data Protection Law 2025.</p>' +
      '<h3>Who we are</h3><p>' + dn + '. Contact for anything about your data: ' + mailA + '.</p>' +
      '<h3>What we collect and why</h3><ul>' +
      '<li><b>Online booking:</b> name, phone number, branch, room, time, package, deposit and transfer details (the transfer note contains your phone number and name). Used to hold your slot, confirm the deposit, contact you and let you reschedule.</li>' +
      '<li><b>Queue number at the counter:</b> name and phone number, only to call you when it’s your turn.</li>' +
      '<li><b>Self-booth photo reminder:</b> the phone number you leave at the counter (optional) or gave when booking, only to remind you to choose or pick up your photos.</li>' +
      '<li><b>Photos and videos taken in our rooms:</b> to print them and send your album by QR code. Anyone with the album link can view it, so keep it private; to delete it sooner, message Mirafilm on social media. Self-booth photos are used to let you pick and frame your shots.</li>' +
      '<li><b>Social media posts and promoting Mirafilm:</b> only if you choose Yes on your album page (you can also upload your own edited photos there). If the question you agreed to only mentioned social media, we use your photos for social media posts only. You can change your answer on the same page; if a post is already up, Mirafilm takes it down.</li>' +
      (coKq ? '<li><b>Loyalty Program:</b> name and phone number, the date and branch of each visit you collect, and rewards used. Only to count visits and give rewards; we never send marketing messages. Collected only when you tick the consent box. See <a href="#khach-than-thiet">Loyalty Program</a>.</li>' : '') +
      '<li><b>Album feedback:</b> rating, reasons and comments. Used to improve our service; it is not linked to your name or phone number.</li>' +
      '<li><b>Messages</b> you send us on social media or messaging apps: to reply to you.</li>' +
      (c.tro_ly_web && c.tro_ly_web.bat === true ? '<li><b>Ask us (AI assistant on this website):</b> an AI answers your questions. Your messages go to the AI service provider only to write the reply; phone numbers are masked first and Mirafilm does not store the chat. To limit misuse we count requests with a daily code made from your IP address; we do not store the address itself. Please do not type personal details there.</li>' : '') +
      '<li><b>Security cameras</b> in our shops: for safety, handling complaints and checking service quality. Footage is overwritten automatically after a few days.</li></ul>' +
      '<h3>Legal basis</h3><p>Your consent, performing the service you ask for, and legal duties (invoices, accounting).</p>' +
      '<h3>How long we keep it</h3><ul>' +
      '<li>QR album photos and videos: permanently deleted after ' + aN + ' days.</li>' +
      '<li>Photos you agreed to let us post (and files you uploaded): our copy is permanently deleted after ' + stN + ' days.</li>' +
      '<li>Reference photos you send with a backdrop or prop idea: permanently deleted after ' + gyN + ' days (your written idea is kept).</li>' +
      '<li>Self-booth photos and other designs: ' + sbN + ' to ' + Math.max(cvN, blN) + ' days, depending on the room.</li>' +
      '<li>Name and phone number on bookings and queue tickets: masked after ' + dkT + ' months (we keep only the amount and status for bookkeeping).</li>' +
      '<li>Phone number for the self-booth photo reminder: deleted once you have your photos, or after ' + scN + ' days.</li>' +
      (coKq ? '<li>Loyalty Program: deleted automatically when a number has no visit for ' + kqT + ' months, or right away when you delete it yourself.</li>' : '') +
      '<li>Invoices and accounting records: as long as accounting law requires.</li></ul>' +
      '<h3>Who can see it</h3><p>Only staff who need it for their shift. We never sell or rent your data. We share data only as needed with service providers that help us run the service: cloud hosting and storage, banks and payment notification services, and messaging platforms. Some of them have servers outside Vietnam and are bound by confidentiality commitments.</p>' +
      '<h3>Your rights</h3><p>You can ask to see, correct or delete your data, restrict or object to its use, withdraw consent, or complain. Email ' + mailA + ' (for an album, include the album code). We reply within 2 working days. Withdrawing consent does not affect what was done before; if you withdraw it for an upcoming booking we may not be able to hold the slot.</p>' +
      '<h3>Security</h3><p>Encrypted connections, role-based staff access, protection against unusual access, and automatic deletion on schedule. If a data breach happens we notify the authorities and affected people as the law requires.</p>' +
      '<h3>Children</h3><p>Customers under 16 can book as usual. By booking, you confirm that you have your parent’s or guardian’s consent.</p>' +
      '<h2 id="cookie">Cookies</h2><p>The site only stores what it needs to work (your language, your booking and queue number on this device). We use no analytics or advertising cookies. Page views and taps on the photo selection page are counted anonymously as overall totals to improve the site, without cookies and without tracking individual visitors.</p>' +
      '<h2 id="thanh-toan">Payment, deposit &amp; refunds</h2>' +
      '<h3>Prices</h3><p>Prices are shown on our home page and at the counter, in VND.</p>' +
      '<h3>Online booking</h3><ul><li>Deposit: ' + cocPb + ' for Photobooth and Overhead, ' + cocSb + ' for Self-booth, paid by bank transfer to the company account using the QR code shown when you book. Please use the transfer note we show.</li>' +
      '<li>Your slot is held for ' + giu + ' minutes while you transfer. If no deposit arrives in time, the slot is released.</li>' +
      '<li>The deposit is deducted from your bill. The rest and any extras are paid at the counter, in cash or by bank transfer.</li></ul>' +
      '<h3>Rescheduling and refunds</h3><ul>' + (dl.coc_khong_hoan !== false ? '<li>The deposit is non-refundable, including when you do not show up.</li>' : '') +
      '<li>You can reschedule up to ' + doi + ' times, at least ' + truocE + ' before your session, from your booking page.</li>' +
      '</ul>' +
      '<h3>Walk-in queue</h3><p>Getting a queue number is free; you pay at the counter.</p>' +
      '<h3>Invoices</h3><p>Need a company invoice? Tell our staff when you pay.</p>' +
      '<h2 id="dieu-khoan">Terms of service</h2>' +
      '<h3>Scope</h3><p>These terms cover photo sessions at Mirafilm branches (Photobooth, Overhead, Self-booth), prints and digital photos, whether you book online, take a queue number or pay at the counter.</p>' +
      '<h3>Mirafilm agrees to</h3><ul><li>Provide the package you chose at the listed price when you book or pay.</li><li>Hold your booked time once the deposit is received.</li><li>Send and keep your digital photos as described under Photo delivery, and protect your data under the Privacy Policy.</li></ul>' +
      '<h3>You agree to</h3><ul><li>Give your real name and phone number when booking or taking a queue number.</li><li>Arrive on time; session length follows the package you chose.</li><li>Use cameras and props as our staff show you, and not shoot anything unlawful or offensive.</li><li>Pay as set out under Payment, deposit &amp; refunds.</li></ul>' +
      '<h3 id="giao-nhan">Photo delivery</h3><ul><li>Prints: handed to you at the shop right after your session. We do not ship.</li><li>Digital photos: by QR code or album link, kept for ' + aN + ' days (Self-booth ' + sbN + ' days, or up to ' + scN + ' days if you haven\'t picked your photos yet). The expiry date is on your album page; please download before then.</li></ul>' +
      '<h3 id="bao-hanh">Warranty</h3><ul><li>Prints faulty because of the machine (blurred, streaks, off colour, paper jam): tell our staff at the counter on the day of your session and we reprint them free of charge.</li><li>Faulty digital photos or an album that will not open: email or message Mirafilm while your photos are kept and we send them again.</li></ul>' +
      '<h3>Complaints</h3><ul><li>At the shop: tell our staff or the shift manager.</li><li>Later: email ' + mailA + (igA ? ' or message us on ' + igA : '') + ' with the date, time, branch and album code if you have one.</li><li>We reply within 2 working days with a proposed solution. If we cannot agree, disputes are settled under Vietnamese law.</li></ul>' +
      (coKq ? '<h2 id="khach-than-thiet">Loyalty Program</h2>' +
        '<h3>How it works</h3><ul><li>Free to join. We keep only your name and phone number, after you tick the consent box. No birthday, no email, no marketing messages.</li>' +
        '<li>Collect a visit by entering your number on the booth Payment screen, on your album page after the session, or at the counter for Self-booth.</li>' +
        '<li>Each paid session counts once, for one phone number, at every branch. Test shots, reprints and extra prints do not count. Up to ' + kqN + ' visits per number per day.</li>' +
        '<li>Photobooth and Self-booth are counted separately on the same number.</li></ul>' +
        '<h3>Rewards</h3><ul><li>Photobooth, visit ' + kqMoc(kq.moc_pb) + (kq.vong_pb ? '. The milestones start again after visit ' + kq.vong_pb : '') + '.</li>' +
        '<li>Self-booth, visit ' + kqMoc(kq.moc_sb) + (kq.vong_sb ? '. The milestones start again after visit ' + kq.vong_sb : '') + '.</li>' +
        '<li>A reward is valid for ' + kqH + ' days, one reward per session, and only applies to the session you are paying for. It cannot be exchanged for cash.</li></ul>' +
        '<h3>See or delete your number</h3><p>Check your visits and rewards at <a href="/loyalty/">mirafilm.vn/loyalty</a>. You can delete your number there at any time; visits and unused rewards are lost. Numbers with no visit for ' + kqT + ' months are deleted automatically.</p>' : '');
    return '' +
      '<nav class="muc"><a href="#bao-mat">Bảo mật</a><a href="#cookie">Cookie</a><a href="#thanh-toan">Thanh toán &amp; hoàn tiền</a><a href="#dieu-khoan">Điều khoản</a>' + (coKq ? '<a href="#khach-than-thiet">Khách hàng thân thiết</a>' : '') + '</nav>' +
      '<h2 id="bao-mat">Chính sách bảo mật</h2><p class="cn">' + (ng ? 'Cập nhật ' + ng + '. ' : '') + 'Theo Luật Bảo vệ dữ liệu cá nhân 2025.</p>' +
      '<h3>Bên xử lý dữ liệu</h3><p>' + dn + '. Mọi yêu cầu về dữ liệu của bạn gửi tới ' + mailA + '.</p>' +
      '<h3>Dữ liệu thu thập và mục đích</h3><ul>' +
      '<li><b>Đặt lịch online:</b> tên, số điện thoại, chi nhánh, phòng, giờ, gói, tiền cọc và thông tin chuyển khoản (nội dung chuyển khoản có số điện thoại và tên). Dùng để giữ chỗ, xác nhận cọc, liên hệ và cho bạn dời lịch.</li>' +
      '<li><b>Lấy số chờ tại quầy:</b> tên, số điện thoại, chỉ để gọi bạn khi đến lượt.</li>' +
      '<li><b>Nhắc nhận ảnh self-booth:</b> số điện thoại bạn để lại tại quầy (nếu muốn) hoặc trong đơn đặt lịch, chỉ để nhắc bạn chọn ảnh, lấy ảnh.</li>' +
      '<li><b>Ảnh, video chụp tại phòng:</b> để in và gửi album qua mã QR. Ai có link album đều xem được, hãy giữ link riêng; muốn xoá sớm hơn, nhắn Mirafilm qua mạng xã hội. Ảnh self-booth dùng để bạn chọn ảnh và ghép khung.</li>' +
      '<li><b>Đăng mạng xã hội và quảng bá Mirafilm:</b> chỉ khi bạn chọn Đồng ý trên trang album (bạn cũng có thể gửi ảnh tự chỉnh tại đó). Nếu lúc bạn đồng ý, câu hỏi chỉ nói đăng mạng xã hội thì ảnh chỉ dùng để đăng mạng xã hội. Bạn đổi lựa chọn được ngay trên trang đó; bài đã đăng sẽ được gỡ.</li>' +
      (coKq ? '<li><b>Khách hàng thân thiết:</b> tên, số điện thoại, ngày và chi nhánh của các lượt bạn tích, quà đã dùng. Chỉ để tính lượt và tặng quà, không gửi tin quảng cáo. Chỉ lưu khi bạn tick ô đồng ý. Xem mục <a href="#khach-than-thiet">Khách hàng thân thiết</a>.</li>' : '') +
      '<li><b>Góp ý trên album:</b> mức hài lòng, lý do, ghi chú. Dùng để cải thiện chất lượng phục vụ; không gắn với tên hay số điện thoại của bạn.</li>' +
      '<li><b>Tin nhắn</b> bạn gửi qua các trang mạng xã hội, ứng dụng nhắn tin: để trả lời bạn.</li>' +
      (c.tro_ly_web && c.tro_ly_web.bat === true ? '<li><b>Hỏi tiệm (trợ lý AI trên web):</b> AI trả lời câu hỏi của bạn. Tin bạn gõ được gửi tới nhà cung cấp dịch vụ AI chỉ để soạn câu trả lời; số điện thoại được che trước khi gửi và Mirafilm không lưu đoạn chat. Để chống lạm dụng, hệ thống đếm lượt hỏi bằng mã đổi mỗi ngày tạo từ địa chỉ IP, không lưu địa chỉ gốc. Bạn đừng gõ thông tin cá nhân ở đó nhé.</li>' : '') +
      '<li><b>Camera an ninh</b> tại tiệm: để bảo đảm an toàn, giải quyết khiếu nại và kiểm tra chất lượng phục vụ. Hình tự ghi đè sau vài ngày.</li></ul>' +
      '<h3>Cơ sở xử lý</h3><p>Sự đồng ý của bạn, việc thực hiện dịch vụ bạn yêu cầu, và nghĩa vụ theo pháp luật (hoá đơn, kế toán).</p>' +
      '<h3>Thời gian lưu</h3><ul>' +
      '<li>Ảnh, video album QR: xoá hẳn sau ' + aN + ' ngày.</li>' +
      '<li>Ảnh bạn đồng ý cho đăng (và tệp bạn tự gửi): bản Mirafilm lưu xoá hẳn sau ' + stN + ' ngày.</li>' +
      '<li>Ảnh tham khảo bạn gửi kèm gợi ý nền, phụ kiện: xoá hẳn sau ' + gyN + ' ngày (giữ lại phần mô tả).</li>' +
      '<li>Ảnh self-booth và các bản thiết kế khác: từ ' + sbN + ' đến ' + Math.max(cvN, blN) + ' ngày tuỳ phòng.</li>' +
      '<li>Tên, số điện thoại trên đơn đặt lịch và vé chờ: che sau ' + dkT + ' tháng (chỉ giữ số tiền, trạng thái để làm sổ sách).</li>' +
      '<li>Số điện thoại để nhắc nhận ảnh self-booth: xoá khi bạn đã nhận ảnh, hoặc sau ' + scN + ' ngày.</li>' +
      (coKq ? '<li>Khách hàng thân thiết: tự xoá khi số không có lượt mới trong ' + kqT + ' tháng, hoặc xoá ngay khi bạn tự xoá.</li>' : '') +
      '<li>Hoá đơn, chứng từ kế toán: theo thời hạn của luật kế toán.</li></ul>' +
      '<h3>Ai được xem</h3><p>Chỉ nhân viên cần cho ca làm. Mirafilm không bán, không cho thuê dữ liệu. Dữ liệu chỉ được chia sẻ ở mức cần thiết với các nhà cung cấp dịch vụ giúp Mirafilm vận hành: lưu trữ và máy chủ đám mây, ngân hàng và dịch vụ báo nhận thanh toán, nền tảng nhắn tin. Một số đặt máy chủ ở nước ngoài và đều có cam kết bảo mật.</p>' +
      '<h3>Quyền của bạn</h3><p>Bạn có quyền xem, sửa, xoá dữ liệu, hạn chế hoặc phản đối việc xử lý, rút lại sự đồng ý và khiếu nại. Gửi email tới ' + mailA + ' (với album, ghi kèm mã album). Mirafilm trả lời trong 2 ngày làm việc. Rút đồng ý không ảnh hưởng việc đã làm trước đó; rút đồng ý với lịch sắp tới thì Mirafilm có thể không giữ chỗ được.</p>' +
      '<h3>Bảo mật</h3><p>Mã hoá đường truyền, phân quyền truy cập theo vai trò nhân viên, chặn truy cập bất thường, tự xoá dữ liệu đúng hạn. Nếu xảy ra sự cố lộ dữ liệu, Mirafilm báo cơ quan chức năng và người bị ảnh hưởng theo quy định.</p>' +
      '<h3>Trẻ em</h3><p>Khách dưới 16 tuổi đặt lịch bình thường. Khi đặt lịch, bạn cần bảo đảm đã có sự đồng ý của cha mẹ hoặc người giám hộ.</p>' +
      '<h2 id="cookie">Cookie</h2><p>Web chỉ lưu những gì cần để chạy (ngôn ngữ, lịch đã đặt và số chờ trên máy bạn). Mirafilm không dùng cookie đo lường hay quảng cáo. Lượt xem trang và số lượt bấm ở trang chọn ảnh được đếm ẩn danh thành tổng chung để cải thiện trang, không dùng cookie và không theo dõi từng người.</p>' +
      '<h2 id="thanh-toan">Thanh toán, cọc &amp; hoàn tiền</h2>' +
      '<h3>Giá</h3><p>Giá niêm yết trên trang chủ và tại quầy, tính bằng VNĐ.</p>' +
      '<h3>Đặt lịch online</h3><ul><li>Cọc ' + cocPb + ' cho Photobooth và Overhead, ' + cocSb + ' cho Self-booth, chuyển khoản vào tài khoản công ty bằng mã QR hiện khi đặt. Vui lòng ghi đúng nội dung chuyển khoản được hướng dẫn.</li>' +
      '<li>Chỗ được giữ ' + giu + ' phút để bạn chuyển khoản. Hết thời gian chưa nhận cọc thì chỗ tự mở lại cho khách khác.</li>' +
      '<li>Tiền cọc được trừ vào hoá đơn. Phần còn lại và phần in thêm trả tại quầy bằng tiền mặt hoặc chuyển khoản.</li></ul>' +
      '<h3>Dời lịch và hoàn tiền</h3><ul>' + (dl.coc_khong_hoan !== false ? '<li>Tiền cọc không được hoàn lại, kể cả khi bạn không đến.</li>' : '') +
      '<li>Bạn được dời lịch tối đa ' + doi + ' lần, trước giờ chụp ít nhất ' + truoc + ', ngay trên trang lịch của bạn.</li>' +
      '</ul>' +
      '<h3>Lấy số chờ</h3><p>Lấy số miễn phí, thanh toán tại quầy.</p>' +
      '<h3>Hoá đơn</h3><p>Cần hoá đơn công ty, vui lòng báo nhân viên khi thanh toán.</p>' +
      '<h2 id="dieu-khoan">Điều khoản dịch vụ</h2>' +
      '<h3>Phạm vi</h3><p>Áp dụng cho dịch vụ chụp ảnh tại các chi nhánh Mirafilm (Photobooth, Overhead, Self-booth), in ảnh và gửi ảnh số, dù bạn đặt lịch online, lấy số chờ hay mua tại quầy.</p>' +
      '<h3>Mirafilm cam kết</h3><ul><li>Cung cấp đúng gói bạn chọn, đúng giá niêm yết lúc bạn đặt hoặc thanh toán.</li><li>Giữ đúng giờ đã đặt khi đã nhận cọc.</li><li>Gửi và lưu ảnh số như mục Giao nhận ảnh, bảo vệ dữ liệu theo Chính sách bảo mật.</li></ul>' +
      '<h3>Bạn đồng ý</h3><ul><li>Cung cấp đúng tên, số điện thoại khi đặt lịch hoặc lấy số.</li><li>Đến đúng giờ; thời gian chụp tính theo gói đã chọn.</li><li>Dùng máy, đạo cụ theo hướng dẫn của nhân viên, không chụp nội dung trái pháp luật hoặc thuần phong mỹ tục.</li><li>Thanh toán theo mục Thanh toán, cọc và hoàn tiền.</li></ul>' +
      '<h3 id="giao-nhan">Giao nhận ảnh</h3><ul><li>Ảnh in: nhận ngay tại tiệm sau buổi chụp. Mirafilm không giao hàng.</li><li>Ảnh số: gửi qua mã QR hoặc link album, lưu ' + aN + ' ngày (self-booth ' + sbN + ' ngày, bạn chưa chọn ảnh thì giữ tới ' + scN + ' ngày). Ngày hết hạn ghi trên trang album, bạn tải về trước ngày đó nhé.</li></ul>' +
      '<h3 id="bao-hanh">Bảo hành</h3><ul><li>Ảnh in bị lỗi do máy (mờ, sọc, lệch màu, kẹt giấy): báo nhân viên tại quầy trong ngày chụp để được in lại miễn phí.</li><li>Ảnh số bị lỗi hoặc không mở được album: gửi email hoặc nhắn tin cho Mirafilm trong thời hạn lưu ảnh để được gửi lại.</li></ul>' +
      '<h3>Tiếp nhận và giải quyết khiếu nại</h3><ul><li>Tại tiệm: báo trực tiếp nhân viên hoặc quản lý ca.</li><li>Sau khi về: gửi email ' + mailA + (igA ? ' hoặc nhắn ' + igA + ' của Mirafilm' : '') + ', kèm ngày giờ, chi nhánh và mã album nếu có.</li><li>Mirafilm phản hồi trong 2 ngày làm việc kèm cách xử lý. Nếu không thoả thuận được, hai bên giải quyết theo pháp luật Việt Nam.</li></ul>' +
      (coKq ? '<h2 id="khach-than-thiet">Khách hàng thân thiết</h2>' +
        '<h3>Cách tham gia</h3><ul><li>Miễn phí. Mirafilm chỉ lưu tên và số điện thoại sau khi bạn tick ô đồng ý. Không hỏi ngày sinh, email, không gửi tin quảng cáo.</li>' +
        '<li>Tích lượt bằng cách nhập số ở màn Thanh toán của máy chụp, trên trang album sau buổi chụp, hoặc báo số ở quầy với Self-booth.</li>' +
        '<li>Mỗi lượt chụp có trả tiền được tích 1 lần, cho 1 số, ở mọi chi nhánh. Chụp test, in lại và in thêm không tính. Mỗi số tích tối đa ' + kqN + ' lượt mỗi ngày.</li>' +
        '<li>Photobooth và Self-booth đếm riêng trên cùng 1 số.</li></ul>' +
        '<h3>Quà</h3><ul><li>Photobooth, lượt ' + kqMoc(kq.moc_pb) + (kq.vong_pb ? '. Sau lượt ' + kq.vong_pb + ' các mốc tính lại từ đầu' : '') + '.</li>' +
        '<li>Self-booth, lượt ' + kqMoc(kq.moc_sb) + (kq.vong_sb ? '. Sau lượt ' + kq.vong_sb + ' các mốc tính lại từ đầu' : '') + '.</li>' +
        '<li>Quà dùng trong ' + kqH + ' ngày, 1 quà cho 1 lượt, chỉ trừ vào lượt đang thanh toán, không đổi thành tiền.</li></ul>' +
        '<h3>Xem hoặc xoá số</h3><p>Xem lượt và quà tại <a href="/loyalty/">mirafilm.vn/loyalty</a>. Bạn xoá số ở đó bất cứ lúc nào; lượt và quà chưa dùng sẽ mất. Số không có lượt mới trong ' + kqT + ' tháng được tự xoá.</p>' : '');
  }
  function render() {
    var L = MF.L;
    document.getElementById('app').innerHTML = MF.bar() + MF.header(L === 'vi' ? 'Chính sách' : 'Policies', '/') + '<div class="cs">' + noiDung(MF.CFG || {}, L) + '</div>';
    if (location.hash && !render.da) { render.da = 1; var x = document.getElementById(location.hash.slice(1)); if (x) setTimeout(function () { x.scrollIntoView(); }, 0); }
  }
  MF.page(render);
})();
