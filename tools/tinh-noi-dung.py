#!/usr/bin/env python3
"""Ghi NỘI DUNG CÔNG KHAI (giá, phòng, địa chỉ, giờ) vào HTML gốc cho máy tìm kiếm và trợ lý AI đọc – 23/12/2026.

Vì sao: trang chủ và trang phòng do JavaScript vẽ, nhiều bot AI chỉ đọc HTML gốc nên không thấy gì.
Sinh ra (không sửa tay, sửa cau-hinh/mirafilm.json rồi chạy lại; Action "Tự động" cũng tự chạy):
  - index.html                      khối <!--may:...--> (khách có JavaScript không thấy, trang vẫn vẽ như cũ)
  - phong/<tên-phòng>/index.html    bản có địa chỉ riêng của phong/index.html
  - chi-nhanh/quan-<số>/index.html  trang riêng từng chi nhánh (không có JavaScript)
  - sitemap.xml
Chạy: python3 tools/tinh-noi-dung.py        (--kiem: chỉ so, lệch thì thoát 1)

BẢO MẬT: mirafilm.json có cả mục nội bộ. File này chỉ lấy các ô liệt kê trong loc() – thêm ô mới phải thêm ở đó.
Không đưa vào: hotline, email, tên người đại diện, mã CN nội bộ (ngoài link đặt lịch sẵn có), phần mềm, ngày mở máy.
"""
import html, json, os, re, shutil, sys, unicodedata

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = 'https://mirafilm.vn'
DAU = '<!-- TỰ SINH bởi tools/tinh-noi-dung.py – đừng sửa tay -->'
THU = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']
DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
E = lambda s: html.escape(str(s), quote=True)
tien = lambda n: '{:,}đ'.format(int(n)).replace(',', '.')
gio = lambda m: '%d:%02d' % (m // 60, m % 60)


def doc(ten):
    return json.load(open(os.path.join(GOC, 'cau-hinh', ten), encoding='utf-8'))


def slug(s):
    s = unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D'))
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in s if not unicodedata.combining(c)).lower()).strip('-')


def link(u, dau):
    if not any(str(u).startswith(d) for d in dau):
        raise SystemExit('Link lạ trong cấu hình, không ghi ra trang: %s' % u)
    return str(u)


def loc():
    """Danh sách ô được phép ra HTML công khai."""
    c, a = doc('mirafilm.json'), doc('anh-mau.json')['phong']
    t = c['thuong_hieu']
    phut = '/'.join(str(int(g['phut'])) for g in c['gia']['sb_goi'])
    d = {'ten': t['ten'], 'mo_ta': t['mo_ta']['vi'], 'tieu_de': t['tieu_de']['vi'], 'cong_ty': c['doanh_nghiep']['ten'],
         'mxh': [link(t['mang_xa_hoi'][k], ['https://www.%s.com/' % k]) for k in ('instagram', 'tiktok')],
         'gia': c['gia'], 'gio': c['gio_mo_cua'], 'coc': c['dat_lich']['coc'], 'truoc': c['dat_lich']['dat_truoc_toi_thieu_phut'],
         'combo': c['mo_ta_loai_phong']['combo']['vi'], 'cn': []}
    for b in c['chi_nhanh']:
        cn = {'so': int(b['so_quan']), 'dia_chi': b['dia_chi']['vi'], 'phuong': b['phuong']['vi'], 'cn': b['ma_noi_bo'],
              'ban_do': link(b['ban_do'], ['https://maps.app.goo.gl/', 'https://www.google.com/maps/']), 'url': '/chi-nhanh/quan-%d/' % int(b['so_quan']), 'phong': [],
              'duong_di': b.get('duong_di', {}).get('vi', ''), 'gui_xe': [(g['ten']['vi'], g.get('ghi', {}).get('vi', ''), link(g.get('ban_do', ''), ['https://www.google.com/maps/', 'https://maps.app.goo.gl/']) if g.get('ban_do') else '') for g in b.get('gui_xe', [])]}
        for p in b['phong']:
            k = p['loai']
            cn['phong'].append({'ten': p['ten'], 'loai': k, 'url': '/phong/%s/' % slug(p['ten']),
                                'ten_loai': re.sub(r' \((.*)\)$', r' | \1', c['loai_phong'][k]['vi']),
                                'mo_ta': c['mo_ta_loai_phong'][k]['vi'].replace('{phut}', phut),
                                'anh': [i for i in a.get(p['ten'], []) if re.fullmatch(r'[\w-]+', i)]})
        d['cn'].append(cn)
    return d


