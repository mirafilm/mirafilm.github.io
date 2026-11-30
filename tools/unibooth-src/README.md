# Bộ công cụ Unibooth CN3 – tự cập nhật (dựng 30/11/2026)

Giống Bella (`tools/bella-src`): máy tải `https://mirafilm.vn/tools/unibooth/manifest.json`, kiểm SHA256 từng file rồi mới thay. Không đụng `config.json` (đường dẫn app, tên máy in, số ngày giữ ảnh… riêng từng máy).

- Mã gốc lấy từ máy Overhead (DESKTOP-2DMKH39) ngày 30/11. Sửa ở đây → `python3 build.py <phiên bản mới> ../unibooth` → đẩy lên → máy tự lấy lần bật sau.
- Bật tự cập nhật trên 1 máy: chép `BAT_TU_CAP_NHAT.bat` + `BatTuCapNhat.ps1` + `Update.ps1` vào `C:\MirafilmTools\_bat-tu-cap-nhat\` → bấm đúp `BAT_TU_CAP_NHAT.bat` (quyền thường).
- Bộ cài gốc `Install.ps1` / `CaiDat.bat` (20/11) không còn bản gốc. Máy mới: chép cả `C:\MirafilmTools` (kể cả `config.json`, sửa tên máy in/đường dẫn) từ máy khác rồi chạy bước trên.
