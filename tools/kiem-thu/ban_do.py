"""Kiểm thử Bản đồ Mirafilm (/booth/ban-do/, 24/12). Nội dung bản đồ ở đây là BỊA (kho web công khai); bản thật do máy chủ trả.
kiem_thu.py gọi thu(). Chụp ảnh với dữ liệu khác: BD_DL=<tệp json dạng bdXem.dl>, BD_VIEC=<tệp json danh sách việc>."""
import asyncio, datetime, json, os, re, tempfile, time

N = lambda ten, d, **k: dict({'ten': ten, 'd': d}, **k)
_B, _V = 'https://mirafilm.vn/booth/#', 'https://mirafilm.vn/van-phong/#'
NUT = {
    'lg': N('Lương', 'Mô tả mẫu.', can=['sheets'], dung=['cc'], link=[['Lương', _B + 'lg']]), 'cc': N('Chốt ca', 'Mô tả mẫu.', can=['app_nv'], link=[['Chốt ca', _B + 'cc']], hong='Câu mẫu.'),
    'pb': N('Photobooth', 'Mô tả mẫu.', can=['app_booth'], link=[['Phiên chụp', _B + 'ph'], ['Máy chụp', _B + 'may']]), 'dat': N('Đặt lịch', 'Mô tả mẫu.', can=['worker'], link=[['Trang đặt lịch', 'https://mirafilm.vn/dat-lich/']]),
    'le': N('Hộp nhận', 'Mô tả mẫu.', can=['vpa'], link=[['Hộp nhận', _V + 'phong:lt']]), 'tb': N('Thông báo', 'Mô tả mẫu.', can=['app_nv'], link=[['Thông báo NV', _B + 'tb']]),
    'app_nv': N('App nhân viên', 'Mô tả mẫu.', can=['worker'], link=[['App nhân viên', 'https://mirafilm.vn/nhan-vien/']]), 'app_booth': N('App máy booth', 'Mô tả mẫu.', dung=['worker'], link=[['Sổ lỗi', _B + 'loi']]),
    'bo': N('Trang /booth', 'Mô tả mẫu.', can=['worker'], link=[['Mở /booth', _B + 'tq']]), 'vpa': N('Văn phòng', 'Mô tả mẫu.', can=['worker'], link=[['Mở Văn phòng', _V + 'hn']]), 'trang': N('Web', 'Mô tả mẫu.'),
    'app_quay': N('App quầy', 'Mô tả mẫu.', can=['worker']), 'cn1': N('CN1', 'Mô tả mẫu.', phong=['The Velvet Noir']), 'cn2': N('CN2', 'Mô tả mẫu.', phong=['The Drama']), 'cn3': N('CN3', 'Mô tả mẫu.', phong=['The Cabin'], link=[['Máy chụp', _B + 'may']]),
    'worker': N('Máy chủ', 'Mô tả mẫu.'), 'sheets': N('Sheets', 'Mô tả mẫu.'), 'ds': N('Đối soát', 'Mô tả mẫu.', link=[['Đối soát ca', _B + 'ds']])}
DL = {'TANG': [{'id': 'viec', 'ten': 'Việc', 'mang': [{'id': 'KH', 'ten': 'Khách', 'kiem': 'mẫu một', 'nut': ['dat', 'pb']}, {'id': 'NV', 'ten': 'Nhân viên', 'kiem': 'mẫu hai', 'nut': ['lg', 'cc', 'tb', 'ds']}, {'id': 'VP', 'ten': 'Văn phòng', 'nut': ['le']}]},
               {'id': 'mem', 'ten': 'Phần mềm', 'nut': ['trang', 'app_booth', 'app_quay', 'app_nv', 'bo', 'vpa']}, {'id': 'may', 'ten': 'Máy', 'kiem': 'máy mất kết nối', 'nut': ['cn1', 'cn2', 'cn3']}, {'id': 'chu', 'ten': 'Máy chủ', 'kiem': 'việc nền', 'nut': ['worker', 'sheets']}],
      'NUT': NUT, 'DUONG': [{'ten': 'Đường mẫu', 'b': [['dat', 'Bước một.'], ['pb', 'Bước hai.']]}], 'TRIEU': [{'t': 'Dấu hiệu mẫu', 'n': ['worker', 'cn1'], 'k': ['Kiểm mẫu.'], 'l': 'Làm mẫu.', 'link': [['Sổ lỗi', _B + 'loi']]}],
      'GOI': [['pb', 'Gợi ý mẫu', 'Lý do mẫu.']], 'BANG': [['chốt ca', 'cc'], ['kho', 'sheets']], 'PHONG_VP': {'kt': 'le'}}
VIEC = [{'id': 'mau-1', 'ten': 'Việc mẫu <b>một</b>', 'tt': 'cho', 'nut': ['lg'], 'ah': [{'n': 'ds', 'vi': 'Vì sao mẫu'}], 'can': 'Xem bản nháp mẫu', 'ke': '', 'ma': 1, 'link': [{'t': 'Bản nháp', 'u': 'https://github.com/mirafilm'}]},
        {'id': 'mau-2', 'ten': 'Việc mẫu hai', 'tt': 'lam', 'nut': ['app_booth'], 'ah': [], 'can': '', 'ke': 'Bước tiếp mẫu', 'ma': 1, 'link': []}]
SO = {'viec_gap': {'ds': [{'muc': 'do', 'nhom': 'Máy booth', 'ma': 'vg|The Cabin mất kết nối', 'tieu': 'The Cabin mất kết nối', 'noi_dung': 'Lần cuối 16:20', 'viec_can_lam': 'Gọi CN3 kiểm mạng'}, {'muc': 'cam', 'nhom': 'Chốt ca', 'ma': 'vg|Ca 1 CN2 chưa chốt', 'tieu': 'Ca 1 CN2 chưa chốt', 'noi_dung': '', 'viec_can_lam': 'Nhắn ca'},
      {'muc': 'vang', 'nhom': 'Văn phòng', 'tieu': '3 chứng từ cần anh xác nhận', 'noi_dung': '', 'viec_can_lam': 'Mở trang Văn phòng › Cần xem', 'mo_tab': 'vp'}]},
      'so_loi': {'ds': [{'k': 'a' * 16, 'nguon': 'booth', 'muc': 'cam', 'tieu': 'Card đồ hoạ treo', 'n': 2, 'cuoi': '2026-12-24 10:12:00', 'may': {'The Velvet Noir (CN1)': 2}, 'tt': 'moi', 'dx_tt': 'cho'}]},
      'bao_cao_may': {'ds': [{'phong': 'The Velvet Noir', 'bc': {'luot': 12}}, {'phong': 'The Drama', 'bc': {'vang': 1, 'luot': 4}}]},
      'ban_tin_sang': {'ban_tin': {'hq': '2026-12-23', 'dt': {'hq': 12300000, 'pt': 8, 'cn': [{'cn': 'CN1', 'hq': 5100000}, {'cn': 'CN2', 'hq': 3400000}, {'cn': 'CN3', 'hq': 3800000}]}}}, 'han_sap_toi': {'ds': []}, 'viec_van_phong': {'viec_mo': []}, 'lech_tien': {'so_ca_lech': 0, 'ca': []}}
KHO = {'giao': [], 'tick': {}, 'ghim': [], 'hong': [], 'goi': []}


def doc(k, mac):
    return json.load(open(os.environ[k], encoding='utf-8')) if os.environ.get(k) else mac


def gia_lap(lenh, a):
    """Trả lời giả của btQL bd* cho tài khoản admin."""
    KHO['goi'].append(lenh); viec = [dict(x, luc=int(time.time() * 1000) - i * 3600000) for i, x in enumerate(doc('BD_VIEC', VIEC))]
    if lenh == 'bdSo': return {'so': {k: v for k, v in SO.items() if k in a['ten'] and k not in KHO['hong']}, 'hong': [k for k in a['ten'] if k in KHO['hong']], 'luc': int(time.time() * 1000)}
    if lenh == 'bdGhim':
        KHO['ghim'] = [g for g in KHO['ghim'] if g['k'] != a['k']] + ([] if a.get('bo') else [{'k': a['k'], 't': a['t'], 'nut': a['nut'], 'link': a.get('link', ''), 'luc': int(time.time() * 1000)}])
        return {'ghim': KHO['ghim']}
    if lenh == 'bdTick':
        if KHO.get('tick_hong'): raise ValueError('Việc này vừa được dọn khỏi bản đồ')
        KHO['tick'][a['id']] = a['kq']
    if lenh == 'vpSua' and KHO.get('sua_trung'): raise ValueError('Giấy này vừa được sửa ở chỗ khác, xem lại ngày rồi lưu')
    if lenh == 'vpSua': KHO.setdefault('sua', {})[a['id']] = a; return {'ok': True}
    if lenh == 'bdNay':
        if KHO.get('nay_hong'): raise ValueError('Máy chủ thử lỗi')
        n = datetime.date.today(); h = lambda i, ten, con, viec, **k: dict({'id': i, 'ten': ten, 'ngay': (n + datetime.timedelta(days=con)).isoformat(), 'con': con, 'viec': viec, 'cn': ''}, **k)
        return doc('BD_NAY', {'hom': n.isoformat(), 'hong': [], 'thieu': [x for x in ({'id': 142, 'ten': 'Hợp đồng thuê mẫu', 'cn': 'CN3'}, {'id': 109, 'ten': 'Giấy phép mẫu', 'cn': 'CN1'}) if x['id'] not in KHO.get('sua', {})],
            'han': [h('tc|T10', 'Đóng bảo hiểm T10/2026', -9, 'Nộp ngay để dừng tiền chậm nộp', tc=1), h('tc|T11', 'Đóng bảo hiểm T11/2026', 21, 'Nộp trước hạn', tc=1), h('ct54', '009/BC/2020 báo cáo mẫu', 20, 'Nộp bản giấy'), h('ct77', 'Hợp đồng thuê CN1 mẫu', 70, 'Báo gia hạn', thue=1), h('lich|tet', 'Hạn xa mẫu', 60, 'Làm sau')]})
    moi = None
    if lenh == 'bdGiao':
        if KHO.get('giao_hong') and a.get('khoa'): KHO['khoa_hong'] = a['khoa']
        if KHO.get('giao_hong'): raise ValueError('Máy chủ thử lỗi')
        moi = a.get('id') or 'giao-' + a['khoa']; KHO['khoa'] = KHO.get('khoa', []) + [a.get('khoa')]; cu = next((x for x in KHO['giao'] if x['id'] == moi), {}); KHO['giao'] = [x for x in KHO['giao'] if x['id'] != moi]
        if not a.get('rut'): KHO['giao'].append({'id': moi, 'ten': a['mo'][:80], 'mo': a['mo'] if len(a['mo']) > 80 else '', 'tt': 'cho' if a['ai'] == 'anh' else 'yc', 'cua': a['ai'], 'giao': 1, 'nut': a['nut'], 'ah': [], 'can': '', 'ke': '', 'ma': 0, 'link': [], 'han': a['han'], 'goc': cu.get('goc') or a.get('goc', '')})   # như máy chủ: sửa việc thì giữ mã sự cố
    viec += [dict(x, luc=int(time.time() * 1000)) for x in KHO['giao']]
    for x in viec:
        if KHO['tick'].get(x['id']): x.update(tt='lam', anh={'kq': KHO['tick'][x['id']], 'luc': int(time.time() * 1000)})
    d = {'viec': viec, 'ghim': KHO['ghim'], 'vpHong': bool(KHO.get('vp_hong'))}
    if moi: d['moi'] = moi
    return dict(d, dl=doc('BD_DL', DL)) if lenh == 'bdXem' else d


TRAN = """()=>({ngang:document.documentElement.scrollWidth-innerWidth,cat:[...document.querySelectorAll('header button,header h1,#che button,.lv-dau *:not(.lv-man),#ben button,#ben h2,#ben select,#ben summary,.giua,.app:not(.lam) .nut')].filter(x=>x.offsetParent&&x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).display!=='inline').map(x=>x.textContent.slice(0,40)),
 khung:[...document.querySelectorAll('#khung iframe.hien')].filter(f=>f.contentDocument).map(f=>f.contentDocument.documentElement.scrollWidth-f.clientWidth)})"""
SACH = lambda t: t['ngang'] <= 0 and not t['cat'] and all(x <= 1 for x in t['khung'])


async def di(pg, k):
    """Đang làm việc: sang mục khác bằng cột trái (mở nhóm nếu đang gập)."""
    b = '#ben .gap [data-id="%s"]' % k
    if not await pg.is_visible(b): await pg.click('#ben .gap:has([data-id="%s"]) summary' % k)
    await pg.click(b)


async def mo_kem(pg, f, K):
    """24/12 (Hào): bấm dữ liệu trong một tab → màn chia thêm, tab đang xem giữ nguyên."""
    kt = K['kt']
    await pg.evaluate("__bd.mo('bo','anh','/booth/#gy')"); await pg.wait_for_timeout(1200)
    await f.evaluate("GY_LOC=0;gyMoi()"); await pg.wait_for_timeout(500); await f.click('#gy-zzzzzzzzzzz1'); await pg.wait_for_timeout(2500)
    k = next((x for x in pg.frames if x.name == 'mfkem'), None); kt(k is not None and await k.is_visible('#phCt') and '11:05 · The Spotlight' in await k.inner_text('#phCt'), 'mở kèm: bấm một góp ý → đúng phiên đó ở nửa màn thứ hai')
    kt(await f.is_visible('#gy') and await f.is_visible('#gy-zzzzzzzzzzz1') and not await f.evaluate("!!document.querySelector('.phCt.mo')") and await pg.evaluate('__bd.L.u') == '/booth/#gy', 'mở kèm: danh sách góp ý vẫn còn, không bị che')
    g = await pg.inner_text('.kem-ghi'); kt('Chưa tốt' in g and 'Ảnh bị mờ' in g and 'Vy' in g and await pg.inner_text('.kem-dau b') == 'Phiên chụp' and 'Đang mở kèm: Photobooth' in await pg.inner_text('#ben'), 'mở kèm: có lời khách và người trong ca (%s)' % g)
    t = await pg.evaluate(TRAN); kr = await k.evaluate('document.documentElement.scrollWidth-innerWidth'); kt(SACH(t) and kr <= 0, 'mở kèm: hai nửa màn không tràn %s %s' % (t, kr)); await K['chup'](pg, 'bd-mo-kem', False)
    await k.evaluate('window.__cu=1'); await f.evaluate("moKem('ds',{cn:'CN1',ngay:'2026-12-04'})"); await pg.wait_for_timeout(700)
    kt(await k.is_visible('#ds') and await k.evaluate("window.__cu===1&&DS_CN==='CN1'&&DS_KY==='r:2026-12-04:2026-12-04'") and 'T6 04/12' in await k.inner_text('#ds .chip .on') and await f.is_visible('#gy'), 'mở kèm: bấm chỗ khác dùng lại khung, lọc đúng ngày và chi nhánh')
    so_khung = len(pg.frames); await k.click('#ds .dsCa a.lk'); await k.wait_for_selector('#ph .locThem'); await pg.wait_for_timeout(300); kt(await k.is_visible('#ph') and 'Ca 3' in await k.inner_text('#ph .locThem') and len(pg.frames) == so_khung and await pg.inner_text('.kem-dau b') == 'Phiên chụp', 'mở kèm: trong khung kèm bấm tiếp thì đổi tại chỗ, lọc theo giờ của ca')
    await pg.click('.kem-dau button:text-is("Mở rộng")'); kt(not await pg.is_visible('#khung') and await pg.is_visible('#kem'), 'mở kèm: Mở rộng'); await pg.click('.kem-dau button:text-is("Chia đôi")')
    await k.evaluate('location.reload()'); await pg.wait_for_timeout(2500); k = next(x for x in pg.frames if x.name == 'mfkem'); kt(await k.is_visible('#ds'), 'mở kèm: khung tự nạp lại vẫn mở đúng chỗ')
    await pg.click('.kem-dau button:text-is("Đóng")'); kt(not await pg.is_visible('#kem') and await f.is_visible('#gy'), 'mở kèm: Đóng → còn lại tab đang xem')
    # mọi điểm nối: bấm lần lượt, tab đích hiện, không lỗi
    for tab, dich in (('ds', 'ph'), ('hd', 'ds'), ('st', 'ph'), ('gn', 'ph'), ('may', 'ph'), ('loi', 'ph'), ('dt', None), ('dg', None), ('at', 'ph'), ('cc', 'ds'), ('ma', 'ph'), ('vc', None), ('hvc', 'ph')):
        if tab == 'hvc': await f.add_script_tag(url='/booth/tai-chinh-mau.js'); await f.evaluate("HC_KY='tuan'")   # tài chính: dữ liệu mẫu có sẵn của trang
        await f.evaluate("AT_XEM='so';tab('%s')" % tab); await pg.wait_for_timeout(900)
        mo = {'ma': "nganMaNhom('dung')", 'loi': "loiBcMo(LOI_BC.ds.filter(x=>x.bc)[0].may)",
              'st': "[...document.querySelectorAll('#stDs .o')].some(o=>(o.click(),document.querySelector('#stCt [data-kt]')))"}.get(tab)   # 28/12: chỗ bấm sang Phiên chụp nằm trong chi tiết album
        if mo: await f.evaluate(mo); await pg.wait_for_timeout(400)
        if tab == 'hvc': await f.evaluate("document.querySelector('#hvc .tcNhiet .o[data-k]').click()")
        ds = await f.evaluate("[...document.querySelectorAll('#%s [data-kt],#ngan.mo [data-kt]')].map(a=>a.dataset.kt+' '+a.dataset.kd)" % tab); print('    ', tab, len(ds), sorted(set(x.split(' ')[0] for x in ds)))
        for d in {x.split(' ')[0]: x for x in ds}.values():
            t0, dl = d.split(' ', 1); await f.evaluate('([a,b])=>moKem(a,JSON.parse(b))', [t0, dl]); await pg.wait_for_timeout(700)
            kt(await k.is_visible('#' + t0) and await f.is_visible('#' + tab) and await k.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, 'mở kèm: %s → %s %s' % (tab, t0, dl[:70]))
        kt(dich is None or any(x.startswith(dich) for x in ds), 'mở kèm: tab %s có chỗ bấm sang %s' % (tab, dich))
    await f.evaluate("tab('sb')"); await pg.wait_for_timeout(900); await f.evaluate("document.querySelector('#sb .sbDong').click()"); await pg.wait_for_timeout(1500)
    kt(await f.is_visible('#sb') and await k.is_visible('#ph') and await k.evaluate('PH_PHONG') != '', 'mở kèm: tab Self-booth bấm một khách → phiên của phòng đó bên cạnh')
    await pg.click('.lv-dau .phai button:text-is("Về bản đồ")'); kt(await pg.evaluate('!__bd.KEM.mo'), 'mở kèm: về bản đồ thì khung kèm đóng')


