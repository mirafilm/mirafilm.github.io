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

HERO_PHONG = 'The Spotlight'  # ảnh hero trang chủ = ảnh đầu của phòng này (chung/cinema.js: MF.PH['The Spotlight'][0])
HERO_SIZES = '(min-width: 1024px) 50vw, (max-width: 480px) 100vw, 480px'

def tao_preload_hero():
    """Gắn <link rel=preload> ảnh hero vào index.html để trình duyệt tải ngay, không chờ JS + cấu hình (giảm LCP)."""
    import json
    try:
        hid = json.load(open(os.path.join(GOC, 'cau-hinh', 'anh-mau.json'), encoding='utf-8'))['phong'][HERO_PHONG][0]
    except Exception:
        return
    the = ('<!--hero--><link rel="preload" as="image" href="/anh/%s_m.webp" imagesrcset="/anh/%s_m.webp 960w, /anh/%s.webp 1600w" '
           'imagesizes="%s" fetchpriority="high"><!--/hero-->') % (hid, hid, hid, HERO_SIZES)
    p = os.path.join(GOC, 'index.html'); s = open(p, encoding='utf-8').read()
    moi = re.sub(r'<!--hero-->.*?<!--/hero-->', the, s) if '<!--hero-->' in s else s.replace('</head>', the + '\n</head>', 1)
    if moi != s:
        open(p, 'w', encoding='utf-8').write(moi); print('  preload ảnh hero', hid)

def tao_ty_le_anh():
    """Ghi tỉ lệ rộng/cao từng ảnh mẫu vào cau-hinh/anh-mau.json (khoá "ty_le") để trang giữ chỗ đúng cỡ trước khi ảnh tải xong (chống nhảy bố cục)."""
    import json
    try:
        from PIL import Image
    except ImportError:
        return
    f = os.path.join(GOC, 'cau-hinh', 'anh-mau.json')
    j = json.load(open(f, encoding='utf-8'))
    tl = {}
    for ids in j.get('phong', {}).values():
        for i in ids:
            for duoi in ('_s.webp', '_s.jpg', '.jpg'):
                a = os.path.join(GOC, 'anh', i + duoi)
                if os.path.isfile(a):
                    w, h = Image.open(a).size
                    tl[i] = round(w / h, 3)
                    break
    if j.get('ty_le') != tl:
        j['ty_le'] = tl
        json.dump(j, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('  cập nhật tỉ lệ ảnh mẫu (%d ảnh)' % len(tl))

def chay():
    tao_khung_sb()
    tao_ty_le_anh()
    tao_preload_hero()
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
