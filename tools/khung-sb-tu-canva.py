#!/usr/bin/env python3
"""Đọc mẫu Canva self-booth -> tự ra toạ độ ô ảnh, hình ô, ô xoay ngang, khung nhỏ, viền ngoài và ảnh nền cho trang chọn ảnh.

Không dò bằng mắt: số lấy thẳng từ bố cục Canva (công cụ read-design của Canva, open_transaction=true, rồi huỷ transaction).

  python3 tools/khung-sb-tu-canva.py --bo-cuc bo-cuc.json --anh xuat.png --id tet --ten "Tết" --ra /tmp/tet [--lop-tren lop.png] [--nen-trong nen.png]
  python3 tools/khung-sb-tu-canva.py --bo-cuc bo-cuc.json --so-voi bao      # so với khung đang dùng trong cau-hinh/khung-sb.json

nen.png = bản xuất đã xoá hết ảnh mẫu (cần khi ô ảnh sẽ tách nền: sau lưng khách là nền khung, không phải màu xám).
bo-cuc.json = kết quả read-design (có design_content). KHÔNG tự sửa cau-hinh/khung-sb.json: chỉ in/ghi bản đề xuất để người duyệt.
Mẫu Canva cần có: trang tỉ lệ 3:4; mỗi ô ảnh gắn nhãn dữ liệu (Autofill); mỗi khung nhỏ là 1 nhóm (Group);
đường cắt là các đường kẻ thẳng (line) – có đường cắt thì mép khung nhỏ khớp chính xác hơn.
"""
import argparse, json, math, os, re, sys

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 576.0, 768.0
HUT = 16.0        # mép khung nhỏ cách đường cắt trong khoảng này (đơn vị khung) thì hút về đường cắt
LUI = 0.7         # lùi vào trong đường cắt để khung nhỏ không dính nét kẻ


def goc_quay(e):
    return round(e.get('rotation') or 0) % 360


def hop(e):
    """Hộp bao [x0, y0, x1, y1] sau khi xoay."""
    x, y, w, h = e['left'], e['top'], e['width'], e['height']
    a = math.radians(e.get('rotation') or 0)
    ww, hh = abs(w * math.cos(a)) + abs(h * math.sin(a)), abs(w * math.sin(a)) + abs(h * math.cos(a))
    return [x + w / 2 - ww / 2, y + h / 2 - hh / 2, x + w / 2 + ww / 2, y + h / 2 + hh / 2]


def dien_tich(b):
    return max(0, b[2] - b[0]) * max(0, b[3] - b[1])


def giao(a, b):
    return [max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])]


def phan_trong(a, b):
    """Phần của a nằm trong b (0..1)."""
    return dien_tich(giao(a, b)) / max(1e-6, dien_tich(a))


def chi_net_thang(d):
    return not re.search(r'[CcSsQqTtAa]', d)


def cung(x, y, rx, ry, xoay, lon, chieu, x1, y1):
    """Nét cung (A) của SVG -> các điểm trên cung (công thức đổi đầu mút -> tâm của chuẩn SVG)."""
    rx, ry = abs(rx), abs(ry)
    if not rx or not ry or (x, y) == (x1, y1):
        return [(x1, y1)]
    f = math.radians(xoay); c, s = math.cos(f), math.sin(f)
    dx, dy = (x - x1) / 2, (y - y1) / 2
    px, py = c * dx + s * dy, c * dy - s * dx
    k = max(1.0, math.sqrt((px / rx) ** 2 + (py / ry) ** 2)); rx, ry = rx * k, ry * k
    m = (rx * py) ** 2 + (ry * px) ** 2
    q = math.sqrt(max(0.0, (rx * ry) ** 2 / m - 1)) * (-1 if bool(lon) == bool(chieu) else 1)
    qx, qy = q * rx * py / ry, -q * ry * px / rx
    cx, cy = c * qx - s * qy + (x + x1) / 2, s * qx + c * qy + (y + y1) / 2
    a0, a1 = math.atan2((py - qy) / ry, (px - qx) / rx), math.atan2((-py - qy) / ry, (-px - qx) / rx)
    d = (a1 - a0) % (2 * math.pi)
    if not chieu: d -= 2 * math.pi
    n = max(2, math.ceil(abs(d) / 0.12))
    g = [a0 + d * i / n for i in range(1, n + 1)]
    return [(cx + c * rx * math.cos(a) - s * ry * math.sin(a), cy + s * rx * math.cos(a) + c * ry * math.sin(a)) for a in g[:-1]] + [(x1, y1)]