def bang_gia(d, k):
    g = d['gia']
    if k == 'sb':
        return [('%d phút, %d combo ảnh' % (x['phut'], x['combo']), x['gia']) for x in g['sb_goi']]
    return [('2 tấm nhỏ %s' % g['kich_thuoc']['nho'], g[k]['nho']), ('2 tấm lớn %s' % g['kich_thuoc']['lon'], g[k]['lon'])]


def cau_gio(d):
    r = []
    for x in d['gio']:
        t = x['thu']
        ten = '%s đến %s' % (THU[t[0]], THU[t[-1]]) if len(t) > 2 else ', '.join(THU[i] for i in t)
        r.append((ten, '%s – %s' % (gio(x['mo']), gio(x['dong']))))
    return r


def ld(o):
    # "<" thành \u003c để chữ trong cấu hình không thể đóng thẻ script
    s = json.dumps({'@context': 'https://schema.org', '@graph': o}, ensure_ascii=False, separators=(',', ':'))
    return '<script type="application/ld+json">' + s.replace('&', '\\u0026').replace('<', '\\u003c').replace('>', '\\u003e') + '</script>'


def ld_cn(d, b):
    gia = [n for p in b['phong'] for _, n in bang_gia(d, p['loai'])]
    anh = [i for p in b['phong'] for i in p['anh'][:1]]
    return {'@type': 'LocalBusiness', '@id': WEB + b['url'] + '#tiem', 'name': '%s Quận %d' % (d['ten'], b['so']), 'url': WEB + b['url'],
            'parentOrganization': {'@id': WEB + '/#cong-ty'}, 'image': [WEB + '/anh/%s.jpg' % i for i in anh], 'hasMap': b['ban_do'],
            'priceRange': '%s – %s' % (tien(min(gia)), tien(max(gia))), 'currenciesAccepted': 'VND',
            'address': {'@type': 'PostalAddress', 'streetAddress': b['dia_chi'] + ', ' + b['phuong'].split(',')[0], 'addressLocality': 'TP Hồ Chí Minh', 'addressCountry': 'VN'},
            'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification', 'dayOfWeek': [DAY[i] for i in x['thu']], 'opens': '%02d:%02d' % divmod(x['mo'], 60), 'closes': '%02d:%02d' % divmod(x['dong'], 60)} for x in d['gio']]}


def ld_cong_ty(d):
    return {'@type': 'Organization', '@id': WEB + '/#cong-ty', 'name': d['ten'], 'legalName': d['cong_ty'], 'url': WEB + '/', 'logo': WEB + '/apple-touch-icon.png', 'description': d['mo_ta'], 'sameAs': d['mxh']}


def ld_phong(d, b, p):
    return {'@type': 'Service', '@id': WEB + p['url'] + '#phong', 'name': p['ten'], 'serviceType': p['ten_loai'].replace(' | ', ' '), 'description': p['mo_ta'].replace(' | ', ', '),
            'url': WEB + p['url'], 'image': [WEB + '/anh/%s.jpg' % i for i in p['anh'][:3]], 'provider': {'@id': WEB + b['url'] + '#tiem'},
            'offers': [{'@type': 'Offer', 'name': t, 'price': n, 'priceCurrency': 'VND'} for t, n in bang_gia(d, p['loai'])]}


def ul(ds):
    return '<ul>' + ''.join('<li>%s</li>' % x for x in ds) + '</ul>'


def tinh(noi):
    """Khối trong #app: có JavaScript thì ẩn (giữ chỗ 1 màn hình như trước) tới khi trang vẽ xong và thay nó."""
    return '<!--may:nd--><div class="tinh">' + noi + '</div><!--/may:nd-->'


DAU_TRANG = ('<!--may:dau--><script>document.documentElement.classList.add("js")</script>'
             '<style>.tinh{padding:20px 16px}.tinh a{color:#D4A95E}.js .tinh{height:100vh;box-sizing:border-box;overflow:hidden;visibility:hidden}</style>%s<!--/may:dau-->')


def bo(s):
    return re.sub(r'<!--may:(\w+)-->.*?<!--/may:\1-->\n?', '', s, flags=re.S)


def thay(s, cu, moi):
    if s.count(cu) != 1:
        raise SystemExit('Không thấy đúng 1 chỗ để gắn: ' + cu[:80])
    return s.replace(cu, moi)


