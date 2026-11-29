#!/usr/bin/env python3
"""Tự gắn số phiên bản (?v=<8 ký tự băm nội dung>) cho mọi file .js/.css nội bộ được trang nạp.

Sửa file nào thì số của file đó tự đổi ở mọi chỗ dùng nó -> điện thoại khách luôn tải bản mới,
và Cloudflare/trình duyệt được phép giữ file lâu (đổi nội dung = đổi địa chỉ).
Chạy: python3 tools/phien-ban.py   (GitHub Action cũng tự chạy sau mỗi lần đẩy code)
"""
import hashlib, os, re, sys

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BO_QUA = {'.git', 'node_modules', 'tools'}
MAU = re.compile(r'''(["'(])((?:\.\./|\./|/)?[\w./-]+\.(?:js|css))\?v=([\w.-]+)''')

def bam(p):
    with open(p, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]

def tao_khung_sb():
    """cau-hinh/khung-sb.json (toạ độ ô khung self-booth – một chỗ) -> chung/khung-sb.js cho trang chọn ảnh + demo."""
    import json
    j = json.load(open(os.path.join(GOC, 'cau-hinh', 'khung-sb.json'), encoding='utf-8'))
    d = {k: j[k] for k in ('khung', 'chu', 'svg')}
    moi = ('/* TỰ SINH từ cau-hinh/khung-sb.json bởi tools/phien-ban.py – đừng sửa tay. */\n'
           'window.MF_KHUNG_SB = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
    p = os.path.join(GOC, 'chung', 'khung-sb.js')
    if not os.path.isfile(p) or open(p, encoding='utf-8').read() != moi:
        open(p, 'w', encoding='utf-8').write(moi)
        print('  tạo lại chung/khung-sb.js')

def chay():
    tao_khung_sb()
    doi = 0
    for thu_muc, dirs, files in os.walk(GOC):
        dirs[:] = [d for d in dirs if d not in BO_QUA]
        for ten in files:
            if not ten.endswith(('.html', '.js', '.css')):
                continue
            p = os.path.join(thu_muc, ten)
            s = open(p, encoding='utf-8').read()
            def thay(m):
                duong = m.group(2)
                dich = os.path.join(GOC, duong.lstrip('/')) if duong.startswith('/') else os.path.normpath(os.path.join(thu_muc, duong))
                if not os.path.isfile(dich):
                    return m.group(0)
                return m.group(1) + duong + '?v=' + bam(dich)
            moi = MAU.sub(thay, s)
            if moi != s:
                open(p, 'w', encoding='utf-8').write(moi)
                doi += 1
                print('  cập nhật', os.path.relpath(p, GOC))
    print('Số phiên bản: đã sửa', doi, 'file')
    return doi

if __name__ == '__main__':
    chay()