def lam_phang(d):
    """Path SVG (M L H V C S A Z, tuyệt đối/tương đối) -> các vòng điểm, để tô ô hình đặc biệt."""
    so_can = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'A': 7, 'Z': 0}
    vong, x, y, dk = [], 0.0, 0.0, None
    for c, so in re.findall(r'([A-Za-z])([^A-Za-z]*)', d):
        SO = r'-?(?:\d+\.?\d*|\.\d+)'
        C, tuong_doi = c.upper(), c.islower()
        if C == 'A':   # 2 cờ của cung là 1 chữ số, có thể viết dính vào số sau (vd. "0 1032 64")
            n = [float(v) for bo in re.findall(rf'({SO})[\s,]*({SO})[\s,]*({SO})[\s,]*([01])[\s,]*([01])[\s,]*({SO})[\s,]*({SO})', so) for v in bo]
        else:
            n = [float(v) for v in re.findall(SO, so)]
        if C not in so_can:
            raise SystemExit(f'Hình ô dùng nét "{c}" chưa hỗ trợ')
        if C == 'Z':
            if vong: x, y = vong[-1][0]
            continue
        for i in range(0, len(n), so_can[C]):
            v = n[i:i + so_can[C]]
            if C == 'A':
                xc, yc = v[5] + (x if tuong_doi else 0), v[6] + (y if tuong_doi else 0)
                vong[-1] += cung(x, y, *v[:5], xc, yc); dk = None; x, y = xc, yc
                continue
            if tuong_doi:
                v = [a + ((y if C == 'V' else x) if so_can[C] == 1 else (x, y)[t % 2]) for t, a in enumerate(v)]
            if C == 'M' and i == 0:
                vong.append([(v[0], v[1])])
            elif C in 'ML': vong[-1].append((v[0], v[1]))
            elif C == 'H': vong[-1].append((v[0], y))
            elif C == 'V': vong[-1].append((x, v[0]))
            else:
                if C == 'S': v = [2 * x - dk[0], 2 * y - dk[1]] + v if dk else [x, y] + v
                for b in range(1, 13):
                    t = b / 12; u = 1 - t
                    vong[-1].append(tuple(u**3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t**3 * p3
                                          for p0, p1, p2, p3 in ((x, v[0], v[2], v[4]), (y, v[1], v[3], v[5]))))
                dk = (v[2], v[3])
            if C not in 'CS': dk = None
            x, y = vong[-1][-1]
    return vong


def da_giac(e, d):
    """Hình 1 nét thẳng không phải chữ nhật (vd. bát giác): (viewBox, path) đã giãn kiểu 9 mảnh của Canva; chữ nhật -> None."""
    v, n = e['viewBox'], e.get('nineSlice') or {}
    cac = lam_phang(d)
    g = [p for vong in cac for p in vong]
    if len(cac) == 1 and all(min(x - v['left'], v['left'] + v['width'] - x) < 0.01 and min(y - v['top'], v['top'] + v['height'] - y) < 0.01 for x, y in g) and len({(round(x), round(y)) for x, y in g}) == 4 and all(abs(a[0] - b[0]) < 0.01 or abs(a[1] - b[1]) < 0.01 for a, b in zip(g, g[1:] + g[:1])):
        return None
    if n:   # góc giữ nguyên cỡ, chỉ phần giữa giãn
        s, c = n['sliceBox'], n['resizeCenter']
        gian = lambda t, dau, dai, moi: t if t <= dau else t + moi - dai if t >= dau + dai else dau + (t - dau) * moi / dai
        cac = [[(gian(x, s['left'], s['width'], c['width']), gian(y, s['top'], s['height'], c['height'])) for x, y in vong] for vong in cac]
        v = dict(v, width=round(v['width'] + c['width'] - s['width'], 2), height=round(v['height'] + c['height'] - s['height'], 2))
    return v, ''.join('M' + 'L'.join(f'{x:.2f} {y:.2f}'.replace('.00', '') for x, y in vong) + 'Z' for vong in cac)