def gan(s, dau, noi):
    s = thay(s, '<!--tinh:css-->', DAU_TRANG % dau + '\n<!--tinh:css-->')   # trước khối của tinh-phap-ly.py (khối đó luôn gắn sát </head>)
    return thay(s, '<div class="wrap" id="app"></div>', '<div class="wrap" id="app">' + tinh(noi) + '</div>')


def trang_chu(d, goc):
    n = '<h1>%s</h1><p>%s</p><p>%s</p>' % (E(d['ten']), E(d['tieu_de']), E(d['mo_ta']))
    n += '<h2>Phòng chụp</h2>'
    for b in d['cn']:
        n += '<h3><a href="%s">Quận %d, TP HCM</a></h3><p>%s</p>' % (b['url'], b['so'], E(b['dia_chi']))
        n += ul('<a href="%s">%s</a>: %s. %s. Từ %s' % (p['url'], E(p['ten']), E(p['ten_loai']), E(p['mo_ta'].replace(' | ', ', ')), tien(min(x for _, x in bang_gia(d, p['loai'])))) for p in b['phong'])
    n += '<h2>Giá chụp</h2>' + khoi_gia(d, ('pb', 'oh', 'sb'))
    n += '<h2>Địa chỉ</h2>' + ul('%s, %s. <a href="%s">Chỉ đường</a>' % (E(b['dia_chi']), E(b['phuong']), E(b['ban_do'])) for b in d['cn'])
    n += '<h2>Giờ mở cửa</h2>' + ul('%s: %s' % x for x in cau_gio(d)) + '<p><a href="/dat-lich/">Đặt lịch</a></p>'
    return gan(goc, ld([ld_cong_ty(d)] + [ld_cn(d, b) for b in d['cn']]), n)


TEN_LOAI = {'pb': 'Photobooth', 'oh': 'Photobooth (Overhead)', 'sb': 'Self-booth'}


def khoi_gia(d, loai):
    n = ''
    for k in loai:
        n += '<h3>%s</h3>' % TEN_LOAI[k] + ul('%s: %s' % (E(t), tien(x)) for t, x in bang_gia(d, k))
        if k == 'sb':
            n += '<p>%s In thêm mỗi combo: %s.</p>' % (E(d['combo']), tien(d['gia']['in_them_sb_moi_combo']))
    if set(loai) & {'pb', 'oh'}:
        i = d['gia']['in_them_pb']
        n += '<p>In thêm (Photobooth): 2 tấm nhỏ %s, 1 tấm lớn %s.</p>' % (tien(i['nho_2_tam']), tien(i['lon_1_tam']))
    return n


def the(ten, noi):
    return '<meta name="%s" content="%s">' % (ten, E(noi)) if ten == 'description' else '<meta property="%s" content="%s">' % (ten, E(noi))


def dau_de(s, tieu, mo, url, anh):
    """Đổi tiêu đề, mô tả, địa chỉ chuẩn, ảnh chia sẻ."""
    s = re.sub(r'<title>.*?</title>', lambda m: '<title>%s</title>' % E(tieu), s, count=1)
    s = re.sub(r'<meta name="description"[^>]*>', lambda m: the('description', mo) + '<link rel="canonical" href="%s">' % (WEB + url), s, count=1)
    for k, v in (('og:title', tieu), ('og:description', mo), ('og:url', WEB + url), ('og:image', WEB + anh)):
        s = re.sub(r'<meta property="%s"[^>]*>' % k, lambda m: the(k, v), s, count=1)
    return re.sub(r'<meta name="twitter:image"[^>]*>', lambda m: '<meta name="twitter:image" content="%s">' % (WEB + anh), s, count=1)


