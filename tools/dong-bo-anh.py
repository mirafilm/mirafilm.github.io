#!/usr/bin/env python3
"""Đồng bộ ảnh mẫu từng phòng từ máy chủ "Mirafilm - Boc so cho" (hàm bsAnh) về web.

1. Gọi bsThongTin(CN) lấy tên phòng + bsAnh(CN) lấy danh sách id ảnh (cùng thứ tự phòng) cho CN1, CN2, CN3.
2. Tải ảnh còn thiếu từ Drive (lh3) vào anh/<id>.jpg (≤1600) + anh/<id>_s.jpg (480).
3. Ghi cau-hinh/anh-mau.json. Phòng nào máy chủ lỗi / trả rỗng thì giữ danh sách cũ.
Sau đó chạy tools/anh.py để tạo bản WebP. GitHub Action .github/workflows/tu-dong.yml chạy mỗi 2 tiếng.
"""
import json, os, re, sys, urllib.request

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXEC = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec?api=1'
FILE = os.path.join(GOC, 'cau-hinh', 'anh-mau.json')

def goi(fn, args):
    req = urllib.request.Request(EXEC, data=json.dumps({'fn': fn, 'args': args}).encode(), headers={'Content-Type': 'text/plain;charset=utf-8'})
    with urllib.request.urlopen(req, timeout=60) as r:
        j = json.loads(r.read().decode())
    if not j.get('ok'):
        raise RuntimeError(j.get('err') or 'lỗi máy chủ')
    return j['d']

def tai(id_, w, dich):
    if os.path.exists(dich):
        return False
    req = urllib.request.Request('https://lh3.googleusercontent.com/d/%s=w%d' % (id_, w), headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        b = r.read()
    if len(b) < 2000 or b[:2] != b'\xff\xd8':
        raise RuntimeError('ảnh %s không hợp lệ' % id_)
    open(dich, 'wb').write(b)
    return True

def goc_ten(t):
    return re.sub(r'\s*\(.*?\)\s*$', '', str(t)).strip()

def chay():
    cu = json.load(open(FILE, encoding='utf-8'))
    ph = dict(cu.get('phong', {}))
    doi = []
    for cn in ('CN1', 'CN2', 'CN3'):
        try:
            ten = [goc_ten(x) for x in (goi('bsThongTin', [cn]).get('phong') or [])]
            ds = goi('bsAnh', [cn]) or []
        except Exception as e:
            print('!', cn, e); continue
        if len(ten) != len(ds):
            print('!', cn, 'số phòng không khớp', len(ten), len(ds)); continue
        for t, ids in zip(ten, ds):
            ids = [i for i in (ids or []) if re.match(r'^[\w-]{20,}$', i)]
            if not ids:
                continue
            ok = []
            for i in ids:
                try:
                    tai(i, 1600, os.path.join(GOC, 'anh', i + '.jpg'))
                    tai(i, 480, os.path.join(GOC, 'anh', i + '_s.jpg'))
                    ok.append(i)
                except Exception as e:
                    print('!', t, i, e)
            if ok and ph.get(t) != ok:
                doi.append(t); ph[t] = ok
    if doi:
        cu['phong'] = ph
        cu['cap_nhat'] = __import__('datetime').datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
        json.dump(cu, open(FILE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Ảnh mẫu: đổi', len(doi), 'phòng', doi)

if __name__ == '__main__':
    chay()