def hop_path(d):
    """Hộp bao của path chỉ gồm nét thẳng (M L H V Z), theo viewBox."""
    x = y = sx = sy = 0.0
    xs, ys = [], []
    for c, so in re.findall(r'([MmLlHhVvZz])([^MmLlHhVvZz]*)', d):
        n = [float(v) for v in re.findall(r'-?\d*\.?\d+(?:e-?\d+)?', so)]
        if c in 'Zz':
            x, y = sx, sy
        elif c in 'HhVv':
            for v in n:
                if c in 'Hh': x = v + (x if c == 'h' else 0)
                else: y = v + (y if c == 'v' else 0)
                xs.append(x); ys.append(y)
        else:
            for i in range(0, len(n) - 1, 2):
                x, y = n[i] + (x if c.islower() else 0), n[i + 1] + (y if c.islower() else 0)
                if i == 0 and c in 'Mm': sx, sy = x, y
                xs.append(x); ys.append(y)
    return [min(xs), min(ys), max(xs), max(ys)]


def hop_con(e, b):
    """Ô ảnh chỉ là 1 phần của hình (vd. dải film có 1 ô ảnh): đổi hộp b trong viewBox sang toạ độ trang, có xoay 0/90/180/270."""
    v = e['viewBox']
    kx, ky = e['width'] / v['width'], e['height'] / v['height']
    cx, cy = e['left'] + e['width'] / 2, e['top'] + e['height'] / 2
    a = math.radians(e.get('rotation') or 0)
    pts = []
    for px, py in ((b[0], b[1]), (b[2], b[3])):
        dx, dy = (px - v['left']) * kx - e['width'] / 2, (py - v['top']) * ky - e['height'] / 2
        pts.append((cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)))
    (x0, y0), (x1, y1) = pts
    return [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)]


def trai_phang(ds, cha=()):
    for e in ds:
        yield e, cha
        yield from trai_phang(e.get('children') or [], cha + (e,))