def trang_phong(d, b, p, goc):
    gia = ', '.join('%s %s' % (t, tien(n)) for t, n in bang_gia(d, p['loai']))
    mo = '%s tại %s, Quận %d, TP HCM. %s. Giá: %s.' % (p['ten_loai'].replace(' | ', ' '), b['dia_chi'], b['so'], p['mo_ta'].replace(' | ', ', '), gia)
    s = dau_de(goc, '%s – %s Quận %d, TP HCM' % (p['ten'], d['ten'], b['so']), mo, p['url'], '/anh/%s.jpg' % p['anh'][0] if p['anh'] else '/og2.jpg')
    n = '<h1>%s</h1><p>%s. %s.</p>' % (E(p['ten']), E(p['ten_loai']), E(p['mo_ta'].replace(' | ', ', ')))
    n += '<p>%s, %s. <a href="%s">Chỉ đường</a></p>' % (E(b['dia_chi']), E(b['phuong']), E(b['ban_do']))
    if p['anh']: n += '<p><img src="/anh/%s_s.webp" alt="Ảnh mẫu phòng %s" loading="lazy"></p>' % (p['anh'][0], E(p['ten']))
    n += '<h2>Giá chụp</h2>' + khoi_gia(d, (p['loai'],)) + '<h2>Giờ mở cửa</h2>' + ul('%s: %s' % x for x in cau_gio(d))
    n += '<p><a href="/dat-lich/">Đặt lịch</a> | <a href="%s">%s Quận %d, TP HCM</a></p>' % (b['url'], E(d['ten']), b['so'])
    ten = json.dumps({'cn': b['cn'], 'r': p['ten']}, ensure_ascii=False).replace('<', '\\u003c')
    s = gan(s, '<script>window.MF_PHONG=%s</script>' % ten + ld([ld_cn(d, b), ld_phong(d, b, p)]), n)
    return s.replace('<!doctype html>', '<!doctype html>\n' + DAU, 1)