async def so_nay(pg, f, K):
    """25/12 (Hào): số đầu trang là số hôm nay, cùng cách tính với Tổng quan, bấm vào mở đúng tab."""
    kt = K['kt']; await pg.click('#tq'); await pg.wait_for_timeout(1500)
    tq = await f.evaluate("(()=>{const h=ngay(new Date());return [gom(locTq(h,h)).dt,gom(locTq(h,h)).n]})()"); r = await pg.evaluate('__bd.soNay()')
    kt([r['dt'], r['n']] == tq and tq[0] > 0, '25/12 số đầu trang: doanh thu và phiên khớp Tổng quan (%s, %s)' % (r, tq)); s = await pg.inner_text('#so')
    kt('%' not in s and 'Doanh thu hôm nay' in s and 'phiên hôm nay' in s and r['tong'] == 2 and r['chay'] == 1 and 'cập nhật' not in s, '25/12 số đầu trang: có máy chạy, bỏ số đứng yên (%s)' % s.replace('\n', ' '))
    kt(await pg.evaluate("""(()=>{const H=__bd.H,g=H.cfg.gio_mo_cua;const thu=(mo,dong)=>{H.cfg={...H.cfg,gio_mo_cua:[{thu:[0,1,2,3,4,5,6],mo,dong}]};__bd.veSo();return document.querySelector('.o-so[data-tab=may]')};const trong=thu(-20,1500),a=trong.className.includes('do')&&trong.textContent.includes('Elevator'),ngoai=thu(1500,1501),b=!ngoai.className.includes('do');H.cfg={...H.cfg,gio_mo_cua:g};__bd.veSo();return a&&b})()"""), '25/12 máy mất kết nối: trong giờ mở cửa báo đỏ kèm tên phòng, ngoài giờ không báo')
    kt(await pg.evaluate("""(()=>{const H=__bd.H,cu=H.ds,h=new Date().toDateString();H.ds=cu.filter(p=>new Date(p.luc.replace(' ','T')).toDateString()!==h);__bd.veSo();const c=document.querySelector('#so').textContent;H.ds=cu;__bd.veSo();return c.includes('Doanh thu hôm qua')&&c.includes('phiên hôm qua')})()"""), '25/12 sáng chưa có phiên → hiện số hôm qua, có ghi rõ')
    kt(await pg.evaluate("""(()=>{const H=__bd.H,cu=H.vc,bay=Date.now(),ca=(ds,t)=>({cn:'CN1',dang:{bd:bay-t*6e4,ds},ngoai:[]}),o=()=>document.querySelector('.o-so[data-tab=vc]');const x=(v)=>{H.vc=v;__bd.veSo();const k=document.querySelector('.canh-ca');return o().className+(k?' '+k.className+k.textContent:'')};const a=x([ca([{ten:'A',tt:'XẾP',st:'chua'}],60)]),b=x([ca([{ten:'A',tt:'XẾP',st:'dung',dangCa:true},{ten:'B',tt:'XẾP',st:'chua'}],60)]),c=x([ca([{ten:'A',tt:'XẾP',st:'chua'}],5)]);H.vc=cu;__bd.veSo();return a.includes(' do')&&a.includes('CN1 chưa ai vào ca')&&b.includes('cam')&&b.includes('CN1 thiếu 1 người')&&!/ do| cam/.test(c)})()"""), '25/12 người trong ca: chưa ai vào thì đỏ, thiếu người thì cam, 15 phút đầu ca không báo')
    kt(await f.evaluate("(()=>{const s=getComputedStyle(document.documentElement);return s.scrollbarWidth==='thin'&&!s.scrollbarColor.includes('auto')})()"), '25/12 thanh cuộn mảnh, màu tối, không còn thanh trắng')
    await pg.click('#an'); kt('blur' in await pg.evaluate("getComputedStyle(document.querySelector('#so .tien')).filter"), '25/12 Ẩn tiền che cả doanh thu hôm nay'); await pg.click('#an')
    for tab in ('ph', 'may', 'vc', 'tq'): await pg.click('.o-so[data-tab=%s]' % tab); await pg.wait_for_timeout(700); kt(await f.is_visible('#' + tab), '25/12 bấm số đầu trang → mở tab ' + tab)
    await pg.select_option('.lv-dau select', '/booth/#kho'); await pg.wait_for_timeout(600); kt(await f.is_visible('#kho'), '25/12 ô chọn tab đủ mọi tab /booth')
    await pg.click('.them summary'); kt(await pg.is_visible('.lv-dau a:text-is("Mở riêng")'), '25/12 menu Thêm mở được'); await pg.keyboard.press('Escape'); kt(not await pg.is_visible('.lv-dau a:text-is("Mở riêng")') and await pg.evaluate('!!__bd.L.id'), '25/12 Esc đóng menu Thêm, không thoát màn làm việc')
    await pg.click('.lv-dau .phai button:text-is("Về bản đồ")')


async def rieng(b, K, mo, xong):
    """/booth mở riêng: màn rộng có ngăn bên phải (cả quản lý), điện thoại đổi tab và có nút quay lại."""
    kt = K['kt']; pg = await mo('/booth/', (1366, 768), 'tok-ql'); await pg.evaluate("tab('ds')"); await pg.wait_for_timeout(500); await pg.click('#ds .dsCa a.lk'); await pg.wait_for_timeout(2500)
    k = next((x for x in pg.frames if x.name == 'mfkem'), None); kt(k is not None and await k.is_visible('#ph') and await pg.is_visible('#ds') and not await k.is_visible('#nav') and await k.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, '/booth riêng, màn rộng: phiên của ca mở ở ngăn bên phải, Đối soát ca giữ nguyên'); await K['chup'](pg, 'bd-rieng-kem', False)
    await pg.keyboard.press('Escape'); kt(not await pg.is_visible('#kemNgan'), '/booth riêng: Esc đóng ngăn')
    kt(await pg.evaluate("""(async()=>{const cho=(v,t)=>new Promise(r=>setTimeout(()=>r(v),t));const kq=[];moiNhat('thu',cho('cu',300)).then(x=>kq.push(x));moiNhat('thu',cho('moi',50)).then(x=>kq.push(x));await cho(0,500);return kq.join()})()""") == 'moi', 'bấm nhanh hai chỗ: chỉ vẽ lần hỏi sau cùng')
    await pg.evaluate("moKem('ph',{ky:'7'})"); await pg.wait_for_timeout(600); await pg.evaluate("ra(true)"); await pg.wait_for_timeout(300)
    kt(await pg.is_visible('#dnEmail') and not await pg.query_selector('#kemNgan') and len(pg.frames) == 1, '/booth riêng: đăng xuất thì gỡ hẳn ngăn mở kèm'); await xong(pg, 'ngăn kèm')
    pg = await mo('/booth/', (390, 844)); await pg.evaluate("tab('ds')"); await pg.wait_for_timeout(500); await pg.click('#ds .dsCa a.lk'); await pg.wait_for_timeout(800)
    kt(await pg.is_visible('#ph') and await pg.inner_text('#kemVe') == '‹ Đối soát ca' and len(pg.frames) == 1, 'điện thoại: đổi sang Phiên chụp, có nút quay lại'); await pg.click('#kemVe'); await pg.wait_for_timeout(500)
    kt(await pg.is_visible('#ds') and not await pg.query_selector('#kemVe'), 'điện thoại: bấm nút → về Đối soát ca'); await xong(pg, 'điện thoại kèm')


async def giao(b, K, mo, xong):
    """30/12 (Hào): giao việc và Chờ anh nằm chung một danh sách trên bản đồ."""
    kt = K['kt']; N = lambda t: '#ben button:text-is("%s")' % t; O = lambda k: '.nut[data-id="%s"]' % k
    for ten, kich in (('lap', (1366, 768)), ('ipad', (1180, 820)), ('dt', (390, 844)), ('dt-nho', (320, 640))):
        KHO['giao'] = []; pg = await mo('/booth/ban-do/', kich); T = '.giao textarea'
        s = await pg.inner_text('#ben'); kt(s.count('3 chứng từ cần anh xác nhận') == 1 and '3 chứng từ' in await pg.inner_text('[data-g=v-cho]') and ('Máy chủ báo' in s) == (kich[0] > 1000), '%s: chứng từ cần xác nhận nằm trong Chờ anh, không lặp; điện thoại không có Máy chủ báo' % ten)
        kt(await pg.is_visible('#bd') == (kich[0] > 1000), '%s: chỉ màn rộng có bản đồ' % ten)
        kt(not await pg.is_visible('.giao-them'), '%s: ô giao việc gọn khi chưa gõ' % ten)
        if kich[0] <= 1000:
            await pg.fill(T, 'Nộp 500.000đ'); await pg.click('#an'); x = '500' not in await pg.input_value(T); await pg.click('#an'); r = await pg.evaluate("(()=>{const r=document.querySelector('#an').getBoundingClientRect();return [r.width,r.height,r.right<=innerWidth]})()"); kt(x and await pg.input_value(T) == 'Nộp 500.000đ' and r[0] >= 44 and r[1] >= 44 and r[2] and not await pg.is_visible('#chuong'), '%s: có nút Ẩn tiền, Hiện tiền, đủ to %s' % (ten, r)); await pg.fill(T, '')
        await pg.click(T); await pg.keyboard.type('Xem lại chốt ca CN2 tuần này'); kt(await pg.input_value('.giao select') == 'cc', '%s: tự đoán đúng phần của việc' % ten)
        kt(not await pg.is_visible('.giao input'), '%s: hạn gập sẵn' % ten); await pg.click(N('Thêm hạn')); await pg.fill('.giao input[type=date]', '2020-01-02'); t = await pg.evaluate(TRAN); kt(SACH(t), '%s: ô giao việc không tràn %s' % (ten, t)); await K['chup'](pg, 'bd-giao-%s' % ten, False)
        nho = await pg.evaluate("[...document.querySelectorAll('.giao button,.giao select,.giao input')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<43).map(x=>x.textContent.slice(0,20))"); kt(ten == 'lap' or ten == 'ipad' or not nho, '%s: vùng bấm đủ to %s' % (ten, nho))
        if ten != 'lap':
            await pg.click(N('Giao việc')); await pg.wait_for_timeout(500); t = await pg.evaluate(TRAN); kt(SACH(t) and 'Mới giao' in await pg.inner_text('#ben'), '%s: giao xong thấy việc mới, không tràn %s' % (ten, t)); kt(await pg.evaluate("(()=>{const c=document.querySelector('#mfToast .nw').getBoundingClientRect(),n=document.querySelector('#mfToast button').getBoundingClientRect();return c.right<=n.left&&n.right<=innerWidth})()"), '%s: câu báo không đè nút Hoàn tác' % ten); await K['chup'](pg, 'bd-giao-xong-%s' % ten, False); await xong(pg, 'giao ' + ten); continue
        await pg.evaluate("window.__o=document.querySelector('.giao textarea');__bd.veGiu()"); kt(await pg.evaluate("document.activeElement===document.querySelector('.giao input')||document.querySelector('.giao').contains(document.activeElement)") and await pg.input_value(T) == 'Xem lại chốt ca CN2 tuần này', 'số mới về trong lúc đang gõ: không mất chữ, không mất con trỏ')
        KHO['giao_hong'] = True; await pg.click(N('Giao việc')); await pg.wait_for_timeout(500); kt('Chưa giao được' in await pg.inner_text('body') and await pg.input_value(T) == 'Xem lại chốt ca CN2 tuần này' and await pg.is_enabled(N('Giao việc')), 'giao hỏng: báo rõ, chữ còn nguyên'); KHO['giao_hong'] = False
        await pg.click(N('Giao việc')); await pg.wait_for_timeout(500); g = KHO['giao']; s = await pg.inner_text('#ben')
        kt(g[0]['id'] == 'giao-' + KHO['khoa_hong'] and len(KHO['khoa_hong']) == 16, 'gửi lại sau khi hỏng: cùng khoá, máy chủ không tạo hai việc')
        kt(len(g) == 1 and g[0]['nut'] == ['cc'] and g[0]['han'] == '2020-01-02' and 'Mới giao' in s and 'Trễ' in s and 'Claude nhận khoảng' in s and 'tt-yc' in await pg.get_attribute(O('cc'), 'class'), 'giao việc: lưu lên máy chủ, sáng ô trên bản đồ, nói lúc nào Claude nhận')
        await K['chup'](pg, 'bd-giao-xong-lap', False); await pg.click(N('Sửa')); kt(await pg.input_value(T) == 'Xem lại chốt ca CN2 tuần này' and await pg.is_visible(N('Lưu')), 'sửa việc vừa giao: chữ cũ nằm sẵn trong ô')
        await pg.click('.giao [data-ai=anh]'); await pg.click(N('Lưu')); await pg.wait_for_timeout(500); kt(len(KHO['giao']) == 1 and KHO['giao'][0]['tt'] == 'cho' and await pg.is_visible(N('Tôi làm xong')), 'đổi sang tôi tự làm: vào Chờ anh, không thêm việc thứ hai')
        await pg.click('#ben .dan button'); await pg.fill(T, 'Việc rút lại <i>x</i>'); await pg.click(N('Giao việc')); await pg.wait_for_timeout(400); kt(await pg.locator('#ben i').count() == 0, 'chữ lạ hiện nguyên văn'); await pg.click(N('Rút lại')); await pg.wait_for_timeout(400); kt(len(KHO['giao']) == 1, 'rút lại việc vừa giao')
        await pg.click('#ben .ds button:has-text("3 chứng từ")'); await pg.wait_for_timeout(1200); kt('/van-phong/#so' in await pg.evaluate('location.origin+__bd.L.u'), 'bấm dòng chứng từ → mở thẳng chỗ xác nhận')
        await pg.evaluate("__bd.mo('lg','anh')"); await pg.wait_for_timeout(1200); await pg.click(N('Giao việc ở đây')); kt(await pg.input_value('.giao select') == 'lg' and await pg.evaluate("document.activeElement===document.querySelector('.giao textarea')"), 'đang làm việc: Giao việc ở đây chọn sẵn phần đang mở')
        await pg.keyboard.type('Xem lại kho giấy'); kt(await pg.input_value('.giao select') == 'lg', 'đã chọn phần thì gõ chữ không đổi'); t = await pg.evaluate(TRAN); kt(SACH(t), 'ô giao ở cột trái không tràn %s' % t); await K['chup'](pg, 'bd-giao-cot-trai', False)
        await pg.click(N('Giao việc')); await pg.wait_for_timeout(500); kt(await pg.evaluate('__bd.L.id') == 'lg' and 'Xem lại kho giấy' in await pg.inner_text('#ben') and not await pg.is_visible('.giao'), 'giao xong vẫn ở màn đang làm, việc hiện ở cột trái'); await xong(pg, 'giao việc')
    # 30/12 soát độc lập: đang sửa việc A mà bỏ ngang thì việc gõ sau không được đè lên A
    KHO['giao'] = []; pg = await mo('/booth/ban-do/', (390, 844)); T = '.giao textarea'; D = lambda t: '#ben .ds button:has-text("%s")' % t
    await pg.click(T); await pg.keyboard.type('Việc A có trước'); await pg.click(N('Giao việc')); await pg.wait_for_timeout(500)
    await pg.click(D('Việc A có trước')); await pg.click(N('Sửa')); await pg.fill(T, ''); await pg.wait_for_timeout(200); kt(await pg.is_visible(N('Lưu')) and 'Đang sửa việc đã giao' in await pg.inner_text('.giao'), 'đang sửa mà xoá hết chữ: ô vẫn nói rõ là đang sửa')
    await pg.click(D('Việc mẫu <b>một</b>')); await pg.wait_for_timeout(300); await pg.click('#ve'); await pg.wait_for_timeout(300); await pg.click(T); await pg.keyboard.type('Việc B gõ sau'); await pg.click(N('Giao việc')); await pg.wait_for_timeout(500)
    kt(sorted(x['ten'] for x in KHO['giao']) == ['Việc A có trước', 'Việc B gõ sau'], 'bỏ sửa A rồi giao B: còn đủ hai việc %s' % [x['ten'] for x in KHO['giao']])
    await pg.click(D('Việc A có trước')); await pg.click(N('Sửa')); await pg.click('#ve'); await pg.wait_for_timeout(400); kt(pg.url.endswith('/ban-do/') and await pg.input_value(T) == '' and not await pg.is_visible('.giao-them'), 'điện thoại: Quay lại khi đang sửa → về danh sách')
    KHO['vp_hong'] = True; await pg.reload(); await pg.wait_for_timeout(1300); t = await pg.evaluate(TRAN); kt('Chưa đọc được việc của Văn phòng' in await pg.inner_text('#ben') and SACH(t), 'Văn phòng hỏng: danh sách nói rõ đang thiếu'); KHO['vp_hong'] = False; await xong(pg, 'sửa việc trên điện thoại')
    KHO['giao'] = []


