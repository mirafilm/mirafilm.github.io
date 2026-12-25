---
name: verify
description: Kiểm thử web Mirafilm trước khi báo xong, mở PR hoặc đưa lên. Dùng sau mỗi lần sửa trang, CSS, JS hoặc cấu hình trong kho này.
---
# Kiểm thử web

1. **Cài** (một lần mỗi máy): `pip install playwright==1.63.0 pillow`. Trên máy cloud của Claude đã có Chromium: thêm `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, không chạy `playwright install`.
2. **Nhanh**, chạy sau mỗi lần sửa:
   ```bash
   python3 tools/kiem-cau-hinh.py
   npm i --no-save --no-package-lock --silent eslint@9 globals@16 && npx eslint .
   ```
3. **Đủ**, khoảng 6 phút, chạy trước khi báo xong. Máy chủ được giả lập, không tạo đơn thật:
   ```bash
   python3 tools/kiem-thu/kiem_thu.py --anh          # ảnh chụp ở /tmp/kiem-thu
   TZ=UTC python3 tools/kiem-thu/kiem_thu.py         # ngày giờ phải theo giờ Việt Nam
   ```
   Phải ra `KẾT QUẢ: ĐẠT`. Hai lượt dùng chung cổng 8765 nên chạy lần lượt, và không chạy cùng app booth giả lập. Đặt thời gian chờ của lệnh trên 6 phút hoặc cho chạy nền.
4. **Trước commit**: `python3 tools/phien-ban.py`. Đổi mục pháp lý thì chạy thêm `tools/tinh-phap-ly.py`.

## Nhìn tận mắt
Test đạt chưa có nghĩa là giao diện đúng. Mở trang vừa sửa bằng Playwright, chụp và tự xem ở 320px, 390px và 1280px. Bấm thử đúng đường khách đi, cả tiếng Anh nếu là trang khách, và cả lúc máy chủ báo lỗi. Gửi anh Hào ảnh trước và sau.

## Đủ nghĩa là gì
- Tính năng mới có kiểm tra trong `kiem_thu.py`, và kiểm tra đó phải hỏng khi bỏ bản sửa.
- Gọi lệnh máy chủ mới thì máy chủ phải lên trước web. Ghi thứ tự vào PR.
- Đổi `mirafilm.json`: máy chủ và app booth cũng đọc file này, tìm nơi dùng ở cả hai kho kia.

## Sau khi gộp
Xem lượt chạy "Tự động" trên GitHub. Đỏ ở bước đưa lên nghĩa là web vẫn là bản cũ. Lỗi "No artifacts named github-pages" thì chạy lại cả workflow trên `main`, đừng chạy lại riêng bước hỏng.
