// DỮ LIỆU MẪU cho tab "Hành vi" (demo 07/12) – KHÔNG phải số thật. Khi app MirafilmBooth ghi chạm thật, tab đọc từ máy chủ thay cho file này.
// Toạ độ theo % màn hình (x, y, rộng, cao). nut = vùng bấm được (lấy từ giao diện thật bản ngang), chet = vùng khách hay chạm nhưng không phải nút (giả định mẫu).
var HV_MAU = {
  ky: '01/12 → 07/12', may: ['The Marquee', 'The Cabin', 'The Spotlight'],
  man: [
    { id: 'cho', ten: 'Màn chờ', anh: 'hv/cho.jpg', luot: 412, giay: 0, cham: 430,
      nut: [['Chạm để bắt đầu', 0, 0, 100, 100, 1]], chet: [] },
    { id: 'may', ten: 'Chọn máy ảnh', anh: 'hv/may.jpg', luot: 412, giay: 11, cham: 1260,
      nut: [['Canon R100', 6, 41, 21, 31, 2.2], ['Olympus', 28, 41, 21, 31, 2.8], ['Fujifilm', 51, 41, 21, 31, 1.6], ['Nikon', 72, 41, 21, 31, 1.4], ['Back', 3, 82, 14, 15, .3], ['Next', 83, 81, 14, 15, 4]],
      chet: [['Tên máy dưới ảnh', 30, 66, 40, 5, 64, 'Khách chạm vào tên máy (chữ nhỏ) – vùng chạm đã gồm tên, chỉ cần chữ to hơn để đọc được.']] },
    { id: 'kho', ten: 'Chọn khổ ảnh', anh: 'hv/kho.jpg', luot: 398, giay: 9, cham: 980,
      nut: [['Khổ nhỏ', 34, 31, 8, 42, 2.6], ['Khổ lớn', 50, 31, 16, 42, 2], ['Back', 3, 82, 14, 15, .4], ['Next', 83, 81, 14, 15, 4]],
      chet: [['Dòng "In thêm +40.000đ"', 3, 44, 20, 10, 92, 'Khách tưởng bấm vào để in thêm. Gợi ý: đổi thành ghi chú mờ hơn, hoặc dời xuống dưới giá.'], ['Giá dưới khung', 33, 76, 34, 8, 71, 'Khách chạm vào giá để chọn – nên cho cả dòng giá thuộc vùng bấm của khổ.']] },
    { id: 'sl', ten: 'Số lượng', anh: 'hv/sl.jpg', luot: 391, giay: 8, cham: 1150,
      nut: [['−', 46, 34, 6, 10, 1], ['+', 62, 34, 6, 10, 2.4], ['Back', 3, 82, 14, 15, .4], ['Next', 83, 81, 14, 15, 4]],
      chet: [['Ảnh khung bên trái', 32, 33, 9, 44, 58, 'Khách chạm vào hình khung để xem to – có thể cho chạm vào để phóng to.']],
      don: [['Nút +', 62, 34, 6, 10, 37, 'Bấm + liên tục 3–5 lần trong 1 giây: số tăng nhưng tiền nhảy chậm? Kiểm tra lại độ trễ hiển thị.']] },
    { id: 'tt', ten: 'Thanh toán', anh: 'hv/tt.jpg', luot: 386, giay: 52, cham: 2240, bo: 63,
      nut: [['Bàn phím mã', 12, 41, 18, 41, 1.4], ['Tiền mặt', 37.5, 55.6, 25, 19.4, 3], ['Chuyển khoản', 64.6, 55.6, 25, 19.4, 2.2], ['Back', 3, 82, 14, 15, .6]],
      chet: [['Ô "Còn thiếu"', 37.5, 31, 52, 19, 143, 'Khách chạm vào bảng số tiền như thể là nút thanh toán. Gợi ý: làm bảng phẳng hơn, bớt giống nút.'], ['Ô nhập mã giảm giá', 9, 30, 23, 7, 88, 'Khách chạm vào ô mã để gõ bằng bàn phím điện thoại – ghi rõ "dùng bàn phím bên dưới".']],
      don: [['Nút Chuyển khoản', 64.6, 55.6, 25, 19.4, 46, 'Chạm dồn khi chờ tiền về: thêm dòng "Đang chờ tiền về… 15 giây" để khách yên tâm.']] },
    { id: 'khung', ten: 'Chọn khung', anh: 'hv/khung.jpg', luot: 323, giay: 44, cham: 3100,
      nut: [['Khung 1', 48, 32, 9, 20, 2], ['Khung 2', 58.5, 32, 9, 20, 1.6], ['Khung 3', 68.6, 32, 9, 20, 1.3], ['Khung 4', 78.8, 32, 9, 20, 1.1], ['Khung 5', 48, 55, 9, 20, 1], ['Khung 6', 58.5, 55, 9, 20, .8], ['Khung 7', 68.6, 55, 9, 20, .6], ['Khung 8', 78.8, 55, 9, 20, .5], ['‹', 43.5, 51, 3, 5.4, .3], ['›', 88.5, 51, 3, 5.4, .5], ['Next', 83, 81, 14, 15, 3]],
      chet: [['Khung xem trước bên trái', 27, 28, 13, 62, 121, 'Khách chạm vào khung lớn để chọn – nên cho chạm khung lớn = chọn, hoặc vuốt để đổi khung.']] },
    { id: 'chonanh', ten: 'Chọn ảnh', anh: 'hv/chonanh.jpg', luot: 321, giay: 78, cham: 6900,
      nut: [['Ảnh 1–3', 52, 30, 44, 17, 3], ['Ảnh 4–6', 52, 48, 44, 17, 2.6], ['Ảnh 7–8', 52, 66, 30, 17, 1.8], ['Ô trong khung', 11, 16, 30, 79, 3.4], ['Next', 86, 87, 12, 13.6, 2]],
      chet: [['Dòng hướng dẫn', 63, 22, 30, 5, 47, 'Ít người chạm, nhưng 15% số lượt hết giờ ở màn này – hướng dẫn có thể chưa đủ rõ.']] },
    { id: 'xong', ten: 'Màn cuối (QR)', anh: 'hv/xong.jpg', luot: 320, giay: 36, cham: 890,
      nut: [['Finish', 83, 84, 12, 8, 2]],
      chet: [['Mã QR', 77, 34, 23, 52, 134, 'Khách chạm vào QR (tưởng mở được) – thêm chữ "Dùng camera điện thoại quét".'], ['Ô video hậu trường', 25, 34, 21, 52, 61, 'Khách chạm vào video để phát – video nên tự phát (đang sửa lỗi màn đen).']] }
  ],
  // phễu: số lượt tới mỗi bước (đã gồm cả khách bỏ ngang)
  pheu: [['Chạm bắt đầu', 412], ['Chọn máy ảnh', 412], ['Chọn khổ', 398], ['Số lượng', 391], ['Thanh toán', 386], ['Đã trả tiền', 323], ['Chọn khung', 323], ['Chụp xong', 321], ['Chọn ảnh xong', 320], ['In xong', 320]],
  bo: [['Hết giờ ở màn Thanh toán', 31], ['Bấm Back ở Thanh toán rồi đi', 22], ['Hết giờ ở Chọn máy / khổ', 21], ['Trả thiếu tiền, gọi nhân viên', 10], ['Bỏ ở Số lượng', 5], ['Lỗi máy (in / máy ảnh)', 3]],
  tt: { tm: 61, ck: 39, ckCham: 46 },
  het: [['Chọn khung', 9], ['Chọn ảnh', 15], ['Chụp (đếm ngược)', 0]],
  chupLai: { tb: 1.4, coChup: 58 },
  phong: [['The Marquee', 148, 13], ['The Cabin', 139, 17], ['The Spotlight', 125, 15]]   // [phòng, lượt bắt đầu, % bỏ ngang]
};
