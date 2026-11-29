#!/usr/bin/env python3
"""Tạo bản WebP nhẹ cho ảnh web (chạy lại bao nhiêu lần cũng được, chỉ làm ảnh còn thiếu).

anh/<id>.jpg (ảnh mẫu phòng, bản ≤1600)  -> anh/<id>.webp (≤1600), anh/<id>_m.webp (960), anh/<id>_s.webp (480)
khung/**/<ten>.jpg (khung ảnh trang chủ) -> <ten>.webp (cỡ gốc, cho xem lớn), <ten>_s.webp (360, cho lưới)
Ảnh JPG gốc > 400 KB được nén lại (q85) – JPG chỉ còn là bản dự phòng.
"""
import os, sys, glob
from PIL import Image, ImageOps

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = 78

def luu(im, path, w):
    if os.path.exists(path):
        return False
    x = im.copy()
    if x.width > w:
        x = x.resize((w, round(x.height * w / x.width)), Image.LANCZOS)
    x.save(path, 'WEBP', quality=Q, method=6)
    return True

def mo(p):
    im = Image.open(p)
    im = ImageOps.exif_transpose(im)
    return im.convert('RGB')

def chay():
    moi = 0
    for p in sorted(glob.glob(os.path.join(GOC, 'anh', '*.jpg'))):
        if p.endswith('_s.jpg'):
            continue
        g = p[:-4]
        if all(os.path.exists(g + s) for s in ('.webp', '_m.webp', '_s.webp')):
            continue
        im = mo(p)
        moi += luu(im, g + '.webp', 1600) + luu(im, g + '_m.webp', 960) + luu(im, g + '_s.webp', 480)
        if os.path.getsize(p) > 400 * 1024:
            im.save(p, 'JPEG', quality=85, optimize=True, progressive=True)
    for p in sorted(glob.glob(os.path.join(GOC, 'khung', '**', '*.jpg'), recursive=True)):
        g = p[:-4]
        if os.path.exists(g + '.webp') and os.path.exists(g + '_s.webp'):
            continue
        im = mo(p)
        moi += luu(im, g + '.webp', 2400) + luu(im, g + '_s.webp', 360)
    print('Đã tạo', moi, 'ảnh WebP')

if __name__ == '__main__':
    chay()