async def hom_nay_hv(b, K, mo, xong):
    """01/01 (Hào "Hôm nay chưa có mục hoàn vốn"): hoà vốn tháng trong khối Doanh thu, cùng số với thẻ ở Tổng quan (tcHvThang)."""
    kt = K['kt']; P = K['PHIEN_GIA']; U = '/booth/ban-do/'; T = lambda pg: pg.inner_text('.dt-hv')
    pg = await mo(U, (1672, 1000), nay=True); t = await T(pg)
    kt(all(x in t for x in ('58.000.000đ / 120.000.000đ', '48%', '62.000.000đ', '4.130.000đ mỗi ngày trong 15 ngày', '150.000.000đ', '28/')), 'hoà vốn: đủ mức cần, đã thu, còn thiếu, dự báo'); await pg.click('#an')
    kt(await pg.evaluate("[...document.querySelectorAll('.dt-hv *')].filter(x=>!x.children.length&&/\\d{3}đ/.test(x.textContent)).every(x=>x.closest('.tien'))"), 'hoà vốn: Ẩn tiền che hết số tiền'); await pg.click('#an')
    await pg.locator('.dt-loc select').nth(1).select_option('CN3'); await pg.wait_for_timeout(300); t = await T(pg); kt('CN3' in t and '33.000.000đ / 30.000.000đ' in t and 'Đã hoà vốn.' in t and 'Dự báo' not in t, 'hoà vốn: theo chi nhánh đang chọn'); await xong(pg, 'hoà vốn')
    for doi, chu in (({'thieu': ['tiền thuê CN2']}, 'Chưa đủ số để tính. Thiếu: tiền thuê CN2'), ({'hv': 0}, 'Chưa đủ số để tính'), ({'ngayDat': '', 'duBao': 90000000}, 'còn thiếu 30.000.000đ'), ({'th': '2026-01'}, 'Đang tính')):
        P['hvDoi'] = doi; pg = await mo(U, (1366, 768), nay=True); t = await T(pg); kt(chu in t, 'hoà vốn: %s' % chu); await xong(pg, 'hoà vốn ' + chu)
    for doi, chu in (({'th': None}, 'Chưa đọc được số hoà vốn'), ({'cn': None}, 'Chưa đọc được số hoà vốn'), ({'da': None}, 'Chưa đọc được số hoà vốn'), ({'hom': None}, 'Chưa đọc được số hoà vốn'), ({'ngayDat': 5}, 'Chưa đọc được số hoà vốn'), ({'thieu': 'x'}, 'Chưa đọc được số hoà vốn'), ({'canh': {}}, 'Chưa đọc được số hoà vốn'), ({'hom': '2026-01-02'}, 'Số hoà vốn cũ')):
        P['hvDoi'] = doi; pg = await mo(U, (1366, 768), nay=True); t = await T(pg); kt(chu in t and 'NaN' not in t and await pg.is_visible('.dt-tong'), 'hoà vốn, dữ liệu méo hoặc cũ: %s' % chu); await xong(pg, 'hoà vốn méo')
    P['hvDoi'] = {'cn': {'CN1': {'hv': 0, 'da': 5000000, 'moiNgay': 0}, 'CN2': {'hv': 1}, 'CN3': {'hv': 1, 'da': 1}}}; pg = await mo(U, (1366, 768), nay=True)
    t = await T(pg); kt('Chưa đủ số' in t and '%' not in t and 'Dự báo' not in t, 'hoà vốn: xem cả 3 chi nhánh mà một nơi thiếu mức hoà vốn thì không ghi phần trăm, dự báo')
    for c in ('CN1', 'CN2'): await pg.locator('.dt-loc select').nth(1).select_option(c); await pg.wait_for_timeout(200); t = await T(pg); kt('Chưa đủ số' in t and 'Đã hoà vốn' not in t and 'NaN' not in t, 'hoà vốn: %s thiếu số thì không ghi đã hoà vốn' % c)
    await xong(pg, 'hoà vốn thiếu số'); P.pop('hvDoi'); P['hvGoi'] = []; P['phHong'] = True; pg = await mo(U, (1366, 768), nay=True); s = await pg.inner_text('#nay'); kt(P['hvGoi'] and 'Chưa đọc được doanh thu' in s and '58.000.000đ / 120.000.000đ' in s, 'hoà vốn: doanh thu hỏng vẫn hiện số hoà vốn'); kt(await pg.evaluate('!!__bd.H.may&&!__bd.H.mayHong&&__bd.H.lucMay>0'), 'doanh thu hỏng: trạng thái máy vẫn có số mới'); P.pop('phHong'); await xong(pg, 'doanh thu hỏng')
    P['caHong'] = True; pg = await mo(U, (1366, 768), nay=True); t = await pg.inner_text('.nay-phu'); P.pop('caHong'); kt('so với 7 ngày trước' not in t and 'Chưa so sánh' in t, 'Chốt ca hỏng: 7 ngày cũng không ra phần trăm'); await xong(pg, 'chốt ca hỏng')
    pg = await mo(U, (390, 800), nay=True); kt(await pg.evaluate("getComputedStyle(document.querySelector('.app')).getPropertyValue('--phu')") == await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--phu')"), 'màu mới của màn Hôm nay không lọt sang điện thoại'); await xong(pg, 'điện thoại')
    # 02/01 (Hào): hoà vốn từng ngày ở màn Hôm nay, cùng cách vẽ với Tổng quan
    P.update(hvCoNgay=1); pg = await mo(U, (1672, 1000), nay=True); N = lambda: pg.inner_text('.dt-hvn'); t = await N()
    kt('Hoà vốn theo ngày' in t and 'Từng ngày trong tháng' in t and await pg.locator('.dt-hvn .hvnC').count() == 3 and 'NaN' not in t, 'hoà vốn ngày: có ở màn Hôm nay')
    kt(await pg.evaluate("[...document.querySelectorAll('.dt-hvn *')].filter(x=>!x.children.length&&/\\dtr/.test(x.textContent)).every(x=>x.closest('.tien'))"), 'hoà vốn ngày: Ẩn tiền che hết số tiền'); kt(await pg.evaluate("getComputedStyle(document.querySelector('.dt-hvn .hvnX u')).color") == 'rgb(212, 169, 94)', 'hoà vốn ngày: nhãn Lễ, Bù đúng màu vàng, không dính kiểu chữ của màn')
    await pg.evaluate("(()=>{const e=document.querySelector('.dt-hvn .hvnC'),r=e.getBoundingClientRect();e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+6.5*r.width/e.children.length}))})()"); t = await N(); kt('07/' in t and 'Lễ, lương ×3' in t, 'hoà vốn ngày: bấm ngày lễ thì mở đúng ngày'); await pg.click('.dt-hvn [data-hvn-buoc="1"]'); kt('08/' in await N() and await pg.evaluate("document.activeElement.dataset.hvnBuoc") == '1', 'hoà vốn ngày: nút ngày sau, giữ con trỏ bàn phím'); await pg.click('.dt-hvn [data-hvn-buoc="-1"]')
    await pg.locator('.dt-loc select').nth(1).select_option('CN3'); await pg.wait_for_timeout(300); t = await N(); kt('CN3' in t and 'CN1' not in t and '07/' in t, 'hoà vốn ngày: theo chi nhánh đang chọn, giữ ngày đang xem'); await xong(pg, 'hoà vốn ngày')
    P['hvDoi'] = {'ngay': {'loai': [''], 'cn': 5}}; pg = await mo(U, (1366, 768), nay=True); kt(await pg.locator('.dt-hvn').count() == 0 and await pg.is_visible('.dt-hv'), 'hoà vốn ngày: số méo thì ẩn, khối tháng vẫn còn'); P.pop('hvDoi'); P.pop('hvCoNgay'); await xong(pg, 'hoà vốn ngày méo')
    P['hvLoi'] = 1; pg = await mo(U, (1366, 768), nay=True); t = await T(pg); P.pop('hvLoi'); kt('Chưa đọc được số hoà vốn' in t and await pg.is_visible('.dt-tong') and 'Hoà vốn tháng' in await pg.inner_text('#ben'), 'hoà vốn: lỗi thì khối Doanh thu vẫn dùng được'); await xong(pg, 'hoà vốn lỗi')


async def hom_nay(b, K, mo, xong):
    """30/12 (Hào "làm nháp"): màn rộng mở "Hôm nay" trước, bản đồ nằm sau nút."""
    kt = K['kt']; U = '/booth/ban-do/'; T = lambda pg: pg.inner_text('#nay'); C = lambda pg: pg.inner_text('#ben'); KHO.update(giao=[], sua={})
    n = datetime.date.today(); nx = [dict(VIEC[0], id='x-%d' % i, ten='Việc xếp hàng %d' % i, tt='cho', can='Duyệt việc %d' % i, ma=i % 2, link=[{'t': 'Mở luồng', 'u': 'https://claude.ai/code/mau'}]) for i in range(6)] + [dict(VIEC[0], id='x-ngay', ten='Việc theo dõi có ngày', tt='theo', han='', can='Tối %s đổi số trên máy' % (n + datetime.timedelta(days=1)).strftime('%d/%m'), tre='Hoá đơn sai thuế', ma=0, link=[{'t': 'Mở luồng', 'u': 'https://claude.ai/code/mau'}])]
    for ten, kich in (('tv', (1920, 1080)), ('lap', (1366, 768)), ('ipad', (1180, 820))):
        pg = await mo(U, kich, nay=True); t = await pg.evaluate(TRAN); s = await T(pg); c = await C(pg)
        kt(SACH(t) and await pg.evaluate("[document.querySelector('#nay'),document.querySelector('aside')].every(x=>x.scrollWidth<=x.clientWidth+1)") and not await pg.is_visible('#bd') and await pg.get_attribute('#nn', 'aria-pressed') == 'true', '%s: mở đầu là Hôm nay, không tràn %s' % (ten, t)); await K['chup'](pg, 'bd-nay-%s' % ten, False)
        kt('Đóng bảo hiểm T10/2026' in s and 'Trễ 9 ngày' in s and 'bảo hiểm T10' not in c and 'Đóng bảo hiểm T11/2026' in c and '009/BC/2020' in c, '%s: quá hạn nằm ở Cần anh, hạn còn xa ở cột Hạn, không lặp' % ten)
        kt('Hợp đồng thuê CN1 mẫu' in c and 'Hạn xa mẫu' not in c and 'Hợp đồng thuê mẫu' in c, '%s: hợp đồng thuê báo trước 90 ngày, hạn khác 30 ngày, giấy tờ thiếu hạn có tên' % ten); await xong(pg, 'hôm nay ' + ten)
    os.environ['BD_VIEC'] = os.path.join(tempfile.gettempdir(), 'bd-viec-thu.json'); json.dump(nx, open(os.environ['BD_VIEC'], 'w'))
    pg = await mo(U, (1366, 768), nay=True); s = await T(pg); so = await pg.locator('#nay .nay-viec>.nay-khoi:first-child .nay-ds>li').count(); v = await pg.evaluate('__bd.viecAnh().map(x=>x.id)')
    kt(so == 5 and 'Xem %d việc còn lại' % (len(v) - 5) in s and v[0].startswith('b-') and 'The Cabin mất kết nối' in s.split('Khác thường')[0] and s.count('The Cabin mất kết nối') == 1, 'Cần anh: việc thường tới 5 dòng, việc đỏ ở tiệm đứng đầu, không lặp (%d/%d)' % (so, len(v)))
    kt('x-ngay' in v[:4] and 'Nếu trễ: Hoá đơn sai thuế' in s, 'việc trong Theo dõi mà câu cần anh có ngày mai: lên Cần anh, có hậu quả nếu trễ %s' % v[:4])
    await pg.click('#nay button:has-text("việc còn lại")'); await pg.wait_for_timeout(300); s = await C(pg); kt(all('Việc xếp hàng %d' % i in s for i in range(6)), 'bấm việc còn lại: đủ danh sách'); await pg.click('#ben .dan button'); kt('Hạn 30 ngày tới' in await C(pg), 'quay lại Hôm nay')
    await pg.click('#nay button:has-text("Việc theo dõi có ngày")'); await pg.wait_for_timeout(300); kt(await pg.is_visible('#nay') and 'Tối ' in await C(pg), 'bấm một việc: chi tiết ở cột phải, danh sách còn nguyên'); await pg.click('#ben .dan button')
    # 30/12 góp ý của Hào: không giấu việc nghiêm trọng, mảng chưa ai canh phải nói ra, ẩn chưa phải là đã xong
    M = lambda: pg.evaluate("Object.fromEntries(__bd.cacMang().map(x=>[x.m.ten,x.chu]))"); m = await M(); kt(m['Vận hành'] == '1 việc gấp' and m['Pháp lý'] == '1 việc gấp' and m['Công nghệ'] == 'ổn' and 'Marketing' not in m, 'phạm vi kiểm soát: có việc gấp, ổn, chưa theo dõi %s' % m)
    r = await pg.evaluate("""()=>{const S=__bd.S,han=S.han,so=S.so.viec_gap,luc=S.luc,o=()=>Object.fromEntries(__bd.cacMang().map(x=>[x.m.ten,x.chu])),kq={};
      S.han={...han,han:Array.from({length:8},(_,i)=>({id:'q'+i,ten:'Hạn gấp '+'abcdefgh'[i],ngay:han.hom,con:0,viec:''}))};__bd.veGiu();kq.gap=[...document.querySelectorAll('#nay .nay-viec>.nay-khoi:first-child .nay-ds>li')].filter(x=>x.textContent.includes('Hạn gấp')).length;S.han=han;
      S.so.viec_gap={ds:[],an:[{muc:'do',nhom:'Máy booth',tieu:'The Cabin mất kết nối',noi_dung:''}]};__bd.veGiu();kq.an=o()['Vận hành'];kq.anChu=document.querySelector('#nay .an').textContent;
      S.so.viec_gap={ds:[{muc:'vang',nhom:'Hệ thống',tieu:'Không đọc được phần chốt ca',noi_dung:'x',viec_can_lam:''}]};__bd.veGiu();kq.doc=o()['Nhân sự'];kq.cot=document.querySelector('#ben').textContent.includes('chốt ca');
      S.so.viec_gap={ds:[]};S.luc=Date.now()-18e5;kq.cu=o()['Công nghệ'];S.luc=luc;delete S.so.viec_gap;kq.trong=o()['Công nghệ'];S.so.viec_gap=so;__bd.veGiu();return kq}""")
    kt(r['gap'] == 8, 'tám việc tới hạn hôm nay: hiện đủ cả tám'); kt(r['an'] == 'đã ẩn 1, còn lỗi' and 'The Cabin' in r['anChu'], 'bấm ẩn mà còn lỗi: không hiện là ổn (%s)' % [r['an'], r['anChu']]); kt(r['doc'] == 'chưa đọc được' and r['cot'] and r['cu'] == 'số cũ' and r['trong'] == 'chưa đọc được', 'đọc hỏng, số cũ, thiếu số: không bao giờ hiện là ổn %s' % r)
    await pg.click('#nay li:has-text("The Cabin mất kết nối") .vao'); g = await pg.input_value('.giao textarea'); kt(g.startswith('Xử lý: The Cabin mất kết nối. ') and 'Gọi CN3' in g and await pg.input_value('.giao select') == 'cn3', 'Giao Claude: điền sẵn việc và bối cảnh (%s)' % g); await K['chup'](pg, 'bd-nay-giao', False)
    await pg.click('#ben button:text-is("Giao việc")'); await pg.wait_for_timeout(500); kt(len(KHO['giao']) == 1 and 'The Cabin mất kết nối' in await T(pg) and 'Đã giao' in await T(pg), 'giao rồi: dòng vẫn còn, ghi Đã giao chứ không biến mất'); await pg.click('#ben .dan button'); KHO['giao'] = []
    kt(await pg.locator('#nay a.vao:text-is("Mở luồng")').count() > 0, 'việc có luồng: bấm Mở luồng ngay trên dòng'); await pg.click('.nay-mang button:has-text("Vận hành")'); kt(await pg.is_visible('#bd') and 'Vận hành' in await pg.inner_text('#ben'), 'bấm một lĩnh vực: mở các phần của nó trên Bản đồ'); await pg.click('#nn')
    # 30/12 gom Tổng quan: đủ số, mở từng máy, đổi kỳ và chi nhánh, phương án, ẩn hôm nay
    kt(not await pg.is_visible('.dt-ba') and 'tiền mặt' in await pg.inner_text('.dt-them summary'), 'Doanh thu: phần chi tiết gập trong một dòng có tóm tắt'); await pg.click('.dt-them summary'); await pg.evaluate("__bd.veGiu()")
    x = await pg.inner_text('#nay .nay-phu'); kt(all(t in x for t in ('CN1', 'CN2', 'CN3', 'Phiên', 'TB mỗi phiên', 'Mã ưu đãi', 'Tiền mặt', 'Chuyển khoản', '7 ngày gần nhất', 'Theo giờ', 'Self-booth hôm nay', 'Đối soát ca', 'Hoá đơn chi')) and await pg.is_visible('#tq'), 'Doanh thu: mở chi tiết thì đủ mọi mục của Tổng quan, tự làm mới vẫn mở')
    kt(re.sub(r'\D', '', await pg.inner_text('.dt-tong b')) == '190000' and [re.sub(r'\D', '', t) for t in await pg.locator('.dt-cn summary>b').all_inner_texts()] == ['110000', '0', '80000'], 'Doanh thu hôm nay: đúng tổng và từng chi nhánh, không đếm hai lần')
    # 01/01 (Hào "chỉ nên so với hôm qua thôi"): khối Doanh thu và số đầu trang cùng so hôm qua tới cùng giờ, không lẫn tuần trước hay phần sau giờ này; hôm qua ít lượt quá thì nói rõ
    r = await pg.evaluate("""()=>{const H=__bd.H,cu=H.ds,d=new Date(),ng=n=>{const x=new Date(d);x.setDate(x.getDate()-n);return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)},p=(n,h,tm,k)=>Array.from({length:k},()=>({luc:ng(n)+' '+h,cn:'CN1',phong:'The Velvet Noir',tm,ck:0,giam:0}));
      const xem=ds=>{H.ds=ds;__bd.veSo();__bd.veGiu();return [document.querySelector('.dt-tong .pt').textContent,document.querySelector('.dt-tong').nextSibling.textContent.split('.')[0],document.querySelector('.dt-cn summary .pt').textContent,document.querySelector('#so').textContent.includes('so hôm qua'),[...document.querySelectorAll('.dt-h3')].some(x=>x.textContent.includes('so với 7 ngày trước'))]};
      const nen=[...p(7,'00:00:01',900000,9),...p(1,'23:59:59',500000,5),...p(0,'00:00:01',150000,6)],ra=[xem([...nen,...p(1,'00:00:01',100000,6)]),xem([...nen,...p(1,'00:00:01',100000,4)]),xem([...nen,...p(1,'00:00:01',0,6)])];H.caHong=true;ra.push(xem([...nen,...p(1,'00:00:01',100000,6)]));H.caHong=false;H.ds=cu;__bd.veSo();__bd.veGiu();return ra}""")
    kt(r == [['+50%', 'So với hôm qua cùng giờ', '+50%', True, True], ['', 'Hôm qua tới giờ này chưa đủ số để so sánh', '', False, True], ['', 'Hôm qua tới giờ này chưa đủ số để so sánh', '', False, True], ['', 'Chưa so sánh', '', False, False]], 'Hôm nay so hôm qua cùng giờ %s' % r)
    await pg.click('.dt-cn summary >> nth=0'); x = await pg.inner_text('.dt-cn details >> nth=0'); kt('The Velvet Noir' in x and 'The Elevator' in x and 'mất kết nối 8 giờ' in x, 'mở một chi nhánh: thấy từng máy và tình trạng')
    await pg.evaluate("__bd.veGiu()"); kt(await pg.locator('.dt-cn details[open]').count() == 1, 'tự làm mới: chi nhánh đang mở vẫn mở %s' % await pg.evaluate("[...document.querySelectorAll('.dt-cn details')].map(x=>x.open)"))
    await pg.select_option('.dt-loc select >> nth=0', 'qua'); await pg.wait_for_timeout(700); kt(re.sub(r'\D', '', await pg.inner_text('.dt-tong b')) == '580000' and 'Thêm theo chốt ca' in await pg.locator('.dt-cn').text_content(), 'xem hôm qua: ca đã chốt lấy số Chốt ca')
    await pg.select_option('.dt-loc select >> nth=1', 'CN3'); await pg.wait_for_timeout(200); kt(await pg.locator('.dt-cn summary').count() == 1 and re.sub(r'\D', '', await pg.inner_text('.dt-tong b')) == '80000', 'chọn một chi nhánh: chỉ còn số chi nhánh đó')
    await pg.select_option('.dt-loc select >> nth=0', 'thang'); await pg.wait_for_timeout(700); kt('Từng ngày trong tháng' in await pg.inner_text('.nay-phu'), 'tháng này: có biểu đồ từng ngày'); await pg.select_option('.dt-loc select >> nth=0', 'nay'); await pg.select_option('.dt-loc select >> nth=1', ''); await pg.wait_for_timeout(300)
    await pg.click('#an'); kt(await pg.evaluate("[...document.querySelectorAll('.nay-phu [title]')].every(x=>!/\\d{2}đ/.test(x.title))&&[...document.querySelectorAll('.nay-phu *')].filter(x=>!x.children.length&&/\\dđ/.test(x.textContent)).every(x=>x.closest('.tien'))"), 'Ẩn tiền: không số tiền nào lọt ra, kể cả chữ khi rê chuột'); await pg.click('#an')
    dv = [l for l, v in K['PHIEN_GIA'].get('pxGoi', [])].count('pxDuyet')   # bài /booth chạy trước cũng đã duyệt một phương án
    px = pg.locator('#nay li:has-text("The Cabin mất kết nối") .pxDau'); kt(await px.count() == 1 and [l for l, v in K['PHIEN_GIA'].get('pxGoi', [])].count('pxDuyet') == dv, 'việc đỏ có phương án soạn sẵn, chưa duyệt thì không làm gì'); await px.click(); kt(await pg.is_visible('#nay .pxThan .n.chinh'), 'mở phương án: có nút Duyệt')
    await pg.click('#nay .pxThan .n.chinh'); await pg.wait_for_timeout(400); kt('Đã duyệt' in await pg.inner_text('#nay li:has-text("The Cabin mất kết nối") .o-px') and [l for l, v in K['PHIEN_GIA']['pxGoi']].count('pxDuyet') == dv + 1, 'duyệt phương án ngay trên màn này: gửi đúng một lần')
    await pg.click('#nay li:has-text("Ca 1 CN2 chưa chốt") .vao.mo'); await pg.wait_for_timeout(400); kt('vg|Ca 1 CN2 chưa chốt' in K['PHIEN_GIA'].get('vgan', set()) and await pg.locator('#nay .nay-ds li:has-text("Ca 1 CN2 chưa chốt")').count() == 0 and 'Ca 1 CN2 chưa chốt' in await pg.inner_text('#nay .an'), 'Ẩn hôm nay: hết ở danh sách, vẫn được nhắc là còn lỗi')
    await pg.click('.dt-cn button:has-text("The Velvet Noir")'); await pg.wait_for_timeout(2500)
    f = [x for x in pg.frames if x.url.endswith('/booth/#ph') or '/booth/' in x.url and 'ban-do' not in x.url]; kt(f and await f[0].evaluate("PH_PHONG") == 'The Velvet Noir', 'bấm một máy: mở Phiên chụp lọc đúng máy đó'); await pg.click('button:text-is("Về Hôm nay")'); await pg.wait_for_timeout(300); kt('Hạn' in await pg.inner_text('#ben h2 >> nth=0'), 'về Hôm nay: cột phải trở lại là hạn')
    # sửa hạn tại chỗ
    await pg.click('#ben button:has-text("009/BC/2020")'); await pg.fill('.sua-han input', '2027-01-14'); await pg.evaluate("__bd.veGiu()"); kt(await pg.input_value('.sua-han input') == '2027-01-14', 'số mới về không xoá ngày đang gõ'); await pg.click('.sua-han button:text-is("Lưu ngày")'); await pg.wait_for_timeout(500); kt(KHO['sua'].get(54) == {'id': 54, 'cu_han': (n + datetime.timedelta(days=20)).isoformat(), 'het_han': '2027-01-14'} and not await pg.is_visible('.sua-han'), 'sửa ngày hết hạn ngay tại đây %s' % KHO['sua'])
    await pg.click('#ben button:has-text("Giấy phép mẫu")'); await pg.click('.sua-han button:text-is("Không có hạn")'); await pg.wait_for_timeout(500); kt(KHO['sua'].get(109) == {'id': 109, 'cu_han': '', 'nghia_vu': 'Không có hạn'} and 'Giấy phép mẫu' not in await C(pg), 'giấy tờ không có hạn: bấm một lần, không hỏi lại')
    await pg.click('#ben button:has-text("Xem tới 90 ngày")'); kt('Hạn xa mẫu' in await C(pg), 'xem tới 90 ngày')
    # có gì đổi từ lần trước
    await pg.evaluate("()=>{const x=JSON.parse(localStorage.mfbd_xem);x.luc-=864e5;delete x.v['x-1'];x.v['x-ngay'][0]='lam';for(const k in x.v)if(k.startsWith('giao-'))delete x.v[k];x.v['cu']=['lam','Việc đã dọn <i>x</i>'];localStorage.mfbd_xem=JSON.stringify(x)}"); await pg.goto('about:blank'); await pg.goto('http://127.0.0.1:%d%s' % (K['CONG'], U)); await pg.wait_for_timeout(1300)
    d = await pg.evaluate('__bd.tuLanTruoc().map(x=>x[0]+": "+x[1])'); kt(d == ['Mới chờ anh: Việc xếp hàng 1', 'Đã lên: Việc theo dõi có ngày', 'Đã xong: Việc đã dọn <i>x</i>'] and await pg.locator('#nay .nay-doi i').count() == 0, 'từ lần xem trước: đúng thứ đã đổi %s' % d)
    # hỏng thì nói rõ
    KHO['nay_hong'] = True; await pg.reload(); await pg.wait_for_timeout(1300); c = await C(pg); kt('Chưa đọc được: Hạn và sổ chứng từ' in c and 'Không thiếu gì' not in c and 'Cần anh' in await T(pg), 'phần hạn hỏng: ghi rõ chưa đọc được, phần khác vẫn hiện'); KHO['nay_hong'] = False
    # 30/12 soát độc lập trước khi lên thật
    n3 = (n - datetime.timedelta(days=3)).isoformat(); K['PHIEN_GIA']['caThem'] = [{'cn': 'CN2', 'ngay': n3, 'ca': 'Ca 1', 'tu': n3 + ' 10:00:00', 'den': n3 + ' 13:30:00', 'tm': 70000, 'ck': 0}]
    await pg.reload(); await pg.wait_for_timeout(1800); kt(await pg.evaluate("d=>gom(__bd.H.ds.filter(p=>p.them&&p.luc.slice(0,10)===d)).dt", n3) == 70000, 'ca chốt của ngày giáp ranh: chỉ cộng một lần')
    KHO['hong'] = ['so_loi', 'lech_tien']; bn = os.path.join(tempfile.gettempdir(), 'bd-nay-thu.json'); json.dump({'hom': n.isoformat(), 'hong': ['Hạn giấy tờ', 'Sổ chứng từ'], 'thieu': [], 'han': []}, open(bn, 'w')); os.environ['BD_NAY'] = bn; K['PHIEN_GIA']['caHong'] = True
    await pg.reload(); await pg.wait_for_timeout(1500); m = await M(); c = await C(pg); kt(m['Công nghệ'] == 'chưa đọc được' and m['Pháp lý'] != 'ổn' and 'Không có hạn nào' not in c and 'Chốt ca' in c and 'số có thể thiếu' in await T(pg), 'từng phần đọc hỏng: lĩnh vực đó không hiện ổn, doanh thu nói rõ đang thiếu Chốt ca %s' % m)
    KHO['hong'] = []; K['PHIEN_GIA'].update(caHong=False, caThem=[]); json.dump({'hom': n.isoformat(), 'hong': [], 'thieu': [], 'han': [{'id': 'tc|x', 'ten': 'Đóng bảo hiểm mẫu', 'ngay': n.isoformat(), 'con': 0, 'viec': 'Khoảng 5,2 triệu, đã trả 60.000đ', 'cn': '', 'tc': 1}, {'id': 'ct54', 'ten': 'Báo cáo mẫu', 'ngay': (n + datetime.timedelta(days=20)).isoformat(), 'con': 20, 'viec': 'Phí 1,5 triệu', 'cn': ''}]}, open(bn, 'w'))
    await pg.reload(); await pg.wait_for_timeout(1500); LOT = "[...document.querySelectorAll('#nay .tien,#ben .tien')].map(x=>x.textContent).filter(x=>/5,2 triệu|60\\.000đ|1,5 triệu/.test(x)).length"; kt(await pg.evaluate(LOT) == 3 and 'Khoảng 5,2 triệu, đã trả 60.000đ' in await T(pg), 'Ẩn tiền: số tiền nằm trong câu cũng mờ, câu chữ không đổi')
    await pg.fill('.giao textarea', 'Chữ anh đang gõ dở'); await pg.click('#nay button:has-text("Giao Claude") >> nth=0'); kt(await pg.input_value('.giao textarea') == 'Chữ anh đang gõ dở', 'Giao Claude khi ô đang có chữ: không xoá'); await pg.click('.giao button:text-is("Thôi")')
    await pg.click('#nay button:has-text("Giao Claude") >> nth=0'); await pg.click('#nay button:has-text("Giao Claude") >> nth=1'); kt((await pg.input_value('.giao textarea')).startswith('Xử lý: '), 'chữ điền sẵn chưa sửa thì đổi sang việc khác được'); await pg.click('.giao button:text-is("Thôi")')
    await pg.click('#ben button:has-text("Báo cáo mẫu")'); await pg.fill('.sua-han input', '2027-06-30'); await pg.evaluate("document.activeElement.blur();__bd.veGiu()"); kt(await pg.input_value('.sua-han input') == '2027-06-30', 'chọn ngày rồi bấm ra ngoài: tự làm mới không trả về ngày cũ'); await pg.click('.sua-han button:text-is("Thôi")')
    x = await pg.evaluate("async()=>{const d=document.createElement('p');d.innerHTML='<b>Trả 5,2 triệu cho bên A</b><i>còn 60.000đ</i>';document.querySelector('#ben').append(d);let n=0;const m=new MutationObserver(()=>{if(++n>20)d.remove()});m.observe(d,{childList:true,subtree:true});await new Promise(r=>setTimeout(r,400));const kq=[n,d.isConnected,d.querySelectorAll('.tien').length,d.textContent];m.disconnect();d.remove();return kq}")
    kt(x[0] <= 3 and x[1:] == [True, 2, 'Trả 5,2 triệu cho bên Acòn 60.000đ'], 'bọc số tiền ở đoạn chữ cuối cột: bọc một lần rồi dừng %s' % x)
    del os.environ['BD_NAY']; await pg.reload(); await pg.wait_for_timeout(1300)
    # đi về bản đồ, làm việc xong về đúng màn cũ
    await pg.click('#nb'); kt(await pg.is_visible('#bd') and not await pg.is_visible('#nay') and await pg.get_attribute('#nb', 'aria-pressed') == 'true', 'nút Bản đồ'); await pg.click('#tq'); await pg.wait_for_timeout(700); await pg.click('.lv-dau .phai button:text-is("Về bản đồ")'); await pg.click('#nn'); kt(await pg.is_visible('#nay') and await pg.get_attribute('#nn', 'aria-pressed') == 'true', 'mở Tổng quan rồi về lại Hôm nay')
    await pg.click('#tq'); await pg.wait_for_timeout(500); dang = await pg.evaluate("['nb','tq','nn'].map(i=>document.getElementById(i).getAttribute('aria-pressed')).join()"); await pg.click('#nn'); await pg.wait_for_timeout(300); kt(dang == 'false,true,false' and await pg.is_visible('#nay'), 'từ Tổng quan bấm Hôm nay: về thẳng, mỗi lúc chỉ một nút sáng %s' % dang)
    await pg.click('#chuong'); kt('Máy chủ báo' in await C(pg) and await pg.is_visible('#nay'), 'chuông: mở danh sách cảnh báo'); await pg.click('#nn')
    await pg.click('#kinh'); kt(await pg.is_visible('#tim') and await pg.evaluate("document.activeElement.id") == 'tim', 'kính lúp: mở ô tìm'); await pg.click('#ten'); await pg.wait_for_timeout(300); kt(not await pg.is_visible('#tim'), 'bỏ trống ô tìm thì tự gập')
    await pg.reload(); await pg.wait_for_timeout(1300); await pg.select_option('.xep', 'han'); v = await pg.evaluate("[...document.querySelectorAll('.the-ds .chu>b')].map(x=>x.textContent)"); kt(v[0].startswith('Đóng bảo hiểm T10') and 'The Cabin' in v[1], 'xếp theo hạn: việc trễ lên đầu, chuyện đỏ ở tiệm tính như hạn hôm nay %s' % v[:3]); await pg.select_option('.xep', 'muc')
    r = await pg.evaluate("""()=>{const c={chi_nhanh:[{go_live_booth:'2026-12-09 10:48'},{go_live_booth:'2026-12-14 11:44'}],van_phong:{tai_chinh:{ngay_le:['2027-01-01'],ngay_dac_biet:{'12-24':1,'12-25':1},tet_mo:[['2027-02-05','2027-02-12']]}}};return [cungThu(c,'2026-12-30'),cungThu(c,'2027-01-08'),cungThu(c,'2027-02-15'),cungThu(c,'2026-12-20'),chuCungThu(['2026-12-23','2026-12-16'])]}""")
    kt(r == [['2026-12-23', '2026-12-16'], ['2026-12-18'], ['2027-02-01', '2027-01-25', '2027-01-18', '2027-01-11'], [], '2 thứ Tư trước'], 'so cùng thứ: bỏ ngày lễ, ngày Tết, ngày chưa đủ 3 chi nhánh %s' % r)
    await xong(pg, 'hôm nay'); os.remove(os.environ.pop('BD_VIEC')); KHO.update(sua={}, giao=[])


async def hom_nay_soat(b, K, mo, xong):
    """01/01 hai người soát độc lập màn Hôm nay: mỗi lỗi tìm ra có một bài ở đây."""
    kt = K['kt']; G = K['PHIEN_GIA']; U = '/booth/ban-do/'; T = lambda pg: pg.inner_text('#nay'); C = lambda pg: pg.inner_text('#ben'); n = datetime.date.today(); ng = lambda d: (n + datetime.timedelta(days=d)).isoformat()
    KHO.update(giao=[], sua={}, tick={}, hong=[]); pg = await mo(U, (1366, 900), nay=True)
    # phần nào đọc hỏng thì không lĩnh vực liên quan nào được hiện ổn
    r = await pg.evaluate("""()=>{const S=__bd.S,H=__bd.H,so=S.so.viec_gap,o=()=>Object.fromEntries(__bd.cacMang().map(x=>[x.m.id,x.muc])),kq={};
      const ten={'máy booth':['vh'],'việc nền':['vh','tc','cn'],'dịch vụ':['tc','cn'],'dự phòng':['tc'],'lược đồ D1':['cn'],'bản app':['cn'],'chép chốt ca':['tc','vh','ns'],'hỏi đáp NV':['ns'],'sổ lỗi':['vh','cn'],'văn phòng':['tc','pl','ns','hd'],'phần mới chưa biết tên':['tc','vh','cn','ns','pl','hd']};
      for(const k in ten){S.so.viec_gap={ds:[{muc:'vang',nhom:'Hệ thống',tieu:'Không đọc được phần '+k,noi_dung:'x',viec_can_lam:''}]};const t=o();kq[k]=ten[k].filter(i=>t[i]==='on')}
      S.so.viec_gap={ds:[]};H.phHong=true;kq.ph=['tc','vh'].filter(i=>o()[i]==='on');H.phHong=false;H.mayHong=true;kq.may=['vh'].filter(i=>o()[i]==='on');H.mayHong=false;
      S.so.viec_gap={ds:[{muc:'vang',nhom:'Hệ thống',tieu:'Một nhắc nhẹ',noi_dung:'',viec_can_lam:''}]};kq.nhe=__bd.cacMang().filter(x=>x.muc==='vang').map(x=>x.chu);S.so.viec_gap=so;__bd.veGiu();return kq}""")
    nhe = r.pop('nhe'); kt(not any(r.values()), 'đọc hỏng từng phần: không lĩnh vực liên quan nào hiện ổn %s' % r); kt(nhe == ['1 việc nhỏ'], 'chỉ có nhắc nhẹ: nói ra, không ghi ổn %s' % nhe)
    # doanh thu, máy booth không đọc được
    G.update(phHong=True, mayHong=True); await pg.reload(); await pg.wait_for_timeout(1500); s = await T(pg); c = await C(pg); kt('Chưa đọc được doanh thu' in s and 'Đang lấy số' not in s and 'Doanh thu' in c.split('Chưa đọc được')[-1], 'doanh thu hỏng từ đầu: nói chưa đọc được, không ghi đang lấy mãi')
    G.update(phHong=False); await pg.reload(); await pg.wait_for_timeout(1500); s = await T(pg); kt('0 máy chạy' not in s and 'máy chạy' not in s and 'Máy booth' in await C(pg), 'danh sách máy hỏng: không ghi 0 máy chạy'); G.update(mayHong=False)
    # giấy tờ: hai hợp đồng khác số, quá hạn, cũ nhiều năm; sửa ngày ngay trong Cần anh
    bn = os.path.join(tempfile.gettempdir(), 'bd-nay-soat.json'); h = lambda i, ten, d, viec='', **k: dict({'id': i, 'ten': ten, 'ngay': ng(d), 'con': d, 'viec': viec, 'cn': ''}, **k)
    json.dump({'hom': n.isoformat(), 'hong': [], 'thieu': [], 'han': [h('ct1', 'Hợp đồng dịch vụ số 01/2026', 9), h('ct2', 'Hợp đồng dịch vụ số 02/2026', 12), h('ct3', 'Giấy quá hạn mẫu', -2), h('ct4', 'Giấy cũ nhiều năm mẫu', -900), h('ct5', 'Giấy tới hạn mẫu', 1, 'Trả 1tr2 hoặc 10.20 / 10 USD, tức 260.000 VND'), h('tc|a', 'Đóng bảo hiểm T10/2026', 5, tc=1), h('tc|b', 'Đóng bảo hiểm T11/2026', 8, tc=1)]}, open(bn, 'w')); os.environ['BD_NAY'] = bn
    await pg.reload(); await pg.wait_for_timeout(1500); c = await C(pg); kt('số 01/2026' in c and 'số 02/2026' in c and 'T10, T11/2026' in c, 'hai hợp đồng khác số là hai dòng, bảo hiểm nhiều tháng gộp một dòng')
    v = await pg.evaluate("__bd.viecAnh().map(x=>x.ten)"); kt(v.index('Giấy cũ nhiều năm mẫu') > v.index('Giấy tới hạn mẫu') and v.index('Giấy quá hạn mẫu') < v.index('Giấy cũ nhiều năm mẫu'), 'giấy hết hạn nhiều năm không đẩy việc hôm nay xuống %s' % v)
    await pg.click('#nay li:has-text("Giấy quá hạn mẫu") .than'); await pg.fill('#nay .sua-han input', ng(300)); await pg.evaluate("document.activeElement.blur();__bd.veGiu()"); kt(await pg.input_value('#nay .sua-han input') == ng(300), 'giấy quá hạn: sửa ngày ngay trong Cần anh, tự làm mới không mất ngày đang gõ')
    KHO['sua_trung'] = True; await pg.click('#nay .sua-han button:text-is("Lưu ngày")'); await pg.wait_for_timeout(500); kt(3 not in KHO['sua'] and not await pg.is_visible('.sua-han') and 'sửa ở chỗ khác' in await pg.inner_text('body'), 'người khác vừa sửa giấy này: không đè, nói rõ'); KHO['sua_trung'] = False
    await pg.click('#nay li:has-text("Giấy quá hạn mẫu") .than'); await pg.fill('#nay .sua-han input', ng(300)); await pg.click('#nay .sua-han button:text-is("Lưu ngày")'); await pg.wait_for_timeout(500); kt(KHO['sua'].get(3) == {'id': 3, 'cu_han': ng(-2), 'het_han': ng(300)}, 'lưu kèm ngày cũ để máy chủ so %s' % KHO['sua'])
    # ẩn tiền: câu chữ, chữ điền sẵn, tải lại trang
    LO = "[...document.querySelectorAll('#nay,#ben,#tay')].map(x=>{const c=x.cloneNode(true);c.querySelectorAll('.tien').forEach(y=>y.remove());return c.textContent}).join(' ')"
    await pg.click('#an'); await pg.wait_for_timeout(200); s = await pg.evaluate(LO); kt(not re.search(r'1tr2|10\.20|USD|260\.000', s), 'Ẩn tiền: 1tr2, USD, VND cũng mờ'); await pg.click('#nay li:has-text("Giấy tới hạn mẫu") button:has-text("Giao Claude")'); g = await pg.input_value('.giao textarea'); kt('•••' in g and not re.search(r'1tr2|USD|260', g), 'Ẩn tiền: chữ điền sẵn không lộ số (%s)' % g)
    await pg.click('#ben button:text-is("Giao việc")'); await pg.wait_for_timeout(500); x = KHO['giao'][-1]; kt('Trả 1tr2 hoặc 10.20 / 10 USD, tức 260.000 VND' in (x['mo'] or x['ten']) and re.fullmatch('m[0-9a-z]{6,11}', x['goc']), 'gửi đi thì trả lại đúng số, kèm mã giấy %s' % x)
    await pg.reload(); await pg.wait_for_timeout(1500); kt(await pg.evaluate("document.querySelector('#app').classList.contains('an')") and await pg.get_attribute('#an', 'aria-pressed') == 'true', 'Ẩn tiền còn nguyên sau khi tải lại'); await pg.click('#an')
    # Đã giao nhận theo mã giấy, không theo tên
    kt('Đã giao' in await pg.inner_text('#nay li:has-text("Giấy tới hạn mẫu")') and 'Đã giao' not in await pg.inner_text('#nay li:has-text("Giấy quá hạn mẫu")'), 'Đã giao: đúng giấy đó')
    d = json.load(open(bn)); d['han'][4]['ten'] = 'Tên khác rồi'; d['han'].append(h('ct9', 'Giấy tới hạn mẫu', 1)); json.dump(d, open(bn, 'w')); await pg.reload(); await pg.wait_for_timeout(1500); kt('Đã giao' in await pg.inner_text('#nay li:has-text("Tên khác rồi")') and 'Đã giao' not in await pg.inner_text('#nay li:has-text("Giấy tới hạn mẫu")'), 'đổi tên vẫn nhận ra đã giao, giấy khác trùng tên thì không')
    # người đọc lại phần sửa 01/01: bốn lỗi do chính bản sửa gây ra
    d = json.load(open(bn)); giu = d['han']; d['han'] = [h('ct%d' % (20 + i), 'Giấy lâu năm %s' % 'abcdef'[i], -40 - i) for i in range(6)] + [h('ct5', 'Giấy tới hạn mẫu', 1)]; json.dump(d, open(bn, 'w')); await pg.reload(); await pg.wait_for_timeout(1500)
    for xep in ('han', 'muc'):
        await pg.select_option('.xep', xep); s = (await T(pg)).split('Khác thường')[0]; kt('The Cabin mất kết nối' in s and 'Giấy tới hạn mẫu' in s and all('Giấy lâu năm ' + c in s for c in 'abcdef'), 'xếp kiểu %s: nhiều giấy hết hạn lâu không che mất máy hỏng và giấy tới hạn, cũng không bị giấu' % xep)
    d['han'] = [h('ct31', 'Giấy hai số tiền', 1, 'Nộp 500.000đ, còn nợ 2.000.000đ'), h('ct32', 'Giấy khác hẳn', 1), h('ct33', 'Giấy tự làm', 1)]; json.dump(d, open(bn, 'w')); await pg.reload(); await pg.wait_for_timeout(1500); await pg.click('#an')
    GIAO = '#ben button:text-is("Giao việc")'; O = '.giao textarea'; BAM = lambda t: '#nay li:has-text("%s") button:has-text("Giao Claude")' % t; cuoi = lambda: KHO['giao'][-1]['mo'] or KHO['giao'][-1]['ten']
    await pg.click(BAM('Giấy hai số tiền')); g = await pg.input_value(O); i = g.index(', còn nợ'); await pg.fill(O, 'Xử lý: Giấy hai số tiền' + g[i:]); await pg.click(GIAO); await pg.wait_for_timeout(500); kt(cuoi() == 'Xử lý: Giấy hai số tiền, còn nợ 2.000.000đ', 'đang ẩn tiền, xoá bớt câu rồi giao: số còn lại vẫn đúng (%s)' % cuoi())
    await pg.evaluate("__bd.veGiu()"); await pg.click('#nay li:has-text("Giấy hai số tiền") a, #nay li:has-text("Giấy hai số tiền") .vao >> nth=0'); await pg.wait_for_timeout(300); await pg.click('#ben button:text-is("Sửa")'); kt('2.000.000' not in await pg.input_value(O) and '•••' in await pg.input_value(O), 'đang ẩn tiền, sửa việc đã giao: ô không lộ số'); await pg.click('#an'); kt('còn nợ 2.000.000đ' in await pg.input_value(O) and '\u200b' not in await pg.input_value(O), 'hiện tiền: ô trả lại số thật'); await pg.click('#an'); kt('2.000.000' not in await pg.input_value(O), 'điền sẵn rồi mới ẩn: ô cũng che'); await pg.click('#an'); await pg.click('.giao button:text-is("Thôi")')
    await pg.click('#an'); await pg.click(BAM('Giấy khác hẳn')); await pg.fill(O, 'Trả 700.000đ hồ sơ, 12 đồng hồ'); await pg.click('#an'); await pg.click('#an'); m = len(KHO['giao']); await pg.click(O); await pg.fill(O, (await pg.input_value(O)).replace(' hồ sơ, 12 đồng hồ', '')); await pg.keyboard.press('End'); await pg.keyboard.press('Backspace'); await pg.click(GIAO); await pg.wait_for_timeout(400); kt(len(KHO['giao']) == m and 'sửa dở' in await pg.inner_text('body'), 'xoá dở một chỗ che: không gửi, báo gõ lại số'); await pg.click('#an'); await pg.fill(O, 'Trả 700.000đ cho bên A'); await pg.click('#an'); g = await pg.input_value(O); i = g.index('•••') + 3
    for v in range(-3, 18): await pg.fill(O, g[:i + v] + g[i + v + 1:]); await pg.click(GIAO)
    for v in (g[:i - 3] + g[i:], g[:i - 3] + '•' + g[i:], g[:i - 1] + g[i + 18:], g[:i - 2] + g[i + 18:]): await pg.fill(O, v); await pg.click(GIAO)
    await pg.wait_for_timeout(300); kt(len(KHO['giao']) == m and g[i + 18] == ' ', 'mất bất kỳ ký tự nào của chỗ che, kể cả dấu chấm nhìn thấy, cũng không gửi')
    # chép chỗ che sang tab khác đã che sẵn số khác ở cùng thứ tự: không được thành số của tab kia
    p2 = await mo('/booth/ban-do/', (1366, 768), nay=True); await p2.click(BAM('Giấy khác hẳn')); await p2.fill(O, ' '.join('Nộp %d.000.000đ' % k for k in range(1, 40))); await p2.click('#an'); await p2.fill(O, g); await p2.click(GIAO); await p2.wait_for_timeout(300); x = len(KHO['giao']) == m and 'sửa dở' in await p2.inner_text('body'); await p2.click('#an'); kt(x and '000.000đ' not in await p2.input_value(O) and '•••' in await p2.input_value(O), 'dán chỗ che sang tab khác: không thành số khác, không gửi được'); await p2.close(); await pg.click('#an'); await pg.click('.giao button:text-is("Thôi")')
    await pg.fill(O, 'Nộp 500k hồ sơ | Trả 5 triệu hồng | 12 đồng hồ | 2 đồng hồ giá 90 đồng | 1 234 567 USD | VND 1 234 567 | $1 234 567 | 12 500 000,5 đ | CN3 120 000 tỷ | 2x500 000đ | 1234 567đ'); await pg.click('#an'); x = re.sub('[\u200b-\u200d\u2060]', '', await pg.input_value(O)); await pg.click('#an'); await pg.click('.giao button:text-is("Thôi")'); kt(x == 'Nộp ••• hồ sơ | Trả ••• hồng | 12 đồng hồ | 2 đồng hồ giá ••• | ••• | ••• | ••• | ••• | CN3 ••• | ••• | 1234 •••', 'che đúng tiền, không che đồng hồ (%s)' % x)
    await pg.click('#an'); await pg.click(BAM('Giấy khác hẳn')); await pg.fill(O, 'Việc trong tuần\n• Kiểm tra máy\n• Lau kính'); m = len(KHO['giao']); await pg.click(GIAO); await pg.wait_for_timeout(400); kt(len(KHO['giao']) == m + 1, 'đang ẩn tiền, gạch đầu dòng bằng dấu chấm tròn: vẫn giao được'); KHO['giao'].pop(); await pg.click('#an')
    # hai lần hỏi chồng nhau: câu hỏi gửi sau thắng, dù câu trước về trước hay về sau
    for thu in ((0, 1), (1, 0)):
        so = {'n': 0}; cho = [asyncio.Event(), asyncio.Event()]; goc_v = None
        async def chong(route):
            if 'bdViec' not in (route.request.post_data or '') or so['n'] > 1: return await route.fallback()
            i = so['n']; so['n'] += 1; await cho[i].wait(); v = json.loads(json.dumps(goc_v)); v['viec'][0]['ten'] = 'Bản hỏi lần %d' % i; await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': await route.request.header_value('origin') or '*', 'Access-Control-Allow-Credentials': 'true'}, body=json.dumps({'ok': True, 'd': v}))
        goc_v = await pg.evaluate("({viec:__bd.S.congviec,ghim:__bd.S.ghim,vpHong:false})"); await pg.route('https://api.mirafilm.vn/**', chong)
        for _ in range(2): await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(120)
        for i in thu: cho[i].set(); await pg.wait_for_timeout(250)
        kt(so['n'] == 2 and await pg.evaluate("__bd.S.congviec[0].ten") == 'Bản hỏi lần 1', 'hai lần làm mới chồng nhau, về theo thứ tự %s: giữ bản hỏi sau' % (thu,)); await pg.unroute('https://api.mirafilm.vn/**', chong)
    # ẩn một nhóm dòng mà máy chủ chỉ ẩn được dòng đầu
    async def an_dau(route): await (route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': await route.request.header_value('origin') or '*', 'Access-Control-Allow-Credentials': 'true'}, body='{"ok":false,"err":"Máy chủ thử lỗi"}') if 'viecGapAn' in (route.request.post_data or '') and 'hai' in route.request.post_data else route.fallback())
    await pg.route('https://api.mirafilm.vn/**', an_dau); await pg.evaluate("__bd.S.so.viec_gap={ds:['mot','hai'].map(ma=>({ma,muc:'do',nhom:'Máy booth',tieu:'Lỗi nhóm thử',noi_dung:ma,viec_can_lam:''})),an:[]};__bd.veGiu()"); await pg.click('#nay li:has-text("Lỗi nhóm thử") .vao.mo'); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__bd.S.so.viec_gap.ds.map(x=>x.ma).join(),__bd.S.so.viec_gap.an.length]"); kt(r == ['hai', 1] and 'Mới ẩn được 1/2' in await pg.inner_text('body'), 'ẩn nhóm dòng, hỏng giữa chừng: bỏ đúng dòng đã ẩn, báo còn lại %s' % r); await pg.unroute('https://api.mirafilm.vn/**', an_dau)
    r = await pg.evaluate("[__bd.cacMang().filter(x=>x.m.id==='vh').map(x=>x.chu).join()]"); await pg.click('#nay li:has-text("Lỗi nhóm thử") .vao.mo'); await pg.wait_for_timeout(500); s = await pg.inner_text('body'); kt(await pg.evaluate("__bd.S.so.viec_gap.ds.length===0&&__bd.S.so.viec_gap.an.length===2") and s.count('Lỗi nhóm thử') == 1, 'ẩn nốt dòng còn lại: phần đã ẩn ghi tên một lần như ẩn cả nhóm (%d, %s)' % (s.count('Lỗi nhóm thử'), r))
    # doanh thu hỏng, lượt máy cũ về sau lượt mới: giữ số máy của lượt mới
    so_may = {'n': 0}; cho_may = [asyncio.Event(), asyncio.Event()]
    async def may_cham(route):
        b = json.loads(route.request.post_data or '{}'); DAU = {'Access-Control-Allow-Origin': await route.request.header_value('origin') or '*', 'Access-Control-Allow-Credentials': 'true'}
        if '"phien"' in (route.request.post_data or ''): return await route.fulfill(status=200, content_type='application/json', headers=DAU, body='{"ok":false,"err":"Máy chủ thử lỗi"}')
        if 'maySong' not in (route.request.post_data or '') or so_may['n'] > 1: return await route.fallback()
        i = so_may['n']; so_may['n'] += 1; await cho_may[i].wait(); await route.fulfill(status=200, content_type='application/json', headers=DAU, body=json.dumps({'ok': True, 'd': [] if i else [{'ten': 'Máy cũ', 'cn': 'CN1'}]}))
    await pg.route('https://api.mirafilm.vn/**', may_cham)
    for _ in range(2): await pg.evaluate("__bd.H.thu=0;document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300)
    for i in (1, 0): cho_may[i].set(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("__bd.H.may"); kt(so_may['n'] == 2 and r == [], 'lượt máy cũ về muộn: không đè số máy mới %s' % [so_may['n'], r]); await pg.unroute('https://api.mirafilm.vn/**', may_cham)
    # mạng chậm hơn nhịp hỏi: lượt cũ về trước khi lượt mới về thì vẫn nhận, màn không đứng im
    so_may['n'] = 0; cho_may[0].clear(); cho_may[1].clear(); await pg.route('https://api.mirafilm.vn/**', may_cham)
    for _ in range(2): await pg.evaluate("__bd.H.thu=0;document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300)
    cho_may[0].set(); await pg.wait_for_timeout(300); r = await pg.evaluate("(__bd.H.may||[]).length"); cho_may[1].set(); await pg.wait_for_timeout(300); r = [r, await pg.evaluate("(__bd.H.may||[]).length")]; kt(r == [1, 0], 'mạng chậm: nhận lần lượt từng lượt máy %s' % r); await pg.unroute('https://api.mirafilm.vn/**', may_cham)
    r = await pg.evaluate("(()=>{const S=__bd.S,so=S.so.viec_gap,a=['Uncaught TypeError: a','Uncaught TypeError: b'].map(tieu=>({muc:'cam',nhom:'Web',tieu,noi_dung:''}));S.so.viec_gap={ds:[],an:a};__bd.veGiu();const n=(document.body.innerText.match(/Lỗi mã trên/g)||[]).length;S.so.viec_gap=so;__bd.veGiu();return n})()"); kt(r == 1, 'ẩn hai lỗi mã hiện chung một dòng: cũng ghi một lần %s' % r)
    await pg.reload(); await pg.wait_for_timeout(1500)
    await pg.click(BAM('Giấy khác hẳn')); await pg.fill(O, 'Viết bài giới thiệu khung mới'); await pg.click(GIAO); await pg.wait_for_timeout(500); kt(KHO['giao'][-1]['goc'] == '' and await pg.is_visible(BAM('Giấy khác hẳn')), 'xoá hết chữ điền sẵn, gõ việc khác: dòng cũ không bị ghi là đã giao')
    await pg.click(BAM('Giấy tự làm')); await pg.click('.giao [data-ai="anh"]'); await pg.click('#ben button:text-is("Thêm vào Chờ anh")'); await pg.wait_for_timeout(500); kt(KHO['giao'][-1]['cua'] == 'anh' and await pg.is_visible(BAM('Giấy tự làm')), 'chọn tự làm: vẫn giao cho Claude được sau đó')
    r = await pg.evaluate("""()=>{const S=__bd.S,so=S.so.viec_gap;S.so.viec_gap={ds:[],an:[{muc:'vang',nhom:'Hệ thống',tieu:'Một nhắc nhẹ',noi_dung:''}]};const k=__bd.cacMang().filter(x=>x.muc==='vang').map(x=>x.chu);S.so.viec_gap=so;return k}"""); kt(r == ['1 việc nhỏ'], 'ẩn nhắc nhẹ: lĩnh vực không chuyển sang ổn %s' % r)
    await pg.click('#nay li:has-text("Giấy khác hẳn") .than'); await pg.fill('#nay .sua-han input', ng(200)); await pg.evaluate("([cu,moi])=>{document.activeElement.blur();const x=__bd.S.han.han.find(y=>y.ngay===cu&&y.ten==='Giấy khác hẳn');x.ngay=moi;x.con=2;__bd.veGiu()}", [ng(1), ng(2)]); kt(await pg.evaluate("__bd.S.han.han.some(x=>x.ten==='Giấy khác hẳn'&&x.con===2)") and await pg.input_value('#nay .sua-han input') == ng(200), 'hạn mới về trong lúc chọn ngày: ngày đang chọn còn nguyên'); KHO['sua'] = {}; await pg.click('#nay .sua-han button:text-is("Lưu ngày")'); await pg.wait_for_timeout(400); kt(KHO['sua'].get(32, {}).get('cu_han') == ng(1), 'đang chọn ngày mà người khác vừa sửa: gửi ngày cũ lúc bắt đầu chọn để máy chủ chặn %s' % KHO['sua'])
    d['han'] = giu; json.dump(d, open(bn, 'w')); KHO.update(sua={}); await pg.reload(); await pg.wait_for_timeout(1500)
    # câu hỏi gửi trước, trả lời sau: không lấy danh sách cũ đè lên
    async def cham(route):   # fallback = về máy chủ giả ở kiem_thu.py; fetch và continue_ sẽ đi ra máy chủ thật
        t = route.request.post_data or ''
        if '"bdViec"' in t and KHO.get('tre'): KHO['tre'] = False; cu = gia_lap('bdViec', {}); await asyncio.sleep(1.5); return await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': await route.request.header_value('origin') or '*', 'Access-Control-Allow-Credentials': 'true'}, body=json.dumps({'ok': True, 'd': cu}))
        if '"bdGiao"' in t and KHO.get('tre_giao'): KHO['tre_giao'] = False; await asyncio.sleep(.7)
        await route.fallback()
    await pg.route('https://api.mirafilm.vn/**', cham); KHO['tre'] = True; await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.click('#nay li:has-text("Giấy quá hạn mẫu") button:has-text("Giao Claude")'); KHO['tre_giao'] = True; await pg.click('#ben button:text-is("Giao việc")'); await pg.wait_for_timeout(200); kt(await pg.evaluate("document.querySelector('.giao textarea').readOnly"), 'đang gửi: khoá ô chữ, không gõ thêm rồi mất')
    await pg.wait_for_timeout(2200); kt('Đã giao' in await pg.inner_text('#nay li:has-text("Giấy quá hạn mẫu")') and not KHO.get('tre') and not await pg.evaluate("(document.querySelector('.giao textarea')||{}).readOnly"), 'danh sách cũ về muộn không đè lên việc vừa giao'); await pg.unroute('https://api.mirafilm.vn/**', cham)
    # tải lại khi đang mở một tab của /booth: về đúng tab đó
    await pg.evaluate("__bd.mo('cc','anh','/booth/#cc')"); await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_timeout(2000); f = await pg.evaluate("[__bd.L.id,__bd.L.u,[...document.querySelectorAll('#khung iframe')].map(x=>x.src)]"); kt(f[0] == 'cc' and any('#cc' in x for x in f[2]), 'tải lại: về đúng tab đang xem %s' % f)
    r = await pg.evaluate("[kyThieu({stu:'2026-12-01',sden:'2026-12-20'},['2026-12-09 10:48','2026-12-14 11:44']),kyThieu({stu:'2026-12-01',sden:'2026-12-10'},['2026-12-14']),kyThieu({stu:'2026-12-20',sden:'2026-12-27'},['2026-12-14']),kyThieu({thu:1,stu:'2026-12-01',sden:'2026-12-01'},['2026-12-14'])].map(x=>x.phien+'|'+x.tien)"); kt(r == ['true|false', 'true|true', 'false|false', 'false|false'], 'kỳ trước thiếu ngày có app: không so số phiên %s' % r)
    await xong(pg, 'hôm nay, lỗi soát 01/01'); del os.environ['BD_NAY']; KHO.update(giao=[], sua={}, tick={})


async def nhanh(b, K, mo, xong):
    """01/01/2027 (Hào): Toàn cảnh mở ra dạng nhánh, mỗi việc nằm đúng ô của nó; lưới ô cũ ở nút Các phần."""
    kt = K['kt']; LA = lambda t: '.nh-la:has-text("%s")' % t; CHE = '#che [data-c=%s]'
    TRAN_NH = "(()=>{const n=document.querySelector('#nh'),r=n.getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,n.scrollWidth-n.clientWidth,[...n.querySelectorAll('button')].filter(x=>x.scrollWidth>x.clientWidth+2).length,[...n.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.left<r.left-1||q.right>r.right+1}).length]})()"
    for ten, kich in (('tv', (1920, 1080)), ('lap', (1366, 768)), ('ipad', (1180, 820))):
        pg = await mo('/booth/ban-do/', kich); await pg.evaluate("localStorage.removeItem('mfbd_kieu')"); await pg.reload(); await pg.wait_for_timeout(1300); await pg.click('#nb'); await pg.wait_for_timeout(300)
        kt(await pg.is_visible('#nh') and not await pg.is_visible('#bd') and await pg.get_attribute(CHE % 'toan', 'aria-pressed') == 'true', 'nhánh %s: Toàn cảnh mở ra dạng nhánh' % ten)
        t = await pg.evaluate(TRAN_NH); kt(t == [0, 0, 0, 0], 'nhánh %s: không tràn %s' % (ten, t)); await K['chup'](pg, 'bd-nhanh-%s' % ten, False)
        if ten != 'lap': await xong(pg, 'nhánh ' + ten); continue
        o = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('.nh-con')].map(x=>[x.firstChild.dataset.o,[...x.querySelectorAll('.nh-la')].map(l=>l.dataset.v)]))")
        kt('mau-1' in o.get('lg', []) and 'mau-2' in o.get('app_booth', []) and 'm|v|The Cabin mất kết nối' in o.get('cn3', []), 'nhánh: việc và lỗi máy chủ báo nằm đúng ô %s' % o)
        kt(await pg.locator('#nh b b').count() == 0 and '<b>một</b>' in await pg.inner_text('#nh'), 'nhánh: chữ lạ hiện nguyên văn'); n = await pg.evaluate("[document.querySelectorAll('.nh-than path').length,document.querySelectorAll('.nh-la,.nh-o,.nh-goc').length]"); kt(n[0] == n[1] > 3, 'nhánh: mỗi ô, mỗi việc có một đường nối %s' % n)
        await pg.click(LA('Việc mẫu <b>một</b>')); await pg.wait_for_timeout(300); kt(await pg.is_visible('#nh') and await pg.get_attribute('.nh-la[data-v=mau-1]', 'aria-pressed') == 'true' and await pg.is_visible('#ben button:text-is("Tôi làm xong")'), 'nhánh: bấm một việc → sáng lên, chi tiết ở cột phải')
        await pg.click('.nh-la[data-v=mau-2]'); await pg.click('#ben button:text-is("Hiện trên bản đồ")'); await pg.wait_for_timeout(200); kt(await pg.is_visible('#bd'), 'nhánh: Hiện trên bản đồ → chuyển lưới ô để thấy phần lan ra'); await pg.click('#ben button:text-is("Ẩn trên bản đồ")'); await pg.click('.nh-la[data-v=mau-2]'); await pg.wait_for_timeout(200); kt(await pg.locator('.nh-la[aria-pressed=true]').count() == 0 and await pg.is_visible('#ben textarea, #ben .giao, #ben .nhomV'), 'nhánh: bấm lần nữa → bỏ chọn')
        x = await pg.evaluate("()=>{const v=__bd.S.congviec.find(x=>x.id==='mau-2'),cu=v.ten;v.ten='Nộp 2.500.000đ tiền thuê';document.querySelector('#an').click();__bd.ve();return new Promise(r=>setTimeout(()=>{const b=document.querySelector('.nh-la[data-v=mau-2]'),t=b.querySelector('.tien'),k=[b.title,t&&t.textContent,t&&getComputedStyle(t).filter];v.ten=cu;document.querySelector('#an').click();__bd.ve();r(k)},150))}")
        kt(x[0].startswith('Nộp ••• tiền thuê') and x[1] == '2.500.000đ' and 'blur' in (x[2] or ''), 'nhánh: Ẩn tiền che cả số tiền trong tên việc và chữ khi rê chuột %s' % x)
        await pg.click('.nh-loc .tt-cho'); kt(await pg.locator('.nh-la[data-v=mau-1]').count() == 0 and await pg.locator('.nh-la[data-v=mau-2]').count() == 1, 'nhánh: tắt Chờ anh → chỉ ẩn nhóm đó')
        for c in await pg.locator('.nh-loc [aria-pressed=true]').evaluate_all('l=>l.map(x=>x.className)'): await pg.click('.nh-loc .' + c)
        kt('Không có việc nào' in await pg.inner_text('#nh') and await pg.locator('.nh-than path').count() == 0, 'nhánh: tắt hết → báo rõ, không còn đường nối thừa'); await pg.click('.nh-loc .tt-cho')
        await pg.click('.nh-o[data-o=lg]'); await pg.wait_for_timeout(900); kt(await pg.evaluate('__bd.L.id') == 'lg' and not await pg.is_visible('#nh'), 'nhánh: bấm tên ô → mở màn làm việc'); await pg.click('.lv-dau .phai button:text-is("Về bản đồ")'); await pg.wait_for_timeout(300); kt(await pg.is_visible('#nh'), 'nhánh: Về bản đồ → lại thấy nhánh')
        kt(not await pg.is_visible(CHE % 'hong'), 'nhánh: ba cách xem ít dùng gập sẵn'); await pg.keyboard.press('Escape'); await pg.click(CHE % 'them'); await pg.click(CHE % 'hong'); await pg.wait_for_timeout(200); kt(await pg.is_visible('#bd') and 'Dấu hiệu mẫu' in await pg.inner_text('#ben'), 'nhánh: Tra cứu › Hỏng ở đâu vẫn dùng lưới ô')
        await pg.click(CHE % 'phan'); await pg.wait_for_timeout(200); kt(await pg.is_visible('#bd') and not await pg.is_visible(CHE % 'hong') and await pg.get_attribute(CHE % 'phan', 'aria-pressed') == 'true', 'nhánh: Các phần → lưới ô cũ'); await pg.reload(); await pg.wait_for_timeout(1300); await pg.click('#nb'); kt(await pg.is_visible('#bd') and not await pg.is_visible('#nh'), 'nhánh: nhớ cách xem đã chọn'); await pg.click(CHE % 'toan'); kt(await pg.is_visible('#nh'), 'nhánh: Toàn cảnh → về nhánh')
        await pg.click('#nn'); await pg.wait_for_timeout(200); kt(await pg.is_visible('#nay') and not await pg.is_visible('#nh'), 'nhánh: màn Hôm nay không bị nhánh đè'); await xong(pg, 'nhánh ' + ten)
    # soát độc lập 01/01/2027: nhánh phải nói đúng như cột phải
    pg = await mo('/booth/ban-do/', (1366, 768)); await pg.click(CHE % 'toan'); await pg.wait_for_timeout(200); CB = '.nh-la[data-v="m|v|%s"]'; VE = '.lv-dau .phai button:text-is("Về bản đồ")'; SANG = "[...document.querySelectorAll('.nh-la[aria-pressed=true]')].map(x=>x.dataset.v)"
    r = await pg.evaluate("""()=>{const c=()=>document.querySelector('.nh-la[data-v^="m|v|Ca 1 CN2"]').className,g=__bd.S.so.viec_gap,a=c();__bd.S.so.viec_gap={...g,ds:g.ds.map(x=>/^Ca 1 CN2/.test(x.tieu)?{...x,muc:'do'}:x)};__bd.ve();const b=c();__bd.S.so.viec_gap=g;__bd.ve();return [a,b]}""")
    kt('m-cam' in r[0] and 'm-do' in r[1], 'nhánh: cảnh báo nặng lên thì đổi màu ngay %s' % r)
    r = await pg.evaluate("""()=>{const v=__bd.viecThat().map(x=>'m|'+x.k).concat(__bd.congViec().filter(x=>x.tt!=='theo').map(x=>x.id)).sort(),h=[...document.querySelectorAll('.nh-la')].map(x=>x.dataset.v).sort();return [v.length,JSON.stringify(v)===JSON.stringify(h)]}"""); kt(r[0] > 3 and r[1], 'nhánh: đủ mọi việc và cảnh báo, mỗi thứ đúng một lần %s' % r)
    await pg.click('.nh-loc .tt-may'); t = await pg.inner_text('.nh-yen'); kt('Đang ẩn việc của: ' in t and 'Chi nhánh 3' not in t.split('Không có việc: ')[-1], 'nhánh: nhóm đang bị ẩn không bị nói là không có việc (%s)' % t); await pg.click('.nh-loc .tt-may')
    await pg.evaluate("__bd.S.thieu=new Set(['Việc gấp']);__bd.ve()"); t = await pg.inner_text('.nh-yen'); kt('Chưa đọc được: Việc gấp' in t and 'Không có việc' not in t, 'nhánh: thiếu số máy chủ thì nói rõ, không nói là không có việc'); await pg.evaluate("__bd.S.thieu=new Set();__bd.ve()")
    await pg.click(CB % 'The Cabin mất kết nối'); await pg.wait_for_timeout(900)
    if await pg.evaluate('!!__bd.L.id'): await pg.click(VE); await pg.wait_for_timeout(300)
    kt(await pg.evaluate(SANG) == ['m|v|The Cabin mất kết nối'] and await pg.locator('.nh-o.sang').count() == 1, 'nhánh: bấm cảnh báo → nhánh của nó sáng')
    await pg.click('.nh-la[data-v=mau-1]'); await pg.click('.nh-o[data-o=lg]'); await pg.wait_for_timeout(900); await pg.click(VE); await pg.wait_for_timeout(300); a = await pg.evaluate(SANG); await pg.click('.nh-la[data-v=mau-1]'); await pg.wait_for_timeout(200)
    kt(a == [] and await pg.evaluate(SANG) == ['mau-1'] and await pg.is_visible('#ben button:text-is("Tôi làm xong")'), 'nhánh: mở ô rồi quay về, bấm lại việc cũ một lần là ra chi tiết %s' % a)
    await pg.evaluate("window.cvCu=__bd.S.congviec;__bd.S.congviec=cvCu.filter(x=>x.id!=='mau-1');__bd.ve()"); kt(await pg.evaluate(SANG) == [] and await pg.locator('.nh-than.chon').count() == 0, 'nhánh: việc đang chọn bị dọn → bỏ sáng')
    await pg.evaluate("__bd.S.cv=null;__bd.S.congviec=cvCu.concat({id:'an-1',ten:'Việc theo dõi thử',tt:'theo',nut:['lg']});__bd.ve()"); a = await pg.locator('.nh-la[data-v=an-1]').count(); await pg.evaluate("__bd.S.cv='an-1';__bd.ve()"); kt(a == 0 and await pg.evaluate(SANG) == ['an-1'], 'nhánh: chọn việc ở chặng đang ẩn → vẫn thấy nó nằm đâu'); await pg.evaluate("__bd.S.cv=null;__bd.ve()")
    await pg.evaluate("__bd.S.congviec=cvCu.concat([...Array(20)].map((_,i)=>({id:'nhieu-'+i,ten:i%2?'https://github.com/mirafilm/'+'x'.repeat(50)+i:'Việc có tên khá dài để thử xuống dòng trên màn hẹp, số '+i,tt:'lam',nut:[i%3?'lg':'app_booth']})));__bd.ve()")
    for w in (1001, 1180, 1366, 1536, 1920): await pg.set_viewport_size({'width': w, 'height': 820}); await pg.wait_for_timeout(200); t = await pg.evaluate(TRAN_NH); kt(t == [0, 0, 0, 0], 'nhánh %d: nhiều việc, tên dài không dấu cách vẫn không tràn %s' % (w, t))
    await pg.evaluate("__bd.S.congviec=cvCu;__bd.ve()"); await pg.click(CHE % 'them'); await pg.click(CHE % 'hong'); await pg.click(CHE % 'them'); await pg.evaluate('__bd.ve()'); kt(await pg.is_visible('#nh') and not await pg.is_visible(CHE % 'hong'), 'nhánh: gập Tra cứu → về Toàn cảnh, tải lại không tự bung')
    await pg.focus('.nh-loc .tt-lam'); await pg.keyboard.press('Enter'); kt(await pg.evaluate('document.activeElement.dataset.k') == 'lam', 'nhánh: bàn phím bật tắt chặng không mất chỗ'); await xong(pg, 'nhánh sau soát')
    pg = await mo('/booth/ban-do/', (390, 844)); kt(not await pg.is_visible('#nh'), 'nhánh: điện thoại vẫn chỉ có danh sách việc'); await xong(pg, 'nhánh điện thoại')


async def thu(b, K):
    kt, trang, P = K['kt'], K['trang'], K['PHIEN_GIA']; P['ban_do'] = True
    O = lambda k: '.nut[data-id="%s"]' % k
    VAO = "try{localStorage.setItem('mfbooth_vao','1');localStorage.setItem('mfbooth_bd','1');localStorage.setItem('mfbd_kieu','phan')}catch(e){}"   # phép thử cũ bấm trên lưới ô; dạng nhánh thử riêng ở nhanh()
    print('Bản đồ Mirafilm trong /booth (24/12)')

    async def mo(duong, kich, tok='tok-admin', nay=False):
        P['tok'] = tok; pg = await trang(b, duong, kich=kich); pg.set_default_timeout(6000); await pg.evaluate(VAO if tok == 'tok-admin' else VAO.split(';')[0] + '}catch(e){}'); await pg.goto('about:blank'); await pg.goto('http://127.0.0.1:%d%s' % (K['CONG'], duong)); await pg.wait_for_timeout(1300); await (pg.click('#nb') if not nay and duong == '/booth/ban-do/' and kich[0] > 1000 and tok == 'tok-admin' else pg.evaluate('0')); return pg

    async def xong(pg, ten):
        loi = [x for x in pg._loi if 'Failed to fetch' not in x and "reading 'vp'" not in x]   # 'vp': trang Văn phòng không có dữ liệu giả ở đây
        kt(not loi, 'bản đồ: %s không lỗi JS %s' % (ten, loi)); await pg.close()

    # ai vào được
    pg = await mo('/booth/ban-do/', (1366, 768), 'tok-ql')
    kt('chỉ dành cho tài khoản quản trị' in await pg.inner_text('body') and await pg.locator('.nut').count() == 0 and not await pg.evaluate("localStorage.getItem('mfbooth_bd')"), 'bản đồ: quản lý mở thẳng địa chỉ → không thấy gì'); await xong(pg, 'quản lý')
    pg = await mo('/booth/', (1366, 768), 'tok-ql'); kt(pg.url.endswith('/booth/') and 'Bản đồ' not in await pg.inner_text('#nav'), 'bản đồ: quản lý vào /booth như cũ, menu không có Bản đồ (%s)' % pg.url); await xong(pg, '/booth của quản lý')
    pg = await mo('/booth/ban-do/', (1366, 768), ''); kt('Đăng nhập lại' in await pg.inner_text('body') and not await pg.evaluate("localStorage.getItem('mfbooth_vao')"), 'bản đồ: hết phiên → mời đăng nhập, không chuyển vòng')
    await pg.click('a.chinh'); await pg.wait_for_timeout(700); kt(pg.url.endswith('/booth/') and await pg.is_visible('#dnEmail'), 'bản đồ: bấm Đăng nhập lại → màn đăng nhập /booth')
    await pg.fill('#dnEmail', 'admin@mirafilm.vn'); await pg.fill('#dnMk', 'Matkhau123'); await pg.click('#dnNut'); await pg.wait_for_timeout(1800); kt(pg.url.endswith('/booth/ban-do/') and await pg.locator('.nut').count() > 5, 'admin đăng nhập trên máy tính → vào thẳng bản đồ (%s)' % pg.url); await xong(pg, 'đăng nhập')

    # mở đầu
    pg = await mo('/booth/', (1366, 768)); kt(pg.url.endswith('/booth/ban-do/'), 'admin, màn rộng: /booth mở bản đồ trước')
    await pg.goto('http://127.0.0.1:%d/booth/#cc' % K['CONG']); await pg.wait_for_timeout(1000); kt('ban-do' not in pg.url and await pg.is_visible('#cc'), 'link có #tab (thông báo, Bản tin) vẫn mở đúng tab /booth')
    await pg.reload(); await pg.wait_for_timeout(1000); kt('ban-do' not in pg.url, 'tải lại /booth thì ở lại /booth')
    await pg.click('#nav button:text-is("Bản đồ")'); await pg.wait_for_timeout(1300); kt(pg.url.endswith('/booth/ban-do/'), 'menu /booth có nút Bản đồ'); await xong(pg, 'mở đầu')
    pg = await mo('/booth/', (390, 844)); kt('ban-do' not in pg.url and await pg.is_visible('#tq'), 'điện thoại: /booth vẫn mở Tổng quan')
    await pg.click('#navDuoi button:has-text("Thêm")'); await pg.click('#themDs button:has-text("Giao việc")'); await pg.wait_for_timeout(1300); t = await pg.evaluate(TRAN); kt(pg.url.endswith('/booth/ban-do/') and SACH(t) and not await pg.is_visible('#bd') and not await pg.is_visible('#che') and not await pg.is_visible('#so') and await pg.inner_text('h1') == 'Việc', '30/12 điện thoại: Thêm › Giao việc mở trang Việc, không có bản đồ, không tràn %s' % t)
    o = await pg.locator('#ben .tick').bounding_box(); kt(o and o['width'] >= 44 and o['height'] >= 44 and o['x'] + o['width'] <= 390, 'điện thoại: nút tick Xong đủ to để chạm %s' % o)
    await pg.click('#ben .ds button:has-text("Việc mẫu <b>một</b>")'); await pg.wait_for_timeout(300); t = await pg.evaluate(TRAN); kt(SACH(t) and await pg.is_visible('#ben button:text-is("Tôi làm xong")') and not await pg.is_visible('.giao'), 'điện thoại: chi tiết việc không tràn %s' % t); await K['chup'](pg, 'bd-dt-viec', False)
    await pg.click('#ve'); await pg.wait_for_timeout(300); kt(await pg.is_visible('.giao') and pg.url.endswith('/ban-do/'), 'điện thoại: Quay lại → danh sách'); await pg.click('#ben .ds button:has-text("Việc mẫu <b>một</b>")'); await pg.go_back(); await pg.wait_for_timeout(300); kt(await pg.is_visible('.giao') and pg.url.endswith('/ban-do/'), 'điện thoại: vuốt lùi từ chi tiết cũng về danh sách')
    kt(len(pg.frames) == 1 and await pg.evaluate('__bd.H.ds===null'), 'điện thoại: không tải khung hay số của bản đồ'); await pg.set_viewport_size({'width': 1180, 'height': 820}); await pg.wait_for_timeout(500); kt(await pg.is_visible('#nay') and 'Cần anh' in await pg.inner_text('#nay'), 'xoay iPad ngang → màn Hôm nay'); await pg.click('#nb'); kt(await pg.is_visible(O('lg')), 'xoay iPad ngang → hiện bản đồ'); await pg.click(O('lg')); await pg.wait_for_timeout(600); await pg.set_viewport_size({'width': 820, 'height': 1180}); await pg.wait_for_timeout(500); kt(await pg.is_visible('.giao') and not await pg.is_visible('#lam'), 'xoay iPad dọc → về danh sách việc'); await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.click('#ve'); await pg.wait_for_timeout(1300); kt(pg.url.endswith('/booth/') and await pg.is_visible('#gvNhanh'), 'điện thoại: Quay lại từ danh sách → /booth, Tổng quan có ô Giao một việc'); await pg.click('#gvNhanh'); await pg.wait_for_timeout(1300); kt(await pg.evaluate("document.activeElement===document.querySelector('.giao textarea')"), 'điện thoại: bấm ô đó → gõ được ngay'); await xong(pg, 'điện thoại')
    pg = await mo('/booth/', (390, 844), 'tok-ql'); kt(not await pg.is_visible('#gvNhanh') and 'Giao việc' not in await pg.inner_text('#themDs'), 'quản lý không có chỗ giao việc'); await xong(pg, 'quản lý điện thoại')

    await nhanh(b, K, mo, xong); await hom_nay(b, K, mo, xong); await hom_nay_hv(b, K, mo, xong); await hom_nay_soat(b, K, mo, xong); await rieng(b, K, mo, xong); await giao(b, K, mo, xong)
    # làm việc
    for ten, kich in (('tv', (1920, 1080)), ('lap', (1366, 768)), ('ipad', (1180, 820))):
        KHO['ghim'] = []; pg = await mo('/booth/ban-do/', kich); t = await pg.evaluate(TRAN); kt(SACH(t), '%s: toàn cảnh không tràn chữ %s' % (ten, t)); await K['chup'](pg, 'bd-%s-toan' % ten, False)
        await pg.click(O('lg')); await pg.wait_for_timeout(2000); f = pg.frames[1]
        kt(await f.is_visible('#lg') and not await f.is_visible('header') and not await f.is_visible('#nav'), '%s: bấm Lương một lần → tab Lương mở ngay bên phải, ẩn menu /booth' % ten); t = await pg.evaluate(TRAN); kt(SACH(t), '%s: màn làm việc không tràn %s' % (ten, t)); await K['chup'](pg, 'bd-%s-lam' % ten, False)
        if ten != 'lap':
            await pg.click('.lv-dau .che button:text-is("Quản lý")'); await pg.wait_for_timeout(2500); await K['chup'](pg, 'bd-%s-ql' % ten, False)
            kt('dữ liệu mẫu' in await pg.inner_text('.lv-ghi'), '%s: màn quản lý ghi rõ dữ liệu mẫu' % ten); await xong(pg, ten); continue
        await f.evaluate('window.__cu=1'); 
        gi = "[...document.querySelectorAll('#ben .%s [data-id]')].map(x=>x.dataset.id).join()"
        kt(await pg.evaluate("document.querySelector('#ben [data-giua]').dataset.giua") == 'lg' and await pg.evaluate(gi % 'tren') == 'sheets,cc' and not await pg.is_visible('#bd'), '25/12 cột trái: mục đang mở và các phần nó dựa vào, có tên, không còn thẻ nhỏ')
        cao = await pg.evaluate("document.querySelector('#khung').getBoundingClientRect().top"); kt(cao <= 115 and not await f.is_visible('#gopThanh') and await f.locator('#lg>h2').count() in (0, 1) and not await f.is_visible('#lg>h2'), '25/12 đầu trang làm việc một hàng, nội dung bắt đầu từ %dpx' % cao)
        kt(await pg.inner_text('.lv-man [aria-pressed=true]') == 'Lương', '25/12 các tab cùng nhóm nằm chung hàng với nút'); await pg.click('.lv-man button:text-is("Thông báo NV")'); await pg.wait_for_timeout(500); kt(await f.is_visible('#tb') and await pg.evaluate("document.querySelector('#ben [data-giua]').dataset.giua") == 'tb', '25/12 bấm tab ở hàng đó → đổi tab, sơ đồ bên trái theo')
        await di(pg, 'cc'); await pg.wait_for_timeout(400); kt(await pg.evaluate(gi % 'duoi') == 'lg', '25/12 sơ đồ có cả phần bị ảnh hưởng')
        await pg.wait_for_timeout(100); kt(await f.is_visible('#cc') and await f.evaluate('window.__cu===1') and pg.url.endswith('#cc'), 'đổi mục = đổi tab bên trong, không nạp lại')
        await f.evaluate("tab('tb')"); await pg.wait_for_timeout(300); kt(await pg.evaluate("[__bd.L.id,document.querySelector('#ben [data-giua]').dataset.giua,document.querySelector('.giua b').textContent].join()") == 'tb,tb,Thông báo', 'đổi tab bên trong → bản đồ sáng theo')
        await f.evaluate("tab('may')"); await pg.wait_for_timeout(200); kt(await pg.evaluate('__bd.L.id') == 'cn3', 'tab Máy chụp → ô có link tới tab đó')
        await di(pg, 'le'); await pg.wait_for_timeout(1200); kt('/van-phong/#phong:lt' in await pg.evaluate("document.querySelector('iframe.hien').contentWindow.location.href"), 'mục văn phòng mở trang Văn phòng trong khung')
        await di(pg, 'sheets'); await pg.wait_for_timeout(200); kt(await pg.evaluate("__bd.L.id===null&&__bd.S.nut==='sheets'"), 'mục không có màn làm việc → về bản đồ, xem mô tả')
        await pg.click(O('sheets')); await pg.click('#ben button:has-text("The Cabin mất kết nối")'); await pg.wait_for_timeout(700)
        kt(await f.is_visible('#may') and await pg.evaluate('__bd.L.id') == 'cn3', 'bấm việc báo từ máy chủ → mở đúng nơi xử lý, vẫn đứng ở CN3')
        await pg.go_back(); await pg.wait_for_timeout(300); kt(await pg.evaluate("__bd.L.id===null&&!document.querySelector('.app.lam')"), 'nút quay lại của trình duyệt → về bản đồ')
        # màn mẫu cách ly
        await mo_kem(pg, f, K); await so_nay(pg, f, K); await pg.click(O('lg')); await pg.wait_for_timeout(300)
        for vai, chu in (('Quản lý', 'lgNoi'), ('Nhân viên', 'tabLich')):
            n0 = len([u for u in pg._req if 'api.mirafilm.vn' in u]); bd = [x for x in KHO['goi'] if x == 'bdViec']; await pg.click('.lv-dau .che button:text-is("%s")' % vai); await pg.wait_for_timeout(2600); g = pg.frames[-1]
            kt(await g.is_visible('#' + chu) and not await g.is_visible('[data-v=ql]') and len([u for u in pg._req if 'api.mirafilm.vn' in u]) - n0 <= 2 * (len([x for x in KHO['goi'] if x == 'bdViec']) - len(bd)), 'màn %s: đúng tab, không gọi máy chủ' % vai)
            kt(await pg.evaluate("(()=>{try{return !document.querySelector('iframe.hien').contentDocument}catch(e){return true}})()") and await g.evaluate("(()=>{localStorage.setItem('mfcc_thu','1');return origin})()") == 'null' and not await pg.evaluate("localStorage.getItem('mfcc_thu')||localStorage.getItem('mfdemo_vai')"), 'màn %s: cách ly, không ghi vào máy này' % vai)
            kt(await g.evaluate("fetch('https://api.mirafilm.vn/?api=1',{method:'POST'}).then(()=>'goi',e=>e.message)") == 'Màn mẫu không gọi máy chủ', 'màn %s: chặn gọi máy chủ' % vai)
        ma = "__bd.L.id+'|'+__bd.L.vai+'|'+__bd.L.u"; cu = await pg.evaluate(ma); await pg.click('#tq'); await pg.wait_for_timeout(700)
        kt(await pg.evaluate("__bd.L.u") == '/booth/#tq' and await pg.frames[1].is_visible('#tq') and await pg.get_attribute('#tq', 'aria-pressed') == 'true', '25/12 nút Tổng quan: đang ở mục khác bấm một lần → mở Tổng quan')
        await pg.click('#tq'); await pg.wait_for_timeout(500); kt(await pg.evaluate(ma) == cu and await pg.get_attribute('#tq', 'aria-pressed') == 'false', '25/12 bấm Tổng quan lần nữa → về đúng màn trước (%s)' % cu)
        await pg.click('.lv-dau .phai button:text-is("Về bản đồ")'); kt(await pg.evaluate("__bd.L.id===null&&location.hash===''"), 'nút Về bản đồ')
        # ghim, chép, hỏng một phần, chữ lạ
        await pg.click('#che [data-c=them]'); await pg.click('#che [data-c=hong]'); await pg.click('#tq'); await pg.wait_for_timeout(700); kt(await pg.evaluate("__bd.L.u") == '/booth/#tq', '25/12 nút Tổng quan: đang xem bản đồ, chế độ nào bấm cũng mở'); await pg.click('#tq'); await pg.wait_for_timeout(300)
        kt(await pg.evaluate('__bd.L.id===null') and await pg.get_attribute('#tq', 'aria-pressed') == 'false', '25/12 bấm lần nữa → về bản đồ'); await pg.click(O('lg')); await pg.wait_for_timeout(500); await pg.click('.them summary'); await pg.click('.lv-dau button:text-is("Ghim")'); await pg.wait_for_timeout(300); kt(len(KHO['ghim']) == 1 and 'Lương' in await pg.inner_text('#tay'), 'ghim lưu trên máy chủ')
        await pg.click('.lv-dau .phai button:text-is("Về bản đồ")'); await pg.click('#tay button:text-is("Xong")'); await pg.wait_for_timeout(300); kt(not KHO['ghim'], 'bấm Xong → bỏ ghim')
        s = await pg.evaluate('__bd.chuChoClaude()'); kt('mã ô lg' in s and 'Việc mẫu <b>một</b> | Chờ anh | Cần anh: Xem bản nháp mẫu' in s and s.rstrip().endswith('Anh muốn:') and await pg.locator('#ben b b').count() == 0 and '<b>một</b>' in await pg.inner_text('#ben'), 'Chép cho Claude: có mục, việc, chỗ ghi thêm; chữ lạ hiện nguyên văn')
        # 25/12 Hào tự tick việc Chờ anh: hoàn tác được, bỏ việc được, máy chủ từ chối thì trả lại như cũ
        N = lambda t: '#ben button:text-is("%s")' % t
        kt(await pg.locator('#ben .tick').count() == 1, 'tick: chỉ việc Chờ anh có ô tick'); await pg.click('#ben .tick'); await pg.wait_for_timeout(400)
        kt(KHO['tick'] == {'mau-1': 'xong'} and 'Anh báo đã làm xong' in await pg.inner_text('#ben') and await pg.locator('#ben .tick').count() == 0, 'tick Xong: rời Chờ anh, ghi lên máy chủ'); s = await pg.evaluate('__bd.chuChoClaude()'); kt('Anh báo đã làm xong' in s, 'Chép cho Claude: có dấu tick')
        await K['chup'](pg, 'bd-tick-xong', False); await pg.click('button:text-is("Hoàn tác")'); await pg.wait_for_timeout(400); kt(KHO['tick'] == {'mau-1': ''} and await pg.locator('#ben .tick').count() == 1, 'tick: Hoàn tác về Chờ anh')
        KHO['tick_hong'] = True; await pg.click('#ben .tick'); await pg.wait_for_timeout(500); kt(await pg.locator('#ben .tick').count() == 1 and 'Chưa đổi được' in await pg.inner_text('body'), 'tick: máy chủ từ chối thì việc vẫn Chờ anh và báo rõ'); KHO['tick_hong'] = False
        await pg.click('#ben .ds button:has-text("Việc mẫu <b>một</b>")'); await pg.wait_for_timeout(300); kt(await pg.is_visible(N('Tôi làm xong')), 'tick: chi tiết việc có hai nút'); await K['chup'](pg, 'bd-tick-chi-tiet', False)
        await pg.click(N('Bỏ việc này')); await pg.wait_for_timeout(400); kt(KHO['tick'] == {'mau-1': 'bo'} and 'Anh bỏ việc này' in await pg.inner_text('#ben') and await pg.is_visible(N('Hoàn tác')), 'tick: Bỏ việc này'); await K['chup'](pg, 'bd-tick-bo', False)
        await pg.click(N('Hoàn tác')); await pg.wait_for_timeout(400); kt(await pg.is_visible(N('Tôi làm xong')), 'tick: Hoàn tác trong chi tiết'); KHO['tick'] = {}
        KHO['hong'] = ['so_loi']; await pg.reload(); await pg.wait_for_timeout(1300); await pg.click('#nb'); kt('Chưa đọc được: Sổ lỗi' in await pg.inner_text('#ben') and 'The Cabin mất kết nối' in await pg.inner_text('#ben'), 'một mục số hỏng → ghi rõ, phần khác vẫn hiện'); KHO['hong'] = []
        for c, x in (('duong', 'Đường mẫu'), ('hong', 'Dấu hiệu mẫu'), ('lam', 'Gợi ý mẫu')):
            await pg.is_visible('#che [data-c=%s]' % c) or await pg.click('#che [data-c=them]'); await pg.click('#che [data-c=%s]' % c); kt(x in await pg.inner_text('#ben') and SACH(await pg.evaluate(TRAN)), 'cách xem %s' % c)
        await xong(pg, ten)