def doc(bo_cuc):
    trang = bo_cuc['design_content']['pages'][0]
    pw, ph = trang['dimensions']['width'], trang['dimensions']['height']
    canh_bao = []
    if abs(pw / ph - 0.75) > 0.002:
        raise SystemExit(f'Trang Canva {pw}x{ph} không phải tỉ lệ 3:4')
    k = W / pw
    tat_ca = list(trai_phang(trang['elements']))

    # 1. Ô ảnh = phần tử có nhãn Autofill
    o = []
    for thu_tu, (e, cha) in enumerate(tat_ca):
        for p in (e.get('paths') or [e]):
            nhan = (p.get('fill') or {}).get('dataFieldLabel')
            if not nhan:
                continue
            q, hinh, b = goc_quay(e), None, hop(e)
            d = p.get('d')
            if d and not chi_net_thang(d):
                hinh = (e['viewBox'], d)
            elif d and len(e['paths']) > 1:
                b = hop_con(e, hop_path(d))
            elif d:
                hinh = da_giac(e, d)
            if q not in (0, 270):
                canh_bao.append(f'Ô "{nhan}" xoay {q}°: trang chọn ảnh mới hỗ trợ đứng thẳng và xoay ngang (-90°)')
            o.append({'nhan': nhan, 'b': [v * k for v in b], 'xoay': q == 270, 'hinh': hinh, 'z': thu_tu, 'e': e, 'cha': cha})
    if not o:
        raise SystemExit('Không thấy ô nào gắn nhãn dữ liệu (Autofill) trong mẫu Canva')
    trung = {x['nhan'] for x in o if [y['nhan'] for y in o].count(x['nhan']) > 1}
    if trung:
        canh_bao.append('Nhãn trùng: ' + ', '.join(sorted(trung)))

    # 2. Đường cắt = đường kẻ thẳng dài hơn 60% trang
    ngang, doc_ = [], []
    for e, _ in tat_ca:
        if e['type'] != 'line':
            continue
        b = [v * k for v in hop(e)]
        if b[2] - b[0] > 0.6 * W and b[3] - b[1] < 4: ngang.append((b[1] + b[3]) / 2)
        if b[3] - b[1] > 0.6 * H and b[2] - b[0] < 4: doc_.append((b[0] + b[2]) / 2)
    ngang, doc_ = sorted(ngang), sorted(doc_)
    # thiếu đường viền trên/dưới (mẫu Báo) thì lấy theo đầu mút các đường kẻ dọc, thiếu trái/phải thì theo đường kẻ ngang
    kd = [[v * k for v in hop(e)] for e, _ in tat_ca if e['type'] == 'line']
    dai_d, dai_n = [b for b in kd if b[3] - b[1] > 0.9 * H], [b for b in kd if b[2] - b[0] > 0.9 * W]
    if dai_d and (not ngang or ngang[0] > 12): ngang.insert(0, sorted(b[1] for b in dai_d)[len(dai_d) // 2])
    if dai_d and ngang[-1] < H - 12: ngang.append(sorted(b[3] for b in dai_d)[len(dai_d) // 2])
    if dai_n and (not doc_ or doc_[0] > 12): doc_.insert(0, sorted(b[0] for b in dai_n)[len(dai_n) // 2])
    if dai_n and doc_[-1] < W - 12: doc_.append(sorted(b[2] for b in dai_n)[len(dai_n) // 2])
    co_vien = ngang and doc_ and ngang[0] < 12 and ngang[-1] > H - 12 and doc_[0] < 12 and doc_[-1] > W - 12
    vien = [doc_[0] + LUI, ngang[0] + LUI, doc_[-1] - LUI, ngang[-1] - LUI] if co_vien else [0.0, 0.0, W, H]
    if not co_vien:
        canh_bao.append('Không thấy đủ 4 đường viền ngoài: album giữ nguyên cả tấm')

    # 3. Khung nhỏ = nhóm / nền nhỏ nhất ôm trọn ô (bỏ phần tử gần bằng cả trang)
    ung = []
    for e, _ in tat_ca:
        if e['type'] in ('line', 'text'):
            continue
        b = giao([v * k for v in hop(e)], vien)
        if 0 < dien_tich(b) < 0.85 * W * H:
            ung.append((e, b))
    khung = []
    for x in o:
        chinh = [b for e, b in ung if e is x['e']]
        ngoai = [b for e, b in ung if e is not x['e'] and phan_trong(x['b'], b) > 0.97 and dien_tich(b) > 1.05 * dien_tich(x['b'])
                 and not any(y['e'] is e for y in o if y is not x and not (len(y['e'].get('paths') or []) > 1))]
        # lấy nhóm ngoài cùng (nền trong nhóm nhỏ hơn nhóm), nhóm nào cũng không có thì chính ô là khung nhỏ
        b = max(ngoai, key=dien_tich) if ngoai else (chinh or [x['b']])[0]
        for m in khung:
            if min(phan_trong(b, m['b']), 1) > 0.9 or phan_trong(m['b'], b) > 0.9:
                m['o'].append(x)
                m['b'] = [min(m['b'][0], b[0]), min(m['b'][1], b[1]), max(m['b'][2], b[2]), max(m['b'][3], b[3])]
                break
        else:
            khung.append({'b': list(b), 'o': [x]})

    def hut(v, duong, dau):
        gan = min(duong, key=lambda d: abs(d - v), default=None)
        return gan + dau * LUI if gan is not None and abs(gan - v) <= HUT else v
    # 2 nhóm chờm lên nhau (hoạ tiết lòi ra ngoài nhóm): có đường cắt nằm giữa 2 cụm ô thì chia theo đường cắt đó
    for i, a in enumerate(khung):
        for c in khung[i + 1:]:
            g = giao(a['b'], c['b'])
            if dien_tich(g) < 0.02 * min(dien_tich(a['b']), dien_tich(c['b'])):
                continue
            for t, duong in ((0, doc_), (1, ngang)):
                x, y = (a, c) if min(q['b'][t] for q in a['o']) < min(q['b'][t] for q in c['o']) else (c, a)
                het, dau = max(q['b'][t + 2] for q in x['o']), min(q['b'][t] for q in y['o'])
                cat = [d for d in duong if het <= d <= dau]
                if cat:
                    d = min(cat, key=lambda d: abs(d - (g[t] + g[t + 2]) / 2))
                    x['b'][t + 2], y['b'][t] = min(x['b'][t + 2], d), max(y['b'][t], d)
                    break
    for m in khung:
        b = m['b']
        m['b'] = [hut(b[0], doc_, 1), hut(b[1], ngang, 1), hut(b[2], doc_, -1), hut(b[3], ngang, -1)]
        m['tu_do'] = [t for t in range(4) if min((abs(d - b[t]) for d in (doc_, ngang)[t % 2]), default=99) > HUT]   # mép không có đường cắt: tỉa theo ảnh xuất
        for x in m['o']:
            if phan_trong(x['b'], m['b']) < 0.98:
                canh_bao.append(f'Ô "{x["nhan"]}" lòi khỏi khung nhỏ: xem lại nhóm hoặc đường cắt')
    for i, a in enumerate(khung):
        for c in khung[i + 1:]:
            if dien_tich(giao(a['b'], c['b'])) > 0.02 * min(dien_tich(a['b']), dien_tich(c['b'])):
                canh_bao.append(f'2 khung nhỏ đè nhau ({a["o"][0]["nhan"]} và {c["o"][0]["nhan"]}): xem lại nhóm')

    # 4. Thứ tự: khung nhỏ trên xuống, trái qua; trong khung nhỏ cũng vậy
    doc_thu_tu = lambda b: (round(b[1] / 24), b[0])
    khung.sort(key=lambda m: doc_thu_tu(m['b']))
    for m in khung:
        m['o'].sort(key=lambda x: doc_thu_tu(x['b']))

    # 5. Lớp in đè lên ảnh khách (chữ, hoạ tiết): phần tử nằm trên ô theo thứ tự lớp và chạm ô
    de = []
    for z, (e, cha) in enumerate(tat_ca):
        if e['type'] in ('group', 'line') or any(x['e'] is e for x in o):
            continue
        b = [v * k for v in hop(e)]
        cham = [x['nhan'] for x in o if z > x['z'] and phan_trong(b, x['b']) > 0.03]
        if cham:
            chu = ''.join(t['characters'] for t in e.get('textRegions') or [])
            de.append({'id': e.get('locator_id'), 'loai': e['type'], 'chu': chu[:30], 'o': cham})
    return {'o': o, 'khung': khung, 'vien': vien, 'de': de, 'canh_bao': canh_bao}


def lam_muc(kq, id_, ten, mau, svg_cu):
    svg, o, ten_o = {}, [], []
    for x in (x for m in kq['khung'] for x in m['o']):
        b, ma = x['b'], 'r'
        if x['hinh']:
            v, d = x['hinh']
            chuan = lambda s: re.sub(r'[\s,]+', ' ', s).strip()
            ma = next((c for c, (_, dd) in {**svg_cu, **svg}.items() if chuan(dd) == chuan(d)), None)
            if not ma:
                ma = f'{id_}{len(svg) + 1}'
                svg[ma] = [f"{v['left']:g} {v['top']:g} {v['width']:g} {v['height']:g}", d]
        r = [round(b[0], 2), round(b[1], 2), round(b[2] - b[0], 2), round(b[3] - b[1], 2), ma]
        o.append(r + [1] if x['xoay'] else r)
        ten_o.append(x['nhan'])
    manh = []
    for i, m in enumerate(kq['khung']):
        b = m['b']
        r = [round(b[0], 1), round(b[1], 1), round(b[2] - b[0], 1), round(b[3] - b[1], 1), f'Khung nhỏ {i + 1}', f'Mini frame {i + 1}']
        manh.append(r + [90] if all(x['xoay'] for x in m['o']) else r)
    v = kq['vien']
    muc = {'ten': ten, 'bg': f'khung_{id_}.jpg', 'o': o, 'manh': manh,
           'vien': [round(v[0], 1), round(v[1], 1), round(v[2] - v[0], 1), round(v[3] - v[1], 1)], 'canva_mau': mau, 'canva_o': ten_o}
    return muc, svg


def so_voi(muc, cu):
    """In độ lệch so với khung đang dùng; trả về độ lệch lớn nhất (đơn vị khung 576x768)."""
    moi = dict(zip(muc['canva_o'], muc['o']))
    lon = 0
    for ten, c in zip(cu['canva_o'], cu['o']):
        m = moi.get(ten)
        if not m:
            print(f'  ô {ten}: KHÔNG THẤY'); lon = 999; continue
        l = max(abs(a - b) for a, b in zip(m[:4], c[:4])); lon = max(lon, l)
        print(f'  ô {ten}: lệch {l:.2f}' + ('' if m[4] == c[4] or c[4] != 'r' and m[4] != 'r' else ' | KHÁC HÌNH') + ('' if len(m) == len(c) else ' | KHÁC CHIỀU XOAY'))
    print(f'  số ô {len(muc["o"])}/{len(cu["o"])}, số khung nhỏ {len(muc["manh"])}/{len(cu["manh"])}')
    for c in cu['manh']:
        m = min(muc['manh'], key=lambda m: max(abs(a - b) for a, b in zip(m[:4], c[:4])))
        l = max(abs(a - b) for a, b in zip(m[:4], c[:4])); lon = max(lon, l)
        print(f'  khung nhỏ {c[4]}: lệch {l:.2f} {m[:4]} {c[:4]}' + ('' if len(m) == len(c) else ' | KHÁC CHIỀU XOAY'))
    print(f'  viền ngoài {muc["vien"]} / {cu["vien"]}')
    return lon


def tia_mep(muc, khung, anh, nen):
    """Mép khung nhỏ không có đường cắt mà còn dải trơn đúng màu nền trang (nhóm rộng hơn hình) -> tỉa vào, tối đa 12 đơn vị mỗi mép."""
    from PIL import Image, ImageChops
    im = Image.open(anh).convert('RGB')
    im = im.resize((int(W * 2), int(H * 2)), Image.LANCZOS)
    khac = ImageChops.difference(im, Image.new('RGB', im.size, nen)).convert('L').point(lambda v: 255 if v > 24 else 0)
    for r, m in zip(muc['manh'], khung):
        h = [round(v * 2) for v in (r[0], r[1], r[0] + r[2], r[1] + r[3])]
        for t, buoc in ((0, 1), (1, 1), (2, -1), (3, -1)):
            if t not in m['tu_do']:
                continue
            for n in range(25):
                g = list(h)
                if buoc > 0: g[(t + 2) % 4] = h[t] + 1
                else: g[t - 2] = h[t] - 1
                co = khac.crop(g).histogram()[255] / max(1, dien_tich(g))
                if co > 0.03: break
                h[t] += buoc
            else:
                h[t] -= 25 * buoc
        if m['tu_do']:
            r[0:4] = [h[0] / 2, h[1] / 2, (h[2] - h[0]) / 2, (h[3] - h[1]) / 2]


def lam_anh(muc, svg, anh, lop_tren, ra, id_, trong=None):
    """Ảnh nền web (che ảnh mẫu trong ô), ảnh nhỏ chọn khung, tấm kiểm tra có đánh số ô + viền khung nhỏ."""
    from PIL import Image, ImageDraw, ImageFont
    im = Image.open(anh).convert('RGB')
    s = im.width / W
    nen = im.copy()
    ve = ImageDraw.Draw(nen)
    if trong: nen.paste(Image.open(trong).convert('RGB').resize(im.size, Image.LANCZOS))   # bản xuất đã bỏ hết ảnh mẫu: không phải che ô
    for r in ([] if trong else muc['o']):
        h = [r[0] * s, r[1] * s, (r[0] + r[2]) * s, (r[1] + r[3]) * s]
        if r[4] == 'r':
            ve.rectangle(h, fill='#d9d6d0')
        else:   # ô hình đặc biệt (tim, lá bài…): tô đúng theo path
            hop_v, d = svg.get(r[4]) or json.load(open(os.path.join(GOC, 'cau-hinh', 'khung-sb.json'), encoding='utf-8'))['svg'][r[4]]
            vx, vy, vw, vh = (float(v) for v in hop_v.split())
            for vong in lam_phang(d):
                tl = [((x - vx) / vw, (y - vy) / vh) for x, y in vong]
                if len(r) > 5: tl = [(y, 1 - x) for x, y in tl]   # ô xoay ngang (-90°): path theo chiều ảnh, xoay theo trang
                ve.polygon([(x * (h[2] - h[0]) + h[0], y * (h[3] - h[1]) + h[1]) for x, y in tl], fill='#d9d6d0')
    os.makedirs(ra, exist_ok=True)
    if lop_tren:
        lt = Image.open(lop_tren).convert('RGBA').resize(im.size, Image.LANCZOS)
        nen.paste(lt, (0, 0), lt)
        lt.resize((1152, 1536), Image.LANCZOS).quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(ra, f'khung_{id_}_tren.png'), optimize=True)
    nen.resize((1152, 1536), Image.LANCZOS).save(os.path.join(ra, muc['bg']), quality=82, optimize=True)
    nen.resize((288, 384), Image.LANCZOS).save(os.path.join(ra, f'khung_{id_}_nho.jpg'), quality=80, optimize=True)
    kt = im.resize((1152, 1536), Image.LANCZOS); ve = ImageDraw.Draw(kt)
    try: chu = ImageFont.truetype('DejaVuSans-Bold.ttf', 34)
    except OSError: chu = ImageFont.load_default(34)
    for i, r in enumerate(muc['o']):
        h = [v * 2 for v in (r[0], r[1], r[0] + r[2], r[1] + r[3])]
        ve.rectangle(h, outline='#e5231b', width=4)
        cx, cy = (h[0] + h[2]) / 2, (h[1] + h[3]) / 2
        ve.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill='#e5231b'); ve.text((cx, cy), str(i + 1), fill='white', font=chu, anchor='mm')
    for r in muc['manh']:
        ve.rectangle([v * 2 for v in (r[0], r[1], r[0] + r[2], r[1] + r[3])], outline='#0a84ff', width=6)
    kt.save(os.path.join(ra, 'kiem-tra.jpg'), quality=88)
    for i, r in enumerate(muc['manh']):
        c = im.crop([round(v * s) for v in (r[0], r[1], r[0] + r[2], r[1] + r[3])])
        (c.rotate(-90, expand=True) if len(r) > 6 else c).save(os.path.join(ra, f'khung-nho-{i + 1}.jpg'), quality=90)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--bo-cuc', required=True); p.add_argument('--anh'); p.add_argument('--lop-tren'); p.add_argument('--nen-trong')
    p.add_argument('--id', default='moi'); p.add_argument('--ten', default=''); p.add_argument('--ten-en', default=''); p.add_argument('--ra'); p.add_argument('--so-voi')
    a = p.parse_args()
    if not re.fullmatch(r'[a-z0-9_]{2,20}', a.id):
        sys.exit('--id chỉ gồm chữ thường không dấu, số, gạch dưới')
    bo_cuc = json.load(open(a.bo_cuc, encoding='utf-8'))
    cau_hinh = json.load(open(os.path.join(GOC, 'cau-hinh', 'khung-sb.json'), encoding='utf-8'))
    kq = doc(bo_cuc)
    muc, svg = lam_muc(kq, a.id, a.ten or a.id, bo_cuc['design_metadata']['id'], cau_hinh['svg'])
    muc['ten_en'] = a.ten_en or muc['ten']
    if a.lop_tren: muc['tren'] = f'khung_{a.id}_tren.png'
    nen = ((bo_cuc['design_content']['pages'][0].get('background') or {}).get('color') or {}).get('color')
    if a.anh and nen: tia_mep(muc, kq['khung'], a.anh, nen)
    for c in kq['canh_bao']: print('! ' + c)
    print(f'{len(muc["o"])} ô ảnh, {len(muc["manh"])} khung nhỏ; lớp in đè lên ảnh: ' + (', '.join(f'{d["loai"]} "{d["chu"]}" ({"/".join(d["o"])})' for d in kq['de']) or 'không'))
    if a.so_voi:
        print(f'  lệch lớn nhất {so_voi(muc, cau_hinh["khung"][a.so_voi]):.2f} trên khung 576x768')
    if a.ra:
        os.makedirs(a.ra, exist_ok=True)
        json.dump({'khung': {a.id: muc}, 'svg': svg, 'lop_de': kq['de']}, open(os.path.join(a.ra, 'de-xuat.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        if a.anh: lam_anh(muc, svg, a.anh, a.lop_tren, a.ra, a.id, a.nen_trong)


if __name__ == '__main__':
    main()
