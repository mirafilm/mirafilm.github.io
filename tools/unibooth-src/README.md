# Bộ công cụ Unibooth CN3 – tự cập nhật (dựng 30/11/2026)

Giống Bella (`tools/bella-src`): máy tải `https://mirafilm.vn/tools/unibooth/manifest.json`, kiểm SHA256 từng file rồi mới thay. Không đụng `config.json`.

**Còn thiếu (cần 1 máy CN3 bật + kết nối Claude):** mã gốc `BoothTools.ps1`, `Install.ps1`, `CaiDat.bat`, `KIEM-TRA.bat`, `HUONG_DAN.txt` hiện chỉ nằm trong `C:\MirafilmTools` trên 3 máy CN3 (bản cài tay 20/11). Lấy về thư mục này → `python3 build.py <phiên bản> ../unibooth` → đẩy lên.
Sau đó trên mỗi máy chạy 1 lần `BAT_TU_CAP_NHAT.bat` (quyền thường, không cần Administrator).