def trang_cn(d, b, goc):
    """Trang chi nhánh: dùng lại CSS + chân trang của phong/index.html, bỏ hết JavaScript."""
    loai = [k for k in ('pb', 'oh', 'sb') if any(p['loai'] == k for p in b['phong'])]
    ten = '%s Quận %d, TP HCM' % (d['ten'], b['so'])
    css = re.findall(r'<link rel="stylesheet" href="/chung/(?:mf|cine)\.css[^"]*">', goc)
    ct = re.search(r'<!--tinh:css-->(.*?)<!--/tinh:css-->', goc, re.S).group(1) + '\0' + re.search(r'<!--tinh:chan-trang-->(.*?)<!--/tinh:chan-trang-->', goc, re.S).group(1)
    ct_css, ct_ft = ct.split('\0')
    anh = next((p['anh'][0] for p in b['phong'] if p['anh']), None)
    mo = '%s tại %s, %s. %d phòng chụp: %s. Giá từ %s.' % (d['ten'], b['dia_chi'], b['phuong'], len(b['phong']), ', '.join(p['ten'] for p in b['phong']), tien(min(n for k in loai for _, n in bang_gia(d, k))))
    dau = ('<!doctype html>\n' + DAU + '\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#140202">\n'
           '<title></title><meta name="description" content="">\n<meta property="og:type" content="website"><meta property="og:site_name" content="%s"><meta property="og:title" content=""><meta property="og:description" content=""><meta property="og:url" content=""><meta property="og:image" content="">\n'
           '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="">\n' % E(d['ten']))
    dau = dau_de(dau, ten, mo, b['url'], '/anh/%s.jpg' % anh if anh else '/og2.jpg')
    kieu = ('<style>.wrap{max-width:600px;margin:0 auto;padding:0 16px 40px;box-sizing:border-box}.ve{display:inline-flex;align-items:center;min-height:44px;color:#D4A95E;text-decoration:none}'
            'h1{margin:12px 0 8px;font-size:30px;line-height:38px}h2{margin:36px 0 12px}h3{margin:20px 0 4px;font:600 15px/22px var(--mono);color:#D4A95E}.wrap p{margin:0 0 6px}.wrap ul{list-style:none;margin:0;padding:0}'
            '.gia li{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--line)}.gia b{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}.gia+p{margin-top:8px;color:var(--muted);font-size:13px;line-height:20px}'
            '.ph{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ph a{color:inherit;text-decoration:none}.ph img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:50% 25%;border-radius:12px;border:1px solid rgba(212,169,94,.5)}'
            '.ph b{display:block;margin-top:8px;font:600 17px/23px var(--serif)}.ph span{display:block;font-size:12px;line-height:18px;color:var(--muted)}.nut{display:flex;gap:12px;margin-top:20px}.nut .pill{flex:1;padding:0 12px}</style>')
    lis = lambda ds: '<ul class="gia">' + ''.join('<li><span>%s</span><b>%s</b></li>' % (E(x), E(y)) for x, y in ds) + '</ul>'
    n = '<a class="ve" href="/">← Trang chủ</a><main><h1>%s</h1><p>%s</p><p>%s</p>' % (E(ten), E(b['dia_chi']), E(b['phuong']))
    n += '<div class="nut"><a class="pill line" target="_blank" rel="noopener" href="%s">Chỉ đường</a><a class="pill gold" href="/dat-lich/?cn=%s">Đặt lịch</a></div>' % (E(b['ban_do']), E(b['cn']))
    if b['duong_di']: n += '<h2>Đường đi</h2><p>%s</p>' % E(b['duong_di'])
    if b['gui_xe']: n += '<h3>Chỗ gửi xe</h3>' + ''.join('<p><b>%s</b><br>%s%s</p>' % (E(t), E(g), '<br><a class="ve" target="_blank" rel="noopener" href="%s">Mở bản đồ chỗ gửi xe</a>' % E(l) if l else '') for t, g, l in b['gui_xe'])
    n += '<h2>Phòng chụp</h2><div class="ph">' + ''.join('<a href="%s">%s<b>%s</b><span>%s</span><span>Từ %s</span></a>' % (
        p['url'], '<img src="/anh/%s_m.webp" alt="Ảnh mẫu phòng %s" loading="lazy">' % (p['anh'][0], E(p['ten'])) if p['anh'] else '', E(p['ten']), E(p['ten_loai']), tien(min(x for _, x in bang_gia(d, p['loai'])))) for p in b['phong']) + '</div>'
    n += '<h2>Giá chụp</h2>'
    for k in loai:
        n += '<h3>%s</h3>' % TEN_LOAI[k] + lis([(t, tien(x)) for t, x in bang_gia(d, k)])
        if k == 'sb': n += '<p>%s</p>' % E(d['combo'])
    n += '<h2>Giờ mở cửa</h2>' + lis(cau_gio(d))
    n += '<h2>Đặt lịch</h2><p>Đặt online trước ít nhất %d giờ. Tiền cọc được trừ vào giá chụp.</p>' % (d['truoc'] // 60) + lis([(TEN_LOAI[k], 'cọc ' + tien(d['coc'][k])) for k in loai])
    n += '<p>Xem <a style="color:#D4A95E" href="/chinh-sach/#thanh-toan">chính sách thanh toán, hoàn tiền</a>.</p></main>'
    return dau + '\n'.join(css) + '\n' + kieu + '\n' + ct_css + '\n' + ld([ld_cong_ty(d), ld_cn(d, b)]) + '\n</head>\n<body class="cine velvet">\n<div class="wrap">' + n + '</div>\n' + ct_ft + '\n</body>\n</html>\n'


def tao():
    d = loc()
    dl = lambda f: bo(open(os.path.join(GOC, f), encoding='utf-8').read())
    phong, r = dl('phong/index.html'), {}
    r['index.html'] = trang_chu(d, dl('index.html'))
    for b in d['cn']:
        r[b['url'].strip('/') + '/index.html'] = trang_cn(d, b, phong)
        for p in b['phong']:
            f = p['url'].strip('/') + '/index.html'
            if f in r: raise SystemExit('Trùng địa chỉ trang phòng: ' + f)
            r[f] = trang_phong(d, b, p, phong)
    ds = ['/'] + ['/dat-lich/'] + [b['url'] for b in d['cn']] + [p['url'] for b in d['cn'] for p in b['phong']] + ['/chinh-sach/']
    r['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('<url><loc>%s</loc></url>\n' % E(WEB + u) for u in ds) + '</urlset>\n'
    return r


def main():
    kiem, r, lech = '--kiem' in sys.argv, tao(), []
    for f, s in r.items():
        p = os.path.join(GOC, f)
        if os.path.isfile(p) and open(p, encoding='utf-8').read() == s: continue
        lech.append(f)
        if not kiem:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, 'w', encoding='utf-8').write(s)
    for cha in ('phong', 'chi-nhanh'):   # phòng/chi nhánh đã bỏ khỏi cấu hình → gỡ trang tự sinh cũ
        g = os.path.join(GOC, cha)
        for t in sorted(os.listdir(g)) if os.path.isdir(g) else []:
            f = '%s/%s/index.html' % (cha, t)
            if f not in r and os.path.isfile(os.path.join(GOC, f)) and DAU in open(os.path.join(GOC, f), encoding='utf-8').read():
                lech.append(f + ' (thừa)')
                if not kiem: shutil.rmtree(os.path.join(g, t))
    print(('LỆCH: ' if kiem else 'Đã ghi: ') + ', '.join(lech) if lech else 'Nội dung tĩnh khớp cấu hình.')
    sys.exit(1 if kiem and lech else 0)


if __name__ == '__main__':
    main()
