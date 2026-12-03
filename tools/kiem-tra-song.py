#!/usr/bin/env python3
"""Kiểm tra web + máy chủ Mirafilm còn chạy (GitHub Action mỗi giờ).
Lỗi -> gửi tin vào nhóm Lark (secret LARK_WEBHOOK) và làm Action đỏ (GitHub gửi email cho chủ repo)."""
import json, os, sys, time, urllib.error, urllib.request

EXEC = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec'
CHON_ANH = 'https://script.google.com/macros/s/AKfycbxl8dBI77yUPkthdDzZ2yw2Yepv1GX-y65FakG1LxUPD45cmOd0tEZO6x-6FVJELPCtPg/exec'
TRANG = ['/', '/dat-lich/', '/lay-so/', '/chon-anh/', '/nv.html', '/cau-hinh/mirafilm.json']
UA = {'User-Agent': 'Mirafilm-kiem-tra-song/1.0'}


def lay(url, data=None, timeout=40):
    t = time.time()
    req = urllib.request.Request(url, data=data, headers=dict(UA, **({'Content-Type': 'text/plain;charset=utf-8'} if data else {})))
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read(), time.time() - t


def api(fn, args):
    s, b, dt = lay(EXEC + '?api=1', json.dumps({'fn': fn, 'args': args}).encode())
    j = json.loads(b)
    if not j.get('ok'):
        raise RuntimeError(str(j.get('err'))[:150])
    return j.get('d'), dt


loi, ok = [], []
for p in TRANG:
    try:
        s, b, dt = lay('https://mirafilm.vn' + p)
        if s != 200 or len(b) < 200:
            raise RuntimeError('HTTP %s, %d byte' % (s, len(b)))
        if p.endswith('.json'):
            json.loads(b)
        ok.append('%s %.1fs' % (p, dt))
    except Exception as e:
        loi.append('Trang %s: %s' % (p, e))

for fn, args, kt in [('dlChiNhanh', [], lambda j: len(j) >= 3),
                     ('bsThongTin', ['CN1'], lambda j: len(j.get('phong', [])) >= 1),
                     ('dlThongTin', ['CN2'], lambda j: len(j.get('ngay', [])) >= 1)]:
    for lan in range(2):  # Apps Script thỉnh thoảng chậm – thử lại 1 lần
        try:
            j, dt = api(fn, args)
            if not kt(j):
                raise RuntimeError('dữ liệu lạ: ' + json.dumps(j, ensure_ascii=False)[:120])
            ok.append('%s %.1fs' % (fn, dt)); break
        except Exception as e:
            if lan:
                loi.append('Máy chủ %s: %s' % (fn, e))
            else:
                time.sleep(10)

# chuyển hướng: http -> https và app./www. -> mirafilm.vn phải là 301 (Cloudflare)
class _KhongTheo(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None
_mo = urllib.request.build_opener(_KhongTheo)
for u, dich in [('http://mirafilm.vn/dat-lich/', 'https://mirafilm.vn/dat-lich/'), ('https://www.mirafilm.vn/lay-so/?cn=CN1', 'https://mirafilm.vn/lay-so/?cn=CN1'),
                ('https://app.mirafilm.vn/', 'https://mirafilm.vn/')]:
    try:
        _mo.open(urllib.request.Request(u, headers=UA), timeout=20)
        loi.append('Chuyển hướng %s: không chuyển' % u)
    except urllib.error.HTTPError as e:
        if e.code not in (301, 308) or e.headers.get('Location') != dich:
            loi.append('Chuyển hướng %s: %s -> %s' % (u, e.code, e.headers.get('Location')))
        else:
            ok.append('%s %s' % (u.split('/')[2], e.code))
    except Exception as e:
        loi.append('Chuyển hướng %s: %s' % (u, e))

try:
    s, b, dt = lay(CHON_ANH + '?a=mo')
    json.loads(b)  # không có mã thư mục -> máy chủ vẫn trả JSON báo lỗi = còn sống
    ok.append('Chon anh %.1fs' % dt)
except Exception as e:
    loi.append('Máy chủ Chọn ảnh: %s' % e)

# Máy chủ Cloudflare (04/12): đặt lịch / bốc số / đăng ký ca chạy ở đây, Apps Script kéo bản sao về Sheets 10 phút/lần
try:
    s, b, dt = lay('https://api.mirafilm.vn/dl')
    d = json.loads(b)['d']
    if d.get('bat'):
        if d.get('phutQuet') is None or d['phutQuet'] > 5:
            loi.append('Cloudflare: quét cọc Lark (mỗi phút) đã ngừng %s phút' % d.get('phutQuet'))
        if d.get('phutKeo') is None or d['phutKeo'] > 40:
            loi.append('Cloudflare: Apps Script chưa kéo bản sao về Sheets %s phút (Chốt ca, hoá đơn cuối ca sẽ thiếu)' % d.get('phutKeo'))
    s2, b2, dt2 = lay('https://api.mirafilm.vn/', json.dumps({'fn': 'dlChiNhanh', 'args': []}).encode())
    if not json.loads(b2).get('ok'):
        loi.append('Cloudflare dlChiNhanh lỗi: %s' % b2[:200])
    ok.append('Cloudflare %.1fs (quét %s′, kéo %s′ trước)' % (dt2, d.get('phutQuet'), d.get('phutKeo')))
except Exception as e:
    loi.append('Máy chủ Cloudflare api.mirafilm.vn: %s' % e)

print('OK:', ' · '.join(ok))
if loi:
    tin = '🔴 Mirafilm – kiểm tra web lúc %s:\n- %s\n(Chi tiết: GitHub Actions "Kiểm tra web còn chạy")' % (
        time.strftime('%H:%M %d/%m', time.gmtime(time.time() + 7 * 3600)), '\n- '.join(loi))
    print(tin)
    hook = os.environ.get('LARK_WEBHOOK', '').strip()
    if hook:
        try:
            lay(hook, json.dumps({'msg_type': 'text', 'content': {'text': tin}}).encode())
        except Exception as e:
            print('Gửi Lark lỗi:', e)
    sys.exit(1)
