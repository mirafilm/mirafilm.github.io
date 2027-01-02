import base64, os
#!/usr/bin/env python3
"""Kiểm thử tự động giao diện mirafilm.vn – chạy trước khi đưa web lên (GitHub Action "Kiểm thử + đưa web lên").

Mở các trang chính bằng Chromium (Playwright) trên một máy chủ tĩnh cục bộ, máy chủ Apps Script được GIẢ LẬP
(không gọi Google thật, không tạo đơn thật). Trang nào có lỗi JavaScript hoặc thiếu phần chính -> thoát mã 1.

Chạy tay:  pip install playwright && python -m playwright install chromium
           python3 tools/kiem-thu/kiem_thu.py            (thêm --anh để lưu ảnh chụp vào /tmp/kiem-thu)
"""
import ban_do
import asyncio, datetime, functools, time, http.server, json, os, re, socketserver, sys, threading

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONG = int(os.environ.get('CONG', 8765))   # đổi cổng để chạy 2 lượt (giờ VN, TZ=UTC) cùng lúc
LUU_ANH = '--anh' in sys.argv
NGAY = [{'d': '2026-12-01', 'nhan': 'Hôm nay · T3 01/12'}, {'d': '2026-12-02', 'nhan': 'Ngày mai · T4 02/12'}, {'d': '2026-12-03', 'nhan': 'T5 03/12'}]
GIO = ['10:00', '10:10', '11:50', '13:00', '16:40', '17:00', '18:30', '21:00']
XEM = {'ma': 'MF1-1201-01', 'tt': 'da_xn', 'ttNhan': 'Đã xác nhận', 'tenCN': 'CN 169 Đinh Tiên Hoàng, Q1', 'cn': 'CN1', 'phong': 'The Velvet Noir', 'phongSo': 2,
       'ngay': '2026-12-02', 'ngayNhan': 'T4 02/12', 'gio': '17:00', 'phut': 10, 'tien': 80000, 'ten': 'Khách Thử', 'sdt': '0900000000', 'doi': 0, 'doiMax': 3,
       'duocDoi': True, 'hanGiu': '', 'ngoaiGio': False, 'moLuc': '', 'noiDung': 'CN1COC120201', 'goi': '', 'gia': '80.000đ', 'qr': '', 'qrData': '', 'maDoi': 'K7P2XM'}


GIO_NAM = {'nam': 2027, 'tong': 24, 'truoc': {'nam': 2026, 'tong': 1380}, 'tn': {'min': 500, 'cong': 1000, 'ky': [
    {'thang': '2027-01', 'tu': '2026-01', 'gio': 1380, 'con': 0, 'muc': 1000, 'qua': True}, {'thang': '2027-07', 'tu': '2026-07', 'gio': 180, 'con': 320, 'muc': 1000}]}}
PHIEN_GIA = {'tok': ''}
DL_GIA = {}   # 25/12 đặt lịch: 'mat' = mất mạng, 've' = tiền cọc đã về, 'goi' = số lần hỏi dlXem
def khoGyMau(ds=False):   # 18/12 góp ý kho dùng chung /booth (khoGy) và app NV (viecQL › gyKho)
    g = PHIEN_GIA.setdefault('khoGyDs', [{'id': '1', 'k': 'TK|Film DNP 4x6', 'cn': 'CN3', 'ai': 'Anh Hào', 'luc': '16/12 21:10', 'nd': 'CN3 in nhiều cuối tuần, đặt sớm 2 thùng trước thứ Sáu nhé', 'xem': True, 'nguoiXem': 'Ngọc Anh', 'lucXem': '16/12 22:30', 'tl': 'Dạ em đặt rồi, thứ Năm giao'},
                                         {'id': '2', 'k': 'PK|Mắt kính', 'cn': 'CN2', 'ai': 'Anh Hào', 'luc': '18/12 09:40', 'nd': 'Mắt kính CN2 hỏng 3 cái trong tháng, nhắc NV cất vào hộp sau mỗi lượt', 'xem': False}])
    if ds:
        return g
    o = {}
    for x in g:
        o.setdefault(x['k'], []).append(x)
    return o
ST_GIA = {'st': {'toi_da': 3}}   # 10/12 ảnh story: trạng thái album giả lập
ST_DS = [{'id': 'abcdefgh2345', 'phong': 'The Marquee', 'gio': '14:05', 'mo': 2, 'anh': 'anh1.jpg', 'chon': 'dong_y', 'tag': '@minhthu.ng', 'dep': '', 'tt': 'cho', 'kf': 0},
         {'id': 'bbbbbbbbbbbb', 'phong': 'The Spotlight', 'gio': '14:20', 'mo': 1, 'anh': 'anh1.jpg', 'chon': 'chinh_sau', 'tag': '', 'dep': '', 'tt': 'cho', 'kf': 0},
         {'id': 'cccccccccccc', 'phong': 'The Cabin', 'gio': '14:41', 'mo': 1, 'anh': 'anh1.jpg', 'chon': '', 'tag': '', 'dep': '', 'tt': 'cho', 'kf': 0},
         {'id': 'dddddddddddd', 'phong': 'The Marquee', 'gio': '15:02', 'mo': 3, 'anh': 'anh1.jpg', 'chon': 'khong', 'tag': '', 'dep': '', 'tt': 'cho', 'kf': 0},
         {'id': 'eeeeeeeeeeee', 'phong': 'The Spotlight', 'gio': '15:18', 'mo': 0, 'anh': 'anh1.jpg', 'chon': '', 'tag': '', 'dep': '', 'tt': 'cho', 'kf': 0},
         {'id': 'ffffffffffff', 'phong': 'The Cabin', 'gio': '15:40', 'mo': 0, 'anh': '', 'chon': '', 'tag': '', 'dep': '', 'tt': 'cho', 'kf': 0}]
ST_QL = [{'album': 'abcdefgh2345', 'cn': 'CN3', 'phong': 'The Marquee', 'gio': '14:05', 'ngay': '2026-12-10', 'chon': 'dong_y', 'tag': '@minhthu.ng', 'luc': '2026-12-10 14:12:00', 'nv': ['Vy', 'Ngọc Anh'], 'dep': 'Vy', 'tt': 'cho', 'kenh': [], 'tt_boi': '', 'tt_luc': '', 'chep': True,
          'tep': [{'t': 'anh1.jpg', 'kb': 1}, {'t': 't-anh1.jpg', 'kb': 1}, {'t': 'anh2.jpg', 'kb': 1}, {'t': 't-anh2.jpg', 'kb': 1}, {'t': 'anh3.jpg', 'kb': 1}, {'t': 'anh4.jpg', 'kb': 1}, {'t': 'ghep.jpg', 'kb': 1}, {'t': 'hieu-ung.mp4', 'kb': 1}], 'kf': [], 'het': '2027-01-09'},
         {'album': 'bbbbbbbbbbbb', 'cn': 'CN3', 'phong': 'The Spotlight', 'gio': '14:20', 'ngay': '2026-12-10', 'chon': 'chinh_sau', 'tag': '', 'luc': '2026-12-10 14:31:00', 'nv': ['Vy'], 'dep': '', 'tt': 'cho', 'kenh': [], 'tt_boi': '', 'tt_luc': '', 'chep': True,
          'tep': [{'t': 'anh1.jpg', 'kb': 1}, {'t': 'anh2.jpg', 'kb': 1}, {'t': 'hieu-ung.mp4', 'kb': 1}], 'kf': [{'t': 'k1.jpg', 'kb': 1}, {'t': 'k2.jpg', 'kb': 1}, {'t': 'k3.mp4', 'kb': 1}], 'het': '2027-01-09'},
         {'album': 'cccccccccccc', 'cn': 'CN3', 'phong': 'The Cabin', 'gio': '16:02', 'ngay': '2026-12-10', 'chon': 'chinh_sau', 'tag': '@an.ng', 'luc': '2026-12-10 16:10:00', 'nv': ['Vy'], 'dep': '', 'tt': 'cho', 'kenh': [], 'tt_boi': '', 'tt_luc': '', 'chep': True,
          'tep': [{'t': 'anh1.jpg', 'kb': 1}], 'kf': [], 'het': '2027-01-09'},
         {'album': 'gggggggggggg', 'cn': 'CN3', 'phong': 'The Cabin', 'gio': '11:10', 'ngay': '2026-12-10', 'chon': 'dong_y', 'tag': '', 'luc': '2026-12-10 11:20:00', 'nv': ['Vy'], 'dep': '', 'tt': 'da_dang', 'kenh': ['ig', 'tiktok'], 'tt_boi': 'Ngọc Anh', 'tt_luc': '2026-12-10 12:40:00', 'chep': True,
          'tep': [{'t': 'anh1.jpg', 'kb': 1}], 'kf': [], 'het': '2027-01-09', 'dang': {'ig': {'b': 'Ngọc Anh', 'l': '2026-12-10 12:40:00'}, 'tiktok': {'b': 'Hào', 'l': '2026-12-10 20:05:00'}}},
         {'album': 'hhhhhhhhhhhh', 'cn': 'CN3', 'phong': 'The Marquee', 'gio': '10:15', 'ngay': '2026-12-09', 'chon': 'dong_y', 'tag': '', 'luc': '2026-12-09 10:30:00', 'nv': ['Vy'], 'dep': 'Vy', 'tt': 'da_dang', 'kenh': ['ig'], 'tt_boi': 'Ngọc Anh', 'tt_luc': '2026-12-09 18:00:00', 'chep': True,
          'tep': [{'t': 'anh1.jpg', 'kb': 1}, {'t': 'anh2.jpg', 'kb': 1}, {'t': 'anh3.jpg', 'kb': 1}, {'t': 'anh4.jpg', 'kb': 1}], 'kf': [], 'het': '2027-03-09', 'dang': {'ig': {'b': 'Ngọc Anh', 'l': '2026-12-09 18:00:00'}}, 'de_danh': 'Hào', 'de_danh_luc': '2026-12-09 17:50:00'}]
DAU_THANG = datetime.datetime.now().strftime('%Y-%m-01')   # 31/12: /booth lọc theo tháng này, ngày cố định thì sang tháng sau là hỏng. 01/01: theo giờ của máy chạy thử, đúng giờ trình duyệt thử dùng (máy GitHub chạy giờ UTC, từ 0h đến 7h sáng ngày 1 giờ Việt Nam vẫn còn là tháng trước)
UD_LY = [{'id': 1, 'ten': 'Máy lỗi, bù lượt', 'toiDa': 0, 'ghi': 0, 'bat': 1, 'mo': 'Khách đã trả tiền, máy hỏng nên chụp lại'}, {'id': 2, 'ten': 'Khách đặt lịch', 'toiDa': 0, 'ghi': 0, 'bat': 1, 'mo': 'Khách đã cọc khi đặt lịch'},
         {'id': 3, 'ten': 'Marketing/Reviewer', 'toiDa': 0, 'ghi': 1, 'bat': 1, 'mo': 'Khách quay, đăng bài cho tiệm'}, {'id': 4, 'ten': 'KM chờ', 'toiDa': 0, 'ghi': 1, 'bat': 1, 'mo': 'Khách có tên trong Khuyến mãi chờ', 'km': 1},
         {'id': 5, 'ten': 'Khác', 'toiDa': 0, 'ghi': 1, 'bat': 1, 'mo': 'Được tặng lượt vì lý do khác'}]


def sua_ly(x):   # 30/12: sửa lý do cấp mã (app NV udSuaLy, /booth maSuaLy)
    PHIEN_GIA['suaLy'] = dict(x)
    for y in PHIEN_GIA.get('ud', {}).get('da', []) + PHIEN_GIA.get('maTQ', []):
        if y['ma'] == x['ma']:
            y.pop('nghi', None)
            if not x.get('dung'): y['lyCu'] = y.get('lyCu') or y['ly']; y['lyId'] = x['lyId']; y['ly'] = [z['ten'] for z in UD_LY if z['id'] == x['lyId']][0] + (' – ' + x['ghi'] if x.get('ghi') else '')
    return {'ma': x['ma'], 'ly': '', 'tich': ''}


def km_dong(x):   # 30/12: 1 khách khuyến mãi chờ như máy chủ trả về
    m = x.setdefault('ma', []); x.setdefault('cu', []); x['da'] = x.get('tay', 0) + len(m)
    if x['luot'] and x['da'] >= x['luot'] and not x['dung']: x.update({'dung': True, 'ngay': '04/12/2026', 'cn': 'CN1', 'boi': 'Vân Uyên'})
    x['con'] = max(0, x['luot'] - x['da']); return x


GN_QL = [{'id': 12, 'cn': 'CN3', 'phong': 'The Cabin', 'luc': '2026-12-18 21:10:00', 'chup': '2026-12-18 20:40:00', 'nen': 'Tường hoa cẩm tú cầu tím, ánh đèn vàng ấm', 'pk': 'Mũ cao bồi, kính tim',
          'tep': ['nen0.jpg', 'nen1.jpg', 'nen2.jpg', 'pk0.jpg'], 'thieu': 0, 'tt': 'moi', 'ghi': '', 'tt_boi': '', 'tt_luc': '', 'xoa': False},
         {'id': 11, 'cn': 'CN1', 'phong': 'The Velvet Noir', 'luc': '2026-12-18 19:02:00', 'chup': '2026-12-18 18:30:00', 'nen': '', 'pk': 'Bóng bay số 2 và 0 cho sinh nhật',
          'tep': [], 'thieu': 0, 'tt': 'moi', 'ghi': '', 'tt_boi': '', 'tt_luc': '', 'xoa': False},
         {'id': 9, 'cn': 'CN3', 'phong': 'The Marquee', 'luc': '2026-12-17 15:20:00', 'chup': '2026-12-17 15:00:00', 'nen': 'Rèm kim tuyến bạc như ảnh', 'pk': '',
          'tep': ['nen0.jpg'], 'thieu': 1, 'tt': 'se_lam', 'ghi': 'Đặt rèm tháng 1', 'tt_boi': 'Ngọc Anh', 'tt_luc': '2026-12-18 09:00:00', 'xoa': False}]


class CanMa(ValueError): pass   # 25/12 máy chủ đòi thêm mã đăng nhập 2 lớp

def gia_lap(fn, a):
    """Trả lời giả của máy chủ "Boc so cho" (đúng dạng {ok, d})."""
    pb = [[10, 80000, '2 ảnh nhỏ (15x5cm)'], [10, 110000, '2 ảnh lớn (15x10cm)']]
    sb = [[5, 150000, 'Self-booth 5 phút · 1 combo ảnh in'], [10, 250000, 'Self-booth 10 phút · 2 combo ảnh in']]
    if fn == 'dlChiNhanh':
        return [{'cn': c, 'ten': 'CN ' + c, 'dc': '', 'mo': True} for c in ('CN1', 'CN2', 'CN3')]
    if fn == 'dlThongTin':
        ph = [{'i': 1, 'ten': 'The Prologue (Self-booth)', 'o': 5, 'goi': sb}, {'i': 2, 'ten': 'The Reverie', 'o': 10, 'goi': pb}] if a[0] == 'CN2' else \
             [{'i': 1, 'ten': 'The Pop Art - Grunge', 'o': 10, 'goi': pb}, {'i': 2, 'ten': 'The Velvet Noir', 'o': 10, 'goi': pb}]
        return {'ten': 'CN', 'phong': ph, 'ngay': NGAY, 'dong': 120, 'giu': 30, 'doiMax': 3, 'doiTruoc': 30, 'het': '21:00'}
    if fn == 'dlSlots':
        return GIO
    if fn == 'dlXem':
        DL_GIA['goi'] = DL_GIA.get('goi', 0) + 1
        if DL_GIA.get('mat'): raise ConnectionError()   # 25/12: mất mạng giữa lúc chờ cọc
        if a and a[0] == 'COC2':   # đơn ở CN2: chờ cọc, tiền về thì đổi sang đã xác nhận
            return dict(XEM, cn='CN2', ma='MF2-1226-01', phong='The Reverie', gio='18:20', **({} if DL_GIA.get('ve') else {'tt': 'cho_ck', 'ttNhan': 'Chờ chuyển khoản', 'hanGiu': '17:30', 'qrData': '00020101021238TEST'}))
        if a and a[0] == 'CHO':   # đơn chờ cọc (QR + nhắc MoMo)
            return dict(XEM, tt='cho_ck', ttNhan='Chờ chuyển khoản', hanGiu='17:30', qrData='00020101021238570010A000000727012700069704220113VQRQTEST00010208QRIBFTTA53037045802VN6304ABCD')
        if a and a[0] == 'HET':   # đã dời đủ số lần
            return dict(XEM, doi=3, duocDoi=False)
        if a and a[0] == 'TRE':   # quá hạn dời (24/12: còn dưới 30 phút)
            return dict(XEM, duocDoi=False, doiTruoc=30)
        return XEM
    if fn == 'dlNgayDoi':
        return {'ngay': NGAY}
    if fn == 'dlDat' and str(a[6]) in ('0922222222', '0944444444'):   # SĐT đang giữ một lịch chưa cọc
        raise ValueError('Số điện thoại này đang có lịch ' + ('18:20' if a[6] == '0922222222' else '17:00') + ' T4 02/12 chờ chuyển khoản. Dùng ô "Đã đặt lịch? Tra cứu" để xem lại.')
    if fn == 'dlTim':
        if a[1] in ('0922222222', '0933333333'):   # 25/12: thoát trang trước khi cọc (…33 = máy chủ bản cũ, chưa trả nội dung chuyển khoản)
            return [dict({'tt': 'cho_ck', 'ttNhan': 'Chờ chuyển khoản', 'tenCN': '', 'phong': 'The Reverie', 'gio': '18:20', 'ngayNhan': 'T4 02/12'}, **({'tien': 80000, 'noiDung': 'CN2COC120201', 'hanGiu': '17:30', 'ngoaiGio': False, 'moLuc': '', 'qrData': '00020101021238TEST'} if a[1][1] == '9' and a[1][2] == '2' else {}))]
        return [{'tt': 'da_xn', 'ttNhan': 'Đã xác nhận', 'tenCN': 'CN 169 Đinh Tiên Hoàng, Q1', 'phong': 'The Velvet Noir', 'gio': '17:00', 'ngayNhan': 'T4 02/12'}] if a[1] == '0900000000' else []
    if fn == 'dlMo':   # 22/12: SĐT + mã dời lịch
        if a[0] == '0900000000' and a[1] == 'K7P2XM':
            return {'tok': 'THU', 'cn': 'CN1'}
        raise ValueError('Mã dời lịch chưa đúng với số điện thoại này. Mã gồm 6 ký tự, nằm trên trang lịch của bạn.')
    if fn == 'bsThongTin':
        return {'ten': 'CN 169 Đinh Tiên Hoàng, Q1', 'phong': ['The Pop Art - Grunge', 'The Velvet Noir', 'The Elevator']}
    if fn == 'bsBang' and len(a) > 1 and a[1] == ['VGOI']:   # 28/12 vé đã tới lượt, tên phòng dài
        return {'ten': 'CN1', 'phong': [{'ten': 'The Pop Art - Grunge', 'dang': '1.24', 'cho': 0}], 've': [{'ma': 'VGOI', 'tt': 'goi', 'nhan': '1.24', 'truoc': 0, 'eta': '', 'phong': 'The Pop Art - Grunge', 'ten': 'Alexandra Nguyen', 'dangGoi': '1.24'}]}
    if fn == 'bsBang':
        return {'ten': 'CN1', 'phong': [{'ten': 'The Pop Art - Grunge', 'dang': '04', 'cho': 3}, {'ten': 'The Velvet Noir', 'dang': '', 'cho': 0},
                                        {'ten': 'The Elevator', 'dang': '12', 'cho': 1}]}
    if fn == 'dkThongTin3':
        return {'nv': [{'ten': 'Nhân Viên A', 'cns': ['CN1', 'CN3']}], 'tuan': [{'d': '2026-11-30', 'nhan': 'Tuần này'}], 'ten': {'CN1': 'CN1', 'CN2': 'CN2', 'CN3': 'CN3'}}
    if fn == 'dkTuan3':
        ca = lambda r: {'r': r, 'ca': 'Ca 1', 'gio': '09:30 - 13:30', 'dm': 1, 'ds': [{'ten': 'Nhân Viên A', 'tt': 'XẾP'}], 'gc': '', 'tinh': ''}
        ng = [{'d': '2026-11-30', 'nhan': 'T2 30/11', 'qua': True, 'ca': [ca(5), ca(6), ca(7)]}]
        return {'trung': [], 'tuan': '2026-11-30', 'tt': 'ĐANG MỞ', 'mo': True, 'conHan': True, 'cns': {c: {'ngay': ng} for c in ('CN1', 'CN2', 'CN3')}}
    if fn == 'dkCaToi':
        cas = [{'d': '2026-11-0%d' % i, 'cn': 'CN3', 'ca': 'Ca 3', 'loai': 'T2-T5', 'gio': 5, 'luong': 125000, 'thuong': 0} for i in range(1, 4)]
        return {'ten': a[0], 'luc': '13:30 01/12', 'thang': [{'ym': '2026-12', 'nhan': 'Tháng 12/2026', 'ca': [], 'tong': {'ca': 0, 'gio': 0, 'luong': 0, 'thuong': 0}},
                {'ym': '2026-11', 'nhan': 'Tháng 11/2026', 'ca': cas, 'tong': {'ca': 3, 'gio': 15, 'luong': 375000, 'thuong': 0}}]}
    if fn == 'btKhung':
        return {'thuMuc': 'https://drive.google.com/drive/folders/x', 'file': [{'p': 'Tất cả máy/Smallsize/Khungdoc/2x6_A/template.xml', 'id': 'a', 'n': 3, 't': 1}]}
    if fn == 'btDN':   # trang /booth/: đăng nhập email + mật khẩu (03/12)
        if a[1] == '6060':   # quản lý đăng nhập /booth/ bằng PIN → phải đặt mật khẩu riêng (04/12)
            PHIEN_GIA['tok'] = 'tok-qlpin'; return {'email': a[0], 'vai': 'nv', 'ql': True, 'doiMK': True, 'ten': 'Ngọc Anh'}
        if a[1] != 'Matkhau123':
            raise ValueError('Sai email hoặc mật khẩu')
        ma2 = a[2] if len(a) > 2 else ''
        if ma2 in PHIEN_GIA.get('hl_dp', []): PHIEN_GIA['hl_dp'].remove(ma2); ma2 = '123456'   # mã dự phòng: phải là mã đã cấp, dùng 1 lần
        if PHIEN_GIA.get('hl_bat') and a[0].startswith('admin') and ma2 != '123456':   # 25/12 đăng nhập 2 lớp
            raise CanMa('Nhập mã 6 số trong app xác thực, hoặc một mã dự phòng' if len(a) < 3 else 'Mã chưa đúng hoặc đã dùng – chờ mã mới rồi nhập lại')
        vai = 'admin' if a[0].startswith('admin') else 'dh' if a[0].startswith('dh') else 'nv' if a[0].lower().startswith('nv') else 'ql'
        PHIEN_GIA['tok'] = 'tok-' + vai   # giả lập cookie httpOnly: trang gửi token rỗng, máy chủ đọc từ "cookie"
        return {'email': a[0], 'vai': vai, 'ten': 'Minh Thử' if vai == 'dh' else 'Thử'}
    if fn == 'btStory':   # 10/12 album: khách chọn đồng ý / chỉnh sau / không
        x = a[0]
        if x.get('chon') in ('dong_y', 'chinh_sau') and not x.get('ca_nhom'): raise ValueError('Tick "Mọi người trong ảnh đều đồng ý" trước nhé')
        tag = ('@' + x.get('tag', '').lstrip('@')) if x.get('tag') and x.get('chon') != 'khong' else ''
        ST_GIA['st'].update({'chon': x.get('chon'), 'tag': tag}); ST_GIA['gui'] = x
        return {'chon': x.get('chon'), 'tag': tag, 'luc': '2026-12-10 14:12:00'}
    if fn in ('btNV', 'btQL') and a[1] == 'kqTra':   # 27/12 tra 1 số khách thân thiết (app NV + /booth)
        if not PHIEN_GIA.get('tok') and fn == 'btNV': raise ValueError('Phiên đăng nhập đã hết – đăng nhập lại')
        PHIEN_GIA['kqTra'] = a[2]
        if a[2]['sdt'] == '0900000000': return {'co': False}
        d = {'co': True, 'sdt3': a[2]['sdt'][-3:], 'ten': 'Mai <b>Anh</b>' if a[2]['sdt'].endswith('9') else 'Mai Anh', 'homNay': 3, 'toiDa': 3,
             'pb': {'n': 3, 'ke': {'luot': 5, 'con': 2, 'ma': 'giam', 'tien': 50000, 'ten': {'vi': 'Giảm 50.000đ', 'en': ''}}}, 'sb': {'n': 5, 'ke': {'luot': 7, 'con': 2, 'ma': 'nang_goi', 'ten': {'vi': 'Nâng gói 5′ lên 10′ miễn phí', 'en': ''}}},
             'qua': [{'ten': 'In thêm miễn phí', 'loai': 'pb', 'moc': 3, 'ma': 'in_them', 'tien': 0, 'mk': False, 'het': '2027-02-25', 'tt': 'con', 'dung': '', 'cn': '', 'giam': 0},
                     {'ten': 'Giảm 100.000đ', 'loai': 'sb', 'moc': 5, 'ma': 'giam', 'tien': 100000, 'mk': False, 'het': '2027-02-01', 'tt': 'dung', 'dung': '2026-12-20', 'cn': 'CN2' if fn == 'btQL' else '', 'giam': 100000}]}
        if fn == 'btQL': d['luot'] = [{'loai': 'pb', 'nguon': 'album', 'cn': 'CN1', 'phong': 'The Pop Art', 'luc': '2026-12-27 00:42:02'}, {'loai': 'pb', 'nguon': 'may', 'cn': 'CN3', 'phong': 'The Marquee', 'luc': '2026-12-20 19:10:00'}]
        return d
    if fn == 'btNV':   # web app nhân viên (04/12)
        if PHIEN_GIA.get('tok') == 'tok-qlpin' and a[1] == 'doiMK':
            if a[2].get('cu') != '6060': raise ValueError('Mật khẩu cũ chưa đúng')
            PHIEN_GIA['tok'] = 'tok-ql'; return {'email': 'na@gmail.com', 'vai': 'nv', 'ql': True, 'doiMK': False, 'ten': 'Ngọc Anh', 'pv': ['CN1', 'CN3']}
        if PHIEN_GIA.get('tok') not in ('tok-nv', 'tok-admin'):
            raise ValueError('Phiên đăng nhập đã hết – đăng nhập lại')
        lenh = a[1]
        PHIEN_GIA.setdefault('xemNhu', []).append(a[2].get('xemNhu', ''))
        if lenh == 'tbDS':   # 15/12 bảng thông báo
            ds = PHIEN_GIA.setdefault('tbnv', [{'id': 2, 'luc': '2026-12-15 02:10:00', 'tieu': 'Khách hàng thân thiết', 'nd': 'Dòng 1\n\n1. Photobooth\n2. Móc khoá\n3. Selfbooth\n4. Xem mirafilm.vn/loyalty/', 'cn': '', 'boi': 'Anh Hào', 'doc': ''},
                                               {'id': 1, 'luc': '2026-12-13 21:05:00', 'tieu': 'Chụp test', 'nd': 'Cũ', 'cn': '', 'boi': 'Anh Hào', 'doc': '2026-12-14 09:40:00'}])
            return {'ds': ds, 'moi': len([x for x in ds if not x['doc']])}
        if lenh == 'tbDoc':
            for x in PHIEN_GIA.get('tbnv', []):
                if x['id'] == a[2]['id']: x['doc'] = '2026-12-15 08:00:00'
            return {'ok': True}
        if lenh == 'storyCa':
            return {'tu': '2026-12-10 13:00:00', 'ds': ST_DS}
        if lenh == 'storyDep':
            for x in ST_DS:
                if x['id'] == a[2]['album']: x['dep'] = 'Vân Uyên' if a[2].get('bat') else ''
            PHIEN_GIA['dep'] = a[2]; return {'album': a[2]['album'], 'dep': 'Vân Uyên' if a[2].get('bat') else ''}
        if lenh == 'dsXem':
            return [{'email': 'na@gmail.com', 'ten': 'Ngọc Anh', 'cn': 'CN1,CN2,CN3', 'ql': True, 'qlCN': ['CN1', 'CN3']}, {'email': 'nv@mirafilm.vn', 'ten': 'Vân Uyên', 'cn': 'CN1,CN3', 'ql': False}]
        if lenh == 'vao' and PHIEN_GIA.get('admin'):
            return {'email': a[2].get('xemNhu') or 'admin@mirafilm.vn', 'ten': 'Vân Uyên' if a[2].get('xemNhu') else 'Hào', 'cn': ['CN1', 'CN3'], 'ql': not a[2].get('xemNhu'), 'dangCa': None, 'phaiDoi': False, 'admin': True, 'chiXem': True, 'caMo': []}
        if lenh == 'vao' and PHIEN_GIA.get('moTu'):
            return {'email': 'nv@mirafilm.vn', 'ten': 'Vân Uyên', 'cn': ['CN1'], 'ql': False, 'dangCa': None, 'phaiDoi': False, 'moTu': 1796576400000, 'caMo': [],
                    'caToi': {'cn': 'CN1', 'ngay': '2026-12-07', 'ca': 'Ca 1', 'gio': '09:30 – 13:30', 'mo': 1796608800000}}
        if lenh == 'vao':
            return {'email': PHIEN_GIA.get('emNV', 'nv@mirafilm.vn'), 'ten': 'Vân Uyên', 'cn': ['CN1', 'CN3'], 'ql': PHIEN_GIA.get('ql', False), 'qlCN': PHIEN_GIA.get('qlCN', ['CN1', 'CN2', 'CN3']) if PHIEN_GIA.get('ql') else [], 'dangCa': PHIEN_GIA.get('ca'), 'phaiDoi': PHIEN_GIA.get('phaiDoi', True),
                    'caMo': PHIEN_GIA.get('caMo') or [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'gio': '09:30 – 13:30'}, {'cn': 'CN3', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'gio': '09:30 – 13:30'}]}
        if lenh == 'doiMK':
            PHIEN_GIA['phaiDoi'] = False; return {'tok': 'tok-nv', 'vai': 'nv'}
        if lenh == 'vaoCa':
            PHIEN_GIA['vaoVT'] = a[2]
            PHIEN_GIA['ca'] = {'id': 1, 'cn': a[2]['cn'], 'vao': '2026-12-04 09:58:00', 'ca': 'Ca 1', 'kt': '2026-12-04 13:30:00', 'vt': 'ok'}; return PHIEN_GIA['ca']
        if lenh == 'raCa':
            if not a[2].get('lyDo'):
                return {'canLyDo': True, 'them': 92, 'som': 0, 'kt': '2026-12-04 13:30:00'}
            PHIEN_GIA['lyDoRa'] = a[2]['lyDo']; c = PHIEN_GIA.pop('ca'); c['ra'] = '2026-12-04 15:02:00'; c['them'] = 92; return c
        if lenh == 'dsGio':
            return PHIEN_GIA.setdefault('gio', [{'id': 7, 'ten': 'Bảo Hân', 'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'vao': '2026-12-04 13:25:00', 'ra': '2026-12-04 18:10:00', 'kt': '2026-12-04 17:30:00', 'vt': {'tt': 'ok'}, 'ly_do': 'Khách đông', 'them': 40, 'som': 0, 'duyet': 'cho', 'ghi': ''},
                                                {'id': 8, 'ten': 'Tú', 'cn': 'CN2', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'vao': '2026-12-04 09:25:00', 'ra': '', 'kt': '2026-12-04 13:30:00', 'vt': {'tt': 'khong', 'loi': 'chưa cho phép định vị'}, 'ly_do': '', 'them': 0, 'som': 0, 'duyet': '', 'ghi': ''},
                                                {'id': 9, 'ten': 'Huỳnh Như', 'cn': 'CN1', 'ngay': '2026-12-03', 'ca': 'Ca 2', 'vao': '2026-12-03 13:25:00', 'ra': '2026-12-03 17:30:00', 'kt': '2026-12-03 17:30:00', 'vt': {'tt': 'ok'}, 'ly_do': '', 'them': 0, 'som': 0, 'duyet': '', 'ghi': 'Quên ra ca – có ở lại làm thêm'}])
        if lenh == 'tgDS':   # 01/01/2027 quản lý cộng thêm giờ công
            return {'hom': '2026-12-04', 'toiDa': 240, 'ca': [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'nv': ['Bảo Hân', 'Huỳnh Như']}, {'cn': 'CN1', 'ngay': '2026-12-03', 'ca': 'Ca 2', 'nv': ['Huỳnh Như']}, {'cn': 'CN2', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'nv': ['Tú']}], 'ds': PHIEN_GIA.setdefault('tg', [])}
        if lenh == 'tgThem':
            if a[2]['phut'] == 99: raise ValueError('Bảo Hân đã được cộng 15 phút ở ca này')
            PHIEN_GIA['tg'].insert(0, {'id': 5, 'nguoi': 'Ngọc Anh', 'sau': True, **a[2]}); PHIEN_GIA['tgThem'] = a[2]; return {'ok': True}
        if lenh == 'tgXoa':
            PHIEN_GIA['tgXoa'] = a[2]; PHIEN_GIA['tg'] = [{**PHIEN_GIA['tg'][0], 'hong': 'huy'}, {**PHIEN_GIA['tg'][0], 'id': 6, 'ten': 'Huỳnh Như', 'hong': 'chua'}]; return {'ok': True}
        if lenh == 'duyetGio':
            PHIEN_GIA['duyetGio'] = a[2]
            for r in PHIEN_GIA.get('gio', []):
                if r['id'] == a[2]['id']: r['duyet'] = 'dong' if a[2].get('dong') else 'tuchoi'
            return {'ok': True}
        if lenh == 'toaDo':
            return PHIEN_GIA.setdefault('toaDo', {})
        if lenh == 'ghimViTri':
            PHIEN_GIA.setdefault('toaDo', {})[a[2]['cn']] = {'boi': 'Thử', 'luc': '2026-12-04 14:50:00'}; return {'ok': True}
        if lenh == 'tinhHinh':
            return {'cn': ['CN1', 'CN3'], 'ql': False,
                    'may': [{'phong': 'The Pop Art', 'cn': 'CN1', 'man': 'cho', 'giay': 640, 'loi': '', 'phut': 1}, {'phong': 'The Elevator', 'cn': 'CN1', 'man': '', 'giay': 12, 'loi': '', 'phut': 2},
                            {'phong': 'The Spotlight', 'cn': 'CN3', 'man': '', 'giay': -1, 'loi': '', 'phut': 35}],
                    'tb': [{'id': 1, 'luc': '2026-12-04 14:10:00', 'cn': 'CN1', 'nd': '🖨️ Máy in The Elevator còn 12 tờ – chuẩn bị thay giấy.', 'xong': ''}],
                    'ghi': PHIEN_GIA.setdefault('ghi', [{'id': 1, 'luc': '2026-12-04 13:30:00', 'ten': 'Hoa Trúc', 'cn': 'CN1', 'loai': 'ca', 'nd': 'Khách <b>Linh</b> hẹn 19h lấy ảnh', 'xong': '', 'xong_boi': ''}])}
        if lenh == 'ghiChu':
            PHIEN_GIA['ghi'].insert(0, {'id': 2, 'luc': '2026-12-04 15:00:00', 'ten': 'Vân Uyên', 'cn': a[2]['cn'], 'loai': a[2]['loai'], 'nd': a[2]['nd'], 'xong': '', 'xong_boi': ''}); return {'id': 2}
        if lenh == 'dk':
            x = a[2]; PHIEN_GIA.setdefault('dk', []).append([x.get('fn')] + list(x.get('args') or []) + [x.get('ql')])
            if x.get('fn') == 'dkThongTin3':
                return {'nv': [{'ten': 'Vân Uyên', 'cns': ['CN1', 'CN3']}, {'ten': 'Thu Tâm', 'cns': ['CN1']}], 'tuan': [{'d': '2026-11-30', 'nhan': 'Tuần này · 30/11–06/12'}, {'d': '2026-12-07', 'nhan': 'Tuần sau · 07/12–13/12'}], 'ten': {'CN1': 'CN 169 Đinh Tiên Hoàng, Q1', 'CN2': 'CN 270F Võ Thị Sáu, Q3', 'CN3': 'CN 706 Nguyễn Trãi, Q5'}}
            ds = [{'ten': 'Thu Tâm', 'tt': 'ĐK'}] + ([{'ten': 'Vân Uyên', 'tt': 'XẾP' if any(c[0] == 'dkQL' for c in PHIEN_GIA['dk']) else 'ĐK'}] if any(c[0] in ('dkBam', 'dkQL') for c in PHIEN_GIA['dk']) else [])
            ca = lambda r, i: {'r': r, 'ca': 'Ca %d' % i, 'gio': ['09:30 - 13:30', '13:30 - 17:30', '17:30 - 22:30'][i - 1], 'dm': 2, 'ds': ds if r == 5 else [{'ten': 'Thu Tâm', 'tt': 'ĐK'}] if r == 7 and any(c[0] == 'dkQL' for c in PHIEN_GIA['dk']) else [], 'gc': ''}
            ng = [{'d': '2026-12-0%d' % (7 + k), 'nhan': 'T%d 0%d/12' % (k + 2, 7 + k), 'qua': False, 'ca': [ca(5 + k * 3, 1), ca(6 + k * 3, 2), ca(7 + k * 3, 3)], 'le': {'ten': 'Lễ thử', 'loai': 'Lễ'} if k else None} for k in range(2)]
            cg = lambda r, i, g: dict(ca(r, i), gio=g)   # 07/12: T7–CN Ca 1 từ 08:30, Ca 3 tới 23:30 (Bảng ca)
            ng += [{'d': '2026-12-%d' % (12 + k), 'nhan': ['T7 12/12', 'CN 13/12'][k], 'qua': False, 'ca': [cg(30 + k * 3, 1, '08:30 - 13:30'), cg(31 + k * 3, 2, '13:30 - 17:30'), cg(32 + k * 3, 3, '17:30 - 23:30')], 'le': None} for k in range(2)]
            return {'tuan': '2026-12-07', 'tt': 'ĐANG MỞ – hạn 22:00 thứ Tư', 'mo': True, 'conHan': True, 'trung': [], 'cns': {c: {'ngay': ng, 'nv': ['Vân Uyên', 'Thu Tâm']} for c in ('CN1', 'CN2', 'CN3')}}
        if lenh == 'viecQL':   # 09/12: tab Quản lý › Việc quản lý (dạng Worker trả về)
            return {'hom': '2026-12-04', 'luc': '2026-12-04T10:05:00', 'tuanNhan': '30/11 – 06/12', 'kyKho': 'T2 14/12', 'chotThang': '31/12', 'tuanSau': '07/12 – 13/12', 'hanLich': 'T5 03/12',
                    'ngay': [{'ngay': '2026-12-03', 'cn': 'CN3', 'chot': {'can': True, 'so': '3/3', 'xong': True}, 'viecCa': {'can': True, 'so': '2/3', 'xong': False}, 'hd': {'can': True, 'key': 'N|40|9', 'xong': False}, 'chi': {'can': False}, 'cong': {'can': True, 'key': 'N|40|10', 'xong': True}, 'ghi': 'Việc ca: Ca 1 (Uyên): Mở tiệm'}],
                    'lech': [{'key': 'S|CN3|30|Ngọc Anh', 'ngay': '2026-12-02', 'cn': 'CN3', 'lech': -40000, 'lyDo': ''}],
                    'tuan': [{'key': 'T|9|10', 'han': '2026-12-03', 'ten': 'Phân ca & công bố lịch', 'xong': False, 'nut': ['Bảng ca', 'lich']}],
                    'kho': [{'key': 'PK|CN3', 'loai': 'PK', 'cn': 'CN3', 'ten': 'Phụ kiện', 'nhanMin': 'chuẩn', 'kiemKy': False, 'kiem': '', 'han': '2026-12-31', 'dKey': 'K|DP|CN3', 'dat': '',
                             'mon': [{'dong': 7, 'ten': 'Cài Mickey', 'dvt': 'Cái', 'nhom': 'PHỤ KIỆN CÀI TÓC', 'ton': 10, 'min': 14, 'dat': 4, 'anh': '', 'hv': 'cai', 'link': ['https://vn.shp.ee/a', 'https://vn.shp.ee/b'], 'ncc': ''}, {'dong': 8, 'ten': 'Film DNP 4x6', 'dvt': 'Thùng', 'nhom': 'GIẤY IN', 'ton': 1, 'min': 2, 'dat': 1, 'anh': '', 'hv': 'xap'}, {'dong': 9, 'ten': 'Pin', 'dvt': 'Cục', 'nhom': 'GIẤY IN', 'ton': 4, 'min': '–', 'dat': 0, 'anh': '', 'hv': 'hop'}]}],
                    'dn': {'ky': [{'key': 'DN|CN1|dien|2026-12', 'cn': 'CN1', 'loai': 'dien', 'ten': 'công tơ phụ Mirafilm', 'dv': 'kWh', 'han': '2026-12-04', 'gio': '10:00', 'truoc': {'so': 19212, 'ngay': '01/11'}, 'tb': 1400, 'xong': None}], 'gs25': '', 'toi': 'CN1 nước 11/12'},
                    'lichSau': [{'cn': 'CN3', 'thieu': 1, 'ds': 'T2 ca 3'}],
                    'gyKho': [dict(x, loai=x['k'][:2], mon=x['k'][3:], cn=x.get('cn', '')) for x in reversed(khoGyMau(True))]}
        if lenh == 'vqlGyKho':   # 18/12 quản lý bấm Đã xem (+ trả lời) góp ý kho
            for x in PHIEN_GIA['khoGyDs']:
                if x['id'] == a[2]['id']:
                    x.update(xem=True, nguoiXem='Ngọc Anh', lucXem='18/12 11:20', tl=a[2].get('tl', ''))
            return {'ok': True}
        if lenh == 'chiKet':   # 10/12: Chi từ két (quản lý app NV + admin /booth)
            return {'hom': '2026-12-04', 'cn': {c: {'hienTai': {'ngay': '2026-12-04', 'ca': 'Ca 3'}, 'khoan': ['Rác', 'Sửa chữa & Bảo trì', 'Khác']} for c in ('CN1', 'CN3')},
                    'gui': ['CN1|2026-12-04|Ca 3', 'CN1|2026-12-04|Ca 2'], 'ds': [{'id': 5, 'cn': 'CN1', 'ngay': '2026-12-05', 'ca': 'Trước Ca 1', 'so': 300000, 'khoan': 'Khác', 'nd': 'Mua bóng đèn', 'nguoi': 'Ngọc Anh', 'anh': '', 'luc': '12-04 22:40'},
                                                                      {'id': 4, 'cn': 'CN3', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'so': 70000, 'khoan': 'Rác', 'nd': '', 'nguoi': 'Vân Uyên', 'anh': '/hd/x.jpg', 'luc': '12-04 15:00'}]}
        if lenh in ('chiKetThem', 'chiKetXoa'):
            PHIEN_GIA.setdefault('chiKet', []).append([lenh, a[2]]); return {'ok': True, 'id': 9}
        if lenh == 'dnGhi':
            PHIEN_GIA.setdefault('dnGhi', []).append(a[2]); return {'ok': True}
        if lenh in ('vqlTick', 'vqlLyDo', 'vqlKiem', 'vqlLink'):
            PHIEN_GIA.setdefault('vql', []).append([lenh, a[2]]); return {'ok': True}
        if lenh == 'duyet':
            return {'hom': '2026-12-04', 'cc': [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'ten': 'Kim Thoa', 'luc': '', 'nv': ['Kim Thoa'], 'banGiao': 8200000, 'phaiCon': 8250000, 'lech': -50000, 'lechNhan': 0, 'giaiTrinh': 'Thối nhầm 50k', 'chuLay': 0, 'tongChi': 0}],
                    'sheets': {'CN2': [{'ca': 'Ca 1', 'daGui': True, 'nv': ['Tú']}]}, 'dangCa': [{'ten': 'Bảo Hân', 'cn': 'CN1', 'vao': '2026-12-04 13:28:00'}],
                    'ghiQL': [{'id': 9, 'luc': '2026-12-04 12:10:00', 'ten': 'Tú', 'cn': 'CN2', 'nd': 'Còn 1 xấp bọc ảnh'}], 'tb': [], 'suCo': []}
        if lenh == 'khach':
            x = a[2]; PHIEN_GIA.setdefault('khDang', []).append(x.get('dang'))
            if PHIEN_GIA.get('khLech') and x.get('fn') in ('moiVao', 'bsLenh'): raise ValueError('Phòng này vừa có bạn khác bấm. Xem lại danh sách rồi bấm tiếp')
            PHIEN_GIA['khachCN'] = x.get('cn'); PHIEN_GIA.setdefault('khach', []).append([x.get('fn')] + list(x.get('args') or []) + ([x.get('id')] if x.get('id') else []))
            moi = any(c[0] == 'moiVao' for c in PHIEN_GIA['khach']) and not any(c[0] == 'hoanTac' for c in PHIEN_GIA['khach'])
            lich = {'ma': 'MF1-1204-07', 'ten': 'Linh', 'sdt': '09** *** 452', 'gio': '15:20', 'phut': 10, 'tien': 50000, 'tt': 'goi' if moi else 'da_xn', 'ttNhan': 'Đã cọc', 'gy': '', 'ra': '15:30', 'phong': 'The Pop Art', 'ngayNhan': 'Hôm nay'}
            return {'ten': 'CN 169 Đinh Tiên Hoàng', 'ngay': '2026-12-04', 'maQuay': '4821', 'url': 'https://mirafilm.vn/', 'site': '', 'gio': '15:02:11',
                    'phong': [{'p': 1, 'ten': 'The Pop Art', 'dangGoi': [{'ma': PHIEN_GIA.get('khDangMa', 'v12'), 'nhan': '1.12', 'ten': 'Hà', 'sdt': '09** *** 111', 'vao': '14:58', 'ra': '15:08'}], 'sb': [],
                               'cho': [{'ma': 'v13', 'nhan': '1.13', 'ten': 'Chị Hà', 'sdt': '0912 *** 452', 'bc': '14:51:00', 'gg': '', 'vao': '15:08', 'ra': '15:18'}, {'ma': 'v14', 'nhan': '1.14', 'ten': '', 'sdt': '', 'bc': '14:55:00', 'gg': ''}],
                               'boQua': [], 'xong': 9, 'lich': [lich]},
                              {'p': 2, 'ten': 'The Velvet Noir', 'dangGoi': [], 'sb': [], 'cho': [], 'boQua': [], 'xong': 3, 'lich': []}],
                    'choCK': [{'ma': 'MF1-1204-09', 'ten': 'Minh', 'sdt': '', 'gio': '16:40', 'phut': 10, 'tien': 50000, 'tt': 'cho_ck', 'ttNhan': 'Chờ CK', 'gy': '', 'phong': 'The Elevator', 'ngayNhan': 'Hôm nay'}],
                    'hoanTac': 'ht-1' if x.get('fn') == 'moiVao' else '',
                    'sap': [{'ma': 'MF1-1205-01', 'ten': 'An', 'sdt': '0900000000', 'maDoi': 'K7P2XM', 'gio': '10:00', 'phut': 10, 'tien': 50000, 'tt': 'da_xn', 'ttNhan': 'Đã cọc', 'gy': '', 'phong': 'The Pop Art', 'ngayNhan': 'T7 05/12'}]}
        if lenh == 'caToi':
            return {'nam': GIO_NAM, 'ten': 'Vân Uyên', 'luc': '13:30 04/12', 'moc': {'CN1': {'A': [[3000000, 30000], [3500000, 50000]], 'B': [[3000000, 30000], [3500000, 50000]], 'F': [[5000000, 60000]], 'Nghỉ bù ca 1&2': [[4500000, 45000]], 'Nghỉ bù ca 3': [[6000000, 45000]], 'Lễ ca 1&2': [[6000000, 60000]], 'Lễ ca 3': [[8000000, 60000]]}, 'CN2': {'A': [[3600000, 30000]]}}, 'thang': [{'ym': '2026-12', 'nhan': 'Tháng 12/2026', 'ca': [{'d': '2026-12-03', 'cn': 'CN1', 'ca': 'Ca 2', 'loai': 'T2-T5', 'gio': 4, 'luong': 100000, 'thuong': 20000}], 'tong': {'ca': 1, 'gio': 4, 'luong': 100000, 'thuong': 20000}}]}
        if lenh == 'dsDoi':
            return PHIEN_GIA.setdefault('doi', [])
        if lenh == 'xinDoi':
            x = a[2]; PHIEN_GIA.setdefault('doi', []).append({'id': 1, 'luc': '2026-12-04 13:50:00', 'ten': 'Vân Uyên', 'cn': x['cn'], 'ngay': x['ngay'], 'ca': x['ca'], 'gio': '17:30 - 22:30', 'loai': x['loai'], 'thay': x.get('thay', ''), 'ly_do': x.get('lyDo', ''), 'sau_bd': 0, 'tt': 'cho', 'ql_gc': ''}); return {'id': 1, 'sauBD': False}
        if lenh == 'duyetDoi':
            for y in PHIEN_GIA.get('doi', []):
                if y['id'] == a[2]['id']: y['tt'] = 'dong' if a[2].get('dong') else 'tuchoi'
            return {'ok': True}
        if lenh == 'udMa':   # tab Ưu đãi (04/12)
            UD = PHIEN_GIA.setdefault('ud', {'con': {50000: 12, 70000: 9}, 'da': []})
            return {'gia': [{'gia': g, 'con': n} for g, n in sorted({**UD['con'], 90000: UD['con'].get(90000, 0)}.items())], 'lyDo': ['Máy lỗi, bù lượt', 'Khách đặt lịch', 'Khác'], 'lyDo2': UD_LY, 'nguong': 10, 'da': [dict(x, sua=True) if PHIEN_GIA.get('ql') else {k: v for k, v in x.items() if k != 'nghi'} for x in UD['da']]}
        if lenh == 'udTao':   # 30/12 quản lý tạo mã trong app NV
            UD = PHIEN_GIA.setdefault('ud', {'con': {50000: 12, 70000: 9}, 'da': []}); PHIEN_GIA['udTao'] = a[2]
            if a[2]['gia'] == 120000: raise ValueError('Tạo mã quá nhiều lần. Đợi 10 phút')
            UD['con'][a[2]['gia']] = UD['con'].get(a[2]['gia'], 0) + a[2]['sl']; return {'gia': a[2]['gia'], 'sl': a[2]['sl'], 'het': a[2]['het']}
        if lenh == 'layMa':
            UD = PHIEN_GIA.setdefault('ud', {'con': {50000: 12, 70000: 9}, 'da': []})
            if a[2].get('lyId'):   # 13/12: lý do theo danh sách quản trị
                l = [x for x in UD_LY if x['id'] == a[2]['lyId']][0]
                if l['ghi'] and len(a[2].get('ghi', '')) < 2: raise ValueError('Ghi thêm')
                if a[2].get('hoi') and l['id'] == 1 and 'review' in a[2].get('ghi', '').lower(): return {'hoi': 'ly', 'lyId': 3, 'ten': 'Marketing/Reviewer'}
                if a[2].get('hoi') and 'Khách Thử Hai' in a[2].get('ghi', ''): return {'hoi': 'km', 'ten': 'Khách Thử Hai', 'so': '8551', 'q': '0900008551'}
                a[2]['ly'] = l['ten'] + (' – ' + a[2]['ghi'] if a[2].get('ghi') else ''); PHIEN_GIA['layMa'] = a[2]
            if len(a[2].get('ly', '')) < 3: raise ValueError('Ghi lý do cấp mã')
            g = int(a[2]['gia']); UD['con'][g] -= 1; ma = '48%04d' % (len(UD['da']) + 1)
            UD['da'].insert(0, {'ma': ma, 'gia': g, 'het': '', 'tt': 'Chưa dùng', 'dung': '', 'may': '', 'luc': '2026-12-04 18:40:00', 'boi': 'Vân Uyên', 'ly': a[2]['ly'], 'lyId': a[2].get('lyId', 0), 'cn': a[2]['cn'], 'cuaToi': True})
            return {'ma': ma, 'gia': g, 'het': '2026-12-31', 'con': UD['con'][g]}
        if lenh == 'traMa':
            UD = PHIEN_GIA['ud']; r = [x for x in UD['da'] if x['ma'] == a[2]['ma']][0]; UD['da'].remove(r); UD['con'][r['gia']] += 1; return {'ok': True}
        if lenh == 'kmTim':
            KM = PHIEN_GIA.setdefault('km', [{'id': 1, 'ten': 'Khách Thử Một', 'sdt': '0900005927', 'dv': 'Photobooth', 'pt': 100, 'tien': 0, 'ghi': '4 lượt chụp', 'dung': False, 'ngay': '', 'cn': '', 'boi': '', 'moi': False, 'luot': 4, 'goiY': 4, 'ly': 'Marketing/Reviewer', 'lyId': 3},
                                              {'id': 2, 'ten': 'Khách Thử Hai', 'sdt': '0900008551', 'dv': 'Bất kì', 'pt': 0, 'tien': 20000, 'ghi': '', 'dung': False, 'ngay': '', 'cn': '', 'boi': '', 'moi': False, 'luot': 0, 'goiY': 0, 'ly': 'KM chờ', 'lyId': 4, 'cu': [{'ma': '410003', 'gia': 50000, 'luc': '2026-12-03 15:59:00', 'boi': 'Vân Uyên'}]}])
            q = a[2].get('q', ''); ds = [x for x in KM if (not q and not x['dung']) or (q and (q in x['sdt'] or q.lower() in x['ten'].lower()))]
            return {'ds': [km_dong(x) for x in ds], 'tong': len(KM), 'chua': sum(1 for x in KM if not x['dung']), 'dv': ['Photobooth', 'Self-booth', 'Bất kì']}
        if lenh in ('kmDung', 'kmLay', 'kmBoDung', 'kmGan', 'kmSua'):   # 30/12 dùng khuyến mãi = lấy mã theo lượt
            x = a[2]; r = km_dong([y for y in PHIEN_GIA['km'] if y['id'] == x['id']][0]); PHIEN_GIA[lenh] = dict(x)
            if x.get('luot') and lenh != 'kmSua' and not r['luot']: r['luot'] = x['luot']
            if lenh == 'kmSua': r.update({'luot': x['luot'], 'lyId': x['lyId'], 'ly': [y['ten'] for y in UD_LY if y['id'] == x['lyId']][0]})
            if lenh == 'kmBoDung':   # giống máy chủ: đóng sớm thì chỉ mở lại, không thì bỏ nguyên lần trừ ở quầy gần nhất
                if not (r['dung'] and (not r['luot'] or r['da'] < r['luot'])): r['tay'] = r.get('tay', 0) - (r['lan'].pop() if r.get('lan') else 0)
                r['dung'] = False; return km_dong(r)
            if lenh == 'kmDung' and not x.get('n'): r.update({'dung': True, 'ngay': '04/12/2026', 'cn': x['cn'], 'boi': 'Vân Uyên'})
            if lenh == 'kmDung' and x.get('n'): r['tay'] = r.get('tay', 0) + x['n']; r.setdefault('lan', []).append(x['n'])
            if lenh == 'kmGan': r['ma'] += [dict(m, tt='Đã dùng') for m in r['cu'] if m['ma'] in x['ds']]; r['cu'] = []
            if lenh != 'kmLay': return km_dong(r)
            if x['n'] > r['luot'] - r['da']: raise ValueError('Khách chỉ còn %d lượt' % (r['luot'] - r['da']))
            UD = PHIEN_GIA.setdefault('ud', {'con': {50000: 12, 70000: 9}, 'da': []}); ds = []
            for _ in range(x['n']):
                ma = '58%04d' % (len(UD['da']) + 1); UD['con'][x['gia']] -= 1; ds.append({'ma': ma, 'gia': x['gia'], 'het': '2027-01-29'}); r['ma'].append({'ma': ma, 'gia': x['gia'], 'tt': 'Chưa dùng', 'luc': '2026-12-04 18:40:00'})
                UD['da'].insert(0, {'ma': ma, 'gia': x['gia'], 'het': '', 'tt': 'Chưa dùng', 'dung': '', 'may': '', 'luc': '2026-12-04 18:40:00', 'boi': 'Vân Uyên', 'ly': r['ly'] + ' – ' + r['ten'], 'lyId': r['lyId'], 'cn': x['cn'], 'cuaToi': True})
            return {'ds': ds, 'con': UD['con'][x['gia']], 'km': km_dong(r)}
        if lenh == 'udSuaLy': return sua_ly(a[2])
        if lenh == 'kmThem':
            if len(''.join(c for c in a[2].get('sdt', '') if c.isdigit())) != 10: raise ValueError('SĐT phải đủ 10 số, bắt đầu bằng 0')
            r = {'id': 9, 'ten': a[2]['ten'], 'sdt': ''.join(c for c in a[2]['sdt'] if c.isdigit()), 'dv': a[2]['dv'], 'pt': a[2]['pt'], 'tien': a[2]['tien'], 'ghi': a[2]['ghi'], 'dung': False, 'ngay': '', 'cn': '', 'boi': 'Vân Uyên', 'moi': True, 'luot': a[2]['luot'], 'goiY': 0, 'lyId': a[2]['lyId'], 'ly': [y['ten'] for y in UD_LY if y['id'] == a[2]['lyId']][0]}
            PHIEN_GIA['km'].append(r); return km_dong(r)
        if lenh == 'soTay':   # 06/12 bản sơ đồ; a.cu → bản cũ (dòng tab Sheets)
            if a[2].get('cu'):
                return {'cn': a[2]['cn'], 'luc': '2026-12-04 06:00:00', 'dong': [[{'t': '1. MỞ CA', 'b': 1, 'n': '#1f3a5f', 'l': ''}], [{'t': 'Bật đèn', 'b': 0, 'n': '', 'l': ''}]]}
            return {'ban': 3 if a[2].get('chung') else 2, 'cn': a[2].get('cn', ''), 'nhom': [{'id': 'ca', 'ten': 'Theo ca làm'}, {'id': 'khach', 'ten': 'Với khách'}],
                    'muc': [{'id': 'chot-ca', 'nhom': 'ca', 'ten': 'Chốt ca', 'tom': 'Đếm két', 'tu': 'két tiền', 'khoi': [{'k': 'buoc', 'ds': [{'o': 'Đầu ca', 't': 'Đếm két', 'd': 'Gõ Nhận két'}, {'t': 'Bàn giao két', 'nhan': 1, 'bien': [{'cn': 'CN3', 't': 'CK máy app tự điền'}]}]}, {'k': 're', 'hoi': 'App báo LỆCH?', 'nhanh': [{'neu': 'Lần 1', 'thi': 'Đếm lại'}]}, {'k': 'ghep', 'dau': ['Khoản', 'Ô'], 'ds': [['Tiền máy', 'Tiền mặt máy booth']]}, {'k': 'canh', 't': 'Không lấy tiền phong bì'}]},
                            {'id': 'khieu-nai', 'nhom': 'khach', 'ten': 'Xử lý khiếu nại', 'tom': 'Nghe, kiểm chứng', 'khoi': [{'k': 'chuoi', 'ds': [{'t': 'A'}, {'t': 'B', 'ai': 'QL'}]}, {'k': 'loi', 't': 'Xin chào'}, {'k': 'ghi', 't': 'Ghi chú'}]}]}
        if lenh in ('hdKenh', 'hdHoi', 'hdTrung', 'hdDG', 'hdTim', 'hdChung', 'hdGopY'):   # 21/12 tab Hỏi đáp (hỏi riêng)
            hd = PHIEN_GIA.setdefault('hd', [])
            if lenh == 'hdTrung': return {'trung': None}
            if lenh == 'hdChung': return {'hay': [], 'moi': [{'id': 50, 'luc': 1765000000, 'luc_tl': 1765000000, 'ten': '', 'cn': '', 'hoi': 'Khách mất QR có tặng voucher không?', 'tt': 'xong', 'vai_tl': 'hao', 'nguoi_tl': 'Anh Hào', 'anh': 'Có, tặng voucher 20k.', 'cua_toi': False, 'ro': 0}], 'gop': [], 'gop_con': 3, 'gop_toi_da': 3}
            if lenh == 'hdGopY': PHIEN_GIA.setdefault('gopY', []).append(a[2]); return {'ok': True, 'con': 2}
            if lenh == 'hdTim': return {'ds': [x for x in hd if a[2].get('q', '') in x['hoi'].lower()], 'tu': [a[2].get('q', '')]}
            if lenh == 'hdHoi':
                PHIEN_GIA.setdefault('hdHoi', []).append(a[2])
                x = {'id': len(hd) + 1, 'luc': 1765000000, 'sua': 1765000000, 'ten': 'Vân Uyên', 'cn': a[2].get('cn', ''), 'hoi': a[2]['hoi'], 'loai': 'co', 'tt': 'da_tra', 'kenh': 'chung', 'vai_tl': 'bot', 'nguoi_tl': 'Trợ lý',
                     'tra_loi': 'Gửi được, ghi giải trình.', 'buoc': ['Đếm lại két.', 'Báo quản lý.'], 'nut': 'chot_ca', 'muc': 'chot-ca:2', 'luc_tl': 1765000000, 'cua_toi': True, 'ro': 0, 'toi_ro': False, 'hinh': a[2].get('anh', [])}
                hd.append(x); return x
            if lenh == 'hdDG':
                x = [y for y in hd if y['id'] == a[2]['id']][0]; x.update({'toi_ro': True, 'ro': 1, 'tt': 'xong', 'faq': True, 'cong': True}); return x
            return {'ds': hd, 'het': True, 'toi_da': 15, 'con': 15 - len(hd), 'cho_toi': 0, 'chua': 0, 'goi_y': []}
        if lenh == 'ccMo':
            if PHIEN_GIA.get('moTuChoi'): raise ValueError(PHIEN_GIA['moTuChoi'])
            if PHIEN_GIA.get('khongCa'):
                return {'khongCo': True, 'sap': [{'cn': 'CN1', 'tenCN': '169 Đinh Tiên Hoàng, Q1', 'ngay': '2026-12-04', 'ca': 'Ca 3', 'gio': '17:30 – 22:30'}]}
            g = PHIEN_GIA.get('cc')
            return {'cn': a[2].get('cn') or 'CN1', 'ngay': '2026-12-04', 'ca': a[2].get('ca') or 'Ca 2', 'hienTai': {'ngay': '2026-12-04', 'ca': 'Ca 2'}, 'cn2': False,
                    'caTruoc': 8000000, 'nguonTruoc': 'sheets', 'ckBooth': 90000, 'ckBoothLuot': 1, 'sb': None, 'sheetsDaGui': False, 'sheetsLuc': '',
                    'viec': [{'c': 'F', 'ten': 'TRONG CA', 'mo': 'Lau gương', 'ca': 'Mọi ca', 'loai': 'tick', 'ds': []}, {'c': 'I', 'ten': 'ẢNH KHÁCH', 'mo': '', 'ca': 'Mọi ca', 'loai': 'tick', 'ds': [], 'tu': 'story', 'st': {'album': 12, 'dongY': 5, 'khong': 2, 'chua': 5}, 'gt': 'Story 5/12 đồng ý'}],
                    'khoan': ['Rác', 'Mua hàng Shopee', 'Khác'], 'chi': PHIEN_GIA.setdefault('chi', []), 'dangCa': ['Vân Uyên', 'Thế Hùng'], 'dsNV': ['Thế Hùng', 'Thu Tâm', 'Vân Uyên'],
                    'lechToiDa': 10000, 'dsMay': ['The Elevator', 'The Velvet Noir'], 'lyHoan': ['Khách không đợi được', 'Lý do khác'], 'ketGiu': 8000000, 'tenCN': '169 Đinh Tiên Hoàng, Q1', 'gio': '13:30 – 17:30', 'moCa': [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'gio': '13:30 – 17:30'}], 'khoa': bool(g) and not PHIEN_GIA.get('ql'), 'ghi': {'v': g, 'ten': 'Vân Uyên', 'luc': '2026-12-04 17:31:00', 'sua_luc': PHIEN_GIA.get('ccSua', ''), 'sua_boi': ''} if g else None, **PHIEN_GIA.get('ccThem', {})}
        if lenh == 'ccXem':   # 08/12: bảng xem lại hôm nay / hôm qua
            return {'cn': a[2].get('cn') or 'CN1', 'dsCN': ['CN1', 'CN3'], 'ngay': ['2026-12-04', '2026-12-03'], 'ds': [{'ngay': '2026-12-04', 'ca': 'Ca 1', 'nv': ['Thu Tâm'], 'nhan': 8000000, 'dtTM': 300000, 'pkTM': 0, 'ckDoi': 0, 'chi': 0, 'phaiCon': 8300000, 'banGiao': 8300000, 'lech': 0, 'chuLay': 0, 'ckBooth': 90000, 'pkCK': 0, 'giaiTrinh': '', 'luc': '13:31', 'boi': 'Thu Tâm'}]}
        if lenh == 'chiThem':
            if PHIEN_GIA.pop('chiHong', None): raise ConnectionError()
            PHIEN_GIA['chi'].append({'id': len(PHIEN_GIA['chi']) + 1, 'so': a[2]['so'], 'khoan': a[2]['khoan'], 'nd': a[2]['nd'], 'nguoi': 'Vân Uyên', 'gio': '15:02', 'anh': '', 'cuaToi': True}); return {'id': 1}
        if lenh == 'hoanThem':   # 28/12: hoàn tiền mặt cho khách, trùng số tiền + máy thì hỏi lại
            tr = [c for c in PHIEN_GIA['chi'] if c.get('hoan') and c['so'] == a[2]['so'] and c['khoan'] == 'Hoàn ' + a[2]['may']]
            if tr and not max(c['id'] for c in tr) <= int(a[2].get('chac') or 0):   # như máy chủ: có khoản mới hơn khoản đã xác nhận thì hỏi lại
                return {'trung': True, 'id': tr[-1]['id'], 'gio': '15:10', 'nguoi': 'Vân Uyên'}
            PHIEN_GIA['chi'].append({'id': len(PHIEN_GIA['chi']) + 1, 'so': a[2]['so'], 'khoan': 'Hoàn ' + a[2]['may'], 'hoan': True, 'nd': a[2]['ly'], 'nguoi': 'Vân Uyên', 'gio': '15:10', 'anh': '', 'cuaToi': True}); return {'id': 2}
        if lenh == 'ccGui':
            if PHIEN_GIA.get('matMang'):
                raise ConnectionError()
            if PHIEN_GIA.get('ccTuChoi') == 1: PHIEN_GIA.pop('ccTuChoi'); raise ValueError('Chốt ca này đã khoá')
            if PHIEN_GIA.get('ccTuChoi'): raise ValueError(PHIEN_GIA['ccTuChoi'])
            if PHIEN_GIA.get('ccTuChoiCa') and a[2]['ca'] == PHIEN_GIA['ccTuChoiCa'][0]: raise ValueError(PHIEN_GIA['ccTuChoiCa'][1])
            if PHIEN_GIA.pop('rotTraLoi', None): PHIEN_GIA['cc'] = a[2]['v']; raise ConnectionError()   # máy chủ ghi xong mà câu trả lời không về tới app
            if [k for k in a[2] if k.startswith('_')]: raise ValueError('app gửi cả dữ liệu riêng của máy')
            if PHIEN_GIA.pop('chenHoan', None):
                PHIEN_GIA['chi'].append({'id': 99, 'so': 33000, 'khoan': 'Hoàn The Pop Art', 'hoan': True, 'nd': '', 'nguoi': 'Máy booth', 'gio': '17:29', 'anh': '', 'cuaToi': False}); raise ValueError('Còn LỆCH – ghi giải trình trước khi gửi')
            PHIEN_GIA['cc'] = a[2]['v']; PHIEN_GIA['oLai'] = a[2].get('oLai'); return {'ok': True, 'phaiCon': 0, 'lech': 0, 'oLai': [], 'oLaiKhong': a[2].get('oLai') or []} if PHIEN_GIA.get('khongGiu') else {'ok': True, 'phaiCon': 0, 'lech': 0, 'oLai': a[2].get('oLai') or []}
        if lenh == 'baoSuCo':
            PHIEN_GIA['suco'] = a[2]; return {'id': 1, 'anh': ''}
        if lenh == 'doiChieu':   # 10/12: đối chiếu công Lịch ↔ Chốt ca ↔ Vào ca
            xong = [x['id'] for x in PHIEN_GIA.get('dcDs', [])]
            return [x for x in [{'id': 'CN2|2026-12-09|Ca 3|Trúc Anh|quen_vao', 'loai': 'quen_vao', 'ten': 'Trúc Anh', 'cn': 'CN2', 'ngay': '2026-12-09', 'ca': 'Ca 3', 'gio': '17:30–22:30', 'lich': 'XẾP', 'chot': True, 'vao': '', 'phut': 0, 'chiTiet': 'Giờ vào/ra hôm đó ở CN2: 13:21–17:29.', 'nvBao': 'Em làm liền Ca 2 sang Ca 3', 'tt': 'cho'},
                                {'id': 'CN2|2026-12-17|Ca 3|Ngọc Bích|vao_muon', 'loai': 'vao_muon', 'ten': 'Ngọc Bích', 'cn': 'CN2', 'ngay': '2026-12-17', 'ca': 'Ca 3', 'gio': '17:30–22:30', 'lich': 'XẾP', 'chot': True, 'vao': '18:09', 'phut': 39, 'chiTiet': 'Vào 18:09, ca bắt đầu 17:30.', 'nvBao': '', 'tt': 'cho'}] if x['id'] not in xong]
        if lenh == 'dcDuyet':
            PHIEN_GIA['dcDuyet'] = a[2]; PHIEN_GIA.setdefault('dcDs', []).append(a[2]); return {'ok': True}
        if lenh == 'baoQuenVao':
            PHIEN_GIA['baoQuen'] = a[2]; return {'ok': True}
        if lenh == 'lichSu':
            if PHIEN_GIA.get('thieuVao'):
                return [{'thieu': 1, 'id': 'CN3|2026-12-03|Ca 3|Vân Uyên|quen_vao', 'ngay': '2026-12-03', 'cn': 'CN3', 'ca': 'Ca 3', 'vao': '2026-12-03 17:30:00', 'bao': 'cho' if PHIEN_GIA.get('baoQuen') else ''},
                        {'cn': 'CN3', 'ngay': '2026-12-03', 'vao': '2026-12-03 10:00:00', 'ra': '2026-12-03 15:00:00', 'ghi': ''}]
            return [{'cn': 'CN3', 'ngay': '2026-12-03', 'vao': '2026-12-03 10:00:00', 'ra': '2026-12-03 15:00:00', 'ghi': ''}]
        return {'ok': True}
    if fn == 'btQuenMKNV':
        if a[1] != '1234':
            raise ValueError('Mã nhân viên hoặc PIN chưa đúng')
        PHIEN_GIA['tok'] = 'tok-nv'; return {'tok': 'tok-nv', 'vai': 'nv'}
    if fn == 'btThoat':
        PHIEN_GIA['tok'] = ''
        return {'ok': True}
    if fn == 'btQL':
        lenh = a[1]
        if not a[0]:
            a = [PHIEN_GIA.get('tok', '')] + list(a[1:])
        if lenh == 'tcHvThang':   # 01/01 Hoà vốn tháng (may-chu src/hoa-von.js): số GIẢ
            PHIEN_GIA.setdefault('hvGoi', []).append(a[0])
            if a[0] not in ('tok-admin', 'tok-dh'): raise ValueError('Tài khoản không có quyền này')
            if PHIEN_GIA.get('hvHet'): raise ValueError('Phiên đăng nhập đã hết, đăng nhập lại')
            if PHIEN_GIA.get('hvLoi'): raise ValueError('Máy chủ bận')
            h = time.strftime('%Y-%m-%d', time.gmtime(time.time() + 7 * 3600)); return dict(HV_MAU, hom=h, th=h[:7], ngayDat=h[:8] + '28', **PHIEN_GIA.get('hvDoi', {}))   # ngày lấy lúc gọi: bộ kiểm thử có thể chạy qua nửa đêm
        if a[0] == 'tok-dh':   # 25/12 vai điều hành: nhóm Cấu hình bị máy chủ từ chối; Văn phòng mở từ 27/12, dữ liệu đã lọc
            if a[1] == 'vao': return {'email': 'dh@example.test', 'vai': 'admin', 'dh': True, 'ten': 'Minh Thử'}
            if re.match(r'(taiKhoan|themTK|khoaTK|datMK|pinTest|haiLop|may$|doiMay|app|cd[MD]|filter|dv|loi|bd|mcp|ggK|tkNoi|tkKeo|hdSoTay|hdGY|vpGui|vpCai|vpDay)', a[1]):
                PHIEN_GIA.setdefault('dhChan', []).append(a[1]); raise ValueError('Việc này chỉ tài khoản của anh Hào làm được')
            if a[1] in VP_DH: return VP_DH[a[1]]
            a = ['tok-admin'] + list(a[1:])
        if a[0] == 'tok-qlpin':
            if lenh == 'vao': return {'email': 'na@gmail.com', 'vai': 'ql', 'nv': True, 'doiMK': True}
            raise ValueError('Đặt mật khẩu riêng trước khi dùng (đang đăng nhập bằng PIN)')
        if lenh in ('bdXem', 'bdViec', 'bdSo', 'bdNay', 'vpSua', 'bdGhim', 'bdTick', 'bdGiao'):   # 24/12 Bản đồ /booth/ban-do/ (chỉ admin)
            if a[0] != 'tok-admin': raise ValueError('Tài khoản không có quyền này' if a[0] else 'Phiên đăng nhập đã hết – đăng nhập lại')
            return ban_do.gia_lap(lenh, a[2] or {})
        if lenh in ('viecGap', 'viecGapAn'):   # 16/12 /booth › Tổng quan: Việc gấp (admin) – dữ liệu mẫu
            AN = PHIEN_GIA.setdefault('vgan', set())
            if lenh == 'viecGapAn': AN.add(a[2]['id'])
            VG = [{'id': 'nen|quet', 'muc': 'do', 'nhom': 'Máy chủ', 'tieu': 'Quét cọc đặt lịch + tự chuyển Vắng đang hỏng', 'nd': 'Lỗi 6 lần liền: CN1: Error: Lark 99991400 quota exceeded', 'lam': 'Ảnh hưởng tiền/khách: nhắn Claude xử lý ngay', 'tab': 'dv'},
                  {'id': 'in|DESKTOP-HL6JP78', 'muc': 'do', 'nhom': 'Máy booth', 'tieu': 'Máy in The Cabin (CN3) lỗi', 'nd': 'Hết ruy băng', 'lam': 'Khách không in được tới khi xử lý: gọi ca kiểm tra giấy/ruy băng/cáp', 'tab': 'may'},
                  {'id': 'dv|gh_phut', 'muc': 'cam', 'nhom': 'Giới hạn dịch vụ', 'tieu': 'GitHub: Actions – phút chạy kho riêng tư', 'nd': 'Đã dùng 92,6%, dự báo chạm trần 20/12', 'lam': 'Xem tab Dịch vụ', 'tab': 'dv'},
                  {'id': 'han|mien', 'muc': 'cam', 'nhom': 'Hạn gói', 'tieu': 'Tên miền mirafilm.vn còn 6 ngày', 'nd': '2026-12-22', 'lam': 'Gia hạn', 'tab': 'dv'},
                  {'id': 'giay|DESKTOP-OOIA55O', 'muc': 'vang', 'nhom': 'Máy booth', 'tieu': 'The Marquee (CN3) còn 24 tờ giấy', 'nd': '', 'lam': 'Nhắc ca chuẩn bị thay giấy', 'tab': 'may'},
                  {'id': 'app|20261216-a1b2c3d', 'muc': 'vang', 'nhom': 'Bản app', 'tieu': 'Bản app 20261216-a1b2c3d đang thử trên 1 máy', 'nd': 'Lật ảnh trái phải ở màn chọn ảnh', 'lam': 'Máy thử chạy ổn → bấm "Mở cho tất cả máy" (hoặc tự mở sau 4 giờ)', 'tab': 'dv'}]
            ds = [x for x in VG if x['id'] not in AN]
            return {'luc': 1797410700000, 'ds': ds, 'an': len(VG) - len(ds), 'dem': {m: sum(1 for x in ds if x['muc'] == m) for m in ('do', 'cam', 'vang')}}
        if lenh in ('loiDS', 'loiXem', 'loiTT', 'loiBC', 'loiDuyet'):   # 23/12 /booth › Máy & giá › Sổ lỗi – dữ liệu mẫu, giống cloudflare/src/loi-app.js
            ms = int(time.time() * 1000); g = lambda gio: ms - int(gio * 3600e3); TTL = PHIEN_GIA.setdefault('loi', {})
            NK = 'Còn sống lần cuối 2026-12-22 19:41:12, mở lại 2026-12-22 19:41:58, bản 1.2 | 20261221-9c21684\nCard màn hình bị treo lúc 19:41\n19:41:14 Application Error 1000 AppName=MirafilmBooth.exe ModuleName=coreclr.dll ExceptionCode=c0000005\n\nNhật ký trước lúc tắt:\n2026-12-22 19:40:51.204  Luot 20261222-193822: chup anh 5\n2026-12-22 19:41:07.880  Droplet: chay color2.exe\n2026-12-22 19:41:11.031     bat live view: OK'
            LD = [('l1', 'booth', 'Máy booth', 'vang', 'do', 'App tự văng giữa lượt khách (màn chụp)', 'coreclr.dll c0000005', 3, 1.4, {'The Velvet Noir (CN1)': 2, 'The Reverie (CN2)': 1}, 'moi'),
                  ('l2', 'nv', 'App nhân viên', 'js', 'vang', "TypeError: Cannot read properties of null (reading 'value')", '/nhan-vien/ /nhan-vien/chot-ca.js:412', 6, 5.2, {'/nhan-vien/': 6}, 'dang'),
                  ('l3', 'maychu', 'Máy chủ', 'may_chu', 'cam', 'btGuiChotCa: D1_ERROR: Network connection lost', 'at btGuiChotCa', 1, 26, {'btGuiChotCa': 1}, 'moi'),
                  ('l4', 'booth', 'Máy booth', 'app', 'vang', 'Kieu 2: Olympus -> color2.exe KHONG THAY', '', 4, 30, {'The Marquee (CN3)': 4}, 'moi'),
                  ('l5', 'booth', 'Máy booth', 'app', 'cam', 'In lỗi: máy in DS-RX1 chập chờn', '', 2, 28, {'The Marquee (CN3)': 2}, 'moi'),
                  ('l6', 'maychu', 'Máy chủ', 'may_chu', 'cam', 'btCKTao: D1 khởi động lại', '', 1, 50, {'btCKTao': 1}, 'xong')]
            dg = lambda x: {'k': x[0], 'nguon': x[1], 'ten_nguon': x[2], 'loai': x[3], 'muc': x[4], 'tieu': x[5], 'cho': x[6], 'n': x[7], 'dau': g(x[8] + 40), 'cuoi': g(x[8]), 'may': x[9], 'ban': '1.2 | 20261221-9c21684', 'tt': TTL.get(x[0], [x[10]])[0], 'ghi': TTL.get(x[0], ['', ''])[1]}
            DX = {'l1': {'nguyen_nhan': 'App đọc hình live view đúng lúc card màn hình vừa bị Windows khởi động lại, nên tự văng. Nhật ký 3 lần đều có dòng này ngay trước khi tắt.', 'chac': True, 'cach_sua': 'Khi mất hình live view thì chờ 2 giây rồi mở lại máy ảnh, không để app tự văng. Lượt khách giữ nguyên.', 'noi_sua': 'booth', 'anh_huong': 'Khách chờ thêm khoảng 2 giây thay vì mất lượt. Cần thử trên 1 máy trước.', 'luc': 1},
                  'l2': {'nguyen_nhan': 'Bấm Chốt ca khi ô tiền mặt chưa hiện xong.', 'chac': False, 'cach_sua': 'Khóa nút Chốt ca tới khi các ô tiền hiện đủ.', 'noi_sua': 'web', 'anh_huong': 'Nhân viên không phải bấm lại.', 'luc': 1, 'link': 'https://github.com/mirafilm/mirafilm.github.io/pull/1', 'tom_tat': 'Đã khóa nút, thử 20 lần trên điện thoại không còn lỗi.'},
                  'l5': {'nguyen_nhan': 'Dây USB máy in có thể bị lỏng.', 'chac': False, 'cach_sua': 'Lúc vắng khách cắm chặt lại dây USB hai đầu máy in rồi in thử.', 'noi_sua': 'tay', 'anh_huong': 'Chưa mất ảnh nào.', 'luc': 1},
                  'l6': {'ket': {'kq': 'da_sua', 'ly_do': 'Bản sửa chạy thật từ 26/12, chưa gặp lại.', 'link': 'https://github.com/mirafilm/may-chu/pull/130', 'luc': 1}}}
            DT = PHIEN_GIA.setdefault('loiDx', {'l1': 'cho', 'l2': 'nhap', 'l5': 'tay'}); dg0 = dg; dg = lambda x: dict(dg0(x), dx=DX.get(x[0]), dx_tt=DT.get(x[0], ''))
            if lenh == 'loiDuyet': PHIEN_GIA['loiDuyet'] = a[2]; DT[a[2]['k']] = 'duyet' if a[2]['ok'] else 'khong'; TTL[a[2]['k']] = ['dang' if a[2]['ok'] else 'bo', a[2].get('ghi', '')]
            ds = [dg(x) for x in LD]
            if lenh == 'loiTT': TTL[a[2]['k']] = [a[2]['tt'], a[2].get('ghi', '')]; ds = [dg(x) for x in LD]
            if lenh in ('loiXem', 'loiTT', 'loiDuyet'):
                return dict([x for x in ds if x['k'] == a[2]['k']][0], lan=[{'luc': g(1.4), 'may': 'The Velvet Noir (CN1)', 'ban': '1.2 | 20261221-9c21684', 'nd': NK}, {'luc': g(41), 'may': 'The Reverie (CN2)', 'ban': '1.2 | 20261221-9c21684', 'nd': NK}])
            if lenh == 'loiDS':
                loc = a[2].get('tt') or 'mo'
                return {'luc': ms, 'dem': {t: sum(1 for x in ds if x['tt'] == t) for t in ('moi', 'dang', 'xong', 'bo')}, 'ds': [x for x in ds if (x['tt'] in ('moi', 'dang') if loc == 'mo' else x['tt'] == loc) and a[2].get('nguon') in (None, '', x['nguon'])]}
            bc = lambda **k: dict({'mo': 1, 'vang': 0, 'treo': 0, 'mat_dien': 0, 'luot': 0, 'loi': 0, 'phut': 612, 'o_trong': 81, 'ban': '1.2 | 20261221-9c21684', 'xong': False, 'dong': [], 'su_kien': []}, **k)
            return {'ngay': a[2].get('ngay'), 'ds': [
                {'may': 'DESKTOP-MI6I3FM', 'phong': 'The Elevator', 'cn': 'CN1', 'luc': g(.4), 'bc': bc(luot=14)},
                {'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'cn': 'CN1', 'luc': g(.3), 'bc': bc(luot=19, mo=3, vang=2, loi=7, in_loi=1, mang_loi=4, su_kien=['19:41 Card màn hình bị treo (LiveKernelEvent)'], dong=[['Bao song: Resource temporarily unavailable (api.mirafilm.vn:443)', 4, '15:20'], ['Khong doc duoc trang thai may in: The printer name is invalid', 1, '11:02']])},
                {'may': 'DESKTOP-P6FAFC0', 'phong': 'The Reverie', 'cn': 'CN2', 'luc': g(.8), 'bc': bc(luot=11, mo=2, mat_dien=1)},
                {'may': 'SB-ADMIN', 'phong': 'PC admin (quầy)', 'cn': 'CN2', 'luc': g(.2), 'bc': bc(luot=9, loi=2, dong=[['[The Drama] upload lan 1 loi: timed out', 2, '17:44']])},
                {'may': 'DESKTOP-OOIA55O', 'phong': 'The Marquee', 'cn': 'CN3', 'luc': 0, 'bc': None}]}
        if lenh in ('appXem', 'appMo', 'appVe', 'appMayThu'):   # 16/12 /booth › Dịch vụ › Bản app máy booth
            AP = PHIEN_GIA.setdefault('app', {'thu': ['DESKTOP-MI6I3FM'], 'od': '20261215-9f8e7d6', 'moi': '20261216-a1b2c3d', 'truoc': '20261214-5c4b3a2'})
            if lenh == 'appMayThu': AP['thu'] = a[2]['ds']
            if lenh == 'appMo': AP['truoc'], AP['od'] = AP['od'], AP['moi']
            if lenh == 'appVe': AP['od'], AP['moi'], AP['truoc'] = AP['truoc'], AP['truoc'], ''
            b = lambda p, g: p and {'phien': p, 'luc': '2026-12-16T05:10:00Z', 'ghi': g, 'so': 104}
            may = [('DESKTOP-MI6I3FM', 'The Elevator', 'CN1', AP['moi'], 1), ('DESKTOP-VJIDHJL', 'The Velvet Noir', 'CN1', AP['od'], 1), ('DESKTOP-POPART1', 'The Pop Art - Grunge', 'CN1', AP['od'], 2),
                   ('DESKTOP-2DMKH39', 'The Spotlight', 'CN3', AP['od'], 1), ('DESKTOP-HL6JP78', 'The Cabin', 'CN3', '20261214-5c4b3a2', 1), ('DESKTOP-OOIA55O', 'The Marquee', 'CN3', AP['od'], 340)]
            return {'thu': b(AP['moi'], 'a1b2c3d Lật ảnh trái phải ở màn chọn ảnh'), 'on_dinh': b(AP['od'], '9f8e7d6 Máy in: hàng dự phòng khi máy in văng'), 'truoc': b(AP['truoc'], '5c4b3a2 Màn chuẩn bị chụp BACK/START'),
                    'may_thu': AP['thu'], 'tu_mo_gio': 4, 'cho_mo': AP['moi'] != AP['od'],
                    'may': [{'may': m, 'phong': p, 'cn': c, 'tt': 'Đang dùng', 'ban': v, 'song': s, 'thu': m in AP['thu'], **({'da_chup': False} if m in AP['thu'] and AP['moi'] != AP['od'] else {})} for m, p, c, v, s in may]}
        if lenh == 'kho':   # 17/12 /booth › Vận hành › Kho (kho.js) – giống máy chủ cloudflare/src/kho.js
            TK = [('Dụng cụ vệ sinh', 'Nước lau sàn', 'Chai', 1, 'chai', (3, 2, 1.5)), ('Dụng cụ vệ sinh', 'Xịt thơm phòng & phụ kiện', 'Chai', 2, 'chai', (3, 3, 2)), ('Dụng cụ vệ sinh', 'Giấy cồn', 'Hộp', 2, 'hop', (3, 2, 2)),
                  ('Khăn giấy', 'Khăn giấy khô', 'Bịch', 5, 'hop', (9, 6, 7)), ('Khăn giấy', 'Giấy vệ sinh cuộn lớn', 'Cuộn', 5, 'cuon', (8, 7, 3)),
                  ('Giấy in & bọc ảnh', 'Film DNP 4x6', 'Thùng', 2, 'xap', (3, 4, 2)), ('Giấy in & bọc ảnh', 'Film DNP 6x8', 'Thùng', 1, 'xap', (2, 1, 1)), ('Giấy in & bọc ảnh', 'Bọc ảnh nhỏ', 'kg', 1, 'xap', (3, 2, 4)), ('Giấy in & bọc ảnh', 'Bọc ảnh lớn', 'Xấp', 5, 'xap', (10, 9, 9)), ('Giấy in & bọc ảnh', 'Bao thư trắng', 'Bọc', 10, 'thu', (40, 25, 30))]
            PK = [('Cài tóc', 'Cài Mickey', 14, 'cai', (14, 14, 13, 0, 1, 1)), ('Cài tóc', 'Cài nơ', 17, 'cai', (17, 17, 17, 0, 0, 1)), ('Cài tóc', 'Cài tai mèo, thỏ', 30, 'cai', (30, 30, 30, 0, 2, 3)),
                  ('Đội đầu', 'Nón lá', 4, 'mu', (4, 4, 4, 0, 0, 1)), ('Đội đầu', 'Voan cô dâu', 4, 'mu', (4, 4, 4, 0, 1, 0)), ('Đội đầu', 'Vương miện', 10, 'mu', (10, 10, 10, 0, 0, 0)),
                  ('Phụ kiện nhỏ', 'Hoa cầm tay', 2, 'hoa', (2, 2, 1, 0, 0, 2)), ('Phụ kiện nhỏ', 'Mắt kính', 46, 'hop', (46, 43, 46, 1, 3, 4)), ('Phụ kiện nhỏ', 'Hoa cài tóc', 12, 'hoa', (12, 12, 12, 0, 0, 1))]
            uoc = {'Film DNP 4x6': (1400, 'to_pb'), 'Bọc ảnh nhỏ': (1200, 'tam_nho'), 'Bao thư trắng': (1, 'ngay')}   # mirafilm.json › kho.uoc_tinh
            daIn = {'CN1': 412, 'CN2': 655, 'CN3': 980}
            mon = []
            for j, cn in enumerate(('CN1', 'CN2', 'CN3')):
                for g, t, dv, mi, hv, so in TK:
                    m = {'loai': 'TK', 'cn': cn, 'nhom': g, 'ten': t, 'dvt': dv, 'min': mi, 'ton': so[j], 'truoc': so[j] + (1 if t in ('Khăn giấy khô', 'Giấy cồn') else 0), 'hv': hv}
                    if t == 'Bọc ảnh lớn':
                        m['uocLoi'] = 'Đổi ĐVT sang kg để app tự trừ'
                    elif t in uoc:
                        n = 3 if t == 'Bao thư trắng' else daIn[cn] * (2 if t == 'Bọc ảnh nhỏ' else 1)
                        m.update(dung=n, theo=uoc[t][1], uoc=max(0, round(so[j] - n / uoc[t][0], 1)))
                    mon.append(m)
                for g, t, mi, hv, so in PK:
                    mon.append({'loai': 'PK', 'cn': cn, 'nhom': g, 'ten': t, 'dvt': 'Cái', 'min': mi, 'ton': so[j], 'truoc': so[j] + so[3 + j], 'hong': so[3 + j], 'hv': hv})
            gy = khoGyMau()
            HAN_TRE3 = (datetime.datetime.utcnow() + datetime.timedelta(hours=7) - datetime.timedelta(days=3)).strftime('%Y-%m-%d')   # 19/12: trễ 3 ngày tính theo ngày VN (kho.js khoHom), không cố định 15/12
            # 19/12 Dự phóng kho tới hết Tết (máy chủ cloudflare/src/giay.js)
            T2 = ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15']
            HS = [1, 1.18, 1.0, 1.28, 0.91, 1.12, 1.05, 1.08, 0.98, 1.0]
            def dpc(cn, ton, tuan, den, het, dat, can, nguon='may', mt=16.2, loi=''):
                return {'cn': cn, 'ton': ton, 'loi': loi, 'moiTrieu': mt, 'nguon': nguon, 'doNgay': 9, 'tuan': tuan, 'denTet': den, 'het': het, 'datTruocNgay': dat, 'can': can}
            def dpm(ten, nhom, theo, dvt, moi, cns):
                tong = sum(x['tuan'] for x in cns)
                return {'ten': ten, 'mon': ten, 'nhom': nhom, 'theo': theo, 'dvt': dvt, 'moiDv': moi, 'cn': cns, 'can': sum(x['can'] or 0 for x in cns),
                        'tuan': [round(tong * h * (0.4 if i == 0 else 1)) for i, h in enumerate(HS)]}
            G = 'Giấy in & bọc ảnh'
            dp = {'tet': '2027-02-06', 'den': '2027-02-20', 'datTruoc': '2027-01-25', 'giao': 3, 'duPhong': 1,
                  'tuan': [{'t2': t, 'hs': h, 'tet': (i - 7 if 4 <= i <= 9 else None)} for i, (t, h) in enumerate(zip(T2, HS))],
                  'mon': [dpm('Film DNP 4x6', G, 'to_pb', 'Thùng', 1400, [dpc('CN1', 1.9, 250, 2620, '2027-01-25', '2027-01-15', 1), dpc('CN2', 1.8, 225, 2360, '2027-01-28', '2027-01-18', 1, 'chung', 17.1),
                                                                    dpc('CN3', 1.7, 570, 5980, '2027-01-08', '2026-12-29', 4, mt=17.6)]),
                          dpm('Film DNP 6x8', G, 'combo_sb', 'Thùng', 700, [dpc('CN2', 1.5, 56, 590, None, None, 0, mt=8.3)]),
                          dpm('Bọc ảnh nhỏ', G, 'tam_nho', 'kg', 1200, [dpc('CN1', 3, 190, 2000, None, None, 0, mt=12.3), dpc('CN2', 2, 170, 1790, None, None, 0, 'chung', 12.1), dpc('CN3', 4, 430, 4500, None, None, 0, mt=12.0)]),
                          dpm('Bao thư self-booth', G, 'combo_sb', 'Bọc', 1, [dpc('CN2', 0, 56, 590, '2026-12-19', '2026-12-09', 646, mt=8.3)]),
                          dpm('Bao thư trắng', G, 'ngay', 'Bọc', 1, [dpc('CN1', 37, 7, 64, '2027-01-25', '2027-01-15', 34, 'ngay', None), dpc('CN2', 22, 7, 64, '2027-01-10', '2026-12-31', 49, 'ngay', None), dpc('CN3', 27, 7, 64, '2027-01-15', '2027-01-05', 44, 'ngay', None)])]}
            return {'cap': '2026-12-17 22:05', 'mon': mon, 'gy': gy, 'dp': dp, 'cn': [
                {'cn': 'CN1', 'tk': {'kiem': '2026-12-14 21:40', 'ai': 'Ngọc Anh', 'han': '2026-12-15', 'kyNay': True, 'dat': '15/12', 'tuan': ['dung', 'dung', 'tre', 'dung', 'dung', 'khong', 'dung', 'dung']},
                 'pk': {'kiem': '2026-11-30 22:10', 'ai': 'Ngọc Anh', 'han': '2026-12-31', 'kyNay': False, 'dat': '', 'tuan': ['dung', 'dung', 'dung', 'tre', 'dung', 'dung', 'dung', 'cho']}},
                {'cn': 'CN2', 'tk': {'kiem': '2026-12-07 22:30', 'ai': 'Hoa Trúc', 'han': HAN_TRE3, 'kyNay': False, 'dat': '', 'tuan': ['dung', 'tre', 'khong', 'dung', 'tre', 'dung', 'dung', 'khong']},
                 'pk': {'kiem': '2026-11-02 21:55', 'ai': 'Hoa Trúc', 'han': '2026-12-31', 'kyNay': False, 'dat': '', 'tuan': ['dung', 'dung', 'khong', 'dung', 'tre', 'dung', 'khong', 'cho']}},
                {'cn': 'CN3', 'tk': {'kiem': '2026-12-15 10:05', 'ai': 'Ngọc Anh', 'han': '2026-12-15', 'kyNay': True, 'dat': '', 'tuan': ['dung', 'dung', 'dung', 'dung', 'tre', 'dung', 'dung', 'dung']},
                 'pk': {'kiem': '2026-11-30 22:40', 'ai': 'Ngọc Anh', 'han': '2026-12-31', 'kyNay': False, 'dat': '', 'tuan': ['tre', 'dung', 'dung', 'dung', 'dung', 'dung', 'dung', 'cho']}}]}
        if lenh == 'khoGy':   # 18/12 góp ý của chủ cho quản lý về 1 món kho (bản thử)
            gy = khoGyMau(); ds = PHIEN_GIA['khoGyDs']
            ds.append({'id': str(len(ds) + 1), 'k': a[2]['k'], 'ai': 'Anh Hào', 'luc': '18/12 10:05', 'nd': a[2]['nd'], 'xem': False})
            return {'gy': khoGyMau()}
        if lenh in ('dp', 'dpDung', 'dpMdp'):   # 16/12 /booth › Dự phòng (du-phong.js) – dữ liệu mẫu
            DP = PHIEN_GIA.setdefault('dp', {'dung': {'CN1': None, 'CN3': None}, 'mdp': {'CN1': ['48213907', '90514372', '17349026', '66021485', '30958814', '72146603'], 'CN3': []}})
            if lenh == 'dpDung':
                cn = a[2]['cn']
                DP['dung'][cn] = {'tu': 1797411600, 'ai': 'Ngọc Anh', 'ly': a[2].get('ly', '')} if a[2].get('bat') else None
            if lenh == 'dpMdp':
                DP['mdp'][a[2]['cn']] = ['%08d' % (13572468 + i * 1111111) for i in range(20)]
            hd = []
            for cn, kiem in (('CN1', {'luc': 1797387900, 'ok': True, 'n': 3, 'nd': 'đúng 3 hoá đơn'}), ('CN3', {'luc': 1797387900, 'ok': False, 'doc': True, 'n': 3, 'nd': 'SAI: HD161226-0041: VAT 0 ≠ 8148 (8% đã gồm); chuyển khoản 0 ≠ 110000'})):
                d = DP['dung'][cn]
                hd.append({'cn': cn, 'bat': True, 'dung': bool(d), 'tu': d['tu'] if d else 0, 'ai': d['ai'] if d else '', 'ly': d['ly'] if d else '', 'cs': [[1797300000, 1797303600, 'Hoa Trúc', 'SePay mất kết nối']] if cn == 'CN3' else [], 'kiem': kiem, 'tay': {'n': 4, 't': 400000} if d else {'n': 0, 't': 0}})
            return {'hd': hd, 'mdp': [{'cn': cn, 'con': DP['mdp'][cn], 'dung': [{'ma': '55512340', 'luc': '2026-12-15 20:12', 'may': 'The Pop Art - Grunge', 'viec': 'Thu tại quầy 110.000'}] if cn == 'CN1' else [], 'tao': '2026-12-16 23:10:00' if DP['mdp'][cn] else '', 'boi': 'Ngọc Anh'} for cn in ('CN1', 'CN3')],
                    'sheet': 'https://docs.google.com/spreadsheets/d/demo', 'tai_lieu': 'https://claude.ai/artifact/Tuyk4iehiMCnmqqpYecH5c'}
        if lenh in ('dv', 'dvDoc', 'dvHan'):   # 16/12 /booth › Dịch vụ (rút gọn) + Việc nền
            nen = [['quet', 'Quét cọc đặt lịch + tự chuyển Vắng', 'phut', '', 1, 'do', 'CN1: Error: Lark 99991400 quota exceeded'], ['sepay', 'Đọc CK SePay + cảnh báo CK chưa qua', 'phut', '', 1, 'xanh', ''],
                   ['pos365', 'POS365 tự xuất hoá đơn', '5phut', '', 1, 'xanh', ''], ['anDanh', 'Che tên + SĐT khách cũ (luật dữ liệu)', 'ngay', '03:30', 0, 'xanh', ''],
                   ['ggKeo', 'Kéo review Google', 'ngay', '07:05', 0, 'vang', 'invalid_grant'], ['saoLuu', 'Sao lưu D1 + đặt lịch (GitHub, thứ Hai)', 'ngoai', '', 0, 'xanh', '']]
            return {'luc': 1797410700000, 'loi': {}, 'gh_top': [], 'token': {'cf': True, 'gh': True}, 'han': [{'id': 1, 'ten': 'SePay gói SHOP', 'ngay': '2027-02-10', 'ghi': '', 'con': 55}, {'id': 2, 'ten': 'Tên miền mirafilm.vn', 'ngay': '2027-11-25', 'ghi': 'Mắt Bão', 'con': 343}],
                    'chi_so': [{'k': 'gh_phut', 'nhom': 'GitHub', 'ten': 'Actions – phút chạy kho riêng tư', 'dv': 'phút', 'kieu': 'thang', 'mem': False, 'han': 2000, 'dung': 1852, 'pt': 92.6, 'du_bao': 3300, 'cham': '2026-12-20', 'lich': []},
                               {'k': 'gas_tg', 'nhom': 'Google', 'ten': 'Apps Script – phút chạy trigger/ngày', 'dv': 'phút', 'kieu': 'ngay', 'mem': False, 'han': 90, 'dung': 31, 'pt': 34.4, 'du_bao': None, 'cham': '', 'lich': []}],
                    'api_cu': {'khoa': False, 'ham': {'dkCaToi': 41, 'btQL': 2}},
                    'noi': [{'k': 'sepay', 'ten': 'SePay (đọc chuyển khoản)', 'tt': 'xanh', 'nd': 'Đọc được vừa xong'}],
                    'nen': [{'k': k, 'ten': t, 'kieu': ki, 'hen': h, 'tien': bool(ti), 'tt': tt, 'tot': 1797410400 - (420 if tt == 'do' else 60), 'phut': 7 if tt == 'do' else 1, 'loi_lien': 6 if tt == 'do' else 1 if tt == 'vang' else 0, 'loi': l, 'xong': '', 'kq': ''} for k, t, ki, h, ti, tt, l in nen]}
        if lenh == 'kq':   # 15/12 /booth › Khách thân thiết: báo cáo (dữ liệu mẫu)
            PHIEN_GIA['kq'] = a[2]
            cn = [a[2]['cn']] if a[2].get('cn') in ('CN1', 'CN2', 'CN3') else ['CN1', 'CN2', 'CN3']
            ccn = {'CN1': {'kh': 41, 'moi': 23, 'quay': 18, 'luot': 52}, 'CN2': {'kh': 22, 'moi': 15, 'quay': 7, 'luot': 26}, 'CN3': {'kh': 64, 'moi': 33, 'quay': 31, 'luot': 83}}
            ky = {k: sum(ccn[c][k] for c in cn) for k in ('kh', 'moi', 'quay', 'luot')}
            ky.update({'pb': ky['luot'] - (26 if 'CN2' in cn else 0), 'sb': 26 if 'CN2' in cn else 0, 'cn': {c: ccn[c] for c in cn},
                       'nguon': {'may': round(ky['luot'] * .62), 'album': ky['luot'] - round(ky['luot'] * .62) - (9 if 'CN2' in cn else 0), 'quay': 9 if 'CN2' in cn else 0}})
            moi = [6, 8, 11, 9, 14, 12, 15, 13, 17, 16, 19, 9]; quay = [0, 1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 8]
            f = len(cn) / 3
            tuan = [{'tu': '2026-%s' % t, 'moi': round(moi[i] * f), 'quay': round(quay[i] * f), 'kh': round(moi[i] * f) + round(quay[i] * f), 'luot': round((moi[i] + quay[i]) * f * 1.2)}
                    for i, t in enumerate(['09-28', '10-05', '10-12', '10-19', '10-26', '11-02', '11-09', '11-16', '11-23', '11-30', '12-07', '12-14'])]
            phat = [x for x in [{'cn': 'CN1', 'loai': 'pb', 'ma': 'in_them', 'moc': 3, 'mk': False, 'n': 9, 'giam': 360000}, {'cn': 'CN3', 'loai': 'pb', 'ma': 'in_them', 'moc': 3, 'mk': False, 'n': 14, 'giam': 560000},
                    {'cn': 'CN1', 'loai': 'pb', 'ma': 'giam', 'moc': 5, 'mk': False, 'n': 3, 'giam': 150000}, {'cn': 'CN3', 'loai': 'pb', 'ma': 'giam', 'moc': 5, 'mk': False, 'n': 6, 'giam': 300000},
                    {'cn': 'CN3', 'loai': 'pb', 'ma': 'luot_nho', 'moc': 10, 'mk': False, 'n': 1, 'giam': 80000},
                    {'cn': 'CN2', 'loai': 'sb', 'ma': 'in_them_sb', 'moc': 3, 'mk': False, 'n': 4, 'giam': 200000}, {'cn': 'CN2', 'loai': 'sb', 'ma': 'giam', 'moc': 5, 'mk': False, 'n': 1, 'giam': 100000}] if x['cn'] in cn]
            return {'tu': a[2]['tu'], 'den': a[2]['den'], 'cn': cn, 'tong': round(212 * f), 'ky': ky, 'tuan': tuan, 'bac': [round(118 * f), round(46 * f), round(31 * f), round(14 * f), round(3 * f)],
                    'qua': {'phat': phat, 'tao': round(44 * f), 'cho': [x for x in [{'loai': 'pb', 'ma': 'in_them', 'moc': 3, 'n': 7}, {'loai': 'pb', 'ma': 'giam', 'moc': 5, 'n': 3}, {'loai': 'sb', 'ma': 'in_them_sb', 'moc': 3, 'n': 2}] if len(cn) > 1 or (x['loai'] == 'sb') == (cn[0] == 'CN2')], 'het': 2 if len(cn) > 1 else 0}}
        if lenh == 'goiY':   # 19/12 Gợi ý nền & phụ kiện của khách
            PHIEN_GIA['goiY'] = a[2]; return {'dem': {}, 'cn': [], 'ky': a[2].get('ky', 90), 'ds': GN_QL}
        if lenh == 'goiYTT':
            for x in GN_QL:
                if x['id'] == a[2]['id']: x.update({'tt': a[2]['tt'], 'ghi': a[2].get('ghi', ''), 'tt_boi': 'Ngọc Anh', 'tt_luc': '2026-12-19 10:00:00'})
            PHIEN_GIA['goiYTT'] = a[2]; return {'id': a[2]['id'], 'tt': a[2]['tt']}
        if lenh == 'story':
            PHIEN_GIA['story'] = a[2]
            def gonSt(x):   # 28/12: như máy chủ thật – khách đã gửi ảnh chỉnh thì không trả tên ảnh gốc, bỏ ảnh nhỏ t-
                ten = [f['t'] for f in x['tep']]; lon = [t for t in ten if not t.startswith('t-')]
                return dict(x, tep=lon, kf=[f['t'] for f in x['kf']], nho=1 if all('t-' + t in ten for t in lon if t.startswith('anh')) else 0)
            return {'dem': {}, 'ds': [gonSt(x) for x in ST_QL if not a[2].get('cn') or x['cn'] == a[2]['cn']], 'cfg': {'de_danh_toi_da': 15, 'de_danh_ngay': 90, 'tu_bo_qua_ngay': 0}, 'tl': {'cn': [{'cn': 'CN1', 'n': 40, 'dy': 18, 'kh': 6}, {'cn': 'CN3', 'n': 25, 'dy': 7, 'kh': 3}],
                    'nv': [{'ten': 'Vy', 'n': 22, 'dy': 13, 'kh': 2}, {'ten': 'Kim Thoa', 'n': 18, 'dy': 4, 'kh': 3}]}}
        if lenh == 'storyKenh':   # 19/12 đăng từng nền tảng
            for x in ST_QL:
                if x['album'] == a[2]['album']:
                    d = x.setdefault('dang', {})
                    if a[2]['bat']: d[a[2]['kenh']] = {'b': 'Ngọc Anh', 'l': '2026-12-10 18:40:00'}
                    else: d.pop(a[2]['kenh'], None)
                    x['tt'] = 'da_dang' if d else ('cho' if x['tt'] == 'da_dang' else x['tt'])
            PHIEN_GIA.setdefault('storyKenh', []).append(a[2]); return {'album': a[2]['album']}
        if lenh == 'storyDeDanh':
            for x in ST_QL:
                if x['album'] == a[2]['album']: x.update({'de_danh': 'Ngọc Anh' if a[2]['bat'] else '', 'het': '2027-03-10' if a[2]['bat'] else '2027-01-09'})
            PHIEN_GIA['storyDeDanh'] = a[2]; return {'album': a[2]['album'], 'de_danh': 'Ngọc Anh' if a[2]['bat'] else '', 'het': '2027-03-10' if a[2]['bat'] else '2027-01-09'}
        if lenh == 'storyTT':
            for x in ST_QL:
                if x['album'] == a[2]['album']: x.update({'tt': a[2]['tt'], 'kenh': a[2].get('kenh', []), 'tt_boi': 'Hoa Trúc', 'tt_luc': '2026-12-10 18:40:00'})
            PHIEN_GIA['storyTT'] = a[2]; return {'album': a[2]['album'], 'tt': a[2]['tt']}
        if lenh == 'chiKet':   # 10/12: Chi từ két (quản lý app NV + admin /booth)
            return {'hom': '2026-12-04', 'cn': {c: {'hienTai': {'ngay': '2026-12-04', 'ca': 'Ca 3'}, 'khoan': ['Rác', 'Sửa chữa & Bảo trì', 'Khác']} for c in ('CN1', 'CN3')},
                    'gui': ['CN1|2026-12-04|Ca 3', 'CN1|2026-12-04|Ca 2'], 'ds': [{'id': 5, 'cn': 'CN1', 'ngay': '2026-12-05', 'ca': 'Trước Ca 1', 'so': 300000, 'khoan': 'Khác', 'nd': 'Mua bóng đèn', 'nguoi': 'Ngọc Anh', 'anh': '', 'luc': '12-04 22:40'},
                                                                      {'id': 4, 'cn': 'CN3', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'so': 70000, 'khoan': 'Rác', 'nd': '', 'nguoi': 'Vân Uyên', 'anh': '/hd/x.jpg', 'luc': '12-04 15:00'}]}
        if lenh in ('chiKetThem', 'chiKetXoa'):
            PHIEN_GIA.setdefault('chiKet', []).append([lenh, a[2]]); return {'ok': True, 'id': 9}
        if lenh == 'hoaDon':
            return [{'id': 2, 'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'so': 70000, 'khoan': 'Rác', 'nd': '', 'nguoi': 'Vân Uyên', 'anh': '/hd/hoa-don/2026-12/CN1/' + 'a' * 48 + '.jpg', 'luc': ''},
                    {'id': 1, 'cn': 'CN3', 'ngay': '2026-12-01', 'ca': 'Ca 1', 'so': 434000, 'khoan': 'Mua hàng Shopee', 'nd': 'Bọc ảnh', 'nguoi': 'Hoa Trúc', 'anh': '', 'luc': ''}]
        if lenh == 'vaoCaTQ':   # 17/12 Vào ca gọn + Lịch tuần – sinh bằng tongHopVaoCa của máy chủ (bây giờ = T5 17/12 19:05)
            M = json.load(open(os.path.join(GOC, 'tools', 'kiem-thu', 'vao-ca-mau.json'), encoding='utf-8'))
            don = {'ds': [{'ngay': '2026-12-16', 'ten': 'Thu <b>Tâm</b>', 'loai': '3ca', 'cas': [{'ca': 'Ca 1', 'cn': 'CN1'}, {'ca': 'Ca 2', 'cn': 'CN1'}, {'ca': 'Ca 3', 'cn': 'CN3'}], 'ranh': [{'ten': 'Vân Uyên', 'ca': 'Ca 3', 'cn': 'CN3'}]},
                          {'ngay': '2026-12-18', 'ten': 'Kim Thoa', 'loai': 'cach', 'cas': [{'ca': 'Ca 1', 'cn': 'CN1'}, {'ca': 'Ca 3', 'cn': 'CN1'}], 'ranh': []}],
                   'ql': [{'ten': 'Quản lý A', 'cn': ['CN1', 'CN3'], 'n': 2}, {'ten': 'Quản lý B', 'cn': ['CN2'], 'n': 0}], 'ql4': [{'ten': 'Quản lý A', 'n': 7}, {'ten': 'Quản lý B', 'n': 3}]}   # 30/12 xếp ca dồn (may-chu src/ca-don.js)
            return dict(M.get((a[2] or {}).get('tuan') or '2026-12-14', M['2026-12-14']), **({} if (a[2] or {}).get('tuan') else {'don': don}))
        if lenh == 'chamCong':
            return [{'id': 2, 'email': 'nv@x', 'ten': 'Vân Uyên', 'cn': 'CN3', 'ngay': '2026-12-04', 'vao': '2026-12-04 09:58:00', 'ra': '', 'ghi': ''},
                    {'id': 1, 'email': 'nv@x', 'ten': 'Vân Uyên', 'cn': 'CN3', 'ngay': '2026-12-03', 'vao': '2026-12-03 10:00:00', 'ra': '2026-12-03 15:00:00', 'ghi': ''}]
        if a[0] not in ('tok-admin', 'tok-ql'):
            raise ValueError('Phiên đăng nhập đã hết – đăng nhập lại')
        if a[0] == 'tok-ql' and lenh not in ('vao', 'tongQuan', 'phien', 'sbBC', 'ma', 'maTQ', 'maSuaLy', 'taoMa', 'xoaMa', 'doiSoat', 'maySong', 'caChot', 'soiDS', 'vaoCaTQ'):
            raise ValueError('Tài khoản không có quyền này')
        if lenh == 'vao' and a[0] == 'tok-ql':
            return {'email': 'na@gmail.com', 'vai': 'ql', 'nv': True, 'ten': 'Ngọc Anh', 'pv': ['CN1', 'CN3']}
        if lenh in ('tbQL', 'tbHen', 'tbHenHuy'):   # 23/12 /booth › Nhân viên › Thông báo NV: hẹn giờ đăng – giống cloudflare/src/thong-bao.js
            TH = PHIEN_GIA.setdefault('tbHen', [{'id': 1, 'gio': '2027-01-04 09:00', 'tieu': 'Đổi giờ ca 1', 'nd': 'Từ thứ Hai ca 1 bắt đầu 9h30.', 'cn': 'CN3', 'day': 1, 'boi': 'Anh Hào', 'nguon': 'claude', 'tt': 'cho', 'lyDo': '', 'cuaToi': True},
                                                {'id': 2, 'gio': '2026-12-20 20:30', 'tieu': 'Bài lỡ', 'nd': 'Nội dung bài lỡ.', 'cn': '', 'day': 1, 'boi': 'Anh Hào', 'nguon': '', 'tt': 'lo', 'lyDo': 'Máy chủ lỡ giờ hẹn', 'cuaToi': True}])
            x = a[2]
            if lenh == 'tbHen':
                PHIEN_GIA['tbHenGui'] = x; gio = x['gio'].replace('T', ' ')
                if x.get('id'): [h.update(gio=gio, tieu=x['tieu'], nd=x['nd'], cn=x['cn'], day=int(x['day'])) for h in TH if h['id'] == x['id']]
                else: TH.append({'id': 9, 'gio': gio, 'tieu': x['tieu'], 'nd': x['nd'], 'cn': x['cn'], 'day': int(x['day']), 'boi': 'Anh Hào', 'nguon': '', 'tt': 'cho', 'lyDo': '', 'cuaToi': True})
                return {'ok': True, 'id': x.get('id') or 9, 'gio': gio}
            if lenh == 'tbHenHuy': TH[:] = [h for h in TH if h['id'] != x['id']]; return {'ok': True}
            return {'ds': [{'id': 5, 'luc': '2026-12-20 10:00:00', 'tieu': 'Khách thân thiết', 'nd': 'Nội dung đã đăng.', 'cn': '', 'boi': 'Anh Hào', 'an': 0, 'cuaToi': True, 'daDoc': [{'ten': 'Vy', 'luc': '2026-12-20 10:05:00'}], 'chuaDoc': ['An']}], 'hen': sorted(TH, key=lambda h: h['gio']), 'pv': ['CN1', 'CN2', 'CN3']}
        if lenh == 'vao':
            return {'email': 'admin@mirafilm.vn', 'vai': 'admin', 'ten': 'Thử'}
        if lenh == 'maySong':
            return [{'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'phut': 1, 'man': 'cho', 'giay': 22, 'toiThieu': 20, 'loi': '', 'cauHinh': 'droplet_bat=false – ảnh in KHÔNG có màu filter dù máy có 4 droplet'},
                    {'may': 'DESKTOP-MI6I3FM', 'phong': 'The Elevator', 'cn': 'CN1', 'phut': 480, 'man': '', 'giay': 300, 'toiThieu': 20, 'loi': ''}]
        if lenh == 'tongQuan':
            dt = [{'ngay': '2026-11-%02d' % d, 'cn': cn, 'tong': g, 'sb': 0, 'booth': g, 'pk': 0} for d in range(1, 31) for cn, g in (('CN1', 2000000), ('CN2', 3000000), ('CN3', 5000000))]
            return {'hom': '2026-12-02', 'cap': '2026-12-02 10:00:00', 'dt': dt + [{'ngay': '2026-12-01', 'cn': 'CN3', 'tong': 4500000, 'sb': 0, 'booth': 4400000, 'pk': 100000, 'c1': 500000, 'c2': 1200000, 'c3': 2800000}, {'ngay': '2026-12-01', 'cn': 'CN1', 'tong': 1000000, 'sb': 0, 'booth': 1000000, 'pk': 0, 'c1': 0, 'c2': 300000, 'c3': 700000}],
                    'may': [{'ngay': '2026-12-01', 'cn': 'CN3', 'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'so': 12, 'tm': 900000, 'ck': 360000}]}
        if lenh in ('pxDS', 'pxSoan', 'pxDuyet', 'pxBo'):   # 23/12 phương án agent soạn cho Việc gấp + Gợi ý tuần
            P = PHIEN_GIA.setdefault('px', {}); PHIEN_GIA.setdefault('pxGoi', []).append((lenh, a[2]))
            if lenh == 'pxSoan':
                for x in a[2]['ds']:
                    in_ = x['id'].startswith('in|')
                    P[x['id']] = {'id': len(P) + 1, 'ref': x['id'], 'tt': 'cho', 'luc': 1, 'duyet': 0, 'loi': '', 'vi_sao': 'Ruy băng DNP đã hết nên máy dừng in, khách The Cabin chưa lấy được ảnh.' if in_ else 'Số liệu cho thấy cần thử một thay đổi nhỏ trong tuần này rồi so lại.' if a[2]['nguon'] == 'gy' else 'Chưa rõ nguyên nhân, cần kiểm nhật ký máy chủ trước.',
                        'buoc': ([{'loai': 'nhac_ca', 'cn': 'CN3', 'tieu': 'Thay ruy băng máy in The Cabin', 'nd': 'Máy in The Cabin hết ruy băng rồi, tụi em thay cuộn mới giúp anh, in thử 1 tờ xem ổn chưa rồi nhắn lại Ngọc Anh nhé.'},
                                  {'loai': 'nhac_ql', 'cn': 'CN3', 'tieu': 'Kiểm khách chưa nhận ảnh', 'nd': 'Từ lúc máy in The Cabin lỗi có khách nào chưa nhận được ảnh không, em coi lại các lượt đó rồi in bù cho khách giúp anh nha.'}] if in_ else
                                 [{'loai': 'giao_viec', 'tieu': 'Kiểm nguyên nhân và báo lại cách sửa', 'nd': 'Đọc nhật ký lỗi, nêu nguyên nhân và cách sửa.', 'phong': 'it', 'han_ngay': 1}]) + [{'loai': 'anh_lam', 'tieu': 'Đặt thêm ruy băng nếu kho còn dưới 2 cuộn' if in_ else 'Mở tab liên quan xem số mới nhất', 'nd': 'Xem tồn kho CN3 trước khi đặt.' if in_ else '', 'tab': 'kho' if in_ else 'dv'}]}
            if lenh in ('pxDuyet', 'pxBo'):
                p = [x for x in P.values() if x['id'] == a[2]['id']][0]; p['tt'] = 'bo' if lenh == 'pxBo' else 'duyet'
                for i, b in enumerate(p['buoc']):
                    if lenh == 'pxDuyet': b['kq'] = 'bo' if not a[2]['buoc'][i]['bat'] else 'anh' if b['loai'] == 'anh_lam' else 'xong'; b['ghi'] = 'Đã gửi tới 2 máy' if b['loai'].startswith('nhac') else ''
                return p
            ids = a[2].get('ids') or [x['id'] for x in a[2]['ds']]
            return {'ds': {i: P[i] for i in ids if i in P}, 'het': ''}
        if lenh.startswith('hd'):   # 23/12 Góp ý ẩn danh: trợ lý soạn sẵn, anh duyệt, hẹn giờ
            G = PHIEN_GIA.setdefault('hdGY', [
                {'id': 3, 'ngay': '2026-12-22', 'chu_de': 'ca', 'nd': 'Làm trên 1 năm thì có được tăng lương không anh?', 'tt': 'moi', 'tieu_de': '', 'tra_loi': '', 'cong': False, 'ai': True, 'hen': 0,
                 'nhap': {'tieu_de': 'Lương khi làm lâu ở tiệm', 'tra_loi': 'Có nha tụi em. Từ 01/01/2027 bạn nào làm đủ 1 năm được cộng thêm 1.000đ/giờ.', 'ly_do': 'Theo thông báo lương thâm niên đã đăng.', 'can_quyet': '', 'nen_dang': True}},
                {'id': 2, 'ngay': '2026-12-21', 'chu_de': 'ql', 'nd': 'Có bạn hay nói nặng lời với người mới.', 'tt': 'doc', 'tieu_de': '', 'tra_loi': '', 'cong': False, 'ai': True, 'hen': 0,
                 'nhap': {'tieu_de': 'Cách nói chuyện trong ca', 'tra_loi': 'Anh đọc rồi nha, anh sẽ xem lại chuyện này.', 'ly_do': 'Góp ý nói về một người cụ thể, nên hỏi quản lý trước.', 'can_quyet': 'Anh có muốn hỏi riêng quản lý không?', 'nen_dang': False}},
                {'id': 1, 'ngay': '2026-12-20', 'chu_de': 'do_dung', 'nd': 'Kéo ở quầy cùn quá.', 'tt': 'doc', 'tieu_de': '', 'tra_loi': '', 'cong': False, 'ai': False, 'hen': 0, 'nhap': None}])
            x = a[2] if len(a) > 2 and a[2] else {}; PHIEN_GIA.setdefault('hdGoi', []).append((lenh, x)); g = next((y for y in G if y['id'] == x.get('id')), None)
            if lenh == 'hdGYTL': g.update(tt='hen' if x.get('hen') else 'tl', hen=x.get('hen') or 0, tieu_de=x['tieu_de'], tra_loi=x['tra_loi'], cong=x['cong'])
            if lenh == 'hdGYHuy': g.update(tt='doc', hen=0)
            if lenh == 'hdGYSoan': g['nhap'] = dict(g['nhap'], tra_loi='Bản soạn lại nha tụi em.')
            return {'chi_xem': False, 'cho': [], 'cho_ql': [], 'faq': [], 'gan': [], 'tuan': {}, 'hay': [], 'nut': {}, 'bo_sung': [], 'chu_de_gy': {'ca': 'Ca làm', 'ql': 'Quản lý', 'quy_trinh': 'Quy trình, app', 'do_dung': 'Đồ dùng, máy', 'khac': 'Khác'}, 'gop_y': G}
        if lenh == 'gyDaAn':   # 17/12 Gợi ý tuần: tick lưu máy chủ
            return []
        if lenh == 'caChot' and (a[2] or {}).get('den') == '2026-12-04':   # 24/12 mở kèm: khung giờ thật của ca
            return [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 3', 'tu': '2026-12-04 17:30:00', 'den': '2026-12-05 00:30:00', 'tm': 1, 'ck': 0}]
        if lenh == 'caChot':   # 17/12: ca đã chốt → Tổng quan dùng số chốt ca (CN1 Ca 3 hôm qua: 500k tiền mặt, máy không có phiên)
            import datetime as _d
            hq = (_d.datetime.now() - _d.timedelta(days=1)).strftime('%Y-%m-%d'); mai = _d.datetime.now().strftime('%Y-%m-%d')
            if PHIEN_GIA.get('caHong'): raise ValueError('Máy chủ thử lỗi')
            them = [c for c in PHIEN_GIA.get('caThem', []) if (_d.date.fromisoformat(a[2]['tu']) - _d.timedelta(days=1)).isoformat() <= c['ngay'] <= a[2]['den']]   # máy chủ thật cũng trả thêm ca của ngày trước 'tu'
            return them + [{'cn': 'CN1', 'ngay': hq, 'ca': 'Ca 3', 'tu': hq + ' 17:30:00', 'den': mai + ' 04:00:00', 'tm': 500000, 'ck': 0}]
        if lenh == 'doiSoat':
            return {'nguong': 10000, 'doiSoatCn': ['CN1'], 'ds': [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 3', 'ten': 'Kim Thoa', 'mayTM': 1450000, 'mayLuot': 15, 'ck': 220000, 'inThemTM': 40000, 'inThemCK': 0, 'pk': 50000, 'dtTM': 1410000, 'dtChot': 1720000, 'lech': -40000, 'giaiTrinh': 'Khách đổi tiền, két thiếu 40k', 'doiSoat': True, 'luc': '', 'sua': ''},
                                                                   {'cn': 'CN3', 'ngay': '2026-12-04', 'ca': 'Ca 3', 'ten': 'Ngọc Giàu', 'mayTM': 600000, 'mayLuot': 6, 'ck': 0, 'inThemTM': 0, 'inThemCK': 0, 'pk': 0, 'dtTM': 2100000, 'dtChot': 2100000, 'lech': 1500000, 'giaiTrinh': '', 'doiSoat': False, 'luc': '', 'sua': ''}]}
        if lenh == 'pinTest':   # 09/12: admin tự đặt PIN in thử
            if a[2].get('pin') and not (len(a[2]['pin']) == 4 and a[2]['pin'].isdigit()): raise ValueError('PIN in thử là 4 chữ số')
            PHIEN_GIA['pinTest'] = bool(a[2].get('pin')); return {'ok': True, 'co': PHIEN_GIA['pinTest']}
        if lenh.startswith('haiLop'):   # 25/12 /booth › Tài khoản › Đăng nhập 2 lớp
            x, ma10 = a[2], ['ABCDE-FGH%s%s' % (c, d) for c in 'JK' for d in 'LMNPQ']
            if lenh in ('haiLopTao', 'haiLopMa', 'haiLopTat') and x.get('mk') != 'Matkhau123': raise ValueError('Mật khẩu chưa đúng')
            if lenh != 'haiLopTao' and lenh != 'haiLop' and x.get('ma') != '123456': raise ValueError('Mã chưa đúng – xem lại 6 số trong app xác thực')
            if lenh == 'haiLopTao': return {'khoa': 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 'link': 'otpauth://totp/Mirafilm:thu?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Mirafilm'}
            if lenh == 'haiLopBat': PHIEN_GIA['hl_bat'] = True; PHIEN_GIA['hl_dp'] = list(ma10); return {'email': 'admin@example.test', 'vai': 'admin', 'ten': 'Hào', 'ma_du_phong': ma10}
            if lenh == 'haiLopMa': return {'ma_du_phong': ma10}
            if lenh == 'haiLopTat': PHIEN_GIA['hl_bat'] = False; return {'bat': False}
            return {'bat': bool(PHIEN_GIA.get('hl_bat')), 'con': 10, 'tam_tat': False}
        if lenh == 'taiKhoan':
            return {'pinTest': PHIEN_GIA.get('pinTest', False), 'ds': [{'email': 'admin@mirafilm.vn', 'vai': 'admin', 'ten': 'Hào', 'coMK': True, 'doi': '', 'cuoi': '2026-12-02 10:00:00', 'khoa': 0},
                           {'email': 'hoatruc@mirafilm.vn', 'vai': 'ql', 'ten': 'Hoa Trúc', 'coMK': False, 'doi': '', 'cuoi': '', 'khoa': 0}], 'nk': [{'luc': '2026-12-02 10:00:00', 'email': 'admin@mirafilm.vn', 'viec': 'Tạo 3 mã 50.000đ'}]}
        if lenh == 'demTT':   # 23/12 đếm thao tác ẩn danh theo tuần (may-chu src/dem.js)
            return {'tuan': ['2026-12-21', '2026-12-14'], 'it_nhat': 5, 'ca': {'2026-12-21': {'mo': 42, 'tim': 30, 'ghep': 40, 'xem': 38, 'gui': 37, 'lai': 9, 'doikhung': 21, 'xoay': 6, 'canh': 18, 'td': 3, 'tailen': 4, 'guiloi': 1, 'ban': 11, 'xemlai': 15, 't1_0': 8, 't1_1': 17, 't1_2': 9, 't1_3': 5, 't1_4': 1, 't2_0': 4, 't2_1': 20, 't2_2': 8, 't2_3': 5}},
                    'nv': {'2026-12-21': {'mo': 310, 'tab_tabChot': 96, 'tab_tabHoiDap': 22, 'tab_tabUuDai': 61, 'tab_tabThem': 48, 'tab_tabLich': 40, 'tab_tabSoTay': -1, 'ok_vaoCa': 71, 'loi_vaoCa': 9, 'ok_ccGui': 60, 'loi_ccGui': 12, 'ok_layMa': 33, 'loi_layMa': -1, 'tcc_1': 14, 'tcc_2': 21, 'tcc_3': 17, 'tcc_4': 8}}}
        if lenh in ('tkXem', 'tkKeo'):   # 23/12 Google Tìm kiếm
            PHIEN_GIA[lenh] = True; return tk_mau() if PHIEN_GIA.get('tkNoi') else {'khoa': True, 'noi': False, 'keo': None, 'ngay': [], 'bang': {}}
        if lenh == 'hanhVi':   # 12/12: tab Hành vi – số gom sẵn từ lượt giả lập (tools/kiem-thu/hanh-vi-mau.json, sinh bằng gomHanhVi của máy chủ)
            PHIEN_GIA['hv_hoi'] = a[2]
            return json.load(open(os.path.join(GOC, 'tools', 'kiem-thu', 'hanh-vi-mau.json'), encoding='utf-8'))
        if lenh == 'soiDS':   # 18/12 tab Đánh giá NV (Soi camera + Khách bí mật + Review Google)
            import datetime as _d
            n0 = _d.datetime.now().strftime('%Y-%m-%d')
            return {'cau': ['Có mặt ở quầy', 'Két không bỏ trống', 'Quầy gọn', 'Không dùng điện thoại riêng', 'Đúng thứ tự check-in', 'Chào khách', 'Hướng dẫn tạo dáng', 'Tiễn khách'], 'td': [5, 6, 7], 'hom': n0,
                    'ds': [{'id': 2, 'cn': 'CN3', 'ngay': n0, 'ca': 'Ca 3', 'tu': '19:40', 'den': '19:50', 'tt': '', 'het': n0, 'giao': 'Ngọc Anh', 'dt': 720000, 'kieu': 'phien', 'nguoi': '', 'luc': '', 'tl': None, 'ghi': '', 'nv': []},
                           {'id': 1, 'cn': 'CN1', 'ngay': '2026-12-10', 'ca': 'Ca 2', 'tu': '15:00', 'den': '15:10', 'tt': 'xong', 'het': '2026-12-11', 'giao': 'Ngọc Anh', 'dt': 600000, 'kieu': 'phien', 'nguoi': 'Ngọc Anh', 'luc': '', 'tl': [1, 1, 1, 1, 1, 1, 1, None], 'ghi': 'Chào khách ngay', 'nv': ['Vy']}]}
        if lenh == 'kbmDS':
            return [{'ma': 'ab12cd34', 'tao': '2026-12-10', 'cn': 'CN1', 'ngay': '2026-12-11', 'tu': '14:00', 'den': '18:00', 'ghi_chu': '', 'het': True, 'album': 'x', 'phong': 'The Velvet Noir', 'luc_chup': '2026-12-11 15:12:00', 'lech': False,
                     'nv': ['Kim Thoa'], 'tl': [1, 1, 0, 1, 1, 1, 1, 0], 'trai_nghiem': 'Chờ 10 phút không ai giải thích', 'nhan_vien': 'Bạn nữ đeo kính', 'gui': '2026-12-11', 'tt': 'cho', 'duyet': ''}]
        if lenh == 'rvDS':
            import datetime as _d
            n0 = _d.datetime.now().strftime('%Y-%m-%d')
            return {'nv': {'CN1': [], 'CN3': [{'email': 'v@x', 'ten': 'Vy'}]}, 'ds': [{'id': 2, 'cn': 'CN3', 'ngay': n0, 'sao': 5, 'nd': 'Bạn Vy dễ thương', 'tai_khoan': 'A', 'so_review': 4, 'link': '', 'nv': ['Vy'], 'khop': True, 'co': '', 'tinh': True, 'sua': '', 'nguoi': 'Google', 'nguon': 'gg'},
                                                                      {'id': 1, 'cn': 'CN1', 'ngay': n0, 'sao': 4, 'nd': 'Phòng đẹp', 'tai_khoan': 'B', 'so_review': 1, 'link': '', 'nv': [], 'khop': False, 'co': 'Không nêu tên nhân viên', 'tinh': False, 'sua': '', 'nguoi': 'Google', 'nguon': 'gg'}]}
        if lenh == 'ggTT':
            return {'khoa': True, 'ket_noi': True, 'keo': None}
        if lenh == 'diemTuan':
            ct = {'n': {'den': 20, 'lich': 22, 'dung': 18, 'xoay': 1, 'ket': 9, 'kbm': 0, 'album': 6, 'cam': 2, 'gg': 0}, 'tc': {'dung_gio': 80, 'giu_ca': 90, 'ket': 75, 'tick': 70, 'xoay': None}, 'pv': {'kbm': None, 'album': 72, 'cam': 66, 'gg': None}}
            return {'nguong': {'tc': 70, 'pv': 75, 'soCa': 8, 'tuanVao': 4}, 'trong': {'tc': {'dung_gio': 25, 'giu_ca': 25, 'ket': 20, 'tick': 15, 'xoay': 15}, 'pv': {'kbm': 40, 'album': 30, 'cam': 20, 'gg': 10}},
                    'ds': [{'ten': t, 'cn': 'CN1', 'so_ca': 20, 'tc': 80, 'pv': 70, 'nhom': 'Bình thường', 'ct': ct} for t in ('Ngọc Anh', 'Vy', 'Kim Thoa', 'Minh Thư')], 'ls': []}
        if lenh == 'gopYDS':   # 12/12: góp ý kèm ảnh – album zzzzzzzzzzz1 là phiên hôm nay 11:05 ở mock 'phien'
            import datetime as _d
            n0 = _d.datetime.now().strftime('%Y-%m-%d')
            return {'tu': n0, 'den': n0, 'albumMo': 4, 'ds': [{'album': 'zzzzzzzzzzz1', 'luc': n0 + ' 12:00:00', 'cn': 'CN3', 'phong': 'The Spotlight', 'luc_chup': n0 + ' 11:05:00', 'muc': 1, 'ly': ['may', 'khac'], 'ghi': 'Ảnh bị mờ', 'nv': ['Vy']},
                                                              {'album': 'cuqua1234567', 'luc': '2026-10-01 12:00:00', 'cn': 'CN3', 'phong': 'The Spotlight', 'luc_chup': '2026-10-01 11:00:00', 'muc': 3, 'ly': [], 'ghi': '', 'nv': []}]}
        if lenh == 'phien':
            import datetime as _d
            tu, den = (a[2] or {}).get('tu') or '', (a[2] or {}).get('den') or ''; lui = (_d.date.today() - _d.date.fromisoformat(den[:10])).days if den else 0
            if lui >= 7 and lui % 7 in (0, 1) and (_d.date.fromisoformat(den[:10]) - _d.date.fromisoformat(tu[:10])).days == 1:   # 30/12 số so sánh: hỏi riêng từng ngày cùng thứ
                return [{'luc': den[:10] + ' 00:05:00', 'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'kho': 'nho', 'sl': 2, 'to': 1, 'khung': '2x6', 'kieu': '', 'tam': 100000, 'giam': 0, 'ma': '', 'tm': 100000, 'ck': 0, 'tt': 'TM', 'ghi': '', 'id': 'C|' + den, 'al': '', 'af': [], 'mo': 0}]
            nay = _d.datetime.now(); hq = nay - _d.timedelta(days=1); f = lambda t, h: t.replace(hour=h, minute=5).strftime('%Y-%m-%d %H:%M:%S')   # 09/12: phiên hôm qua lúc 07:05 – ngoài khung biểu đồ 8h–23h nên bài 'Theo giờ trống' không phụ thuộc ngày go live
            moi = [{'luc': f(nay, 11), 'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'kho': 'nho', 'sl': 2, 'to': 1, 'khung': '2x6', 'kieu': 'Canon R100', 'tam': 80000, 'giam': 0, 'ma': '', 'tm': 80000, 'ck': 0, 'tt': 'TM', 'ghi': '', 'id': 'A|1', 'al': 'zzzzzzzzzzz1', 'af': ['nho.jpg'], 'mo': 0},
                   {'luc': f(nay, 11), 'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'cn': 'CN1', 'kho': 'lon', 'sl': 2, 'to': 2, 'khung': '4x6', 'kieu': 'Canon R100', 'tam': 130000, 'giam': 20000, 'ma': '1', 'tm': 0, 'ck': 110000, 'tt': 'CK', 'ghi': '', 'id': 'B|1', 'al': 'zzzzzzzzzzz2', 'af': ['nho.jpg'], 'mo': 0},
                   {'luc': f(nay, 11), 'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'cn': 'CN1', 'kho': 'lon', 'sl': 1, 'to': 1, 'khung': '', 'kieu': '', 'tam': 40000, 'giam': 0, 'ma': '', 'tm': 40000, 'ck': 0, 'tt': 'In thêm · TM tại quầy', 'ghi': '', 'id': 'B|1-them', 'al': '', 'af': [], 'mo': 0},
                   {'luc': f(hq, 7), 'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'kho': 'nho', 'sl': 2, 'to': 1, 'khung': '2x6', 'kieu': 'Canon R100', 'tam': 80000, 'giam': 0, 'ma': '', 'tm': 80000, 'ck': 0, 'tt': 'TM', 'ghi': '', 'id': 'A|0', 'al': '', 'af': [], 'mo': 0}]
            return moi + [{'luc': '2026-12-02 14:01:00', 'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'kho': 'lon', 'sl': 2, 'to': 2, 'khung': 'Basic 4', 'kieu': 'Canon R100',
                     'tam': 120000, 'giam': 50000, 'ma': '482913', 'tm': 70000, 'ck': 0, 'tt': 'TM', 'ghi': '', 'id': 'DESKTOP-2DMKH39|20261202-140100', 'al': 'abcdefgh2345', 'af': ['anh1.jpg', 'ghep.jpg', 'hau-truong.mp4', 'nho.jpg'], 'mo': 2},
                    {'luc': '2026-12-02 15:30:00', 'may': 'DESKTOP-OOIA55O', 'phong': 'The Marquee', 'cn': 'CN3', 'kho': 'nho', 'sl': 4, 'to': 2, 'khung': '2x6 Bedazzled', 'kieu': 'Fujifilm',
                     'tam': 130000, 'giam': 0, 'ma': '', 'tm': 0, 'ck': 130000, 'tt': 'CK', 'ghi': '', 'id': 'DESKTOP-OOIA55O|20261202-153000', 'al': '', 'af': [], 'mo': 0}]
        if lenh == 'sbBC':   # 23/12 báo cáo Self-booth: 2 khách ngày trước chưa xong + 5 khách hôm nay (số mẫu)
            import datetime as _d
            n = _d.datetime.now().replace(hour=20, minute=40, second=0); f = lambda ng, hm: (n - _d.timedelta(days=ng)).strftime('%Y-%m-%d ') + hm + ':00'
            r = lambda ng, hm, ph, kh, goi, sau, sl='': {'id': kh + hm, 'luc': f(ng, hm), 'phong': ph, 'khach': kh, 'goi': goi, 'thu': 250000 if goi == 10 else 150000, 'soAnh': 0 if not sau else 40, 'sau': sau, 'sauLuc': f(ng, sl) if sl else ''}
            P, D = 'The Prologue', 'The Drama'
            return {'bay': n.strftime('%Y-%m-%d %H:%M:%S'), 'giu': 7, 'giuChon': 30, 'phong': [{'ten': P, 'tt': 'chup', 'khach': 'Khách F', 'con': '3:20'}, {'ten': D, 'tt': 'ranh'}],
                    'ds': [r(0, '20:33', P, 'Khách F', 5, ''), r(0, '20:12', D, 'Khách E', 5, 'Chờ chọn ảnh', '20:20'), r(0, '19:05', P, 'Khách D', 10, 'Khách đã chọn ảnh', '19:32'), r(0, '18:20', D, 'Khách C', 5, 'Chờ lấy ảnh', '20:15'),
                           r(0, '15:10', P, 'Khách B', 5, 'Hoàn thành', '15:50'), r(0, '13:55', D, 'Khách A', 5, 'Hoàn thành', '14:30'),
                           r(4, '22:16', D, 'Khách Y', 5, 'Chờ chọn ảnh', '22:25') | {'sdt': '0901234567'}, r(5, '16:44', P, 'Khách X', 10, 'Chờ chọn ảnh', '16:58')] +
                          [r(k, h, P if k % 2 else D, 'Khách %d%s' % (k, h[:2]), 5 if h < '20' else 10, 'Hoàn thành', '22:00') for k in range(1, 7) for h in ('14:00', '17:30', '20:30')]}
        if lenh == 'maSuaLy': return sua_ly(a[2])
        if lenh == 'maTQ':   # 13/12 tab Mã ưu đãi › Theo dõi
            return {'bay': '2026-12-04 18:00:00', 'kho': [{'gia': 50000, 'con': 7, 'cap': 1, 'dung28': 31, 'sapHet': 0, 'nguong': 15}], 'lyDo': UD_LY,
                    'ds': PHIEN_GIA.setdefault('maTQ', [{'ma': '482913', 'gia': 50000, 'cap': DAU_THANG + ' 13:50:00', 'boi': 'Vân Uyên', 'cn': 'CN1', 'ly': 'Máy lỗi, bù lượt', 'lyId': 1, 'tt': 'Đã dùng', 'dung': DAU_THANG + ' 14:01:00', 'mayCn': 'CN3', 'giam': 50000},
                           {'ma': '296804', 'gia': 50000, 'cap': '', 'boi': '', 'cn': '', 'ly': '', 'lyId': 0, 'tt': 'Đã dùng', 'dung': DAU_THANG + ' 20:14:00', 'mayCn': 'CN3', 'giam': 50000},
                           {'ma': '410001', 'gia': 50000, 'cap': DAU_THANG + ' 15:31:00', 'boi': 'Vân Uyên', 'cn': 'CN1', 'cnTK': 'CN1', 'ly': 'Máy lỗi, bù lượt – reviewer', 'lyId': 1, 'tt': 'Đã dùng', 'dung': DAU_THANG + ' 15:40:00', 'mayCn': 'CN1', 'giam': 50000, 'nghi': {'id': 3, 'ten': 'Marketing/Reviewer'}}])}
        if lenh == 'ma':
            return [{'ma': '482913', 'gia': 50000, 'tao': '2026-12-02 14:00:00', 'het': '2027-12-02', 'ghi': 'thử', 'tt': 'Chưa dùng', 'dung': '', 'may': '', 'cap': '2026-12-02 13:50:00', 'capBoi': 'Vân Uyên', 'capCn': 'CN1', 'capLy': 'Máy lỗi, bù lượt', 'lyId': 1, 'lyCu': ''}]
        if lenh == 'taoMa':
            return {'ma': ['111111', '222222'], 'gia': a[2]['gia'], 'het': a[2]['het']}
        if lenh == 'filter':   # 09/12 màu filter xmp theo phòng
            T = 1765200000000
            ls = lambda ten, *ts: [{'id': 'f' + ten, 't': T - i * 864e5, 'ten': 'Elevator ' + ten + '.xmp'} for i in ts]
            ev = [{'k': 1, 'ten': 'Canon', 'dang': 'fCanon|%d' % T, 'dangTen': 'Elevator Canon.xmp', 'moi': {'id': 'fCanon', 't': T, 'ten': 'Elevator Canon.xmp', 'nguon': 'CN1 › The Elevator'}, 'ghim': '', 'tay': 1, 'ghiDe': 0, 'ls': ls('Canon', 0)},
                  {'k': 2, 'ten': 'Olympus', 'dang': 'fOlympus|%d' % T, 'dangTen': 'Elevator Olympus.xmp', 'moi': {'id': 'fOlympus', 't': T, 'ten': 'Elevator Olympus.xmp', 'nguon': 'CN1 › The Elevator'}, 'ghim': '', 'tay': 0, 'ghiDe': 0, 'ls': ls('Olympus', 0, 1)},
                  {'k': 3, 'ten': 'Fuji', 'dang': 'fFuji|%d' % (T - 864e5), 'dangTen': 'Elevator Fuji.xmp', 'moi': {'id': 'fFuji', 't': T, 'ten': 'Elevator Fuji.xmp', 'nguon': 'CN1 › The Elevator'}, 'ghim': '', 'tay': 0, 'ghiDe': 0, 'ls': ls('Fuji', 0, 1)},
                  {'k': 4, 'ten': 'Nikon', 'dang': 'fAnalog|%d' % (T - 864e5), 'dangTen': 'Elevator Analog.xmp', 'moi': {'id': 'fAnalog', 't': T, 'ten': 'Elevator Analog.xmp', 'nguon': 'CN1 › The Elevator'}, 'ghim': 'fAnalog|%d' % (T - 864e5), 'tay': 0, 'ghiDe': 0,
                   'ls': [{'id': 'fAnalog', 't': T, 'ten': 'Elevator Analog.xmp'}, {'id': 'fAnalog', 't': T - 864e5, 'ten': 'Elevator Analog.xmp'}]}]
            vn = [{'k': k, 'ten': t, 'dang': '', 'dangTen': '', 'moi': {'id': 'v' + t, 't': T, 'ten': 'VN ' + t + '.xmp', 'nguon': 'CN1 › The Velvet Noir'}, 'ghim': '', 'tay': 0, 'ghiDe': 0, 'ls': [{'id': 'v' + t, 't': T, 'ten': 'VN ' + t + '.xmp'}]} for k, t in ((1, 'Canon'), (2, 'Olympus'), (3, 'Fuji'), (4, 'Nikon'))]
            # 15/12 máy tự đẩy bản chỉnh tay lên Drive: Canon chỉ có trên máy, Olympus vừa đẩy, Fuji chỉnh tay khi Drive cũng đổi
            cb = [{'k': 1, 'ten': 'Canon', 'dang': '', 'dangTen': '', 'moi': None, 'ghim': '', 'tay': 0, 'chi': 1, 'ghiDe': 0, 'dayYc': 0, 'daDay': '', 'ls': []},
                  {'k': 2, 'ten': 'Olympus', 'dang': 'cOly|%d' % T, 'dangTen': 'Cabin Olympus.xmp', 'moi': {'id': 'cOly', 't': T, 'ten': 'Cabin Olympus.xmp', 'nguon': 'CN3 › The Cabin'}, 'ghim': '', 'tay': 0, 'chi': 0, 'ghiDe': 0, 'dayYc': 0, 'daDay': '2026-12-14 23:51:20', 'ls': [{'id': 'cOly', 't': T, 'ten': 'Cabin Olympus.xmp'}]},
                  {'k': 3, 'ten': 'Fuji', 'dang': 'cFuji|%d' % (T - 864e5), 'dangTen': 'Cabin Fuji.xmp', 'moi': {'id': 'cFuji', 't': T, 'ten': 'Cabin Fuji.xmp', 'nguon': 'CN3 › The Cabin'}, 'ghim': '', 'tay': 1, 'chi': 0, 'ghiDe': 0, 'dayYc': 0, 'daDay': '', 'ls': [{'id': 'cFuji', 't': T, 'ten': 'Cabin Fuji.xmp'}, {'id': 'cFuji', 't': T - 864e5, 'ten': 'Cabin Fuji.xmp'}]},
                  {'k': 4, 'ten': 'Nikon', 'dang': '', 'dangTen': '', 'moi': None, 'ghim': '', 'tay': 0, 'chi': 1, 'ghiDe': 0, 'dayYc': 1, 'daDay': '', 'ls': []}]
            return {'thuMuc': 'https://drive.google.com/drive/folders/hub', 'loi': '', 'may': [
                {'may': 'DESKTOP-MI6I3FM', 'phong': 'The Elevator', 'cn': 'CN1', 'tt': '1 bản mới chờ máy rảnh · Canon đang chỉnh tay (giữ nguyên) · 18:45 09/12', 'kieu': ev},
                {'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'cn': 'CN1', 'tt': 'máy chưa có droplet kiểu mới (thiếu droplet\\xmp)', 'kieu': vn},
                {'may': 'DESKTOP-HL6JP78', 'phong': 'The Cabin', 'cn': 'CN3', 'tt': 'đã đồng bộ · đã đẩy lên Drive: Olympus 23:51 · Fuji đang chỉnh tay (giữ nguyên) · Canon chỉ có trên máy · 23:52 14/12', 'kieu': cb}]}
        if lenh in ('cdMay', 'cdDat'):   # 15/12 cài đặt chung máy booth (Tất cả → CN → riêng máy)
            CD = PHIEN_GIA.setdefault('cd', [{'pv': '*', 'k': 'giay_chon_khung', 'v': 120, 'nguoi': 'admin@mirafilm.vn', 'luc': '2026-12-15 13:40:00'},
                                            {'pv': '*', 'k': 'chu_bat', 'v': True, 'nguoi': 'admin@mirafilm.vn', 'luc': '2026-12-15 13:40:00'},
                                            {'pv': 'may:DESKTOP-2DMKH39', 'k': 'nhac_vay_tay', 'v': True, 'nguoi': 'admin@mirafilm.vn', 'luc': '2026-12-15 13:41:00'}])
            LS = PHIEN_GIA.setdefault('cdLs', [{'luc': '2026-12-15 13:41:00', 'nguoi': 'admin@mirafilm.vn', 'pv': 'may:DESKTOP-2DMKH39', 'k': 'nhac_vay_tay', 'cu': None, 'moi': True},
                                              {'luc': '2026-12-15 13:40:00', 'nguoi': 'admin@mirafilm.vn', 'pv': '*', 'k': 'giay_chon_khung', 'cu': 90, 'moi': 120}])
            if lenh == 'cdDat':
                x = a[2]; cu = next((o for o in CD if o['pv'] == x['pv'] and o['k'] == x['k']), None)
                if cu: CD.remove(cu)
                if not x.get('xoa'): CD.append({'pv': x['pv'], 'k': x['k'], 'v': x['v'], 'nguoi': 'admin@mirafilm.vn', 'luc': '2026-12-15 13:50:00'})
                LS.insert(0, {'luc': '2026-12-15 13:50:00', 'nguoi': 'admin@mirafilm.vn', 'pv': x['pv'], 'k': x['k'], 'cu': cu['v'] if cu else None, 'moi': None if x.get('xoa') else x['v']})
                return {'ok': True}
            dm = [{'k': 'che_do_chup', 'nhom': 'Cách chụp', 'ten': 'Chế độ chụp', 'loai': 'chon', 'chon': [['chup_lai', 'Chụp lại từng tấm'], ['tu_dong', 'Tự động, khách chọn ảnh']]},
                  {'k': 'dem_dau', 'nhom': 'Cách chụp', 'ten': 'Đếm ngược tấm đầu', 'loai': 'so', 'min': 1, 'max': 30, 'dv': 'giây'},
                  {'k': 'giay_chon_khung', 'nhom': 'Thời gian khách chọn', 'ten': 'Chọn tông + khung', 'loai': 'so', 'min': 15, 'max': 600, 'buoc': 15, 'dv': 'giây'},
                  {'k': 'nhac_vay_tay', 'nhom': 'Nhắc khách', 'ten': 'Vẫy tay để máy lấy nét', 'loai': 'bat'},
                  {'k': 'chu_bat', 'nhom': 'Khách nhận', 'ten': 'Điền tên lên ảnh', 'loai': 'bat'},
                  {'k': 'giu_luot_ngay', 'nhom': 'Lưu trữ', 'ten': 'Giữ dữ liệu lượt trên máy', 'loai': 'so', 'min': 7, 'max': 365, 'buoc': 7, 'dv': 'ngày', 'sb': True}]
            gt = {'che_do_chup': 'chup_lai', 'dem_dau': 5, 'giay_chon_khung': 120, 'nhac_vay_tay': False, 'chu_bat': True}
            may = [{'may': 'DESKTOP-MI6I3FM', 'phong': 'The Elevator', 'cn': 'CN1', 'tt': 'Đang dùng', 'song': int(time.time() * 1000), 'v': 'a1', 'bc': {'v': 'a1', 'gt': gt, 'cho': 0}},
                   {'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'cn': 'CN1', 'tt': 'Đang dùng', 'song': int(time.time() * 1000), 'v': 'a1', 'bc': {'v': 'x', 'gt': dict(gt, giay_chon_khung=90, chu_bat=False), 'cho': 1}},
                   {'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'tt': 'Đang dùng', 'song': int(time.time() * 1000) - 3600000, 'v': 'b2', 'bc': {'v': 'b0', 'gt': dict(gt, dem_dau=3), 'cho': 1}},
                   {'may': 'DESKTOP-HL6JP78', 'phong': 'The Cabin', 'cn': 'CN3', 'tt': 'Đang dùng', 'song': int(time.time() * 1000), 'v': 'a1', 'bc': None},
                   {'may': 'DRAMA-CN2', 'phong': 'The Drama', 'cn': 'CN2', 'sb': True, 'tt': 'Đang dùng', 'song': int(time.time() * 1000), 'v': '', 'bc': {'v': '', 'gt': dict(gt, giu_luot_ngay=30), 'cho': 0}},
                   {'may': 'DESKTOP-P5FLIU4', 'phong': 'The Prologue', 'cn': 'CN2', 'sb': True, 'tt': 'Đang dùng', 'song': int(time.time() * 1000), 'v': '', 'bc': {'v': '', 'gt': dict(gt, giu_luot_ngay=14), 'cho': 0}}]
            return {'dm': dm, 'cn': ['CN1', 'CN2', 'CN3'], 'lop': CD, 'may': may, 'ls': LS}
        if lenh == 'may':
            return [{'may': 'DESKTOP-2DMKH39', 'phong': 'The Spotlight', 'cn': 'CN3', 'tt': 'Chờ duyệt', 'pb': '0.6', 'cuoi': '2026-12-02 14:00:00', 'dk': '2026-12-02 14:00:00', 'ghi': ''}]
        return {'ok': True}
    return None


class Tinh(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def tk_mau():   # 23/12 số Google Tìm kiếm GIẢ LẬP (không phải số thật), dạng lệnh tkXem
    import datetime as _d
    hom = _d.date.today(); den = hom - _d.timedelta(days=3); f = lambda d: d.strftime('%Y-%m-%d'); ngay = []
    for i in range(59, -1, -1):
        d = den - _d.timedelta(days=i); h = 70 + (59 - i) * 2 + (45 if d.weekday() >= 4 else 0) + (i * 37) % 23
        ngay.append([f(d), h // 14, h, round(13 - (59 - i) / 12, 1), (59 - i) // 25, max(0, (59 - i) // 3 - 4)])
    cum = [['mirafilm', 96, 410, 1.2, 71, 330, 1.3], ['photobooth quận 1', 11, 380, 8.4, 5, 240, 11.2], ['photobooth gần đây', 6, 290, 12.6, 6, 310, 12.1], ['mirafilm photobooth', 41, 170, 1.0, 38, 160, 1.0],
           ['chụp ảnh photobooth sài gòn', 3, 160, 14.8, 1, 90, 19.5], ['photobooth nguyễn trãi', 7, 120, 5.6, 2, 60, 9.1], ['photobooth võ thị sáu', 5, 90, 4.1, 5, 88, 4.4], ['self photo studio quận 3', 2, 70, 11.3, 0, 0, 0],
           ['<img src=x onerror="window.HONG=1">', 0, 12, 40, 0, 0, 0]]
    trang = [['/', 132, 1450, 5.2, 104, 1210, 5.9], ['/dat-lich/', 21, 300, 7.7, 19, 280, 7.9], ['/chi-nhanh/quan-1/', 12, 240, 8.9, 0, 0, 0], ['/phong/the-elevator/', 9, 180, 9.4, 0, 0, 0], ['/chi-nhanh/quan-5/', 7, 130, 6.2, 0, 0, 0], ['/phong/the-pop-art-grunge/', 4, 95, 10.1, 0, 0, 0]]
    ai = [['/', 9, 210, 0, 4, 96, 0], ['/chi-nhanh/quan-1/', 3, 74, 0, 0, 0, 0], ['/chi-nhanh/quan-5/', 1, 31, 0, 0, 0, 0]]
    return {'khoa': True, 'noi': True, 'keo': {'luc': f(hom) + ' 07:20:04', 'den': f(den), 'loiAi': ''}, 'ngay': ngay, 'bang': {'7': {'cum': cum[:3], 'trang': trang[:3], 'ai': ai[:1]}, '28': {'cum': cum, 'trang': trang, 'ai': ai}}}


def chay_may_chu():
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', CONG), functools.partial(Tinh, directory=GOC))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


LOI = []


def kt(dk, ten):
    print(('  ✓ ' if dk else '  ✗ ') + ten)
    if not dk:
        LOI.append(ten)


async def kiem_hai_lop(b):   # 25/12 đăng nhập 2 lớp: bật ở /booth › Tài khoản, rồi 3 trang đăng nhập đều hỏi mã
    cu = dict(PHIEN_GIA); anh = lambda pg, ten: chup(pg, ten)
    pg = await trang(b, '/booth/', kich=(1280, 800))
    vao = lambda q: (q.fill('#dnEmail', 'admin@example.test'), q.fill('#dnMk', 'Matkhau123'), q.click('#dnNut'))
    for x in vao(pg): await x
    await pg.wait_for_timeout(800)
    kt(await pg.is_visible('#vo') and not await pg.locator('#ma2-btDN').count(), '2 lớp chưa bật: đăng nhập như cũ, không hiện ô mã')
    await pg.evaluate("mgDat('tk','hl'); tab('tk')"); await pg.wait_for_timeout(700)
    kt('Chưa bật' in await pg.inner_text('#mgD-tk-hl') and await pg.is_visible('#tkHaiLop'), 'Tài khoản › Đăng nhập 2 lớp: báo chưa bật'); await anh(pg, 'hai-lop-1-chua-bat')
    await pg.fill('#hlMk', 'sai'); await pg.click('#tkHaiLop button:text-is("Tạo mã QR")'); await pg.wait_for_timeout(400)
    kt(not await pg.locator('#hlQr').count(), '2 lớp: sai mật khẩu không ra mã QR')
    await pg.fill('#hlMk', 'Matkhau123'); await pg.click('#tkHaiLop button:text-is("Tạo mã QR")'); await pg.wait_for_selector('#hlQr svg'); await anh(pg, 'hai-lop-2-ma-qr')
    await pg.fill('#hlMa', '000000'); await pg.click('#tkHaiLop button:text-is("Bật")'); await pg.wait_for_timeout(400)
    kt(not PHIEN_GIA.get('hl_bat') and await pg.locator('#hlQr svg').count() == 1, '2 lớp: nhập sai 6 số thì chưa bật, mã QR còn nguyên để nhập lại')
    await pg.fill('#hlMa', '123456'); await pg.click('#tkHaiLop button:text-is("Bật")'); await pg.wait_for_timeout(500)
    kt(await pg.locator('.hlDs li').count() == 10 and await pg.is_visible('#tkHaiLop button:text-is("Đã cất mã")'), '2 lớp: bật xong hiện 10 mã dự phòng'); await anh(pg, 'hai-lop-3-ma-du-phong')
    DP = await pg.locator('.hlDs li').all_inner_texts()
    await pg.click('#tkHaiLop button:text-is("Đã cất mã")'); await pg.wait_for_timeout(500)
    kt('Đang bật' in await pg.inner_text('#mgD-tk-hl') and not await pg.locator('.hlDs').count(), '2 lớp: cất xong thì mã không còn trên màn hình'); await anh(pg, 'hai-lop-4-dang-bat')
    kt(not pg._loi, '2 lớp: /booth không lỗi JS %s' % pg._loi)
    await pg.evaluate("hlHienMa(['TTTTT-TTTTT'])"); await pg.evaluate('ra(true)')
    kt('TTTTT' not in await pg.content() and await pg.evaluate('HL_MA.length') == 0, '2 lớp: đăng xuất là xoá mã dự phòng khỏi trang'); await pg.wait_for_timeout(400)
    await pg.fill('#dnEmail', 'admin@example.test'); await pg.fill('#dnMk', 'Matkhau123'); await pg.evaluate("vao(); vao()"); await pg.wait_for_timeout(600)
    kt(await pg.locator('#ma2-btDN').count() == 1, '2 lớp: bấm đăng nhập 2 lần liền chỉ ra 1 ô mã')
    kt(await pg.is_visible('#ma2-btDN') and not await pg.is_visible('#vo') and not (await pg.inner_text('#baoDN')).strip(), '2 lớp: mật khẩu đúng thì hiện ô mã, chưa vào'); await anh(pg, 'hai-lop-5-dang-nhap')
    await pg.fill('#ma2-btDN', '111111'); await pg.press('#ma2-btDN', 'Enter'); await pg.wait_for_timeout(500)
    kt('Mã chưa đúng' in await pg.inner_text('#baoDN') and not await pg.is_visible('#vo'), '2 lớp: sai mã thì báo và không vào')
    await pg.click('#ma2-btDN-h button'); await pg.fill('#ma2-btDN', DP[0]); await pg.press('#ma2-btDN', 'Enter'); await pg.wait_for_timeout(700)
    kt(await pg.is_visible('#vo') and not await pg.locator('#ma2-btDN').count(), '2 lớp: vào được bằng mã dự phòng'); await pg.close()
    pg = await trang(b, '/van-phong/', kich=(1280, 800))
    for x in vao(pg): await x
    await pg.wait_for_timeout(500); co = await pg.is_visible('#ma2-btDN'); await pg.fill('#ma2-btDN', '123456'); await pg.click('#dnNut'); await pg.wait_for_timeout(700)
    kt(co and await pg.is_visible('#vo'), '2 lớp: trang Văn phòng hỏi mã rồi vào'); await pg.close()
    PHIEN_GIA['tok'] = ''
    pg = await trang(b, '/nhan-vien/', kich=(390, 844)); await pg.wait_for_timeout(500)
    await pg.fill('#em', 'admin@example.test'); await pg.fill('#mk', 'Matkhau123'); await pg.click('#nDN'); await pg.wait_for_timeout(500)
    co = await pg.is_visible('#ma2-btDN'); await anh(pg, 'hai-lop-6-app-nv'); await pg.fill('#ma2-btDN', '123456'); await pg.click('#nDN'); await pg.wait_for_timeout(600)
    kt(co and not await pg.locator('#ma2-btDN').count() and await pg.is_visible('#mChinh'), '2 lớp: app nhân viên hỏi mã khi admin vào, đúng mã thì vào hẳn'); await pg.close()
    PHIEN_GIA.clear(); PHIEN_GIA.update(cu)

_CT = {'id': 1, 'vp': 'mirafilm', 'ten_goc': 'a.pdf', 'mime': 'application/pdf', 'co': 1, 'nguon': 'tay', 'nguon_ct': 'dh@example.test', 'nhan': 1, 'tt': 'xong', 'loai': 'Hợp đồng', 'so_hieu': '', 'tieu_de': 'Hợp đồng mẫu', 'ben': 'Bên thử', 'so_tien': 1000000, 'ngay_ky': '', 'het_han': '2026-12-31', 'nghia_vu': '', 'cn': 'CN1', 'thu_muc': '07. Hợp đồng & đối tác', 'ten_moi': '', 'tin_cay': 1, 'model': '', 'nhan_su': 0, 'ghi_chu': '', 'drive_id': '', 'xac_nhan': ''}
VP_DH = {   # đúng dạng máy chủ trả cho vai điều hành (cloudflare/src/van-phong-dh.js)
    'vpDS': {'ds': [_CT], 'dem': {'xong': 1}, 'nk': [], 'han': [{'id': 'ct1', 'ten': 'Hợp đồng mẫu', 'ngay': '2026-12-31', 'con': 4, 'vp': 'mirafilm', 'nghia_vu': '', 'cn': 'CN1'}], 'usd': 1, 'ngan_sach': 10, 'co_khoa': True, 'model': {'re': 'x', 'kho': 'y', 'tin_cay': .8},
             'cai': {'nguoi_gui': [], 'dia_chi': {}, 'vp': [{'k': 'mirafilm', 'ten': 'Mirafilm'}]}, 'thu_muc': [], 'loai': ['Hợp đồng'], 'tai': None, 'toi_da_mb': 20},
    'dhDS': {'hom': '2026-12-27', 'tuan': None, 'phong': {k: k for k in ('gd', 'hc', 'hd', 'ns', 'kt', 'tc', 'vh', 'it', 'mk', 'lt')}, 'du_an': [], 'chi_dao': [],
             'viec': [{'id': 1, 'tieu': 'Việc mẫu', 'nd': '', 'phong': 'vh', 'phoi_hop': [], 'han': '', 'muc': 'M2', 'tt': 'mo', 'ghi_chu': '', 'du_an': 0, 'tre': 0}]},
    'vpBanTin': {'ngay': ['2026-12-27'], 'bt': {'ngay': '2026-12-27', 'hq': '2026-12-26', 'luc': 1798333200, 'muc': 'xanh', 'dt': {'cn': [], 'hq': 1000000, 'tt': 0, 'pt': None, 'ngay_tt': '2026-12-19'}, 'thang': {'nay': 1, 'truoc': 1, 'pt': 0, 'tu': '2026-12-01', 'den': '2026-12-26', 'tu_tt': '2026-11-01', 'den_tt': '2026-11-26'}, 'loi': [], 'viec': [], 'han': [], 'gop': None, 'tom': 'Hôm qua 1tr',
        'don': {'tu': '2026-12-21', 'den': '2026-12-27', 'truoc': [{'ngay': '2026-12-22', 'ten': 'Kim Thoa', 'loai': '3ca', 'cas': [{'ca': 'Ca 1', 'cn': 'CN1'}, {'ca': 'Ca 2', 'cn': 'CN1'}, {'ca': 'Ca 3', 'cn': 'CN1'}], 'ranh': [{'ten': 'Thu Tâm', 'ca': 'Ca 3', 'cn': 'CN1'}]}], 'nay': [], 'ql': [{'ten': 'Quản lý A', 'cn': ['CN1', 'CN3'], 'n': 1, 'n4': 7}]}}},
    'vpTaiChinh': None,
}
import datetime as _dhv
_hn = _dhv.datetime.now(_dhv.timezone(_dhv.timedelta(hours=7))).strftime('%Y-%m-%d')
HV_MAU = {'th': _hn[:7], 'hom': _hn, 'cap': '08:00 01/10', 'thieu': [], 'canh': [], 'cn': {'CN1': {'hv': 40000000, 'da': 10000000, 'moiNgay': 2000000}, 'CN2': {'hv': 50000000, 'da': 15000000, 'moiNgay': 2330000}, 'CN3': {'hv': 30000000, 'da': 33000000, 'moiNgay': 0}}, 'hv': 120000000, 'da': 58000000, 'con': 15, 'soNgay': 31,
          'moiNgay': 4130000, 'duBao': 150000000, 'ngayDat': _hn[:8] + '28', 'daDat': False, 'giay': 0.05, 'boc': 0.01, 'thangNguon': '2026-12', 'ghi': ['thue|CN2|1000000'],
          'chi': [['Thuê mặt bằng', 15000000, 20000000, 10000000], ['Lương nhân viên', 12000000, 15000000, 11000000], ['Quảng cáo <b>x</b>', 0, 2000000, 0]]}
async def kiem_hoa_von(b):   # 01/01/2027 (Hào): hoà vốn tháng ở Tổng quan, chỉ quản trị và điều hành
    cu = dict(PHIEN_GIA)
    async def vao(pg, e):
        await pg.fill('#dnEmail', e); await pg.fill('#dnMk', 'Matkhau123'); await pg.click('#dnNut'); await pg.wait_for_timeout(1200)
    async def mo(e, w=1280):
        PHIEN_GIA.update(tok='', hvGoi=[]); pg = await trang(b, '/booth/#tq', kich=(w, 844)); await pg.wait_for_timeout(300); await vao(pg, e)
        await pg.evaluate("TQK='nay';TQC='tat';tab('tq')"); await pg.wait_for_timeout(900); return pg
    for e, ten in (('admin@example.test', 'quản trị'), ('dh@example.test', 'điều hành')):
        pg = await mo(e); t = ' '.join((await pg.inner_text('#tqHv')).split())
        kt('120.000.000đ' in t and '58.000.000đ (48%)' in t and 'Còn thiếu 62.000.000đ, cần 4.130.000đ mỗi ngày trong 15 ngày' in t and '150tr' in t and '33tr / 30tr' in t, 'hoà vốn: %s thấy đủ số (%s)' % (ten, t[:120]))
        kt(len(PHIEN_GIA['hvGoi']) == 1, 'hoà vốn: %s vẽ lại nhiều lần chỉ tải 1 lần' % ten)
        if ten == 'quản trị':
            await pg.click('#tqHv summary'); await pg.wait_for_timeout(200); t = await pg.inner_text('#tqHv .hvonCach')
            kt('85.000.000đ' in t and '6.000đ (6%)' in t and '94%' in t and 'tháng 12/2026' in t and '08:00 01/10' in t and 'giá thuê mới của CN2' in t and '<b>x</b>' in t, 'hoà vốn: Cách tính đủ khoản, chữ lạ không thành thẻ HTML')
            await pg.evaluate("TQC='CN2';veTqMoi()"); await pg.wait_for_timeout(200); t = await pg.inner_text('#tqHv')
            kt('50.000.000đ' in t and 'Còn thiếu 35.000.000đ' in t and '2.330.000đ' in t and '120.000.000' not in t and '37.000.000đ' in t and await pg.evaluate("document.querySelector('#tqHv details').open"), 'hoà vốn: lọc 1 chi nhánh thì theo chi nhánh đó, phần Cách tính vẫn mở (%s)' % ' '.join(t.split()))
            kt(await pg.evaluate("(a => a.indexOf('tqHv') === 1)([...document.querySelector('.tqTrai').children].map(x => x.id))"), 'hoà vốn: nằm ngay dưới thẻ Doanh thu')
            await pg.evaluate("TQC='tat';HVON_D=Object.assign({},HVON_D,{da:130000000,daDat:true});veTqMoi()"); kt('Đã hoà vốn từ' in await pg.inner_text('#tqHv') and 'mỗi ngày' not in await pg.inner_text('#tqHv'), 'hoà vốn: đã đạt thì báo đã đạt')
            await pg.evaluate("HVON_D=Object.assign({},HVON_D,{da:5e6,duBao:1e8,ngayDat:''});veTqMoi()"); kt('còn thiếu 20tr' in await pg.inner_text('#tqHv'), 'hoà vốn: dự báo không đủ thì nói còn thiếu')
            kt(await pg.evaluate('hvonPt(58e6,100e6)===58'), 'hoà vốn: 58 trên 100 triệu là 58%, không tụt còn 57%')
            kt(await pg.evaluate("(CN=['CN2'],veTqMoi(),document.querySelectorAll('#tqHv .hvonDong').length===3&&/120\\.000\\.000/.test(document.getElementById('tqHv').innerText)&&(CN=['CN1','CN2','CN3'],true))"), 'hoà vốn: quản lý 1 chi nhánh vừa đăng xuất trên cùng máy thì vẫn đủ 3 chi nhánh')
            await pg.evaluate("window._d=HVON_D;HVON_D=Object.assign({},_d,{canh:['điện nước CN1'],con:0,da:5e6});veTqMoi()"); t = await pg.inner_text('#tqHv')
            kt('Chưa có số: điện nước CN1' in t and await pg.evaluate("(TQC='CN3',veTqMoi(),!/điện nước/.test(document.getElementById('tqHv').innerText))") and 'Còn thiếu 115.000.000đ' in t and 'mỗi ngày' not in t, 'hoà vốn: thiếu khoản nhỏ thì báo, hết ngày mở cửa thì không ghi 0 ngày')
            await pg.evaluate("TQC='tat';HVON_D=Object.assign({},_d,{hv:null,thieu:['tiền thuê CN1'],cn:{CN1:{hv:null,da:1e6},CN2:{hv:null,da:0},CN3:{hv:null,da:0}}});veTqMoi()"); t = await pg.inner_text('#tqHv')
            kt('Chưa đủ số để tính. Thiếu: tiền thuê CN1' in t and 'Đã hoà vốn' not in t and '%' not in t, 'hoà vốn: thiếu khoản lớn thì không đưa số')
            kt(await pg.evaluate("(TQC='CN3',HVON_D=Object.assign({},_d,{cn:Object.assign({},_d.cn,{CN3:{hv:0,da:1e6}})}),veTqMoi(),t=document.getElementById('tqHv').innerText,TQC='tat',/Chưa đủ số/.test(t)&&!/Đã hoà vốn/.test(t))"), 'hoà vốn: chi nhánh không có mức hoà vốn thì không báo đã đạt')
            await pg.evaluate("HVON_LOI='Máy chủ bận';veTqMoi()"); kt('Chưa cập nhật được số mới: Máy chủ bận' in await pg.inner_text('#tqHv') and await pg.is_visible('#tqHv button'), 'hoà vốn: số cũ đang thiếu khoản mà tải mới lỗi thì có báo')
            n = len(PHIEN_GIA['hvGoi']); PHIEN_GIA['giu_cu'] = ('tcHvThang', asyncio.Event()); await pg.evaluate("TQK='thang';HVON_D=null;HVON_CHO=300;hvonTai(1);hvonTai(1)"); await pg.wait_for_timeout(600); t = await pg.inner_text('#tqHv')
            kt(len(PHIEN_GIA['hvGoi']) == n + 1 and 'máy chủ trả lời chậm' in t, 'hoà vốn: máy chủ treo thì tự báo, kỳ nào cũng vậy'); PHIEN_GIA.pop('giu_cu')[1].set(); await pg.wait_for_timeout(400)
            kt(await pg.evaluate("HVON_D === null"), 'hoà vốn: câu trả lời về muộn bị bỏ'); await pg.evaluate("HVON_CHO=3e4"); await pg.click('#tqHv button'); await pg.wait_for_timeout(400); kt(await pg.evaluate("!!HVON_D && HVON_LOI === ''"), 'hoà vốn: bấm Tải lại sau khi treo thì có số'); await pg.evaluate("TQK='nay'")
            PHIEN_GIA['giu_cu'] = ('tcHvThang', asyncio.Event()); await pg.evaluate("hvonTai(1);ra(1)"); await pg.wait_for_timeout(200)
            kt(await pg.evaluate("HVON_D === null && !document.getElementById('tqHv')"), 'hoà vốn: đăng xuất xoá số'); PHIEN_GIA.pop('giu_cu')[1].set(); await pg.wait_for_timeout(400)
            kt(await pg.evaluate("HVON_D === null"), 'hoà vốn: số tới muộn sau khi đăng xuất bị bỏ')
            PHIEN_GIA['hvGoi'] = []; await vao(pg, 'quanly@example.test'); await pg.evaluate("tab('tq')"); await pg.wait_for_timeout(700)
            kt(await pg.evaluate("TOI.vai") == 'ql' and await pg.locator('#tqHv').count() == 0 and 'oà vốn' not in await pg.inner_text('#tq') and not PHIEN_GIA['hvGoi'], 'hoà vốn: quản lý không có thẻ, không gọi lệnh')
            kt(await pg.evaluate("goi('tcHvThang').then(() => 'lot', e => e.message)") == 'Tài khoản không có quyền này', 'hoà vốn: quản lý gọi thẳng cũng bị từ chối')
            await pg.evaluate('ra(1)'); await vao(pg, 'dh@example.test'); await pg.evaluate("tab('tq')"); await pg.wait_for_timeout(600)
            PHIEN_GIA['giu_lenh'] = ('tcHvThang', asyncio.Event()); await pg.evaluate('hvonTai(1)'); await pg.wait_for_timeout(200); await pg.evaluate('ra(1)'); await vao(pg, 'quanly@example.test')
            PHIEN_GIA['hvHet'] = 1; PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500); kt(await pg.evaluate("!!TOI && TOI.vai === 'ql'"), 'hoà vốn: câu báo hết phiên của người trước về muộn không đăng xuất người mới')
            await pg.evaluate('ra(1)'); await vao(pg, 'dh@example.test'); await pg.wait_for_timeout(700); kt(await pg.evaluate('TOI === null') and 'Phiên đăng nhập đã hết' in await pg.inner_text('#baoDN'), 'hoà vốn: phiên của mình hết thì về màn đăng nhập'); PHIEN_GIA.pop('hvHet')
        kt(not pg._loi, 'hoà vốn: %s không lỗi JS %s' % (ten, pg._loi)); await pg.close()
    PHIEN_GIA['hvLoi'] = 1; pg = await mo('admin@example.test'); t = await pg.inner_text('#tqHv')
    kt('Máy chủ bận' in t and await pg.is_visible('#tq .tqHero'), 'hoà vốn: lỗi thì Tổng quan vẫn dùng được'); PHIEN_GIA.pop('hvLoi')
    await pg.click('#tqHv button'); await pg.wait_for_timeout(400); kt('120.000.000đ' in await pg.inner_text('#tqHv'), 'hoà vốn: bấm Tải lại thì có số'); await pg.close()
    for w in (320, 390, 1280):
        pg = await mo('admin@example.test', w); await pg.evaluate("document.querySelector('#tqHv details').open=true"); await pg.wait_for_timeout(150)
        kt(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('#tqHv *')].every(e=>e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline')"), 'hoà vốn %dpx: không tràn ngang' % w); await chup(pg, 'booth-hoa-von-%d' % w); await pg.close()
    PHIEN_GIA.clear(); PHIEN_GIA.update(cu)
async def kiem_dieu_hanh(b):   # 25/12 vai điều hành: làm việc vận hành như admin, không có Cấu hình, Bản đồ, Văn phòng
    cu = dict(PHIEN_GIA); PHIEN_GIA['tok'] = ''
    async def vao(pg):
        await pg.fill('#dnEmail', 'dh@example.test'); await pg.fill('#dnMk', 'Matkhau123'); await pg.click('#dnNut'); await pg.wait_for_timeout(700)
    pg = await trang(b, '/booth/', kich=(1280, 800)); await vao(pg)
    nav = await pg.inner_text('#nav')
    kt(await pg.inner_text('#toiVai') == 'Điều hành' and not re.search('Bản đồ|Máy & giá|Hệ thống|Tài khoản', nav) and all(x in nav for x in ('Vận hành', 'Nhân viên', 'Tài chính')), 'điều hành: menu có việc vận hành, không có Cấu hình và Bản đồ')
    kt(await pg.evaluate("localStorage.getItem('mfbooth_bd')") is None, 'điều hành: không tự mở sang Bản đồ'); await chup(pg, 'dieu-hanh-1280')
    tabs = await pg.evaluate("tabCo(TOI).map(function (t) { return t[0] })")
    for t in tabs:
        if t in ('hvc', 'dtn'): continue   # Tài chính: máy chủ giả lập chưa có số cho 2 tab này (admin cũng vậy)
        await pg.evaluate("tab('%s')" % t); await pg.wait_for_timeout(250)
    kt(not PHIEN_GIA.get('dhChan') and not pg._loi, 'điều hành: %d tab mở không gọi lệnh bị chặn, không lỗi JS %s %s' % (len(tabs), PHIEN_GIA.get('dhChan'), pg._loi))
    await pg.evaluate("tab('tk')"); await pg.wait_for_timeout(300)
    kt(not await pg.is_visible('#tk') and await pg.is_visible('#tq'), 'điều hành: gọi thẳng tab Tài khoản thì về Tổng quan')
    await pg.evaluate("tab('tb')"); await pg.wait_for_timeout(400)
    kt('Minh Thử' in await pg.evaluate("tbXemHTML()") and 'Anh Hào' not in await pg.evaluate("tbXemHTML()"), 'điều hành: xem trước thông báo đứng tên mình')
    await pg.reload(); await pg.wait_for_timeout(700)
    kt(await pg.inner_text('#toiVai') == 'Điều hành', 'điều hành: mở lại trang vẫn đúng vai'); await pg.close()
    for w in (320, 390):
        pg = await trang(b, '/booth/', kich=(w, 844)); await pg.wait_for_timeout(400); await vao(pg)
        kt(await pg.is_visible('#vo') and await pg.evaluate("document.documentElement.scrollWidth <= innerWidth") and not re.search('Tài khoản|Bản đồ', await pg.text_content('#themSheet')), 'điều hành %dpx: không tràn ngang, nút Thêm không có Tài khoản, Bản đồ' % w); await chup(pg, 'dieu-hanh-%d' % w); await pg.close()
    pg = await trang(b, '/booth/', kich=(1280, 800)); await pg.wait_for_timeout(400); await vao(pg)
    await pg.click('#viecGap .vgThem')
    kt(await pg.locator('#viecGap .vgDong').count() >= 4 and not await pg.locator('#viecGap .vgNut button:text-is("Mở")').count(), 'điều hành: việc ở tab không có thì không hiện nút Mở')
    await pg.goto(pg.url.split('/booth/')[0] + '/van-phong/'); await pg.wait_for_timeout(700)
    kt(await pg.is_visible('#vo') and 'Việc' in await pg.inner_text('#nav') and not await pg.is_visible('#vpChon'), 'điều hành: vào thẳng Văn phòng bằng phiên /booth, không có ô chọn văn phòng')
    chu = ''
    for t in ('hn', 'bt', 'viec', 'so', 'hop', 'han', 'cai', 'phong:gd', 'phong:it', 'phong:tc', 'phong:hd'):
        await pg.evaluate("tab('%s')" % t); await pg.wait_for_timeout(120); chu += await pg.evaluate("document.body.textContent")
    kt('Hợp đồng mẫu' in chu and 'Việc mẫu' in chu and not re.search('Minh Phú|Người gửi được tin|Địa chỉ nhận riêng|Agent làm gì|Thông báo trên điện thoại', chu), 'điều hành: Văn phòng không nhắc Minh Phú, không có cài đặt hộp nhận')
    kt(all(x in chu for x in ('Xếp ca dồn', 'Kim Thoa | 3 ca trong ngày', 'có thể thay: Thu Tâm (Ca 3 CN1)', 'Tuần này đã xếp, còn sửa được: không có')), 'Bản tin sáng thứ Hai: mục Xếp ca dồn theo quản lý')
    await pg.evaluate("moSua(1)"); kt(await pg.is_visible('#sua.mo') and 'Không phải của Minh Phú' not in await pg.inner_text('#suaTam'), 'điều hành: mở được chứng từ, không có nút gỡ dấu')
    kt('Đọc lại' not in await pg.inner_text('#suaTam'), 'điều hành: chứng từ đã xếp xong không có nút Đọc lại')
    nut = await pg.evaluate("(function () { LA_DH = false; D.ds[0].can_soi = 1; moSua(1); var a = document.querySelector('#suaTam').innerText; D.ds[0].can_soi = 2; moSua(1); var b = document.querySelector('#suaTam').innerText; D.ds[0].can_soi = 0; moSua(1); var c = document.querySelector('#suaTam').innerText; LA_DH = true; return [a, b, c] })()")
    kt('có nhắc tới Minh Phú' in nut[0] and 'chưa được soi' in nut[1] and 'Minh Phú' not in nut[2], 'admin: nút "Không phải của Minh Phú" hiện ở tệp có dấu và tệp chưa soi')
    loc = await pg.evaluate("(async function () { dongSua(); LA_DH = false; tab('so'); var c = document.querySelector('#so .vpLoc select'); c.value = 'chua_soi'; c.onchange(); await new Promise(function (r) { setTimeout(r, 300) }); var o = /Hợp đồng mẫu/.test(document.querySelector('#so').innerText); D.ds[0].can_soi = 2; veSo(); var m = /Hợp đồng mẫu/.test(document.querySelector('#so').innerText); LOC_TT = 'tat_ca'; LA_DH = true; veSo(); return [o, m] })()")
    kt(loc == [False, True], 'admin: lọc được các tệp chưa cho điều hành xem %s' % loc)
    kt(not PHIEN_GIA.get('dhChan') and not pg._loi, 'điều hành: Văn phòng không gọi lệnh bị chặn, không lỗi JS %s %s' % (PHIEN_GIA.get('dhChan'), pg._loi)); await chup(pg, 'dieu-hanh-van-phong'); await pg.close()
    pg = await trang(b, '/van-phong/', kich=(320, 700)); await pg.evaluate("localStorage.setItem('mfbooth_vao','1')"); await pg.reload(); await pg.wait_for_timeout(700)
    kt(await pg.is_visible('#vo') and await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), 'điều hành: Văn phòng 320px không tràn ngang'); await pg.close()
    PHIEN_GIA.clear(); PHIEN_GIA.update(cu)

async def kiem_chot_ql(b):   # 02/01/2027: quản lý gửi chốt ca lúc mạng chậm rồi sửa tiếp, lượt gửi về sau không được xoá số vừa sửa
    cc = PHIEN_GIA.pop('cc', None); pg = await trang(b, '/nhan-vien/', kich=(390, 844)); await pg.wait_for_timeout(900); await pg.evaluate("chonTabNV('tabChot')"); await pg.wait_for_timeout(600)
    chi = sum(c['so'] for c in PHIEN_GIA.get('chi', []))
    for o, v in (('#ccNhan', 8000000), ('#ccDT', 1000000), ('#ccBG', 9000000 - chi)): await pg.fill(o, str(v)); await pg.locator(o).blur(); await pg.wait_for_timeout(60)
    for cau, g in (('dem', 'co'), ('hoan', 'khong'), ('coc', 'khong'), ('pk', 'co')):
        if await pg.locator('[data-hoi="%s"][data-gt="%s"]' % (cau, g)).count(): await pg.click('[data-hoi="%s"][data-gt="%s"]' % (cau, g)); await pg.wait_for_timeout(60)
    await pg.evaluate("""() => { const f = window.fetch; window.fetch = (u, o) => /"ccGui"/.test((o && o.body) || '') ? new Promise(r => { window.__tha = r; }).then(() => f(u, o)) : f(u, o); }"""); await pg.click('#ccGui'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(200)
    k = 'mfcc|CN1|2026-12-04|Ca 2'; dang = await pg.evaluate("!!window.__tha"); await pg.click('#tabChot [data-cn2="CN3"]'); await pg.wait_for_timeout(500)
    await pg.evaluate("k => { const v = JSON.parse(localStorage.getItem(k)); v.chuLay = 7; v.nhan = 1234000; v._luc++; localStorage.setItem(k, JSON.stringify(v)); window.__tha && window.__tha(); }", k); await pg.wait_for_timeout(700); t = await pg.inner_text('#mfToast')
    kt(dang and 'Đã gửi chốt ca Ca 2 CN1' in t and 'còn trong nháp, chưa gửi' in t and (await pg.evaluate("k => JSON.parse(localStorage.getItem(k) || '{}').chuLay", k)) == 7, 'chốt ca: quản lý sửa tiếp lúc đang gửi → giữ số vừa sửa, báo còn nháp chưa gửi (%s)' % t)
    ql0 = PHIEN_GIA['ql']; PHIEN_GIA['ql'] = False; await pg.click('#tabChot [data-cn2="CN1"]'); await pg.wait_for_timeout(500)
    kt('Cần sửa thì nhắn quản lý' in await pg.inner_text('#tabChot') and await pg.input_value('#ccNhan') == '8.000.000', 'chốt ca: ca đã khoá thì hiện số đã gửi, không hiện nháp của quản lý trên máy chung')
    th0 = PHIEN_GIA.get('ccThem'); PHIEN_GIA['ccThem'] = {**(th0 or {}), 'cn2': True, 'ckTD': True, 'sb': {'tm': 0, 'ck': 50000}, 'doiTien': {'t': 20000, 'ds': [{'tien': 20000, 'gio': '17:58'}]}}
    nh0 = await pg.evaluate("k => localStorage.getItem(k)", k); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(500); co = await pg.locator('#ccTayMo').count()
    await pg.evaluate("document.getElementById('ccTayMo') && document.getElementById('ccTayMo').click()"); kt(co == 1 and nh0 == await pg.evaluate("k => localStorage.getItem(k)", k), 'chốt ca: ca đã khoá, bấm nút nào cũng không đè nháp của quản lý (%s)' % co)
    PHIEN_GIA.pop('ccThem') if th0 is None else PHIEN_GIA.update(ccThem=th0)
    PHIEN_GIA['ql'] = ql0
    # đang gửi thì khoá ô tiền, số gõ trong lúc chờ không thể lạc khỏi bản gửi
    await pg.evaluate("k => { localStorage.removeItem(k); window.__tha = null; ChotCa.mo(); }", k); await pg.wait_for_timeout(500); await pg.click('#ccGui'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(200)
    kt(await pg.evaluate("!!window.__tha && document.getElementById('ccNhan').readOnly"), 'chốt ca: gửi lại phiếu cũ, đang chờ thì ô tiền khoá'); await pg.evaluate("window.__tha && window.__tha()"); await pg.wait_for_timeout(700)
    for sua in (1, 0):   # bản chờ của bản app cũ (chưa có _gui, _goc): có số quản lý sửa sau đó thì giữ lại, không thì tự gửi
        await pg.evaluate("([k, sua]) => { const p = k.split('|'), v = { nv: ['Thu Tâm'], nhan: 8000000, dtTM: 1000000, banGiao: 9000000, ck2: 1, hoi: {}, viec: {}, _luc: 5 }; localStorage.setItem('mfcc_hop', JSON.stringify([{ cn: p[1], ngay: p[2], ca: p[3], v: v, _luc: 5 }])); localStorage.setItem(k, JSON.stringify(Object.assign({}, v, sua ? { chuLay: 7, nhan: 8000001, _luc: 6 } : {}))); ChotCa.guiHop(); window.__tha(); }", [k, sua]); await pg.wait_for_timeout(700)
        kt(await pg.evaluate("k => !!localStorage.getItem(k)", k) == bool(sua) and (await pg.evaluate("localStorage.getItem('mfcc_hop')") == '[]') == (not sua), 'chốt ca: bản chờ của bản app cũ → %s' % ('quản lý đã sửa thì không tự gửi, giữ cả hai' if sua else 'nháp không đổi thì tự gửi, xoá nháp'))
    # máy chung: nháp kiểu cũ không rõ của ai, nhân viên mở ca đã khoá thì không được xoá
    await pg.evaluate("k => { localStorage.setItem('mfcc_hop', '[]'); localStorage.setItem(k, JSON.stringify({ nv: ['Thu Tâm'], nhan: 7000000, dtTM: 1, banGiao: 2, ck2: 1, hoi: {}, viec: {}, _luc: 6 })); }", k); PHIEN_GIA['ql'] = False; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(500)
    kt(await pg.input_value('#ccNhan') != '7.000.000' and await pg.evaluate("k => !!localStorage.getItem(k)", k), 'chốt ca: nháp bản app cũ, nhân viên mở ca đã khoá → hiện số đã gửi, giữ nháp'); PHIEN_GIA['ql'] = ql0
    kt(not pg._loi, 'chốt ca quản lý: không lỗi JS %s' % pg._loi); await pg.close(); PHIEN_GIA.pop('cc', None)
    if cc is not None: PHIEN_GIA['cc'] = cc


async def trang(b, duong, kich=(390, 844), lang='vi', ua=None, init=None, di_dong=False):   # di_dong: giả lập cảm ứng + hướng máy như điện thoại
    pg = await (b.new_page(viewport={'width': kich[0], 'height': kich[1]}, user_agent=ua, is_mobile=di_dong, has_touch=di_dong) if ua else b.new_page(viewport={'width': kich[0], 'height': kich[1]}))
    if init: await pg.add_init_script(init)
    pg._loi = []
    pg._req = []
    pg.on('request', lambda r: pg._req.append(r.url))
    pg.on('pageerror', lambda e: pg._loi.append(str(e)[:200]))

    async def api(route):
        req = route.request
        if req.method == 'OPTIONS':
            return await route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type'})
        if req.method == 'POST' and ('api=1' in req.url or 'api.mirafilm.vn' in req.url):
            d = json.loads(req.post_data or '{}')
            giu = PHIEN_GIA.get('giu_lenh')   # (tên lệnh, asyncio.Event): giữ câu trả lời tới khi bài thử cho đi
            if giu and giu[0] in (d.get('args') or []): await giu[1].wait()
            if PHIEN_GIA.get('tre'):   # giả lập mạng chậm (giây)
                await asyncio.sleep(PHIEN_GIA['tre'])
            try:
                body = {'ok': True, 'd': gia_lap(d.get('fn'), d.get('args') or [])}
                cu = PHIEN_GIA.get('giu_cu')   # như giu_lenh nhưng tính câu trả lời ngay rồi mới giữ: câu cũ về muộn
                if cu and cu[0] in (d.get('args') or []): body = json.loads(json.dumps(body)); await cu[1].wait()
            except ValueError as x:
                body = {'ok': False, 'err': str(x), **({'can': 'ma2'} if isinstance(x, CanMa) else {})}
            except ConnectionError:   # giả lập mất mạng
                return await route.abort()
        elif '/album/' in req.url and 'album' in PHIEN_GIA:   # 27/12 album đủ 4 thẻ, danh sách tệp đổi được giữa chừng
            gn_gia = PHIEN_GIA['album'].get('gn', 0)
            if PHIEN_GIA.get('album_giu'): PHIEN_GIA['album_giu'][0].set(); await PHIEN_GIA['album_giu'][1].wait()   # giữ câu trả lời tới khi bài thử cho đi
            body = {'ok': True, 'd': {'luc': '2026-12-27 14:20:00', 'phong': PHIEN_GIA['album'].get('phong', 'The Pop Art'), 'het': '2027-01-03', 'bat_st': True, 'st': {'toi_da': 3}, 'bat_gy': True, 'gy': False, 'bat_gn': True, 'gn': gn_gia, 'kq': PHIEN_GIA['album'].get('kq', {'loai': 'pb', 'da': ''}), 'file': [{'t': t, 'kb': 1} for t in PHIEN_GIA['album']['tep']]}}
        elif '/album/' in req.url and 'sb_ghep' in PHIEN_GIA:   # 23/12 album selfbooth: PHIEN_GIA['sb_ghep'] = có ảnh ghép khung chưa
            body = {'ok': True, 'd': {'luc': '2026-12-23 14:20:00', 'phong': 'The Drama', 'het': '2026-12-30', 'gy_sb': True, 'file': [{'t': t, 'kb': 1} for t in ('anh1.jpg', 't-anh1.jpg') + (('ghep.jpg',) if PHIEN_GIA['sb_ghep'] else ())]}}
        elif '/album/' in req.url:   # trang tai anh /anh/: album gia lap
            body = {'ok': True, 'd': {'luc': '2026-12-02 20:02:00', 'phong': 'The Spotlight', 'het': '2026-12-09', 'file': [{'t': t, 'kb': 1} for t in ('anh1.jpg', 'anh2.jpg', 'ghep.jpg', 'hau-truong.mp4', 'video-anh.mp4') + (('t-anh1.jpg', 't-anh2.jpg', 't-anh3.jpg', 'nho.jpg', 'hieu-ung.mp4') if PHIEN_GIA.get('tnho') else ())], 'bat_st': True, 'st': dict(ST_GIA['st']), **({'vien': ST_GIA['vien']} if ST_GIA.get('vien') else {})}}
        elif '/story-len/' in req.url and req.method == 'PUT':   # 10/12 khách gửi ảnh đã chỉnh
            ST_GIA['st']['kf'] = ST_GIA['st'].get('kf', 0) + 1; ST_GIA.setdefault('len', []).append(req.url.split('/')[-1])
            body = {'ok': True, 'so': ST_GIA['st']['kf'], 'ten': 'k%d.jpg' % ST_GIA['st']['kf']}
        elif '/f/' in req.url or '/story/' in req.url or '/goi-y/' in req.url:
            if PHIEN_GIA.get('tre_ghep') and req.url.split('?')[0].endswith('/ghep.jpg'):   # 13/12 giả lập ảnh ghép tải chậm
                await asyncio.sleep(PHIEN_GIA['tre_ghep'])
            anh = sorted(f for f in os.listdir(os.path.join(GOC, 'anh')) if f.endswith('.jpg'))[0]
            return await route.fulfill(status=200, content_type='image/jpeg', body=open(os.path.join(GOC, 'anh', anh), 'rb').read(), headers=dict({'Access-Control-Allow-Origin': req.headers.get('origin') or '*', 'Access-Control-Allow-Credentials': 'true'} if '/story/' in req.url else {'Access-Control-Allow-Origin': '*'}, **({'Content-Disposition': 'attachment; filename="mirafilm-' + req.url.split('/')[-1].split('?')[0] + '"'} if 'tai=1' in req.url else {})))
        else:
            body = {'loi': 'gia lap'}
        goc = req.headers.get('origin') or '*'   # trang /booth/ gửi kèm cookie → phải trả đúng origin + Allow-Credentials như máy chủ thật
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(body), headers={'Access-Control-Allow-Origin': goc, 'Access-Control-Allow-Credentials': 'true'})
    await pg.route('https://script.google.com/**', api)
    await pg.route('https://api.mirafilm.vn/**', api)   # máy chủ Cloudflare (may_chu_booth)
    for host in ('https://challenges.cloudflare.com/**', 'https://static.cloudflareinsights.com/**', 'https://cdn.jsdelivr.net/**', 'https://lh3.googleusercontent.com/**', 'https://drive.google.com/**'):
        await pg.route(host, lambda r: r.abort())
    await pg.add_init_script("try{if(!sessionStorage.getItem('_kt')){sessionStorage.setItem('_kt','1');localStorage.clear();localStorage.setItem('mf_lang','%s')}}catch(e){}" % lang)   # xoá 1 lần/trang, tải lại vẫn giữ (kiểm thử mở từ bộ nhớ)
    await pg.goto('http://127.0.0.1:%d%s' % (CONG, duong))
    await pg.wait_for_timeout(1200)
    if duong == '/booth/' and not PHIEN_GIA.get('ban_do'): await pg.evaluate('window.sangBanDo=null')   # 24/12: các bài thử cũ ở lại /booth; việc mở Bản đồ trước thử riêng ở ban_do.py
    return pg


UA_IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
UA_AND = 'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'




async def moMuc(pg, tab, k):   # 24/12 mục thu gọn (booth/muc-gon.js): mở 1 mục như bấm vào dòng
    if await pg.evaluate("([t,k]) => MG_MO[t] !== k", [tab, k]): await pg.click('#mgD-%s-%s' % (tab, k))
    await pg.wait_for_timeout(150)


async def chup(pg, ten, ca_trang=True):
    if LUU_ANH:
        os.makedirs('/tmp/kiem-thu', exist_ok=True)
        await pg.screenshot(path='/tmp/kiem-thu/%s.png' % ten, full_page=ca_trang)


async def chongSpam(b):   # 26/12: ô Turnstile giả. Mã chỉ có khi khách chạm / sau khi ô tự thử lại, trang phải đợi chứ không gửi thiếu mã
    print('Chống spam lúc đặt lịch, lấy số')
    gia = """window.turnstile={remove:function(o){for(var k in o)o[k]=function(){}},render:function(d,o){   // ô bị gỡ thì không trả mã nữa, như thật
      var i=document.createElement('button');i.id='o-gia';i.textContent='Verify';i.style.cssText='display:none;width:300px;height:65px';d.innerHTML='';d.appendChild(i);
      i.onclick=function(){i.style.display='none';o['after-interactive-callback']&&o['after-interactive-callback']();o.callback('MA-CHAM')};
      if(KIEU==='cham')setTimeout(function(){i.style.display='inline-block';o['before-interactive-callback']&&o['before-interactive-callback']()},200);
      if(KIEU==='loi'){setTimeout(function(){o['error-callback']&&o['error-callback']('300030')},200);setTimeout(function(){o.callback('MA-LAI')},2500)}
      if(KIEU==='cam')setTimeout(function(){o['error-callback']&&o['error-callback']('110200')},100);
      if(KIEU==='khong')setTimeout(function(){o['unsupported-callback']&&o['unsupported-callback']()},100);
      if(KIEU==='tre')setTimeout(function(){o.callback('MA-TRE')},3000);
      return o}};"""
    async def dien(kieu, rong=390, lang='vi'):
        pg = await trang(b, '/dat-lich/?cn=CN2', kich=(rong, 844), lang=lang, init="var KIEU='%s';" % kieu + gia); pg._ts = []
        async def g(route):
            d = json.loads(route.request.post_data or '{}') if route.request.method == 'POST' else {}
            if d.get('fn') != 'dlDat': return await route.fallback()
            pg._ts.append(d.get('ts', ''))
            await route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps({'ok': True, 'd': {'tok': 'CHO'}} if d.get('ts') else {'ok': False, 'ts': True, 'err': 'Đang xác minh chống spam'}))
        await pg.route('**/*api=1*', g)
        await pg.click('.slot'); await pg.fill('#ten', 'Khách'); await pg.fill('#sdt', '0900000000'); await pg.check('#ok'); await pg.check('#okdl'); await pg.click('#go')
        return pg
    for rong, lang in ((320, 'vi'), (390, 'en')):
        pg = await dien('cham', rong, lang); await pg.wait_for_timeout(1000); await pg.focus('#ten'); await pg.focus('#sdt'); await pg.wait_for_timeout(6000)   # khách chạm lại ô nhập trong lúc chờ: không được xoá ô xác minh đang hiện
        kt(not pg._ts, 'phải chạm ô xác minh: sau 7 giây trang vẫn đợi khách, chưa gửi thiếu mã (%d %s)' % (rong, lang))
        o = await pg.evaluate("(function(){var d=document.getElementById('mf-ts'),r=d.getBoundingClientRect(),i=document.getElementById('o-gia');if(!i)return null;var n=i.getBoundingClientRect(),x=document.elementFromPoint(n.x+n.width/2,n.y+n.height/2);return {t:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&n.left>=r.left&&n.right<=r.right,c:x===i,w:document.documentElement.scrollWidth<=innerWidth,s:d.innerText}})()")
        kt(bool(o) and o['t'] and o['c'] and o['w'] and ('Tap the box' if lang == 'en' else 'Chạm vào ô') in o['s'], 'thẻ xác minh nằm gọn trong màn, chạm được, có lời nhắc (%d %s)' % (rong, lang)); await chup(pg, 'chong-spam-%d-%s' % (rong, lang), False)
        if o and o['c']: await pg.click('#o-gia'); await pg.wait_for_timeout(1500)
        kt(pg._ts == ['MA-CHAM'] and 't=CHO' in pg.url, 'chạm xong là đặt được luôn, không phải bấm lại (%d %s) %s' % (rong, lang, pg._ts)); kt(not pg._loi, 'không lỗi JS %s' % pg._loi); await pg.close()
    pg = await dien('loi'); await pg.wait_for_timeout(4500)
    kt(pg._ts == ['MA-LAI'] and 't=CHO' in pg.url, 'lỗi mạng lúc xác minh: đợi ô tự thử lại rồi mới gửi %s' % pg._ts); await pg.close()
    pg = await dien('khong', lang='en'); await pg.wait_for_timeout(3000)
    kt('Safari or Chrome' in await pg.inner_text('#app') and 'xác minh' not in await pg.inner_text('#app'), 'trình duyệt không xác minh được → chỉ cách mở Safari / Chrome, bản tiếng Anh không lẫn tiếng Việt'); await pg.close()
    pg = await dien('cam'); await pg.wait_for_timeout(2500)
    kt('Safari hay Chrome' in await pg.inner_text('#app') and not await pg.locator('#go').is_disabled(), 'lỗi thử lại cũng vô ích → báo ngay, không bắt khách đợi 20 giây'); await pg.close()
    pg = await trang(b, '/loyalty/', init="var KIEU='tre';" + gia); ts = []
    pg.on('request', lambda q: ts.append(json.loads(q.post_data).get('ts', '')) if q.method == 'POST' and 'btKq' in (q.post_data or '') else None)
    await pg.wait_for_timeout(400); await pg.fill('#sdt', '0900000000'); await pg.click('#go'); await pg.wait_for_timeout(5500)
    kt(ts[:1] == ['MA-TRE'], '/loyalty/: mã về sau 3 giây vẫn dùng được, không bị ô kế tiếp xoá mất %s' % ts); await pg.close()


async def phongAnhMau(b):   # 29/12: ảnh mẫu phóng trong khung như Phiên chụp ở /booth; cử chỉ chạm thật qua CDP
    TT = "(()=>{const k=document.querySelector('.lbK');if(!k)return null;const i=k.querySelector('img'),m=new DOMMatrix(getComputedStyle(i).transform),a=k.getBoundingClientRect(),r=i.getBoundingClientRect(),n=[...document.querySelectorAll('.lb .lbtn')].map(x=>x.getBoundingClientRect());return {s:+m.a.toFixed(2),x:Math.round(m.e),y:Math.round(m.f),so:document.querySelector('.lb .row span').textContent.split('| ').pop(),cx:a.left+a.width/2,cy:a.top+a.height/2,trong:r.left>=a.left-1&&r.right<=a.right+1&&r.top>=a.top-1&&r.bottom<=a.bottom+1,cat:getComputedStyle(k).overflow==='hidden',nut:n.length===3&&n.every(x=>x.left>=0&&x.top>=0&&x.right<=innerWidth&&x.bottom<=innerHeight),trang:visualViewport.scale}})()"
    async def mot(ten, u, mo=()):
        pg = await trang(b, u); cdp = await pg.context.new_cdp_session(pg)
        async def cham(*buoc):   # mỗi bước là danh sách điểm chạm; [] là nhấc hết tay
            truoc = 0
            for d in buoc:
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd' if len(d) < truoc else 'touchStart' if len(d) > truoc else 'touchMove', 'touchPoints': [{'x': x, 'y': y, 'id': k} for k, (x, y) in enumerate(d)]}); truoc = len(d)
            await pg.wait_for_timeout(330)
        for m in mo: await pg.click(m, timeout=5000)
        await pg.wait_for_selector('[data-lb]', timeout=5000)
        await pg.evaluate("document.querySelector('[data-lb]').scrollIntoView({block:'center',behavior:'instant'})"); r = await pg.evaluate("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector('[data-lb]').getBoundingClientRect())")
        await cham([(r[0] - 30, r[1]), (r[0] + 30, r[1])], []); z = await pg.evaluate(TT)
        kt(z and z['so'].startswith('1/') and z['s'] == 1 and z['trong'] and z['cat'] and z['nut'], '29/12 ảnh mẫu %s: chụm lên ảnh nhỏ thì mở trình xem, ảnh vừa khung %s' % (ten, z))
        if not z: return await pg.close()
        x, y = z['cx'], z['cy']
        await cham([(x - 40, y), (x + 40, y)], [(x - 80, y), (x + 80, y)], [(x - 120, y), (x + 120, y)], []); z = await pg.evaluate(TT)
        kt(z['s'] == 3 and z['nut'] and z['trang'] == 1, '29/12 ảnh mẫu %s: chụm phóng 3 lần trong khung, trang và nút đứng yên %s' % (ten, z))
        await cham([(x, y)], [(x - 60, y)], [(x - 100, y)], []); z2 = await pg.evaluate(TT)
        kt(z2['x'] == z['x'] - 100 and z2['so'] == z['so'], '29/12 ảnh mẫu %s: đang phóng thì 1 ngón kéo ảnh, không nhảy ảnh khác %s' % (ten, z2))
        await pg.click('[data-lbs="1"]'); z = await pg.evaluate(TT)
        kt(z['s'] == 1 and z['so'].startswith('2/'), '29/12 ảnh mẫu %s: sang ảnh khác thì về cỡ thường %s' % (ten, z))
        await cham([(x, y)], [(x - 50, y)], [(x - 90, y)], []); z = await pg.evaluate(TT); kt(z['so'].startswith('3/'), '29/12 ảnh mẫu %s: cỡ thường thì vuốt ngang chuyển ảnh %s' % (ten, z))
        for muc in (2.5, 1):   # chạm 2 lần: phóng, rồi thu
            for _ in range(2): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x + 20, 'y': y}]}); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            await pg.wait_for_timeout(500); z = await pg.evaluate(TT); kt(z['s'] == muc and z['so'].startswith('3/'), '29/12 ảnh mẫu %s: chạm 2 lần → %s lần %s' % (ten, muc, z))
        await pg.mouse.dblclick(x, y); await pg.wait_for_timeout(330); z = await pg.evaluate(TT); kt(z['s'] == 2.5, '29/12 ảnh mẫu %s: máy tính bấm đúp phóng 2,5 lần %s' % (ten, z))
        if ten == 'lấy số':   # bảng số tự làm mới mỗi 12 giây không được làm mất chỗ đang xem
            await pg.wait_for_timeout(12500); z = await pg.evaluate(TT); kt(z and z['s'] == 2.5, '29/12 ảnh mẫu lấy số: bảng số làm mới, ảnh vẫn đang phóng %s' % z)
        await pg.keyboard.press('Escape'); kt(not await pg.evaluate("document.querySelector('.lb')") and not pg._loi, '29/12 ảnh mẫu %s: Esc đóng, không lỗi JS %s' % (ten, pg._loi)); await pg.close()
    await asyncio.gather(mot('phòng', '/phong/the-elevator/'), mot('đặt lịch', '/dat-lich/?cn=CN1', ('[data-p="1"]', '#smt')), mot('lấy số', '/lay-so/?cn=CN1&k=1234', ('[data-p="1"]',)))


async def kiem_cho_mang(b):   # 02/01/2027: chốt ca gửi lúc mất mạng rồi sửa số, máy đầy bộ nhớ, phiếu đã gửi mà máy còn nháp cũ
    giu = dict(PHIEN_GIA); k = 'mfcc|CN1|2026-12-04|Ca 2'
    for x in list(PHIEN_GIA): PHIEN_GIA.pop(x)
    PHIEN_GIA.update({'tok': '', 'phaiDoi': False, 'ql': False, 'chi': []})
    pg = await trang(b, '/nhan-vien/')
    async def vao(): await pg.wait_for_selector('#fDN', state='visible'); await pg.fill('#em', 'NV01'); await pg.fill('#mk', 'Matkhau123'); await pg.click('#nDN'); await pg.wait_for_timeout(800)
    await vao()
    async def lai(): PHIEN_GIA['tok'] = ''; await pg.evaluate("Object.keys(localStorage).filter(k => !/^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); await pg.reload(); await vao()
    async def mo(): await pg.evaluate("document.querySelector('#thanh [data-t=tabChot]').click(); ChotCa.mo()"); await pg.wait_for_timeout(500)
    async def dien(i, v): await pg.fill(i, str(v)); await pg.press(i, 'Tab'); await pg.wait_for_timeout(120)
    async def bam(n=2):
        for _ in range(n): await pg.evaluate("document.getElementById('ccGui').click()"); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(400)
    async def bao(): return await pg.evaluate("document.getElementById('mfToast').textContent")
    async def hop(): return json.loads(await pg.evaluate("localStorage.getItem('mfcc_hop') || '[]'"))
    async def nhap(): return json.loads(await pg.evaluate("k => localStorage.getItem(k) || 'null'", k))
    async def co_mang(): PHIEN_GIA['matMang'] = False; await pg.evaluate("window.dispatchEvent(new Event('online'))"); await pg.wait_for_timeout(600)
    async def moi():   # ca trống, gửi 8.000.000 lúc mất mạng
        PHIEN_GIA.pop('cc', None); PHIEN_GIA['matMang'] = True; await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); await mo()
        await dien('#ccNhan', 8000000); await dien('#ccDT', 100000); await dien('#ccBG', 8100000); await bam()
    await moi(); kt(len(await hop()) == 1 and 'Mất mạng' in await bao(), 'chờ mạng: gửi lúc mất mạng thì giữ trong máy')
    await pg.locator('#tabChot [data-viec="F"]').check(); await pg.wait_for_timeout(100); kt((await hop())[0]['v']['viec'].get('F') is True, 'chờ mạng: tick thêm việc trong ca → bản chờ gửi đổi theo')
    await co_mang(); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8100000 and PHIEN_GIA['cc']['viec'].get('F') is True and not await hop() and await nhap() is None, 'chờ mạng: không sửa gì → có mạng tự gửi, hết nháp')
    await moi(); await dien('#ccBG', 8105000); await pg.fill('#ccGT', 'Thừa 5k khách không lấy'); t = await pg.inner_text('#tabChot')
    kt('Số vừa sửa chưa gửi' in t and 'tự gửi lại khi có mạng' not in t, 'chờ mạng: sửa số sau khi gửi → báo số mới chưa gửi')
    await pg.evaluate("h => { const a = JSON.parse(localStorage.getItem('mfcc_hop')); a.push(Object.assign({}, a[0], { ca: 'Ca thử' })); localStorage.setItem('mfcc_hop', JSON.stringify(a)); }", ''); nghe = "() => { window.__b = []; new MutationObserver(() => window.__b.push(document.getElementById('mfToast').textContent)).observe(document.getElementById('mfToast'), { childList: true, characterData: true, subtree: true }); }"
    await pg.evaluate(nghe); await co_mang(); con = await hop(); t = ' '.join(await pg.evaluate('window.__b'))
    kt([x['ca'] for x in con] == ['Ca 2'] and (await nhap())['banGiao'] == 8105000 and 'chưa gửi vì bạn đã sửa số' in t and 'Đã gửi chốt ca Ca thử' in await bao() and 'đã sửa số' in await bao(), 'chờ mạng: có mạng lại → không gửi số cũ, giữ số mới, ca khác vẫn gửi (%s)' % t)
    PHIEN_GIA.pop('cc', None); await mo(); kt(await pg.input_value('#ccBG') == '8.105.000', 'chờ mạng: mở lại vẫn còn số mới'); await bam()
    kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8105000 and not await hop(), 'chờ mạng: bấm Gửi lại → máy chủ nhận số mới, hết bản chờ')
    await moi(); await dien('#ccBG', 8105000); await dien('#ccBG', 8100000); await co_mang(); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8100000 and not await hop(), 'chờ mạng: sửa rồi trả về số cũ → tự gửi như thường')
    # đang gửi: khoá ô; sang ca khác thì không xoá nhầm nháp ca khác
    PHIEN_GIA['ccThem'] = {'moCa': [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': c, 'gio': ''} for c in ('Ca 2', 'Ca 3')]}
    await moi(); PHIEN_GIA['matMang'] = False; PHIEN_GIA['giu_lenh'] = ('ccGui', asyncio.Event()); await bam()
    kt(await pg.evaluate("document.getElementById('ccBG').readOnly && document.getElementById('ccNhan').readOnly"), 'chờ mạng: đang gửi thì khoá ô tiền'); await pg.evaluate("document.querySelector('#tabChot [data-viec=F]').click()"); await pg.wait_for_timeout(100)
    kt('Đang gửi' in await bao() and not await pg.locator('#tabChot [data-viec="F"]').is_checked(), 'chờ mạng: đang gửi thì chưa tick được việc')
    k3 = k.replace('Ca 2', 'Ca 3'); await pg.evaluate("k => localStorage.setItem(k.replace('Ca 2', 'Ca 3'), JSON.stringify(Object.assign(JSON.parse(localStorage.getItem(k)), { banGiao: 123000 })))", k)
    await pg.click('#tabChot [data-ca="Ca 3"]'); await pg.wait_for_timeout(500); o3 = await pg.evaluate("[document.querySelector('#tabChot .dau2 b').textContent, document.getElementById('ccBG').readOnly]")
    PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(600)
    kt('Ca 3' in o3[0] and o3[1] is False and 'Đã gửi chốt ca Ca 2' in await bao() and await nhap() is None and json.loads(await pg.evaluate("k => localStorage.getItem(k) || 'null'", k3) or 'null') is not None and await pg.input_value('#ccBG') == '123.000', 'chờ mạng: sang ca khác lúc đang gửi → xoá đúng nháp ca đã gửi, giữ số ca đang gõ %s' % (o3,))
    PHIEN_GIA.pop('ccThem'); await lai()
    # nháp đổi lúc bản chờ đang đi (cửa sổ khác, hoặc câu trả lời về muộn): không xoá im số mới
    async def doi_giua(): await moi(); PHIEN_GIA['matMang'] = False; PHIEN_GIA['giu_lenh'] = ('ccGui', asyncio.Event()); await pg.evaluate("window.dispatchEvent(new Event('online'))"); await pg.wait_for_timeout(200); await pg.evaluate("k => localStorage.setItem(k, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem(k)), { banGiao: 8120000, _choSua: 1 })))", k); PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(700)
    await doi_giua(); kt(PHIEN_GIA['cc']['banGiao'] == 8100000 and 'Nhắn quản lý sửa' in await bao() and await nhap() is None and await pg.input_value('#ccBG') == '8.100.000', 'chờ mạng: nhân viên sửa lúc bản chờ đang đi → hiện số máy chủ đã nhận, nhắc nhắn quản lý (%s)' % await bao())
    PHIEN_GIA['ql'] = True; await lai(); await doi_giua(); kt('bấm Gửi lại' in await bao() and await pg.input_value('#ccBG') == '8.120.000', 'chờ mạng: quản lý sửa lúc bản chờ đang đi → giữ số mới để gửi lại (%s)' % await bao()); PHIEN_GIA['ql'] = False; await lai()
    # nhân viên: phiếu đã gửi từ máy khác, máy này còn nháp cũ
    await moi(); PHIEN_GIA['matMang'] = False; g = dict((await hop())[0]['v'], banGiao=8200000); PHIEN_GIA['cc'] = g; await pg.evaluate("localStorage.removeItem('mfcc_hop')"); await mo()
    kt(await pg.input_value('#ccBG') == '8.200.000' and 'số đã gửi' in await bao() and await nhap() is None, 'chờ mạng: ca đã gửi → hiện số đã gửi, bỏ nháp cũ')
    # quản lý: phiếu đổi ở nơi khác sau khi gõ nháp thì bỏ nháp; phiếu không đổi (kể cả thêm khoản chi) thì giữ nháp
    PHIEN_GIA['ql'] = True; await lai(); await mo(); await dien('#ccBG', 8150000); PHIEN_GIA['ccSua'] = '2026-12-04 18:00:00'; await mo()
    kt(await pg.input_value('#ccBG') == '8.150.000', 'chờ mạng: quản lý đang sửa dở, chỉ có khoản chi đổi → giữ số đang sửa')
    PHIEN_GIA['cc'] = dict(g, banGiao=8300000); await mo(); kt(await pg.input_value('#ccBG') == '8.300.000' and 'sửa ở nơi khác' in await bao(), 'chờ mạng: phiếu vừa đổi ở máy khác → quản lý thấy số đã lưu, không đè bằng nháp cũ')
    # quản lý, theo lỗi người soát tìm ra: số mới không được mất im, phiếu sửa ở nơi khác không bị đè
    PHIEN_GIA.pop('ccSua'); gt = 'Thừa 5k khách không lấy'; g = dict(g, banGiao=8100000)
    await moi(); PHIEN_GIA['matMang'] = False; PHIEN_GIA['rotTraLoi'] = True; await bam(); PHIEN_GIA['matMang'] = True; await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); PHIEN_GIA['matMang'] = False; await mo()
    kt(PHIEN_GIA['cc']['banGiao'] == 8100000 and await pg.input_value('#ccBG') == '8.105.000' and not await hop(), 'chờ mạng: máy chủ đã nhận mà rớt câu trả lời, quản lý sửa tiếp → mở lại vẫn còn số mới'); await bam(); kt(PHIEN_GIA['cc']['banGiao'] == 8105000, 'chờ mạng: gửi lại số mới được')
    PHIEN_GIA['cc'] = dict(g); await mo(); PHIEN_GIA['matMang'] = True; await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); await bam(); PHIEN_GIA['cc'] = dict(g, banGiao=8109000); await co_mang(); con = await hop()
    kt(PHIEN_GIA['cc']['banGiao'] == 8109000 and len(con) == 1 and 'sửa ở nơi khác' in await bao() and 'sửa ở nơi khác' in await pg.inner_text('#ccCho'), 'chờ mạng: phiếu đã đổi ở nơi khác → bản chờ không đè, có báo'); await mo(); kt(await pg.input_value('#ccBG') == '8.109.000' and not await hop(), 'chờ mạng: mở lại thấy số đã lưu, hết bản chờ')
    await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); PHIEN_GIA['cc'] = dict(g, ckDoi=50000, banGiao=8109000); await bam(); kt(PHIEN_GIA['cc']['banGiao'] == 8109000 and PHIEN_GIA['cc']['ckDoi'] == 50000 and await pg.input_value('#ccBG') == '8.109.000', 'chờ mạng: đang mở màn mà phiếu đổi ở nơi khác → bấm Gửi cũng không đè')
    # số lưu trong máy cũ hơn phiếu thật: không được dựa vào nó mà bỏ số đang sửa
    PHIEN_GIA['cc'] = dict(g); await mo(); PHIEN_GIA['matMang'] = True; await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); await bam(); await pg.evaluate("() => { for (const k of Object.keys(localStorage)) if (/^mfcc_mo/.test(k)) { const d = JSON.parse(localStorage.getItem(k)); d.ghi.v.banGiao = 8000001; localStorage.setItem(k, JSON.stringify(d)); } }")
    dut = lambda ro: ro.abort(); await pg.route('https://api.mirafilm.vn/**', dut); await mo(); await pg.unroute('https://api.mirafilm.vn/**', dut)
    kt(await pg.input_value('#ccBG') == '8.105.000' and len(await hop()) == 1, 'chờ mạng: mở lại lúc mất mạng bằng số lưu cũ → giữ nguyên số đang sửa và bản chờ'); await co_mang(); kt(PHIEN_GIA['cc']['banGiao'] == 8105000, 'chờ mạng: sau đó có mạng vẫn tự gửi')
    # giải trình 2 dòng, máy chủ ghi xong mà rớt trả lời: vẫn nhận ra phiếu của mình (máy chủ đổi ký tự điều khiển thành dấu cách)
    PHIEN_GIA['cc'] = dict(g); await mo(); await dien('#ccBG', 8105000); await pg.fill('#ccGT', 'Thừa 5k khách không lấy\nđã hỏi bạn ca trước'); PHIEN_GIA['rotTraLoi'] = True; await bam(); PHIEN_GIA['cc']['giaiTrinh'] = PHIEN_GIA['cc']['giaiTrinh'].replace('\n', ' \r\n'); await co_mang()
    kt(not await hop() and 'nơi khác' not in await bao() and 'Đã gửi' in await bao(), 'chờ mạng: giải trình 2 dòng, rớt trả lời → tự gửi lại, không báo nhầm sửa ở nơi khác (%s)' % await bao())
    # chỉ đổi người, việc ở nơi khác, số tiền y nguyên: cũng không đè
    PHIEN_GIA['cc'] = dict(g, viec={}); await mo(); PHIEN_GIA['matMang'] = True; await pg.locator('#tabChot [data-viec="F"]').check(); await bam(); PHIEN_GIA['cc'] = dict(g, viec={}, nv=['Bạn Khác']); await co_mang()
    kt(PHIEN_GIA['cc']['nv'] == ['Bạn Khác'] and len(await hop()) == 1 and 'nơi khác' in await bao(), 'chờ mạng: nơi khác chỉ đổi người → bản chờ không đè')
    # hộp chờ không ghi được lúc đó: không được gọi máy chủ liên tục
    await pg.evaluate("() => { const h = JSON.parse(localStorage.getItem('mfcc_hop')); delete h[0]._khac; localStorage.setItem('mfcc_hop', JSON.stringify(h)); }"); khac = PHIEN_GIA['cc']; PHIEN_GIA['cc'] = dict(g, viec={}); PHIEN_GIA['matMang'] = True; await lai(); await pg.wait_for_timeout(400); PHIEN_GIA['cc'] = khac; await pg.evaluate("() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mfcc_hop') throw new Error('QuotaExceeded'); return window.__set.call(this, k, v); }; }")
    dem = []; nghe2 = lambda rq: dem.append(1) if 'api.mirafilm.vn' in rq.url and 'ccMo' in (rq.post_data or '') else None; pg.on('request', nghe2); await co_mang(); await pg.wait_for_timeout(800); pg.remove_listener('request', nghe2); await pg.evaluate("() => { Storage.prototype.setItem = window.__set; }")
    kt(0 < len(dem) <= 4 and PHIEN_GIA['cc']['nv'] == ['Bạn Khác'], 'chờ mạng: máy đầy, phiếu đổi ở nơi khác → không hỏi máy chủ liên tục (%d lần)' % len(dem))
    # tick nhiều việc, đổi người sau khi rớt trả lời vẫn nhận ra phiếu của mình
    PHIEN_GIA['cc'] = dict(g, viec={}); await pg.evaluate("localStorage.removeItem('mfcc_hop')"); await mo(); PHIEN_GIA['rotTraLoi'] = True; await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); await bam(); PHIEN_GIA['matMang'] = True
    for _ in range(8): await pg.locator('#tabChot [data-viec="F"]').click(); await pg.wait_for_timeout(60)
    await pg.locator('#tabChot [data-viec="F"]').check(); await co_mang(); kt(PHIEN_GIA['cc']['viec'].get('F') is True and not await hop() and 'Đã gửi' in await bao(), 'chờ mạng: tick nhiều lần sau khi rớt trả lời → vẫn gửi được (%s)' % await bao())
    # quản lý: máy chủ từ chối hẳn lúc app mới hỏi phiếu thì giữ bản chờ, không hứa tự gửi
    PHIEN_GIA.pop('cc', None); await moi(); PHIEN_GIA['moTuChoi'] = 'Chỉ sửa được ca trong 3 ngày gần nhất'; await co_mang(); t = await pg.inner_text('#ccCho'); kt(len(await hop()) == 1 and '3 ngày gần nhất' in t and 'mở Chốt ca xem lại' in t and 'tự thử lại' not in t, 'chờ mạng: máy chủ từ chối lúc hỏi phiếu → giữ lại, nói đúng lý do'); PHIEN_GIA.pop('moTuChoi')
    # CN2 sửa tay đổi tiền quá mức trần: gửi đúng số máy chủ sẽ lưu, rớt trả lời rồi sửa tiếp vẫn còn số mới
    PHIEN_GIA['ccThem'] = {'cn2': True, 'ckTD': True, 'sb': {'tm': 0, 'ck': 1390000}, 'doiTien': {'t': 1260000, 'ds': [], 'tong': 3480000, 'n': 26, 'may': 2220000, 'mayN': 17, 'coc': 0, 'cocN': 0, 'hd': 3370000, 'hdN': 24, 'hdMG': [], 'caNhan': 0}}
    await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); PHIEN_GIA.pop('cc', None); PHIEN_GIA['matMang'] = False; await mo(); await dien('#ccNhan', 8000000); await dien('#ccDT', 100000); await pg.click('#ccTayMo'); await dien('#ccTay', 2000000); await dien('#ccBG', 6840000); await pg.fill('#ccGT', gt); PHIEN_GIA['rotTraLoi'] = True; await bam()
    tay = PHIEN_GIA.get('cc', {}).get('ckTay'); PHIEN_GIA['cc'] = dict(PHIEN_GIA['cc'], ckDoi=1260000, ckTay=1, doiTD=1); PHIEN_GIA['matMang'] = True; await dien('#ccBG', 6845000); PHIEN_GIA['matMang'] = False; await mo(); kt(tay == 1260000 and await pg.input_value('#ccBG') == '6.845.000', 'chờ mạng: CN2 sửa tay quá mức trần → nhận đúng phiếu của mình (%s)' % tay)
    # người khác trả ô đổi tiền về máy tự tính trong lúc bản sửa tay còn chờ: không đè
    await mo(); PHIEN_GIA['matMang'] = True; await dien('#ccBG', 6840000); await bam(); PHIEN_GIA['cc'] = {x: y for x, y in dict(PHIEN_GIA['cc'], ckDoi=0).items() if x != 'ckTay'}; await co_mang(); kt(len(await hop()) == 1 and 'nơi khác' in await bao() and PHIEN_GIA['cc']['ckDoi'] == 0, 'chờ mạng: nơi khác trả đổi tiền về máy tự tính → bản sửa tay không đè (%s)' % await bao())
    PHIEN_GIA['cc'] = dict(PHIEN_GIA['cc'], ckDoi=1260000, ckTay=1); await pg.evaluate("localStorage.removeItem('mfcc_hop')"); await mo()
    await dien('#ccBG', 6840000); await dien('#ccTay', 1250000); kt('chưa gửi' in await pg.inner_text('#ccCho'), 'chờ mạng: chỉ sửa ô đổi tiền cũng báo chưa gửi'); PHIEN_GIA.pop('ccThem')
    PHIEN_GIA['ql'] = False; await lai()
    # hết phiên, máy chủ bảo thử lại thì giữ bản chờ; đã có phiếu thì nói rõ
    await moi(); PHIEN_GIA['ccTuChoi'] = 'Chưa đọc được lịch ca – thử lại sau ít phút'; await co_mang(); kt(len(await hop()) == 1, 'chờ mạng: máy chủ bảo thử lại → giữ bản chờ'); PHIEN_GIA['ccTuChoi'] = 'Ca này đã gửi chốt ca – chỉ quản lý được sửa'; await co_mang(); kt(not await hop() and 'đã được gửi từ trước' in await bao(), 'chờ mạng: ca đã có phiếu → nói rõ, hết bản chờ'); PHIEN_GIA.pop('ccTuChoi')
    # ca đầu máy chủ cứ bảo thử lại: ca sau vẫn được gửi, màn nói đúng lý do
    await moi(); await pg.evaluate("() => { const x = JSON.parse(localStorage.getItem('mfcc_hop'))[0]; localStorage.setItem('mfcc_hop', JSON.stringify([x, Object.assign({}, x, { ca: 'Ca B' })])); }"); PHIEN_GIA['ccTuChoiCa'] = ('Ca 2', 'Khoản chi trong ca đang thay đổi, thử gửi lại'); await co_mang(); await pg.wait_for_timeout(400)
    kt([x['ca'] for x in await hop()] == ['Ca 2'] and 'Khoản chi trong ca' in await pg.inner_text('#ccCho'), 'chờ mạng: ca đầu bị bảo thử lại → ca sau vẫn gửi, dải nói đúng lý do'); PHIEN_GIA.pop('ccTuChoiCa'); await co_mang(); kt(not await hop(), 'chờ mạng: hết lỗi thì ca đầu tự gửi')
    # máy chủ trả trang lỗi lúc bấm Gửi: giữ lại để gửi sau, không báo tiếng Anh
    await moi(); await pg.evaluate("localStorage.removeItem('mfcc_hop')"); PHIEN_GIA['matMang'] = False; await mo(); loi502 = lambda ro: ro.fulfill(status=502, content_type='text/html', body='<html>502</html>'); await pg.route('https://api.mirafilm.vn/**', loi502); await bam(); await pg.unroute('https://api.mirafilm.vn/**', loi502)
    kt(len(await hop()) == 1 and 'Mất mạng giữa chừng' in await bao(), 'chờ mạng: máy chủ trả trang lỗi → giữ lại, báo tiếng Việt (%s)' % await bao()); await co_mang(); kt(PHIEN_GIA.get('cc') is not None and not await hop(), 'chờ mạng: máy chủ chạy lại thì tự gửi')
    await moi(); await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); await bam(); await pg.fill('#ccGT', gt + ' lúc 16:40'); kt('Số vừa sửa chưa gửi' in await pg.inner_text('#ccCho'), 'chờ mạng: chỉ sửa câu giải trình → dải báo đổi ngay')
    # ca bị giữ nằm giữa: câu nhắc không bị các câu Đã gửi đè
    await pg.evaluate("() => { const x = JSON.parse(localStorage.getItem('mfcc_hop'))[0], m = c => Object.assign({}, x, { ca: c }); localStorage.setItem('mfcc_hop', JSON.stringify([m('Ca A'), x, m('Ca B')])); }"); await co_mang(); kt([x['ca'] for x in await hop()] == ['Ca 2'] and 'Ca B' in await bao() and 'đã sửa số' in await bao(), 'chờ mạng: 3 ca chờ, ca giữa đã sửa → câu nhắc còn ở câu báo cuối')
    # app bị tắt hẳn lúc đang gửi, máy chủ chưa nhận: mở lại có nhắc, vào Chốt ca có dải. Đang gửi bình thường hoặc bị từ chối thì không nhắc
    ngay = await pg.evaluate("new Date(Date.now() + 252e5).toISOString().slice(0, 10)"); await moi(); await pg.evaluate("localStorage.removeItem('mfcc_hop')"); PHIEN_GIA['matMang'] = False; await mo(); PHIEN_GIA['giu_lenh'] = ('ccGui', asyncio.Event()); await bam()
    dang = await nhap(); kt(dang.get('_dang') == 1 and await pg.inner_text('#ccCho') == '', 'chờ mạng: đang gửi bình thường thì không báo lần gửi trước chưa xong'); PHIEN_GIA['ccTuChoi'] = 'Còn LỆCH – ghi giải trình trước khi gửi'; PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(600)
    kt('Còn LỆCH' in await bao() and '_dang' not in await nhap() and await pg.inner_text('#ccCho') == '', 'chờ mạng: máy chủ từ chối → báo lý do, không nhắc chưa xong'); PHIEN_GIA.pop('ccTuChoi')
    await pg.evaluate("([k, n, v]) => { localStorage.setItem(k, v); localStorage.setItem(k.replace('2026-12-04', n), v); }", [k, ngay, json.dumps(dang)])
    await lai(); t = await bao(); await pg.evaluate("([k, n]) => localStorage.removeItem(k.replace('2026-12-04', n))", [k, ngay]); await mo(); kt('trước đó chưa xong' in t and 'Lần gửi trước chưa xong' in await pg.inner_text('#ccCho') and await pg.input_value('#ccBG') == '8.100.000', 'chờ mạng: app bị tắt lúc đang gửi → mở lại có nhắc, còn đủ số (%s)' % t); await bam(); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8100000 and await pg.inner_text('#ccCho') == '', 'chờ mạng: bấm Gửi lại là xong, hết nhắc')
    # Codex 02/01: bỏ câu trả lời đã chọn cũng là sửa
    await moi(); await dien('#ccBG', 8050000)
    for q, v in (('dem', 'co'), ('hoan', 'khong'), ('coc', 'khong'), ('pk', 'co'), ('ly', 'Chưa rõ')): await pg.evaluate("([q, v]) => document.querySelector(`[data-hoi=\"${q}\"][data-gt=\"${v}\"]`).click()", [q, v]); await pg.wait_for_timeout(60)
    await bam(); kt((await hop())[0]['v'].get('hoi', {}).get('pk') == 'co', 'chờ mạng: lệch lớn, đủ câu trả lời thì vào hộp chờ'); await pg.click('[data-hoi="pk"][data-gt="khong"]'); await co_mang(); kt(PHIEN_GIA.get('cc') is None and len(await hop()) == 1 and 'Số vừa sửa chưa gửi' in await pg.inner_text('#ccCho'), 'chờ mạng: bỏ câu trả lời phụ kiện → không tự gửi bản cũ')
    # quản lý để lại bản sửa trên máy chung, nhân viên vào mở ca đã khoá
    PHIEN_GIA['ql'] = True; PHIEN_GIA['matMang'] = False; await lai(); await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); PHIEN_GIA['cc'] = dict(g); await mo(); await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); PHIEN_GIA['matMang'] = True; await bam(); await dien('#ccBG', 8106000)
    PHIEN_GIA['ql'] = False; await lai(); PHIEN_GIA['matMang'] = False; await mo(); t = await pg.input_value('#ccBG'); await co_mang(); kt(t == '8.100.000' and PHIEN_GIA['cc']['banGiao'] == 8100000 and len(await hop()) == 1 and (await nhap() or {}).get('banGiao') == 8106000, 'chờ mạng: nhân viên mở ca đã gửi trên máy chung → thấy phiếu đã lưu, bản sửa của quản lý còn nguyên (%s)' % t)
    PHIEN_GIA['ql'] = True; await lai(); await mo(); kt(await pg.input_value('#ccBG') == '8.106.000', 'chờ mạng: quản lý vào lại thấy số đang sửa'); await bam(); kt(PHIEN_GIA['cc']['banGiao'] == 8106000 and not await hop(), 'chờ mạng: quản lý gửi được số đó'); PHIEN_GIA['ql'] = False; await lai()
    # máy chung, bản chờ do tài khoản khác bấm Gửi: tài khoản này bị từ chối thì không bỏ bản của người đó
    await moi(); await pg.evaluate("() => { const h = JSON.parse(localStorage.getItem('mfcc_hop')); h[0]._ai = 'ai-khac'; localStorage.setItem('mfcc_hop', JSON.stringify(h)); }"); PHIEN_GIA['ccTuChoi'] = 'Bạn chỉ chốt được ca mình đang làm'; await co_mang(); kt(len(await hop()) == 1 and 'người đã bấm Gửi' in await bao(), 'chờ mạng: bản chờ của người khác bị từ chối → giữ lại, báo đúng người (%s)' % await bao())
    await pg.evaluate("() => { const h = JSON.parse(localStorage.getItem('mfcc_hop')); delete h[0]._ai; localStorage.setItem('mfcc_hop', JSON.stringify(h)); }"); await co_mang(); kt(not await hop() and 'bị từ chối' in await bao(), 'chờ mạng: bản chờ của chính mình bị từ chối → báo và bỏ như cũ'); PHIEN_GIA.pop('ccTuChoi')
    # nhân viên mất mạng mở ca bằng bản lưu màn của quản lý (ghi chưa khoá): vẫn khoá vì đã có phiếu
    PHIEN_GIA['cc'] = dict(g); await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); await mo(); await pg.evaluate("() => { for (const k of Object.keys(localStorage)) if (/^mfcc_mo/.test(k)) { const d = JSON.parse(localStorage.getItem(k)); d.khoa = false; localStorage.setItem(k, JSON.stringify(d)); } }")
    await pg.route('https://api.mirafilm.vn/**', dut); await mo(); await pg.unroute('https://api.mirafilm.vn/**', dut); kt(await pg.is_disabled('#ccBG') and await pg.locator('#ccGui').count() == 0, 'chờ mạng: nhân viên mất mạng mở ca đã có phiếu → vẫn khoá')
    # bộ nhớ đầy
    await moi(); await pg.evaluate("() => { localStorage.setItem('mfcc_mo|CN1|2026-01-01|Ca 1', '1'); window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^mfcc\\|/.test(k) && (window.__day || localStorage.getItem('mfcc_mo|CN1|2026-01-01|Ca 1'))) throw new Error('QuotaExceeded'); return window.__set.call(this, k, v); }; }")
    await dien('#ccBG', 8160000); kt((await nhap())['banGiao'] == 8160000 and await pg.evaluate("localStorage.getItem('mfcc_mo|CN1|2026-01-01|Ca 1')") is None, 'chờ mạng: máy đầy → dọn bản lưu cũ rồi lưu được nháp')
    await pg.evaluate("window.__day = 1"); await dien('#ccBG', 8170000); kt('Đừng đóng app' in await bao(), 'chờ mạng: máy đầy hẳn → báo chưa lưu được nháp'); await co_mang(); kt(PHIEN_GIA.get('cc') is None and await pg.input_value('#ccBG') == '8.170.000' and 'Số vừa sửa chưa gửi' in await pg.inner_text('#ccCho'), 'chờ mạng: máy đầy, sửa số rồi có mạng → không gửi số cũ')
    await lai(); PHIEN_GIA['matMang'] = False; await mo(); await co_mang(); kt(PHIEN_GIA.get('cc') is None and len(await hop()) == 1 and 'Số vừa sửa chưa gửi' in await pg.inner_text('#ccCho'), 'chờ mạng: máy đầy, sửa số rồi app bị đóng → mở lại không tự gửi số cũ')
    await pg.evaluate("() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^mfcc\\|/.test(k) && window.__day) throw new Error('QuotaExceeded'); return window.__set.call(this, k, v); }; }")
    await pg.evaluate("window.__day = 1"); await pg.locator('#tabChot [data-viec="F"]').click(); await pg.wait_for_timeout(100); await co_mang(); kt(PHIEN_GIA.get('cc') is None and len(await hop()) == 1, 'chờ mạng: mở lại khi máy vẫn đầy, tick việc → vẫn không tự gửi số cũ'); await pg.evaluate("window.__day = 0"); await pg.locator('#tabChot [data-viec="F"]').click(); await pg.wait_for_timeout(100); await co_mang(); kt(PHIEN_GIA.get('cc') is None and len(await hop()) == 1, 'chờ mạng: hết đầy, tick việc → vẫn không tự gửi số cũ')
    await pg.evaluate("window.__day = 0"); await moi(); await pg.evaluate("window.__day = 1; localStorage.removeItem('mfcc_hop')"); await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt) if await pg.locator('#ccGT').count() else None; await bam(); await co_mang(); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8105000, 'chờ mạng: máy đầy, nháp trong máy cũ hơn bản gửi mà không ai sửa → vẫn tự gửi'); await pg.evaluate("() => { Storage.prototype.setItem = window.__set; }")
    # máy đầy, đang có bản chờ, gửi số mới mà máy chủ từ chối: số mới không được mất
    await moi(); await pg.evaluate("() => { window.__day = 1; window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^mfcc\\|/.test(k) && window.__day) throw new Error('QuotaExceeded'); return window.__set.call(this, k, v); }; }"); await dien('#ccBG', 8105000); await pg.fill('#ccGT', gt); PHIEN_GIA['matMang'] = False; PHIEN_GIA['ccTuChoi'] = 'Còn LỆCH – ghi giải trình trước khi gửi'; await bam()
    kt(await pg.input_value('#ccBG') == '8.105.000' and await pg.input_value('#ccGT') == gt and not await hop(), 'chờ mạng: máy đầy, máy chủ từ chối → còn nguyên số vừa gõ'); await mo(); kt(await pg.input_value('#ccBG') == '8.105.000', 'chờ mạng: mở lại Chốt ca vẫn còn số đó'); PHIEN_GIA.pop('ccTuChoi'); await bam(); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8105000, 'chờ mạng: gửi lại được'); await pg.evaluate("() => { Storage.prototype.setItem = window.__set; }")
    await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc/.test(k)).forEach(k => localStorage.removeItem(k))"); kt(not pg._loi, 'chờ mạng: không lỗi JS %s' % pg._loi); await pg.context.close()
    for x in list(PHIEN_GIA): PHIEN_GIA.pop(x)
    PHIEN_GIA.update(giu)


async def main():
    from playwright.async_api import async_playwright
    srv = chay_may_chu()
    async with async_playwright() as p:
        b = await p.chromium.launch()

        await chongSpam(b)
        print('Trang chủ')
        for lang in ('vi', 'en'):
            pg = await trang(b, '/', lang=lang)
            kt(await pg.evaluate("document.body.innerText.length > 500"), 'trang chủ có nội dung (%s)' % lang)
            kt(await pg.evaluate("!!document.querySelector('a[href*=\"dat-lich\"]')"), 'trang chủ có nút đặt lịch (%s)' % lang)
            kt(not pg._loi, 'trang chủ không lỗi JS (%s) %s' % (lang, pg._loi))
            if lang == 'vi':  # 10/12 góp ý Impeccable: giờ HÔM NAY (giờ VN) + giá trên biển phòng
                gio = await pg.evaluate("document.querySelector('.credrow').innerText")
                kt(('ĐANG MỞ' in gio.upper() or 'ĐÃ ĐÓNG' in gio.upper()), 'trang chủ: ô giờ ghi giờ hôm nay + đang mở/đã đóng (%s)' % gio.replace('\n', ' '))
                kt(await pg.evaluate("[...document.querySelectorAll('.plq .tu')].every(x=>/từ \\d/.test(x.textContent))"), 'trang chủ: biển phòng có giá từ')
            await chup(pg, 'trang-chu-' + lang); await pg.close()

        print('Chuyển link cũ')
        for cu, moi in (('/?view=dat&cn=CN2', '/dat-lich/'), ('/?cn=CN1&k=1234', '/lay-so/'), ('/?view=nv', '/nv.html'), ('/?view=ca', '/ca.html')):
            pg = await trang(b, cu)
            kt(moi in pg.url, '%s → %s' % (cu, moi)); await pg.close()

        print('Đặt lịch')
        pg = await trang(b, '/dat-lich/?cn=CN1')
        await pg.click('[data-p="2"]'); await pg.wait_for_timeout(500)
        kt(await pg.evaluate("document.querySelectorAll('.hrs .hr').length") == 3, 'giờ chia 3 buổi Sáng/Chiều/Tối')
        await pg.click('[data-hr="toi"]'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("[...document.querySelectorAll('[data-gio]')].map(b=>b.dataset.gio).join()") == '17:00,18:30,21:00', 'buổi Tối đúng các giờ ≥ 17h')
        kt('Chọn giờ' in await pg.inner_text('#go') and not await pg.is_disabled('#go'), 'chưa chọn giờ: nút chân trang ghi "Chọn giờ chụp", bấm được')
        await pg.click('.sticky-foot .stub'); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("document.getElementById('b3').classList.contains('nhac')"), 'bấm vé chân trang khi chưa chọn giờ → nháy bước Giờ chụp')
        await pg.click('[data-gio="18:30"]'); await pg.wait_for_timeout(300)
        kt('cọc' in await pg.inner_text('#go'), 'chọn giờ xong: nút đổi thành Giữ chỗ · cọc')
        await pg.click('[data-hr="toi"]'); await pg.wait_for_timeout(200)
        # 09/12 Luật BVDLCN: ô đồng ý dữ liệu không tích sẵn, chưa tích thì không giữ chỗ; chân trang pháp lý + thanh cookie
        kt(await pg.evaluate("!!document.getElementById('okdl') && !document.getElementById('okdl').checked && !!document.querySelector('.dlok a[href=\"/chinh-sach/#bao-mat\"]')"), 'đặt lịch: ô đồng ý dữ liệu cá nhân, không tích sẵn, có link chính sách')
        kt(await pg.evaluate("/dưới 16 tuổi.*giám hộ/.test(document.querySelector('.dlok').textContent)"), 'đặt lịch: ô đồng ý có câu khách dưới 16 tuổi')
        await pg.fill('#ten', 'Khách Thử'); await pg.fill('#sdt', '0900000000'); await pg.check('#ok')
        await pg.click('#go'); await pg.wait_for_timeout(300)
        kt('Chính sách bảo mật' in await pg.inner_text('.err'), 'đặt lịch: chưa tích đồng ý dữ liệu → báo, không gửi đơn')
        await pg.check('#okdl'); await pg.click('[data-hr="sang"]'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("document.getElementById('okdl').checked && document.getElementById('ten').value === 'Khách Thử'"), 'đặt lịch: vẽ lại vẫn giữ ô đồng ý + tên')
        kt(await pg.locator('footer.mfpl a[href="/chinh-sach/#thanh-toan"]').count() == 1, 'đặt lịch: chân trang có link chính sách thanh toán, hoàn tiền')
        await pg.evaluate("window.scrollTo(0, innerHeight)"); await pg.wait_for_timeout(300)
        kt(await pg.locator('.mf-dl').count() == 0 and await pg.evaluate("typeof window.clarity") == 'undefined' and not any('clarity' in u for u in pg._req), '18/12 bỏ Clarity: không thanh hỏi cookie, không tải Clarity')
        kt(not pg._loi, 'đặt lịch không lỗi JS %s' % pg._loi)
        await chup(pg, 'dat-lich'); await pg.close()
        pg = await trang(b, '/dat-lich/?cn=CN2')
        await pg.click('[data-p="1"]'); await pg.wait_for_timeout(500)
        kt(await pg.evaluate("document.querySelectorAll('[data-goi]').length") == 2, 'self-booth có nút chọn gói')
        kt(await pg.evaluate("[...document.querySelectorAll('[data-goi] .bai')].map(x=>x.children.length).join()") == '1,2', 'gói self-booth vẽ 1/2 tấm khung xếp như bài (15/12)')
        kt(await pg.evaluate("((document.querySelector('.cbT')||{}).textContent||'').indexOf('ảnh ghép khung') >= 0"), 'có dòng giải thích 1 combo = 1 ảnh ghép khung (15/12)')
        kt(not pg._loi, 'đặt lịch self-booth không lỗi JS %s' % pg._loi); await pg.close()

        print('Trang phòng')
        pg = await trang(b, '/')
        href = await pg.evaluate("(document.querySelector('a.pf')||{}).getAttribute && document.querySelector('a.pf').getAttribute('href')")
        kt(bool(href) and href.startswith('/phong/?cn='), 'bấm phòng ở Đang chiếu → /phong/ (%s)' % href)
        kt(await pg.evaluate("MF.BR.every(b=>{const c=document.querySelector('.rapc[data-cn='+b.id+']');return !!c&&!!c.querySelector('.mt img')&&c.querySelectorAll('a.pf').length===b.rooms.length&&c.querySelector('.nutr a').href===b.map})"), '28/12 mỗi chi nhánh có thẻ mặt tiền, đủ phòng, đúng link chỉ đường')
        kt(await pg.evaluate("[...document.querySelectorAll('.rapc a.pf')].every(a=>a.getAttribute('aria-label').includes(a.querySelector('.lp').textContent))"), '28/12 trình đọc màn hình vẫn đọc loại phòng')
        kt(await pg.evaluate("(()=>{const d=[...document.querySelectorAll('.rapc .dc')];return d.map(x=>x.textContent).join('|')==='169 Đinh Tiên Hoàng, Phường Tân Định|270F Võ Thị Sáu, Phường Xuân Hòa|706 Nguyễn Trãi, Phường Chợ Lớn'&&d.every(x=>x.scrollWidth<=x.clientWidth&&x.offsetHeight<30)})()"), '28/12 địa chỉ kèm phường nằm gọn 1 dòng')
        kt(await pg.evaluate("[...document.querySelectorAll('.rapc .tp,.rapc .lp,.rapc .nutr a')].every(x=>x.scrollWidth<=x.clientWidth+1)"), '28/12 chữ và nút trong thẻ mặt tiền không tràn')
        kt(await pg.evaluate("[...document.querySelectorAll('.rapc h3')].map(x=>x.textContent).join('|')") == 'Quận 1, TP HCM|Quận 3, TP HCM|Quận 5, TP HCM', '29/12 tên quận kèm TP HCM')
        await pg.evaluate("document.querySelector('.aps').scrollIntoView({block:'center',behavior:'instant'})"); await pg.wait_for_timeout(300)
        ANH_CU = "[...document.querySelectorAll('.aps')].map(h=>[...h.querySelectorAll('.pf')].map(a=>a.dataset.i+':'+a.querySelectorAll('.ph img').length+':'+a.querySelector('.ph img:last-child').getAttribute('src')))"
        a0 = await pg.evaluate(ANH_CU); await pg.wait_for_timeout(5600); a1 = await pg.evaluate(ANH_CU)
        kt(all(x.startswith('0:1:') and y.startswith('1:1:') and x[4:] != y[4:] for x, y in zip(a0[0], a1[0])), '29/12 ảnh mẫu tự đổi sau 4 giây, ảnh cũ được gỡ %s' % a1[0])
        kt(a0[-1] == a1[-1], '29/12 hàng poster ngoài màn hình không chạy, không tải thêm ảnh')
        await pg.evaluate("MF.setLang('en')"); await pg.wait_for_timeout(400)
        kt(await pg.evaluate("MF.L==='en'&&document.querySelector('.rapc h3').textContent") == 'District 1, HCM City', '29/12 tiếng Anh: District 1, HCM City')
        await pg.close()
        pg = await trang(b, href)
        kt(await pg.evaluate("document.querySelectorAll('.gal img').length") >= 1, 'trang phòng có ảnh mẫu')
        kt(await pg.evaluate("document.querySelectorAll('.price .p').length") >= 2, 'trang phòng có giá')
        kt(await pg.evaluate("(()=>{const p=document.querySelector('.price'),g=document.querySelector('.gal.gsau');return !!p&&(!g||!!(p.compareDocumentPosition(g)&4))})()"), 'trang phòng: giá + nút đặt nằm ngay dưới ảnh đầu')
        dat = await pg.evaluate("[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).filter(h=>h&&h.indexOf('/dat-lich/?cn=')===0)[0]")
        kt(bool(dat) and '&r=' in dat, 'nút Đặt phòng này mang theo tên phòng (%s)' % dat)
        kt(not pg._loi, 'trang phòng không lỗi JS %s' % pg._loi)
        await pg.goto(pg.url.split('/phong/')[0] + '/phong/?cn=CN3&r=The%20Cabin'); await pg.wait_for_selector('.hdr a'); await pg.click('.hdr a'); await pg.wait_for_selector('#tiem-q5'); await pg.wait_for_timeout(600)
        kt(await pg.evaluate("Math.abs(document.querySelector('#tiem-q5').getBoundingClientRect().top)") < 40, '28/12 quay lại từ phòng Q5 thì về đúng thẻ Q5')
        await pg.goto(pg.url.split('/#')[0] + '/phong/?cn=CN3&r=The%20Cabin'); await pg.wait_for_selector('.gal img')
        await chup(pg, 'phong'); await pg.close()
        # 31/12: ít ảnh thì chỉ 1 nút đặt; nhiều ảnh thì nút cuối trang hiện và không bao giờ cùng màn hình với nút trên
        for cn, ph, can in (('CN2', 'The%20Drama', 1), ('CN3', 'The%20Cabin', 2)):
            pg = await trang(b, '/phong/?cn=%s&r=%s' % (cn, ph)); await pg.wait_for_selector('.gsau img')
            # ảnh thật không có trong máy thử: đặt chiều cao loạt ảnh như trên trang thật (The Drama 104px, The Cabin 1.280px)
            await pg.evaluate("h=>{const g=document.querySelector('.gsau');g.style.boxSizing='border-box';g.style.height=h+'px';g.style.overflow='hidden'}", 144 if can == 1 else 1320); await pg.wait_for_timeout(400)
            n = await pg.evaluate("[...document.querySelectorAll('.acts .gold')].filter(x=>x.offsetHeight).length")
            kt(n == can and not pg._loi, '31/12 trang phòng %s: %d nút đặt (thấy %d) %s' % (ph, can, n, pg._loi)); await pg.close()
        pg = await trang(b, '/dat-lich/?cn=CN1&r=The%20Velvet%20Noir')
        kt(await pg.evaluate("!!document.querySelector('[data-p=\"2\"].on')"), 'đặt lịch ?r= chọn sẵn đúng phòng')
        await pg.close()

        print('Phóng ảnh mẫu')
        await phongAnhMau(b)

        print('Màn chờ phòng self-booth')   # 31/12: The Drama lấy thẳng ảnh mẫu đang chạy trên web, số ô = số ảnh
        mau = json.load(open(os.path.join(GOC, 'cau-hinh', 'anh-mau.json'), encoding='utf-8'))['phong']['The Drama'][:4]
        for ph, can in (('The Drama', ['/anh/%s.webp' % i for i in mau]), ('The Prologue', ['/selfbooth/anh/prologue-%d.webp' % i for i in (1, 10, 6, 3)])):
            pg = await trang(b, '/selfbooth/man-cho.html?phong=' + ph.replace(' ', '%20'), (1080, 1920)); await pg.wait_for_timeout(2500)
            z = await pg.evaluate("[...document.querySelectorAll('.khung .o')].map(o=>{const i=o.querySelector('img');return i&&i.naturalWidth&&o.clientHeight>300?i.getAttribute('src'):''})")
            kt(z == can and not pg._loi, '31/12 màn chờ %s: đủ ảnh, không ô trống %s %s' % (ph, z, pg._loi)); await pg.close()

        print('Xem lịch + dời lịch')
        pg = await trang(b, '/dat-lich/?cn=CN1&t=THU')
        kt(await pg.evaluate("!!document.getElementById('doi')"), 'có nút dời lịch')
        await pg.click('#doi'); await pg.wait_for_timeout(600)
        kt(await pg.evaluate("document.querySelectorAll('.hrs [data-dhr]').length") == 3, 'dời lịch: giờ chia 3 buổi')
        kt(await pg.evaluate("document.querySelector('[data-dhr].on').dataset.dhr") == 'toi', 'dời lịch: mở sẵn buổi của giờ đang hẹn (17:00 → Tối)')
        await pg.click('[data-dhr="sang"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-dgio="10:10"]'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("!!document.getElementById('doigui')"), 'chọn giờ mới hiện nút xác nhận dời')
        kt(not pg._loi, 'xem/dời lịch không lỗi JS %s' % pg._loi)
        await chup(pg, 'doi-lich'); await pg.close()
        pg = await trang(b, '/dat-lich/?cn=CN1&t=CHO', kich=(390, 844)); await pg.wait_for_selector('#nd', timeout=5000)
        t = await pg.inner_text('body'); kt('MoMo' in t and 'app ngân hàng' in t and await pg.locator('.qr svg').count() == 1, 'đơn chờ cọc: QR + nhắc chuyển bằng app ngân hàng (MoMo đổi nội dung)')
        kt(not pg._loi, 'đơn chờ cọc không lỗi JS %s' % pg._loi); await chup(pg, 'cho-coc'); await pg.close()

        print('Thoát ra chuyển khoản rồi quay lại (25/12)')
        DL_GIA.clear(); pg = await trang(b, '/dat-lich/?cn=CN2&t=COC2', kich=(390, 844)); await pg.wait_for_selector('#nd', timeout=5000)
        kt('Quay lại mà không thấy lịch' in await pg.inner_text('.thoat'), 'chờ cọc: dặn khách cách tìm lại lịch khi lỡ thoát trang')
        await chup(pg, 'cho-coc-2')
        n0 = DL_GIA['goi']; DL_GIA['ve'] = True; await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(800)
        kt(DL_GIA['goi'] == n0 + 1 and await pg.locator('.okt').count() == 1 and 'Đã nhận tiền cọc' in await pg.inner_text('.okt'), 'quay lại trang → hỏi máy chủ ngay, hiện Đã nhận tiền cọc')
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300)
        kt(DL_GIA['goi'] == n0 + 1, 'đã xác nhận rồi thì quay lại trang không hỏi thêm'); await pg.close()
        DL_GIA.clear(); pg = await trang(b, '/dat-lich/?cn=CN2&t=COC2', kich=(390, 844)); await pg.wait_for_selector('#nd', timeout=5000)
        DL_GIA['mat'] = True; await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_selector('.mangY', timeout=9000)
        kt(await pg.locator('.qr svg').count() == 1 and 'MF2-1226-01' in await pg.inner_text('#app') and await pg.locator('#retry').count() == 0, 'mất mạng lúc chờ cọc → vẫn giữ mã lịch + QR, chỉ báo mạng chập chờn')
        await chup(pg, 'cho-coc-mat-mang')
        DL_GIA.update(mat=False, ve=True); await pg.wait_for_selector('.okt', timeout=9000)
        kt(await pg.locator('.mangY').count() == 0, 'có mạng lại → tự cập nhật, khách không phải bấm')
        await pg.click('#moi2'); await pg.wait_for_timeout(200)
        kt('Bấm lần nữa' in await pg.inner_text('#moi2') and await pg.evaluate("localStorage.getItem('dl_tok_CN2')") is None and await pg.locator('.okt').count() == 1, 'lỡ chạm "Không phải lịch của bạn" 1 lần → lịch vẫn còn')
        await pg.click('#moi2'); await pg.wait_for_selector('#ten', timeout=5000); kt('t=' not in pg.url, 'chạm lần 2 → về trang đặt lịch')
        kt(not pg._loi, 'chờ cọc + quay lại không lỗi JS %s' % pg._loi); await pg.close()
        for duoi, chu in (('', 'Mở lịch'), ('&lang=en', 'Open')):
            DL_GIA.clear(); DL_GIA['ve'] = True
            pg = await trang(b, '/dat-lich/?cn=CN1' + duoi, kich=(320, 844)); await pg.evaluate("localStorage.setItem('dl_tok_CN2','COC2')"); await pg.reload(); await pg.wait_for_selector('.nho', timeout=5000)
            kt('18:20' in await pg.inner_text('.nho') and await pg.inner_text('.nho button') == chu and await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), 'vào lại từ chi nhánh khác → có thẻ Lịch của bạn (%s, 320px không tràn)' % chu)
            if not duoi: await chup(pg, 'the-nho-lich')
            await pg.click('.nho button'); await pg.wait_for_selector('.okt', timeout=5000); kt(await pg.locator('.okt small').count() == 0 and 't=COC2' in pg.url and 'MF2-1226-01' in await pg.inner_text('.okt') and not pg._loi, 'bấm thẻ → mở đúng lịch %s' % pg._loi); await pg.close()
        # rời đơn chờ cọc rồi điền đơn mới: đồng hồ cũ không được vẽ lại, xoá chữ đang gõ
        DL_GIA.clear(); pg = await trang(b, '/dat-lich/?cn=CN2&t=COC2', kich=(390, 844)); await pg.wait_for_selector('#moi2', timeout=5000); await pg.clock.install()
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(500)
        await pg.click('#moi2'); await pg.click('#moi2'); await pg.wait_for_selector('#ten', timeout=5000); await pg.wait_for_timeout(500); await pg.fill('#ten', 'Khách Mới'); n0 = DL_GIA['goi']
        await pg.clock.run_for(15000); await pg.wait_for_timeout(300)
        kt(DL_GIA['goi'] == n0 and await pg.input_value('#ten') == 'Khách Mới', 'rời đơn chờ cọc → không hỏi máy chủ nữa, giữ chữ khách đang gõ'); await pg.close()
        DL_GIA.clear()

        # 25/12 (Hào): không tràn ngang, giờ chụp không chạm viền, nhãn trạng thái + tên nút không gãy dòng
        TRAN = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('trang '+document.documentElement.scrollWidth);document.querySelectorAll('.slot,.hr,.tag,.pill,.lien,.maH b').forEach(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),b=e.getBoundingClientRect();if(!b.width)return;if(t.left<b.left-1||t.right>b.right+1||t.height>b.height+4||(e.matches('.slot')&&t.right>b.right-3)||(e.matches('.tag,.lien,.maH b')&&t.height>36))o.push(e.className+' '+e.textContent)});return o.join('; ')})()"
        for rong in (320, 390):
            for duoi in ('cn=CN1', 'cn=CN2', 'cn=CN1&t=THU', 'cn=CN1&t=CHO', 'cn=CN2&lang=en', 'cn=CN1&t=CHO&lang=en'):
                pg = await trang(b, '/dat-lich/?' + duoi, kich=(rong, 844)); await pg.wait_for_selector('.dl2' if 't=' in duoi else '.slot', timeout=5000); await pg.wait_for_timeout(200)
                o = await pg.evaluate(TRAN); kt(not o, 'đặt lịch %dpx %s: không tràn, không gãy cụm %s' % (rong, duoi, o)); await pg.close()

        print('Dời lịch bằng SĐT + mã (22/12)')
        pg = await trang(b, '/dat-lich/?cn=CN1', kich=(390, 844))
        await pg.fill('#tim', '0911111111'); await pg.click('#look'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#mdoi').count() == 0 and 'Không thấy lịch' in await pg.inner_text('#tra-cuu'), 'SĐT không có lịch → không hiện ô mã')
        await pg.fill('#tim', '0922222222'); await pg.click('#look'); await pg.wait_for_selector('.kq .qr svg', timeout=5000); await pg.wait_for_timeout(200)
        t = await pg.inner_text('.kq'); kt('CN2COC120201' in t and '17:30' in t and '80.000đ' in t and await pg.locator('#mdoi').count() == 0, 'lịch chưa cọc: nhập SĐT là thấy lại QR + nội dung chuyển khoản, không đòi mã')
        await chup(pg, 'tim-chua-coc')
        # 25/12 (khách thật): thoát trang khi chưa cọc rồi đặt lại → web đưa về QR của lịch đang giữ, không bắt tìm mã
        for ngon, chu in (('vi', 'đang giữ lịch 18:20'), ('en', 'holding a 18:20 booking')):
            p2 = await trang(b, '/dat-lich/?cn=CN2&lang=' + ngon, kich=(390, 844)); await p2.wait_for_selector('.slot', timeout=5000)
            await p2.click('.slot'); await p2.fill('#ten', 'Khách'); await p2.fill('#sdt', '0922222222'); await p2.check('#ok'); await p2.check('#okdl'); await p2.click('#go')
            await p2.wait_for_selector('.kq .qr svg', timeout=5000); await p2.wait_for_timeout(200)
            o = await p2.evaluate(TRAN); d = await p2.evaluate("(()=>{const r=document.getElementById('e-dat').getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight})()")
            kt(chu in await p2.inner_text('#e-dat') and d and not o and await p2.locator('#mdoi').count() == 0, 'đặt trùng SĐT đang giữ chỗ (%s): thấy ngay câu báo + QR lịch cũ, không đòi mã %s' % (ngon, o))
            await chup(p2, 'dat-trung-' + ngon); an = await p2.locator('.sticky-foot').count() == 0
            await p2.evaluate("document.querySelectorAll('.slot')[1].click()"); await p2.wait_for_timeout(200)
            kt(an and await p2.locator('.sticky-foot').count() == 1, 'đang báo giữ chỗ (%s): cất nút Giữ chỗ để không che QR, chọn giờ khác thì hiện lại' % ngon); await p2.close()
        p2 = await trang(b, '/dat-lich/?cn=CN2', kich=(390, 844)); await p2.wait_for_selector('.slot', timeout=5000)
        await p2.evaluate("localStorage.setItem('dl_tok_CN2','COC2')"); await p2.click('.slot'); await p2.fill('#ten', 'Khách'); await p2.fill('#sdt', '0922222222'); await p2.check('#ok'); await p2.check('#okdl'); await p2.click('#go')
        await p2.wait_for_selector('.maH, .dl2', timeout=5000); await p2.wait_for_timeout(200)
        kt('t=COC2' in p2.url and await p2.locator('.qr svg').count() == 1 and 'Huỷ giữ chỗ' in await p2.inner_text('#app'), 'đặt trùng trên máy còn nhớ lịch → mở thẳng trang lịch, có QR và nút Huỷ giữ chỗ'); await p2.close(); DL_GIA.clear()
        await pg.fill('#tim', '0933333333'); await pg.click('#look'); await pg.wait_for_function("((document.querySelector('.kq')||{}).textContent||'').includes('lấy lại mã QR')", timeout=5000)
        kt(await pg.locator('.kq .qr').count() == 0 and await pg.locator('#mdoi').count() == 0, 'máy chủ bản cũ: chỉ cách lấy lại QR, cũng không đòi mã')
        await pg.fill('#tim', '0900000000'); await pg.click('#look'); await pg.wait_for_selector('#mdoi', timeout=5000)
        kt(await pg.evaluate("[...document.querySelectorAll('.moL .lienhe a')].map(x=>x.textContent).join('|')") == 'TikTok|Instagram' and await pg.locator('#app a[href^="tel:"]').count() == 0, 'mất mã → mời nhắn TikTok, Instagram, không mời nhắn hotline (23/12)')
        kt('chỉ cần báo số điện thoại' in await pg.inner_text('#tra-cuu'), 'tra SĐT thấy lịch đã cọc → nói rõ đến tiệm chỉ cần báo SĐT')
        await chup(pg, 'tim-lich')
        await pg.fill('#mdoi', 'MF1-1202-01'); await pg.click('#mo'); await pg.wait_for_timeout(300)
        kt('mã đặt lịch' in await pg.inner_text('#e-mdoi'), 'nhập nhầm mã đặt lịch → chỉ rõ cần mã dời 6 ký tự')
        await pg.fill('#mdoi', 'ABC234'); await pg.click('#mo'); await pg.wait_for_selector('#e-mdoi', timeout=5000)
        kt('chưa đúng' in await pg.inner_text('#e-mdoi') and await pg.input_value('#mdoi') == 'ABC234', 'sai mã → báo ngay dưới ô, giữ chữ đã gõ')
        await pg.fill('#mdoi', 'k7p 2xm'); await pg.press('#mdoi', 'Enter'); await pg.wait_for_selector('#doi', timeout=5000)
        kt(await pg.inner_text('#md') == 'K7P2XM' and 't=THU' in pg.url and await pg.evaluate("localStorage.getItem('dl_tok_CN1')") == 'THU', 'đúng SĐT + mã → mở lịch, có nút Dời lịch, máy nhớ lịch')
        await pg.click('#doi'); await pg.wait_for_selector('[data-dhr]', timeout=5000)
        kt(await pg.locator('.maD').count() == 0, 'đang chọn giờ mới thì ẩn ô mã')
        kt(not pg._loi, 'dời bằng mã không lỗi JS %s' % pg._loi); await pg.close()
        pg = await trang(b, '/dat-lich/?cn=CN1&t=HET', kich=(390, 844)); await pg.wait_for_selector('.hetD', timeout=5000)
        kt('đủ 3 lần' in await pg.inner_text('.hetD') and await pg.locator('#doi').count() == 0 and await pg.locator('.maD').count() == 0, 'hết lượt dời → nói rõ lý do, không hiện mã'); await pg.close()
        for duoi, chu in (('', 'trước giờ chụp ít nhất 30 phút'), ('&lang=en', 'at least 30 minutes before')):   # 24/12: hạn dời lấy từ máy chủ, hết ghi cứng 2 tiếng
            pg = await trang(b, '/dat-lich/?cn=CN1&t=TRE' + duoi, kich=(390, 844)); await pg.wait_for_selector('.hetD', timeout=5000)
            kt(chu in await pg.inner_text('.hetD') and await pg.locator('#doi').count() == 0, 'quá hạn dời → báo đúng hạn 30 phút' + (' (EN)' if duoi else '')); await pg.close()

        print('Bốc số')
        pg = await trang(b, '/lay-so/?cn=CN1&k=1234')
        kt(await pg.evaluate("document.querySelectorAll('[data-p]').length") == 3, 'bốc số hiện 3 phòng')
        await pg.click('[data-p="1"]'); await pg.fill('#ten', 'Khách'); await pg.fill('#sdt', '0900000000'); await pg.click('#go'); await pg.wait_for_timeout(300)
        kt('Chính sách bảo mật' in await pg.inner_text('#app'), 'bốc số: chưa tích đồng ý dữ liệu → báo, không lấy số')
        kt(not pg._loi, 'bốc số không lỗi JS %s' % pg._loi)
        await chup(pg, 'lay-so'); await pg.close()

        print('Chính sách + cookie')
        for lang in ('vi', 'en'):
            pg = await trang(b, '/chinh-sach/#thanh-toan', lang=lang); await pg.wait_for_timeout(500)
            t = await pg.inner_text('#app')
            kt(await pg.evaluate("['bao-mat','cookie','thanh-toan','dieu-khoan'].every(i=>document.getElementById(i))") and ('80.000đ' in t or '80,000đ' in t) and ('7 ngày' in t or '7 days' in t) and ('link album' in t or 'album link' in t), 'chính sách (%s): đủ 3 mục, số cọc + ngày giữ ảnh lấy từ cấu hình' % lang)
            kt(not pg._loi, 'chính sách (%s) không lỗi JS %s' % (lang, pg._loi))
            if lang == 'vi': await chup(pg, 'chinh-sach')
            await pg.close()
        # 12/12: HTML gốc (chưa chạy JS) có sẵn chân trang + chính sách để máy quét / người duyệt hồ sơ TMĐT đọc được
        dn = json.load(open(os.path.join(GOC, 'cau-hinh/mirafilm.json'), encoding='utf-8'))['doanh_nghiep']
        for f in ('index.html', 'phong/index.html', 'dat-lich/index.html', 'lay-so/index.html', 'a/index.html', 'chinh-sach/index.html'):
            h = open(os.path.join(GOC, f), encoding='utf-8').read()
            kt('<!--tinh:chan-trang-->' in h and dn['ma_so_thue'] in h and '/chinh-sach/#dieu-khoan' in h, 'chân trang tĩnh có trong HTML gốc: ' + f)
        h = open(os.path.join(GOC, 'chinh-sach/index.html'), encoding='utf-8').read()
        kt(all(x in h for x in ('id="dieu-khoan"', 'id="bao-mat"', 'id="thanh-toan"', 'khiếu nại', 'Giao nhận')), 'chính sách tĩnh có đủ mục trong HTML gốc')
        import subprocess
        r = subprocess.run([sys.executable, os.path.join(GOC, 'tools/tinh-phap-ly.py'), '--kiem'], capture_output=True, text=True)
        kt(r.returncode == 0, 'bản tĩnh khớp bản JS vẽ (lệch thì chạy tools/tinh-phap-ly.py) ' + r.stdout.strip())
        # 23/12: nội dung tĩnh cho máy tìm kiếm / trợ lý AI (tools/tinh-noi-dung.py)
        r = subprocess.run([sys.executable, os.path.join(GOC, 'tools/tinh-noi-dung.py'), '--kiem'], capture_output=True, text=True)
        kt(r.returncode == 0, 'nội dung tĩnh khớp cấu hình (lệch thì chạy tools/tinh-noi-dung.py) ' + r.stdout.strip() + r.stderr.strip())
        cf = json.load(open(os.path.join(GOC, 'cau-hinh/mirafilm.json'), encoding='utf-8'))
        sm = re.findall(r'<loc>https://mirafilm\.vn(/[^<]*)</loc>', open(os.path.join(GOC, 'sitemap.xml'), encoding='utf-8').read())
        kt(len(sm) == 3 + len(cf['chi_nhanh']) + sum(len(x['phong']) for x in cf['chi_nhanh']) and all(re.match(r'^/$|^/(dat-lich|chinh-sach)/$|^/(phong|chi-nhanh)/[a-z0-9-]+/$', u) for u in sm), 'sitemap chỉ có trang khách (%d trang)' % len(sm))
        th = {u: open(os.path.join(GOC, u.strip('/'), 'index.html'), encoding='utf-8').read() for u in sm}
        kt(not [u for u, x in th.items() if 'noindex' in x], 'trang trong sitemap không bị noindex')
        kt(all('noindex' in open(os.path.join(GOC, f), encoding='utf-8').read() for f in ('nv.html', 'ca.html', 'nhan-vien/index.html', 'booth/index.html', 'van-phong/index.html', 'a/index.html', 'kbm/index.html')), 'trang nội bộ, album đều noindex')
        may = ' '.join(' '.join(m[1] for m in re.findall(r'<!--may:(\w+)-->(.*?)<!--/may:\1-->', x, re.S)) + (x.split('<!--tinh')[0].split('<footer')[0] if u.startswith('/chi-nhanh/') else '') for u, x in th.items())
        cam = [cf['doanh_nghiep'][k] for k in ('dai_dien', 'dien_thoai', 'email_du_lieu', 'dia_chi', 'ma_so_thue')] + [cf['thuong_hieu']['email'], cf['turnstile']['site_key'], 'api.mirafilm.vn', 'script.google.com', '/booth', '/nhan-vien', '/van-phong', '_ghi_chu']
        cam += [str(x[k]) for x in cf['chi_nhanh'] for k in ('phan_mem', 'khai_truong', 'go_live_booth') if x.get(k)]
        kt(not [x for x in cam if x and x in may], 'nội dung tĩnh không lộ thông tin nội bộ / liên hệ cá nhân %s' % [x for x in cam if x and x in may])
        kt(all(x['dia_chi']['vi'] in th['/'] and all(p['ten'] in th['/'] for p in x['phong']) for x in cf['chi_nhanh']) and '{:,}đ'.format(cf['gia']['pb']['nho']).replace(',', '.') in th['/'], 'HTML gốc trang chủ có địa chỉ, phòng, giá')
        for u, x in th.items():
            for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>', x, re.S): json.loads(j)
        kt(all('<script' not in re.sub(r'<script type="application/ld\+json">.*?</script>', '', x, flags=re.S) for u, x in th.items() if u.startswith('/chi-nhanh/')), 'trang chi nhánh không chạy JavaScript')
        for u in [x for x in sm if x.startswith('/phong/')]:
            pg = await trang(b, u)
            kt(await pg.locator('.tinh').count() == 0 and await pg.locator('.price .p').count() >= 2 and await pg.evaluate("[...document.querySelectorAll('.gal img')].every(i=>!i.complete||i.naturalWidth>0)") and '/dat-lich/?cn=' in await pg.get_attribute('.acts .gold', 'href') and not pg._loi, 'trang riêng của phòng %s vẽ đủ ảnh, giá, nút đặt %s' % (u, pg._loi))
            await pg.close()
        TRONG = '''(q) => [...document.querySelectorAll(q)].filter(e => { const r = document.createRange(); r.selectNodeContents(e); const v = e.querySelector(':scope>svg.ln'), le = v ? 13 : 4; if (v) r.setEndBefore(v); const c = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return c.left < b.left + le || c.right > b.right - le; }).map(e => e.innerText).concat(document.documentElement.scrollWidth > innerWidth ? ['trang rộng ' + document.documentElement.scrollWidth] : [])'''
        for rong in (320, 354, 390):   # 28/12: 354 = iPhone 390 mở trong app TikTok (trang bị phóng to 10%)
            for lang in ('en', 'vi'):
                pg = await trang(b, '/phong/the-pop-art-grunge/', kich=(rong, 844), lang=lang); x = await pg.evaluate("q=>{document.querySelectorAll('.acts[hidden]').forEach(e=>e.hidden=false);return (%s)(q)}" % TRONG, '.acts .pill')   # 31/12: nút cuối trang ẩn khi ít ảnh, cho hiện ra để vẫn đo được
                kt(not x and await pg.evaluate("document.querySelector('.hdr-title').offsetHeight < 30"), 'trang phòng %dpx %s: chữ + icon nằm gọn trong nút, tên phòng 1 dòng %s' % (rong, lang, x)); await pg.close()
                pg = await trang(b, '/', kich=(rong, 844), lang=lang); x = await pg.evaluate(TRONG, '.cta2 .tk')
                kt(not x, 'trang chủ %dpx %s: 2 nút vé, chữ không chạm viền vé %s' % (rong, lang, x)); await pg.close()
                pg = await trang(b, '/lay-so/?cn=CN1&k=1234&t=VGOI', kich=(rong, 844), lang=lang); await pg.wait_for_selector('.ve-so'); x = await pg.evaluate(TRONG, '.acts .pill, .ve-so')
                kt(not x, 'vé số chờ %dpx %s: ĐẾN LƯỢT BẠN, tên phòng, nút báo không bị cắt %s' % (rong, lang, x)); await pg.close()
        for u, q, k in (('/phong/the-cabin/', '.acts .gold', 'lich'), ('/lay-so/?cn=CN1&k=1234', '#go', 've'), ('/loyalty/#demo', '#go', 'tim')):   # 28/12 icon theo đúng việc, nằm trong huy hiệu tròn, chữ không đè huy hiệu
            for lang in ('en', 'vi'):
                pg = await trang(b, u, kich=(320, 844), lang=lang); await pg.wait_for_selector(q); x = await pg.evaluate(TRONG, q)
                kt(not x and await pg.evaluate("([q, k]) => { const d = document.createElement('i'); d.innerHTML = MF.IC[k]; return [...document.querySelectorAll(q)].every(e => { const i = e.querySelector('.ic'), r = document.createRange(), a = i.getBoundingClientRect(), n = e.getBoundingClientRect(); r.selectNodeContents(e); r.setEndBefore(i); return i.innerHTML === d.innerHTML && r.getBoundingClientRect().right <= a.left - 4 && r.getBoundingClientRect().left >= n.left + 8 && a.right <= n.right - 4; }); }", [q, k]) and not pg._loi, 'nút %s %s: đúng icon "%s", không tràn ở 320px %s %s' % (u, lang, k, x, pg._loi)); await pg.close()
        for rong in (320, 390):   # 30/12 /loyalty/: chưa nhập số vẫn thấy lộ trình quà (không tô vạch), logo đầy đủ; có số thì vạch nhích theo lượt
            pg = await trang(b, '/loyalty/#demo', kich=(rong, 844)); await pg.wait_for_selector('.ly-lo')
            MOC = "[[...document.querySelectorAll('.ly-bar b')].map(e=>e.textContent+(e.className?'*':'')).join(' '), document.querySelector('.ly-bar i').style.width]"
            d = await pg.evaluate(MOC); await pg.click('[data-bang="sb"]'); d += await pg.evaluate(MOC); await pg.click('[data-bang="pb"]')
            kt(d == ['3 5 10 15 20', '0%', '3 5 7 10', '0%'] and await pg.locator('.ly-lo .ly-ds li').count() == 5, '/loyalty/ %dpx chưa nhập số: đủ mốc quà, không tô vạch %s' % (rong, d))
            kt(await pg.evaluate("(function(){var i=document.querySelector('.ly-logo img');return i.naturalWidth>0&&document.documentElement.scrollWidth<=innerWidth})()"), '/loyalty/ %dpx: logo đầy đủ hiện được, không tràn ngang' % rong)
            await pg.fill('#sdt', '0901234567'); await pg.click('#go'); await pg.wait_for_selector('.top2'); d = await pg.evaluate(MOC)
            kt(d == ['3* 5* 10 15 20', '48%'] and await pg.locator('.ly-lo').count() == 0, '/loyalty/ %dpx có 7 lượt: tô tới giữa mốc 5 và 10 %s' % (rong, d))
            LE = "[...document.querySelectorAll('.ly-ds .q')].filter(e=>{const t=e.firstChild,r=document.createRange(),d={};let p=0;for(const w of t.data.split(/[ \u00a0]/)){r.setStart(t,p);r.setEnd(t,p+w.length);const y=Math.round(r.getBoundingClientRect().top);d[y]=(d[y]||0)+1;p+=w.length+1}const v=Object.values(d);return v.length>1&&v[v.length-1]<2}).map(e=>e.textContent)"
            d = await pg.evaluate(LE); await pg.click('[data-bang="sb"]'); d += await pg.evaluate(LE); kt(not d, '/loyalty/ %dpx: tên quà không rớt một từ xuống dòng %s' % (rong, d))
            await pg.fill('#sdt', '0901234560'); await pg.click('#go'); await pg.wait_for_selector('.ly-lo')
            kt(not pg._loi, '/loyalty/ %dpx: số chưa có lượt vẫn thấy lộ trình, không lỗi JS %s' % (rong, pg._loi)); await pg.close()
        for u in [x for x in sm if x.startswith('/chi-nhanh/')]:
            pg = await trang(b, u, kich=(320, 700))
            kt(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth") and await pg.locator('.ph a').count() >= 1 and await pg.locator('footer.mfpl').count() == 1 and not pg._loi, 'trang chi nhánh %s: không tràn 320px, có phòng + chân trang' % u)
            await chup(pg, u.strip('/').replace('/', '-')); await pg.close()
        pg = await trang(b, '/')
        await pg.wait_for_timeout(800)
        kt(await pg.locator('footer.mfpl').count() == 1, 'chân trang không bị nhân đôi (dùng lại bản tĩnh)')
        await pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); await pg.wait_for_timeout(800)
        kt(await pg.locator('.mf-dl').count() == 0 and not any('clarity' in u for u in pg._req), '18/12 bỏ Clarity: cuộn hết trang vẫn không có thanh cookie, không gọi Clarity')
        kt(await pg.locator('footer.mfpl a[href="/chinh-sach/#cookie"]').count() == 1 and await pg.locator('footer.mfpl [data-mfck]').count() == 0, 'chân trang: Cookie là link tới mục Cookie')
        kt(await pg.evaluate("typeof window.mfSK") == 'function', 'mfSK vẫn có (không làm gì) cho trang đang gọi')
        kt(not pg._loi, 'cookie không lỗi JS %s' % pg._loi); await pg.close()

        print('Chọn ảnh (chế độ mẫu)')
        for lang in ('vi', 'en'):
            pg = await trang(b, '/chon-anh/#demo3', lang=lang)
            await pg.wait_for_timeout(800)
            if await pg.locator('[data-k="b2"]').count():   # 21/12 bật 2 bước: bước 1 là lưới thả tim, sang bước 2 mới có khung
                kt(await pg.locator('.tile [data-tim]').count() >= 8, 'chọn ảnh 2 bước: bước 1 có lưới ảnh thả tim (%s)' % lang)
                await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(300)
                kt(await pg.locator('[data-mau]').count() == 4, 'bước 2 mở bằng lưới 4 khung (%s)' % lang)
                await pg.wait_for_timeout(420); await pg.click('[data-mau]'); await pg.wait_for_timeout(420)
            kt(await pg.evaluate("document.querySelectorAll('[data-slot],[data-o]').length") >= 8, 'chọn ảnh vẽ đủ ô khung (%s)' % lang)
            kt(await pg.evaluate("document.querySelectorAll('[data-anh],.kt[data-dat]').length") >= 9, 'chọn ảnh hiện lưới ảnh / khay ảnh (%s)' % lang)
            kt(not pg._loi, 'chọn ảnh không lỗi JS (%s) %s' % (lang, pg._loi))
            await chup(pg, 'chon-anh-' + lang); await pg.close()

        print('Đếm thao tác ẩn danh (chung/dem.js)')   # 23/12
        pg = await trang(b, '/chon-anh/#thuMucThu123456')
        async def moGia(route):
            q = route.request; a = {'ok': True, 'ten': '1. Thùy Dương', 'tong': 1, 'daGui': PHIEN_GIA.get('demGui', 0), 'tuoi': 999, 'lan': [], 'up': [], 'anh': [{'id': 'anh%d' % i, 'ten': 'DSCF%d.JPG' % i, 'so': str(i)} for i in range(1, 13)]}
            if q.method == 'POST' and json.loads(q.post_data)['a'] == 'gui': a = {'ok': True, 'combo': 1, 'tong': 1}
            await route.fulfill(status=200, content_type='application/json', body=json.dumps(a), headers={'Access-Control-Allow-Origin': '*'})
        await pg.route('https://script.google.com/**', moGia)
        await pg.route('**/chon-chung*', lambda r: r.abort())   # máy chủ nhóm đứng: trang gửi thẳng
        await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.click('[data-tim]'); await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-k="b1"]'); await pg.wait_for_timeout(200); await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(420); await pg.click('[data-mau]'); await pg.wait_for_timeout(420)
        await pg.evaluate("KHUNG[S.khung].o.forEach(function (_, i) { S.act = i; dat(i); }); ceMo(0); ceXoay(); ceDong(true); 0")
        await pg.click('[data-k="gui"]'); await pg.wait_for_timeout(300); await pg.click('[data-k="guithat"]'); await pg.wait_for_timeout(900)
        await pg.evaluate("DEM.gui()"); ds = await pg.evaluate("DEM.ds"); k = json.loads(ds[0])['k'] if ds else {}
        kt(len(ds) == 1 and all(k.get(x) == 1 for x in ('mo', 'tim', 'ghep', 'lai', 'xoay', 'xem', 'gui', 't1_0', 't2_0')) and 'ban' not in k, 'đếm trang chọn ảnh: đủ từng bước, mỗi lượt 1 lần → %s' % ds)
        kt(not any(x in ' '.join(ds) for x in ('thuMuc', 'Dương', 'anh1', 'DSCF')), 'đếm trang chọn ảnh: không gửi link, tên khách, tên ảnh')
        await pg.evaluate("DEM.gui()"); kt(await pg.evaluate("DEM.ds.length") == 1, 'rời trang lần 2 không gửi lại')
        kt(await pg.evaluate("!Object.keys(localStorage).some(k => /dem/i.test(k)) && !document.cookie"), 'không ghi gì vào máy khách để đếm')
        kt(await pg.evaluate("(function(){var c=NHOM.laChinh;NHOM.laChinh=function(){return false};DEM.ds.length=0;demCA('gui');DEM.gui();NHOM.laChinh=c;return DEM.ds[0]})()") == '{"t":"ca","k":{"ban":1}}', 'bạn cùng nhóm đếm riêng, không vào phễu')
        PHIEN_GIA['demGui'] = 1; await pg.reload(); await pg.wait_for_timeout(1500); await pg.evaluate("DEM.gui()"); PHIEN_GIA['demGui'] = 0
        kt(await pg.evaluate("DEM.ds[0]") == '{"t":"ca","k":{"xemlai":1}}', 'khách mở lại sau khi gửi đủ: chỉ tính mở lại')
        await pg.evaluate("DEM.ds.length=0; DEM.bat(false); DEM.dem('lai'); DEM.gui()"); kt(await pg.evaluate("DEM.ds.length") == 0, 'tắt trong mirafilm.json thì không gửi'); kt(not pg._loi, 'đếm: không lỗi JS %s' % pg._loi); await pg.close()

        print('Chọn ảnh: khung Cổ tích thay Valentine')   # 29/12
        pg = await trang(b, '/chon-anh/#thuMucThu123456')
        await pg.route('https://script.google.com/**', moGia); await pg.route('**/chon-chung*', lambda r: r.abort())
        await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(200)
        nut = "[...document.querySelectorAll('[data-mau],[data-khung]')].map(e => e.dataset.mau || e.dataset.khung).join()"
        kt(await pg.evaluate(nut) == 'cotich,tet,tapchi,bao' and await pg.evaluate("S.khung") == 'cotich', 'chọn ảnh: 4 khung Cổ tích, Tết, Tạp chí, Báo; không còn nút Valentine')
        # 30/12 lưới khung: chạm thẻ là vào ghép, đổi qua lại vẫn giữ ảnh, thoát ra vào lại không phải chọn lần nữa
        kt('8 đến' in await pg.evaluate("S.buoc = 1, ve(), document.querySelector('.foot').innerText"), 'chưa chọn khung: bước 1 ghi khoảng số ô')
        await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(420); await pg.click('[data-mau=tet]'); await pg.evaluate("S.act = 0; dat(0); S.act = 1; dat(1); 0")
        await pg.click('[data-k=doikhung]'); await pg.wait_for_timeout(420); await pg.click('[data-mau=bao]'); sb = await pg.evaluate("[S.khung, Object.keys(S.gan).length]")
        await pg.click('[data-k=doikhung]'); kt('2/12' in await pg.inner_text('[data-mau=tet]'), 'lưới khung ghi khung đang ghép dở'); await pg.wait_for_timeout(420); await pg.click('[data-mau=tet]')
        kt(sb == ['bao', 0] and await pg.evaluate("[S.khung, Object.keys(S.gan).length].join()") == 'tet,2', 'đổi khung qua lại: ảnh đã đặt vẫn còn')
        await pg.click('[data-k="b1"]'); await pg.click('[data-k="b2"]'); kt(await pg.locator('.hk').count() == 1 and await pg.locator('[data-mau]').count() == 0, 'đã chọn khung thì vào thẳng màn ghép')
        await pg.evaluate("S.anh.push({ id: 'thu', ten: 'thu.jpg', so: '99' }); S.act = 2; dat(S.anh.length - 1); 0"); await pg.click('[data-k=doikhung]'); await pg.wait_for_timeout(420); await pg.click('[data-mau=bao]'); await pg.click('[data-k=doikhung]'); await pg.wait_for_timeout(420); await pg.click('[data-mau=tet]')
        await pg.click('[data-k=doikhung]'); await pg.wait_for_timeout(420)
        kt(await pg.evaluate("(function () { var n = Object.keys(S.gan).length; document.querySelector('[data-mau=tet]').click(); var e = document.querySelector('.khay [data-dat]'); S.act = 5; e.click(); var m = Object.keys(S.gan).length; S.mauLuc = 0; return [e != null, m === n].join(); })()") == 'true,true', 'chạm đúp thẻ khung: không đặt nhầm ảnh')
        ten = "Object.keys(S.gan).map(function (o) { return S.anh[S.gan[o]].id; }).join()"
        tr = await pg.evaluate(ten); await pg.evaluate("(function () { S.anh.unshift({ id: 'dau', ten: 'dau.jpg', so: '00' }); [S.gan].concat(Object.keys(S.ganK).map(function (k) { return S.ganK[k].gan; })).forEach(function (g) { Object.keys(g).forEach(function (o) { g[o]++; }); }); boKhoiO(0); })()")
        kt(await pg.evaluate(ten) == tr, 'đổi khung qua lại rồi xoá 1 ảnh: ảnh trong ô không nhảy')
        kt(await pg.evaluate("(function () { doiKhung('bao'); ganLai([{ id: 'moi', ten: 'moi.jpg', so: '00' }].concat(S.anh)); doiKhung('tet'); return " + ten + "; })()") == tr, 'có ảnh mới về lúc đang ở khung khác: khung cũ vẫn đúng ảnh')
        kt(await pg.evaluate("(function () { S.anh = S.anh.filter(function (a) { return a.id !== 'moi'; }); Object.keys(S.gan).forEach(function (o) { S.gan[o]--; }); delete S.gan[2]; S.anh.pop(); ve(); var k = document.querySelector('.khay'); k.scrollLeft = 60; ve(); return document.querySelector('.khay').scrollLeft; })()") == 60, 'chạm ảnh trong khay: khay không nhảy về đầu')
        kt(await pg.evaluate("Math.min.apply(null, [].map.call(document.querySelectorAll('.khay .kt'), function (e) { e.querySelector('img') && e.querySelector('img').removeAttribute('src'); return e.offsetWidth; })) > 40"), 'khay: ảnh chưa tải xong vẫn giữ chỗ')
        kt(await pg.evaluate("(function () { var f = NHOM.footHtml; NHOM.footHtml = function () { return '<button></button>'; }; S.chonK = true; ve(); var r = [document.querySelectorAll('[data-mau],[data-k=doikhung]').length, document.querySelectorAll('.hk').length]; NHOM.footHtml = f; S.chonK = false; S.khung = 'cotich'; S.gan = {}; S.ganK = {}; ve(); return r.join(); })()") == '0,1', 'máy bạn cùng nhóm: theo khung máy chính, không có lưới và nút Đổi khung')
        kt(await pg.evaluate("[S.khung = 'valentine', ve(), 0][2]") == 0 and 'valentine' in await pg.evaluate(nut) and await pg.locator('.slot').count() == 9, 'lượt cũ đang dùng Valentine vẫn mở và đổi ảnh được')
        kt(await pg.evaluate("(function () { var o = KHUNG.cotich.o; return o.length === 10 && KHUNG.cotich.canva_o.length === 10 && Object.keys(KHUNG).every(function (k) { return KHUNG[k].o.every(function (r) { return r[4] === 'r' || SVG[r[4]]; }); }); })()"), 'khung Cổ tích đủ 10 ô, hình ô nào cũng có nét vẽ')
        # ô in nằm ngang có hình riêng: mặt nạ phải tải được (ngoặc trong địa chỉ làm hỏng url) và xoay theo trang
        mk = await pg.evaluate("""(async function () { var d = document.createElement('i'); d.setAttribute('style', mask('cotich_giay', 1)); var m = d.style.webkitMaskImage || d.style.maskImage || '';
          var im = new Image(); im.src = m.replace(/^url\\(["']?|["']?\\)$/g, ''); await im.decode(); return [!!m, decodeURIComponent(im.src).indexOf("viewBox='0 0 158.4 187'") > 0]; })()""")
        kt(mk == [True, True], 'ô trang sách xé: mặt nạ tải được, xoay đúng chiều → %s' % mk)
        await pg.evaluate("S.khung = 'cotich'; S.gan = { 0: 0 }; S.tach.anh1 = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; S.img.anh1 = S.tach.anh1 + '#goc'; ve(); 0")
        kt(await pg.evaluate("document.querySelector('.slot .ph').getAttribute('src') === S.tach.anh1 && /transparent/.test(document.querySelector('.slot .in').getAttribute('style'))"), 'ô chân dung: tách xong thì hiện người trên nền khung')
        await pg.evaluate("S.tach.anh1 = ''; ve(); 0")
        kt(await pg.evaluate("document.querySelector('.slot .ph').getAttribute('src') === S.img.anh1"), 'tách nền lỗi thì giữ ảnh thường')
        kt(await pg.evaluate("(S.khung = 'tapchi', S.ganK = { valentine: { gan: { 0: 1 }, act: 0 } }, dsKhung().join())") == 'cotich,tet,valentine,tapchi,bao', 'Valentine đang ghép dở: đổi khung khác vẫn còn nút quay lại')
        await pg.evaluate("S.khung = 'cotich'; S.ganK = {}; ve(); 0")
        # ảnh hiện thẳng từ Drive: tách nền phải lấy bản data: của máy chủ, hỏng thì thử lại
        tn = await pg.evaluate("""(async function () { var g = window.goi, q = [], b = boTach; S.img.anh2 = 'https://drive.google.com/thumbnail?id=anh2'; S.lon = {};
          window.goi = function (x) { q.push(x); return Promise.resolve({ anh: { anh2: S.tach.anh1 || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' } }); };
          window.boTach = function () { return Promise.resolve({ segment: function (cv) { return { confidenceMasks: [{ width: cv.width, height: cv.height, getAsFloat32Array: function () { return new Float32Array(cv.width * cv.height).fill(1); } }] }; } }); };
          tachNen('anh2'); await new Promise(function (r) { setTimeout(r, 500); }); window.goi = g; window.boTach = b; return [q.filter(function (x) { return /a=anh&.*s=1200&ids=anh2$/.test(x); }).length === 1, /^data:image.png/.test(S.tach.anh2 || ''), q]; })()""")
        kt(tn[:2] == [True, True], 'ảnh từ Drive: tách nền dùng bản máy chủ trả về → %s' % tn)
        # Codex 30/12: tìm mặt và tách nền dùng chung 1 lượt tải; ảnh không có người thì giữ ảnh thường
        ng = await pg.evaluate("""(async function () { var g = window.goi, q = 0, b = boTach; S.img.anh3 = 'https://drive.google.com/thumbnail?id=anh3'; S.lonCho = {}; delete S.lon.anh3; delete S.mat.anh3; delete S.matCho.anh3;
          window.goi = function (x) { if (/ids=anh3$/.test(x)) q++; return Promise.resolve({ anh: { anh3: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' } }); };
          window.boTach = function () { return Promise.resolve({ segment: function (cv) { return { confidenceMasks: [{ width: cv.width, height: cv.height, getAsFloat32Array: function () { return new Float32Array(cv.width * cv.height); } }] }; } }); };
          tachNen('anh3'); matCho('anh3'); await new Promise(function (r) { setTimeout(r, 400); }); window.goi = g; window.boTach = b; return [q, S.tach.anh3]; })()""")
        kt(ng == [1, ''], 'tách nền + tìm mặt chỉ tải ảnh 1 lần, không thấy người thì giữ ảnh thường → %s' % ng)
        await pg.evaluate("S.gan = { 3: 2 }; ceMo(3); 0"); await pg.wait_for_timeout(100)
        kt(await pg.locator('.ce .gl .tren').count() == 1, 'ô trang sách nằm ngang: màn chỉnh hiện hoa văn in đè'); await pg.evaluate("S.ce = null; 0")
        t = await pg.evaluate("(() => { var c = [S.khung, S.gan]; S.khung = 'tapchi'; S.gan = {}; var d = document.createElement('div'); d.innerHTML = frameHtml(320); S.khung = c[0]; S.gan = c[1]; var e = d.querySelector('.tren'); return [!!e && e.getAttribute('src'), d.firstChild.classList.contains('toi'), d.querySelector('.frame').lastElementChild === e]; })()")
        kt(t == ['khung_tapchi_tren.webp', True, True], '31/12: khung Tạp chí còn trống vẫn hiện chữ nhỏ, kính ngắm, Photo Ticket trên cùng %s' % t)
        # 30/12 khung Tết: ô con tem (ô 12) mới là ô tách nền
        await pg.evaluate("S.khung = 'tet'; S.gan = { 0: 0, 11: 1 }; S.tach.anh1 = S.tach.anh2 = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; ve(); 0")
        kt(await pg.evaluate("[KHUNG.tet.o.length, KHUNG.tet.canva_o.length, laTach(0), laTach(11), document.querySelector('.slot[data-o=\"0\"] .ph').getAttribute('src') === S.img.anh1, document.querySelector('.slot[data-o=\"11\"] .ph').getAttribute('src') === S.tach.anh2]") == [12, 12, False, True, True, True], 'khung Tết đủ 12 ô, chỉ ô con tem được tách nền')
        for w in (320, 390):
            await pg.set_viewport_size({'width': w, 'height': 844})
            for nn in ('vi', 'en'):
                await pg.evaluate("doiNN('%s'); ve(); 0" % nn); await pg.wait_for_timeout(100)
                kt(await pg.evaluate("[].every.call(document.querySelectorAll('.b2top, .b2top *'), function (b) { return !b.clientWidth || b.scrollWidth <= b.clientWidth + 1; }) && document.querySelector('.dk').offsetHeight >= 40"), 'hàng tên khung không tràn (%s, %d px)' % (nn, w))
                kt(await pg.evaluate("(S.chonK = true, ve(), [].every.call(document.querySelectorAll('[data-mau]'), function (b) { var t = b.querySelector('b').getBoundingClientRect(), n = b.querySelector('small').getBoundingClientRect(); return b.offsetWidth >= 130 && (t.right <= n.left || t.bottom <= n.top + 1) && n.right <= b.getBoundingClientRect().right + 1 && b.querySelector('b').scrollWidth <= b.querySelector('b').clientWidth + 1; }))"), 'lưới khung: tên và số ô không đè nhau (%s, %d px)' % (nn, w))
                await pg.evaluate("S.chonK = false; ve(); 0")
        for w, h in ((390, 844), (390, 700), (375, 667)):
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.evaluate("ve(); 0"); await pg.wait_for_timeout(100)
            kt(await pg.evaluate("document.querySelector('.khay .kt').getBoundingClientRect().bottom <= document.querySelector('.foot').getBoundingClientRect().top + 1 && document.querySelector('.khay .kt').offsetHeight >= 80"), 'khay ảnh hiện trọn tấm, cao từ 80 px (%dx%d)' % (w, h))
        await pg.evaluate("doiNN('vi'); S.khung = 'cotich'; S.gan = { 0: 0 }; ceMo(0); 0"); await pg.wait_for_timeout(100)
        kt('xoá phông' in (await pg.locator('.ce').inner_text()).lower() and not pg._loi, 'màn chỉnh ô chân dung báo ô này được xoá phông %s' % pg._loi); await pg.close()

        print('Chọn ảnh: chạm ô là chỉnh, khoá phóng trang, lưu ảnh gốc')   # 31/12
        IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
        CHIA = "window._chia=[];navigator.canShare=()=>true;navigator.share=d=>{_chia.push(d.files.map(f=>f.name+'|'+f.size));return Promise.resolve()}"
        pg = await trang(b, '/chon-anh/#demo2buoc3tet', ua=IP, di_dong=True, init=CHIA); await pg.wait_for_timeout(700)
        kt(await pg.evaluate("['.list','.tile','.grid'].every(q=>getComputedStyle(document.querySelector(q)).touchAction=='pan-x pan-y')"), 'khoá phóng trang: vùng cuộn và ô ảnh đều chỉ cho cuộn')
        kt(await pg.evaluate("(q=>!document.querySelector(q).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})))('.tile img')"), 'lưới ảnh: nhấn giữ không ra bảng lưu bản xem trước')
        await pg.tap('.tile[data-anh="1"]'); await pg.wait_for_timeout(300); await pg.tap('.zluu'); await pg.wait_for_timeout(600)
        kt(await pg.evaluate("_chia.length==1&&/^mirafilm-Mau_02\\.jpg\\|\\d{4,}$/.test(_chia[0][0])") and '#demo2' in pg.url, 'Lưu ảnh trên iPhone: mở bảng chia sẻ đúng 1 tấm, không rời trang %s' % await pg.evaluate("_chia"))
        await pg.evaluate("S.zoom=null;S.daChonK=true;S.khay='het';S.buoc=2;S.act=11;dat(1);0"); await pg.wait_for_timeout(200)
        await pg.tap('[data-o="11"]'); await pg.wait_for_timeout(500)
        kt(await pg.locator('.ce .cexl button').count() == 4 and await pg.locator('.otool').count() == 0, 'chạm 1 lần vào ô có ảnh: vào thẳng màn chỉnh, đủ Xoay, Lật, Đổi ảnh, Bỏ ảnh')
        await pg.tap('[data-k="cexoay"]'); await pg.tap('[data-k="cedong"]')
        kt(await pg.evaluate("!S.ce&&!S.xl['tet|11']&&S.gan[11]===1&&S.act===0"), 'đóng bằng dấu X: ô về như cũ, trỏ sang ô trống kế tiếp')
        await pg.tap('[data-o="11"]'); await pg.wait_for_timeout(500); await pg.tap('[data-k="cexoay"]'); await pg.tap('[data-k="cexong"]')
        kt(await pg.evaluate("S.xl['tet|11'].r") == 90, 'bấm Xong: giữ góc xoay')
        await pg.tap('[data-o="11"]'); await pg.wait_for_timeout(500); await pg.tap('[data-k="cedoi"]'); await pg.tap('.kt[data-dat="2"]')
        kt(await pg.evaluate("S.gan[11]===2&&Object.keys(S.gan).length===1"), 'Đổi ảnh: chạm khay là thay đúng ô đó')
        await pg.tap('[data-o="11"]'); await pg.wait_for_timeout(500); await pg.tap('[data-k="cebo"]')
        kt(await pg.evaluate("S.gan[11]===undefined&&S.act===11"), 'Bỏ ảnh: ô trống lại')
        await pg.evaluate("S.tach.d2='';dat(1);0"); t1 = await pg.inner_text('.tachn'); await pg.evaluate("S.tach.d2=S.img.d2;ve();0"); t2 = await pg.inner_text('.tachn')
        kt('Nhân viên sẽ xoá phông' in t1 and 'bản xem thử' in t2, 'ô xoá phông: có câu báo bản xem thử, nhân viên chỉnh lại')
        kt(not pg._loi, 'chạm ô chỉnh ảnh không lỗi JS %s' % pg._loi); await pg.close()
        pg = await trang(b, '/chon-anh/#thuMucThu123456', ua=IP, di_dong=True, init=CHIA.replace('return Promise.resolve()', "return _chia.length<2?Promise.reject(new DOMException('x','NotAllowedError')):Promise.resolve()"))
        await pg.route('https://script.google.com/**', moGia); await pg.route('**/chon-chung*', lambda r: r.abort())
        goc_gia = []; ANH_GIA = __import__('base64').b64decode('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==').ljust(50000, b'\0')   # ảnh thật 1 điểm, độn cho đủ 50.000 byte
        async def gocGia(route):
            goc_gia.append(route.request.url)
            if route.request.url.endswith('=d'): return await route.fulfill(status=403, body='x', headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=200, content_type='application/octet-stream', body=ANH_GIA, headers={'Access-Control-Allow-Origin': '*'})
        await pg.route('https://lh3.googleusercontent.com/**', gocGia)
        await pg.reload(); await pg.wait_for_timeout(1500); await pg.evaluate("moZoom(0)"); await pg.tap('.zluu'); await pg.wait_for_timeout(500)
        kt(await pg.inner_text('.zluu') == 'Bấm để lưu' and len(goc_gia) == 2, 'Lưu ảnh: nguồn 1 hỏng thì lấy nguồn 2; tải lâu quá thì nút đổi thành Bấm để lưu')
        await pg.tap('.zluu'); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("_chia.length==2&&_chia[1][0]=='mirafilm-DSCF1.jpg|50000'") and len(goc_gia) == 2 and await pg.inner_text('.zluu') == 'Lưu ảnh', 'Lưu ảnh: bấm lại là lưu ngay, không tải lại')
        # soát độc lập 31/12: máy từ chối bảng chia sẻ thì hiện bản nét; vẽ lại vẫn là bản nét; mạng treo thì tự thôi; xoay đi cùng khung khi đổi máy giữ nút
        await pg.evaluate("navigator.share=()=>Promise.reject(new DOMException('x','NotAllowedError'));0"); await pg.tap('.zluu'); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("(ve(), document.querySelector('#zimg img.full').src.indexOf('blob:') === 0)"), 'Lưu ảnh: bảng chia sẻ bị chặn thì hiện bản nét để nhấn giữ, vẽ lại vẫn còn')
        await pg.evaluate("TREO_MS=300;window.fetch=function(u,o){return new Promise(function(_,x){o.signal.addEventListener('abort',function(){x(new DOMException('x','AbortError'))})})};moZoom(1);0")
        await pg.evaluate("window._t=[];window.toast=function(x){_t.push(x)};0"); await pg.tap('.zluu'); await pg.wait_for_timeout(1000)
        kt(await pg.inner_text('.zluu') == 'Lưu ảnh' and await pg.evaluate("_t.length === 2 && /^Nhấn giữ/.test(_t[0]) && !document.querySelector('#zimg img.full')"), 'Lưu ảnh: mạng treo thì tự chuyển sang bản nét; bản nét cũng hỏng thì báo lỗi, trả lại ảnh đang xem')
        await pg.evaluate("S.zoom = null; ve(); 0"); await pg.close()
        pg = await trang(b, '/chon-anh/#demo2nhom'); await pg.wait_for_timeout(500)
        xl = await pg.evaluate("""(async function () { S.daChonK = true; S.buoc = 2; S.act = 0; dat(1); ceMo(0); ceXoay(); S.ce.z = 1.5; S.ce.tay = true; ceDong(true); await new Promise(function (r) { setTimeout(r, 900); });
          var k = 'ca_nhom_' + S.f, d = JSON.parse(localStorage.getItem(k)), o = S.khung + '|0', r1 = d.ban.xl[o].r; ceMo(0); ceXoay(); await new Promise(function (r) { setTimeout(r, 900); });
          var r2 = JSON.parse(localStorage.getItem(k)).ban, z2 = r2.cat[o] && r2.cat[o].z; r2 = r2.xl[o].r; d = JSON.parse(localStorage.getItem(k)); d.v++; d.may.ban2 = Object.assign({}, d.may[NHOM._me()], { so: 9, luc: Date.now() }); d.chot = 'ban2'; d.ban.xl[o].r = 270;
          window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: JSON.stringify(d) })); return [r1, r2, z2, !!S.ce, S.xl[o].r]; })()""")
        kt(xl == [90, 90, 1.5, False, 270], 'nhóm: góc xoay, vùng cắt đi cùng khung, mất nút Gửi in thì màn chỉnh đóng → %s' % xl); await pg.close()

        print('Chọn ảnh: khoá khung khi đang gửi')   # 28/12 Sổ lỗi: gỡ ảnh lúc đang gửi → màn Đã nhận trắng trang
        pg = await trang(b, '/chon-anh/#thuMucThu123456')
        async def moCham(route):
            if route.request.method == 'POST': await asyncio.sleep(1.5)
            await moGia(route)
        await pg.route('https://script.google.com/**', moCham); await pg.route('**/chon-chung*', lambda r: r.abort())
        await pg.reload(); await pg.wait_for_timeout(1500); await pg.click('[data-k="b2"]'); await pg.wait_for_timeout(420); await pg.click('[data-mau]'); await pg.wait_for_timeout(420)
        await pg.evaluate("KHUNG[S.khung].o.forEach(function (_, i) { S.act = i; dat(i); }); 0"); truoc = await pg.evaluate("JSON.stringify([S.khung, S.bw, S.gan, S.xl])")
        await pg.click('[data-k="gui"]'); await pg.wait_for_timeout(200); await pg.click('[data-k="guithat"]'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("S.dangGui") is True, 'chọn ảnh: đang gửi')
        await pg.evaluate("dat(S.gan[0], true); ceMo(0); if (S.ce) ceXoay(); ['[data-k=doikhung]', '[data-k=td]', '[data-k=mau]'].forEach(function (c) { var e = document.querySelector(c); if (e) e.click(); }); 0")
        nh = await pg.evaluate("(function () { var n = 0, f = window.fetch; window.fetch = function (u, o) { if (o && /nhuong|tailen/.test(String(o.body))) n++; return f.apply(this, arguments); }; var b = document.createElement('button'); b.dataset.k = 'nnhuong'; document.body.appendChild(b); var loi = 0, h = function () { loi++; }; window.addEventListener('error', h); b.click(); window.removeEventListener('error', h); b.remove(); var i = document.createElement('input'); i.id = 'up'; document.body.appendChild(i); i.dispatchEvent(new Event('change', { bubbles: true })); i.remove(); window.fetch = f; S.zoom = 2; return [n, loi, S.anh.length, document.getElementById('toast').textContent]; })()")
        kt(nh[:3] == [0, 0, 12] and 'gửi' in nh[3], 'đang gửi: không nhường nút, không tải thêm ảnh → %s' % nh)
        mau = await pg.evaluate("['td', 'mau'].map(function (k) { var c = S.bw, e = document.createElement('button'); S.bw = k === 'mau'; e.dataset.k = k; document.body.appendChild(e); e.click(); e.remove(); var ok = S.bw === (k === 'mau'); S.bw = c; return ok; })")
        kt(mau == [True, True], 'đang gửi: khoá đổi màu cả hai chiều → %s' % mau)
        kt(await pg.evaluate("JSON.stringify([S.khung, S.bw, S.gan, S.xl])") == truoc and await pg.evaluate("!S.ce && !S.chonK && !!document.getElementById('toast')"), 'đang gửi: gỡ, xoay, đổi khung, đổi màu đều bị khoá, có câu báo')
        await pg.wait_for_timeout(2200)
        kt(await pg.locator('.msg .box > div').count() == await pg.evaluate("KHUNG[S.khung].o.length") and await pg.locator('#toast').count() == 0, 'gửi xong: màn Đã nhận đủ ô, câu báo tự mất'); kt(await pg.evaluate('S.zoom === null'), 'gửi xong: ảnh đang xem lớn không giữ lại')
        await pg.evaluate("delete S.gan[0]; ve(); 0")
        kt(await pg.locator('.msg .box > div').count() == await pg.evaluate("KHUNG[S.khung].o.length - 1") and not pg._loi, 'màn Đã nhận thiếu 1 ảnh vẫn hiện, không trắng trang %s' % pg._loi); await pg.close()

        print('Nhân viên + đăng ký ca (chỉ mở trang)')
        for u in ('/nv.html?view=nv&cn=CN1', '/ca.html?view=ca'):
            pg = await trang(b, u, kich=(1280, 800))
            kt(not pg._loi, '%s không lỗi JS %s' % (u, pg._loi)); await pg.close()
        pg = await trang(b, '/ca.html?view=ca')
        await pg.wait_for_timeout(500); await pg.click('text=Nhân Viên A'); await pg.fill('#pin', '1234'); await pg.click('text=Vào'); await pg.wait_for_timeout(600)
        kt(await pg.locator('text=Ca của tôi').count() > 0, 'đăng ký ca có nút Ca của tôi')
        await pg.click('text=📋 Ca của tôi'); await pg.wait_for_timeout(400)
        await pg.click('text=Tháng 11/2026'); await pg.wait_for_timeout(300)
        kt(await pg.locator('.luoi.ct tr').count() == 4, 'Ca của tôi hiện 3 ca tháng trước')
        kt('375.000' in await pg.inner_text('#app'), 'Ca của tôi hiện lương ước tính')
        kt(not pg._loi, 'Ca của tôi không lỗi JS %s' % pg._loi); await chup(pg, 'ca-cua-toi'); await pg.close()

        print('Web app nhân viên')
        pg = await trang(b, '/nhan-vien/', kich=(390, 844))
        await pg.wait_for_selector('#fDN', state='visible')
        await pg.fill('#em', 'NV01'); await pg.fill('#mk', 'sai'); await pg.click('#nDN'); await pg.wait_for_timeout(500)
        kt('Sai email' in await pg.inner_text('#baoDN'), 'nhân viên: sai mật khẩu bị từ chối')
        await pg.fill('#mk', 'Matkhau123'); await pg.click('#nDN'); await pg.wait_for_timeout(700)
        kt(await pg.locator('#fMK:not(.an)').count() == 1 and await pg.locator('button.cn').count() == 0, 'nhân viên: lần đầu bắt đổi mật khẩu ban đầu')
        await pg.fill('#mkCu', 'Matkhau123'); await pg.fill('#mkMoi', 'Rieng2026a'); await pg.click('#fMK button'); await pg.wait_for_timeout(700)
        kt(await pg.locator('button.cn').count() == 2 and 'Vân Uyên' in await pg.inner_text('#tenNV'), 'nhân viên: đăng nhập → nút Vào ca 2 chi nhánh được xếp')
        await pg.click('button.cn >> text=CN3'); await pg.wait_for_timeout(300)
        kt('Bấm lần nữa để Vào ca CN3' in await pg.inner_text('#theCa') and not PHIEN_GIA.get('ca'), 'nhân viên: Vào ca bấm 1 lần chưa vào (hỏi lại)')
        await pg.click('#theCa button.chac'); await pg.wait_for_timeout(1500)
        kt('Đang trong ca | Ca 1 | CN3' in await pg.inner_text('#theCa') and await pg.locator('#nRa').count() == 1, 'nhân viên: vào ca → đồng hồ + nút Ra ca')
        # 15/12 bảng thông báo: chuông có số chưa đọc, thẻ Thông báo mới đầu tab Ca, bấm Đã đọc → hết
        kt((await pg.inner_text('#tbDem')) == '1' and await pg.locator('#theTBMoi:visible').count() == 1 and 'Khách hàng thân thiết' in await pg.inner_text('#theTBMoi'), 'thông báo: chuông 1 chưa đọc + thẻ Thông báo mới đầu tab Ca')
        kt(await pg.locator('#theTBMoi a[href="https://mirafilm.vn/loyalty/"]').count() == 1, 'thông báo: đường dẫn bấm được')
        await pg.click('#theTBMoi [data-doc="2"]'); await pg.wait_for_timeout(600)
        kt(await pg.locator('#theTBMoi:visible').count() == 0 and await pg.locator('#tbDem:visible').count() == 0, 'thông báo: bấm Đã đọc → hết chấm, thẻ ẩn')
        await pg.click('#nChuong'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#tabTB:visible .tb-m').count() == 2 and 'Đã đọc 15/12 08:00' in await pg.inner_text('#tabTB'), 'thông báo: chuông mở bảng, ghi giờ đã đọc')
        await pg.click('#thanh button[data-t="tabCa"]'); await pg.wait_for_timeout(300)
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.click('#nRa'); await pg.wait_for_timeout(200)
        kt('Bấm lần nữa' in await pg.inner_text('#nRa') and not PHIEN_GIA.get('raDaBam'), 'nhân viên: Ra ca cần bấm 2 lần (không dùng hộp thoại)')
        await pg.click('#nRa'); await pg.wait_for_timeout(600)
        kt('ra muộn 92 phút' in await pg.inner_text('#raLyTb'), 'nhân viên: ra muộn hơn giờ hết ca → hỏi lý do làm thêm')
        await pg.fill('#raLyND', 'Khách đông, chị Trúc nhờ ở lại'); await pg.click('#nRa'); await pg.wait_for_timeout(600)
        kt(PHIEN_GIA.get('lyDoRa') == 'Khách đông, chị Trúc nhờ ở lại' and 'làm thêm 92 phút' in await pg.inner_text('#mfToast'), 'nhân viên: gửi lý do → ra ca, chờ quản lý duyệt làm thêm')
        kt('Đã ra ca lúc 15:02' in await pg.inner_text('#mfToast') and await pg.locator('button.cn').count() == 2 and 'Ca 1 | CN1' in await pg.inner_text('#theCa'), 'nhân viên: ra ca → nút Vào ca theo ca đang mở trong lịch')
        kt('vt' in PHIEN_GIA.get('vaoVT', {}) and 'vtLoi' in PHIEN_GIA.get('vaoVT', {}), 'nhân viên: Vào ca gửi kèm vị trí (hoặc lý do không lấy được)')
        kt('T5 03/12 | CN3' in await pg.inner_text('#ls'), 'nhân viên: lịch sử ca')
        PHIEN_GIA['thieuVao'] = True; await pg.click('#nRa') if await pg.locator('#nRa').count() else None
        await pg.evaluate("document.getElementById('ls').innerHTML=''"); await pg.click('#thanh >> text=Thêm'); await pg.click('#nLichThem'); await pg.click('#thanh >> text=Ca'); await pg.wait_for_timeout(600)
        if 'chưa có giờ vào' not in await pg.inner_text('#ls'):
            await pg.reload(); await pg.wait_for_timeout(1500)
        kt('T4 03/12 | CN3 Ca 3' in await pg.inner_text('#ls') or 'CN3 Ca 3' in await pg.inner_text('#ls'), 'nhân viên: Ca gần đây có dòng chưa có giờ vào')
        await pg.fill('#ls form[data-tq] input', 'Làm liền từ Ca 2'); await pg.click('#ls form[data-tq] button'); await pg.wait_for_timeout(600)
        kt(PHIEN_GIA.get('baoQuen') == {'id': 'CN3|2026-12-03|Ca 3|Vân Uyên|quen_vao', 'nd': 'Làm liền từ Ca 2'} and 'chờ quản lý' in await pg.inner_text('#ls'), 'nhân viên: Báo quên vào ca → gửi quản lý, hiện chờ')
        PHIEN_GIA['thieuVao'] = False
        t = await pg.inner_text('#dsMay')
        kt('12 tờ' in t and 'tắt' in t and 'giờ' not in t and re.search(r'CN3\s*Spotlight', t), 'nhân viên: tình trạng máy booth từng phòng gọn (tắt không ghi số giờ)')
        kt('Máy in The Elevator còn 12 tờ' in await pg.inner_text('#dsTB'), 'nhân viên: cảnh báo máy hiện trong app (thay Zalo)')
        kt(await pg.locator('#dsGhi b').count() == 0 and '<b>Linh</b>' in await pg.inner_text('#dsGhi'), 'nhân viên: ghi chú bàn giao hiện, không chèn HTML')
        t = await pg.inner_text('#theStory')   # 10/12 Ảnh story trong ca
        kt('6 album | 2 đồng ý' in t and 'Khách đồng ý' in t and '@minhthu.ng' not in t and 'chờ ảnh chỉnh' in t and 'Khách không đồng ý' in t and 'Chưa mở album' in t and 'Xem thêm 1 album' in t, 'nhân viên: thẻ Ảnh story trong ca – trạng thái từng album, 5 dòng + Xem thêm')
        await pg.click('#theStory [data-dep="abcdefgh2345"]'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA.get('dep', {}).get('bat') is True and await pg.get_attribute('#theStory [data-dep="abcdefgh2345"]', 'aria-pressed') == 'true', 'nhân viên: gắn sao Đẹp cho album khách đồng ý')
        await pg.click('#theStory [data-qr="cccccccccccc"]'); await pg.wait_for_timeout(300)
        kt(await pg.locator('.st-qr').count() == 1, 'nhân viên: QR album cho khách quét lại'); await pg.click('.st-qr')
        if LUU_ANH: await (await pg.query_selector('#theStory')).screenshot(path='/tmp/kiem-thu/story-nv.png')
        # 30/12: ô viết ghi chú thu gọn, máy sắp hết giấy nhắc ở đầu màn
        kt(not await pg.locator('#gND').is_visible() and await pg.locator('#nGhiMo').is_visible(), 'nhân viên: ô viết ghi chú thu gọn sau nút')
        await pg.click('#nGhiMo'); kt(await pg.locator('#gND').is_visible() and not await pg.locator('#nGhiMo').is_visible(), 'nhân viên: bấm Viết ghi chú → mở ô')
        await pg.click('#segGhi >> text=Gửi quản lý'); await pg.fill('#gND', 'Còn 1 xấp bọc ảnh'); await pg.click('#nGhiLuu'); await pg.wait_for_timeout(500)
        kt('Đã gửi quản lý' in await pg.inner_text('#mfToast') and 'Gửi quản lý' in await pg.inner_text('#dsGhi') and 'Còn 1 xấp bọc ảnh' in await pg.inner_text('#dsGhi'), 'nhân viên: ghi chú gửi quản lý')
        kt(not await pg.locator('#gND').is_visible(), 'nhân viên: lưu ghi chú xong → ô thu lại')
        kt('12 tờ' in await pg.inner_text('#canhMay') and await pg.evaluate("document.getElementById('canhMay').getBoundingClientRect().top < document.getElementById('theCa').getBoundingClientRect().top"), 'nhân viên: máy sắp hết giấy nhắc ngay đầu màn Ca')
        await pg.click('#nSuCo'); await pg.select_option('#sCN', 'CN1')
        kt(await pg.locator('#sPhong option').count() == 4, 'sự cố: chọn phòng theo chi nhánh')
        await pg.fill('#sMo', 'Đèn trần phòng chớp liên tục'); await pg.click('#nSuCoGui'); await pg.wait_for_timeout(500)
        kt('Đã gửi nhóm Zalo' in await pg.inner_text('#mfToast') and PHIEN_GIA.get('suco', {}).get('phong') == 'The Pop Art', 'nhân viên: báo sự cố')
        kt(not pg._loi, 'nhân viên không lỗi JS %s' % pg._loi); await chup(pg, 'nhan-vien')
        PHIEN_GIA['tre'] = 3; await pg.reload(); await pg.wait_for_timeout(600)   # 05/12: mạng chậm → app hiện ngay dữ liệu lần trước
        kt(await pg.locator('#mChinh:not(.an)').count() == 1 and 'Vân Uyên' in await pg.inner_text('#tenNV') and 'T5 03/12 | CN3' in await pg.inner_text('#ls') and '12 tờ' in await pg.inner_text('#dsMay'),
           'nhân viên: mạng chậm 3 giây → mở app hiện ngay hồ sơ, lịch sử ca, máy booth lần trước')
        PHIEN_GIA['tre'] = 0; await pg.wait_for_timeout(3500)
        kt(not pg._loi, 'nhân viên (mở từ bộ nhớ) không lỗi JS %s' % pg._loi); await pg.close()
        PHIEN_GIA['tok'] = ''
        pg = await trang(b, '/nhan-vien/', kich=(390, 844))
        # 30/12 mất mạng lúc mở app mà máy chưa có dữ liệu cũ → nói rõ, có Thử lại
        kt(not await pg.locator('#nThuLai').is_visible(), 'nhân viên: chưa đăng nhập, có mạng → không hiện Thử lại')
        cat = lambda r: r.abort(); await pg.route('https://api.mirafilm.vn/**', cat); await pg.evaluate("localStorage.setItem('mfnv_tok', 'x')"); await pg.reload(); await pg.wait_for_timeout(900)
        kt('mất mạng' in await pg.inner_text('#baoDN') and await pg.locator('#nThuLai').is_visible(), 'nhân viên: mở app lúc mất mạng → báo rõ + Thử lại')
        await pg.unroute('https://api.mirafilm.vn/**', cat); await pg.click('#nThuLai'); await pg.wait_for_timeout(700)
        kt('mất mạng' not in await pg.inner_text('#baoDN') and not await pg.locator('#nThuLai').is_visible(), 'nhân viên: có mạng lại, bấm Thử lại → hết báo')
        await pg.wait_for_selector('#fDN', state='visible'); await pg.click('#nQuen')
        await pg.fill('#qEm', 'NV01'); await pg.fill('#qPin', '1234'); await pg.fill('#qMoi', 'Moi2026ab'); await pg.click('#nQ'); await pg.wait_for_timeout(600)
        kt(await pg.locator('#mChinh:not(.an)').count() == 1, 'nhân viên: quên mật khẩu → PIN đặt lại, vào app luôn')
        kt(not pg._loi, 'quên mật khẩu không lỗi JS %s' % pg._loi)
        # Lượt khách
        await pg.click('#segCa >> text=Lượt khách'); await pg.wait_for_timeout(500)
        d = await pg.evaluate("(()=>{const q=document.getElementById('khQRn'),r=q.getBoundingClientRect(),s=[...document.querySelectorAll('select')].map(x=>x.getBoundingClientRect()).filter(x=>x.width&&Math.abs(x.top-r.top)<12);return {vt:getComputedStyle(q).position,canh:s.length}})()")
        kt(d['vt'] != 'fixed' and d['canh'] == 1, '28/12 Lượt khách: nút QR bốc số nằm cạnh ô chọn chi nhánh, không che dòng khách %s' % d)
        t = await pg.inner_text('#segKhach')
        kt('Cọc đặt lịch hôm nay' in t and 'Số 1.13' in t and 'Chị Hà' in t and '15:20' in t and 'T7 05/12' in t and 'Chờ tiền' in t, 'lượt khách: cọc hôm nay, hàng chờ theo số, lịch đặt theo giờ, ngày tới')
        kt(await pg.locator('#segKhach button:has-text("Xác nhận")').count() == 0 and await pg.locator('#segKhach button:has-text("Dời giờ")').count() == 0, 'lượt khách: nhân viên không thấy Xác nhận / Dời giờ')
        kt(await pg.locator('#segKhach button:has-text("Khách đến")').count() == 0, 'lượt khách: khách đặt lịch chỉ còn nút Mời vào')
        await pg.click('#segKhach [data-ngay]'); await pg.wait_for_timeout(200)   # 22/12 mã dời lịch gửi khách
        kt('0900000000 | mã dời K7P2XM' in await pg.inner_text('#segKhach'), 'lượt khách: lịch ngày tới có SĐT + mã dời để gửi khách')
        await chup(pg, 'khach-ma-doi')
        await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.wait_for_timeout(300)   # 30/12 phòng đang có khách → hỏi lại, nói rõ kết thúc lượt của ai
        kt('Kết thúc lượt Hà?' in await pg.inner_text('#segKhach [data-moi="MF1-1204-07"]') and not any(c[0] == 'moiVao' for c in PHIEN_GIA['khach']), 'lượt khách: phòng đang chụp, Mời vào bấm 1 lần chỉ hỏi lại')
        await pg.evaluate('Khach.mo()'); await pg.wait_for_timeout(400); kt('Kết thúc lượt Hà?' in await pg.inner_text('#segKhach'), 'lượt khách: làm mới danh sách không làm mất câu hỏi lại')
        PHIEN_GIA['khLech'] = True; await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.wait_for_timeout(700)
        kt('vừa có bạn khác bấm' in await pg.inner_text('#khBao') and await pg.locator('#khBao').is_visible(), 'lượt khách: bạn khác bấm trước → báo rõ, câu báo không bị danh sách mới xoá'); PHIEN_GIA.pop('khLech')
        cat = lambda r: r.abort(); await pg.route('https://api.mirafilm.vn/**', cat); await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.wait_for_timeout(600)
        kt('Mất kết nối' in await pg.inner_text('#khBao') and await pg.locator('#segKhach button[disabled]').count() == 0, 'lượt khách: rớt mạng lúc bấm → báo rõ, nút không bị khoá cứng'); await pg.unroute('https://api.mirafilm.vn/**', cat)
        await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.click('#segKhach [data-moi="MF1-1204-07"]'); await pg.wait_for_timeout(500)
        kt('v12' in PHIEN_GIA['khDang'], 'lượt khách: gửi kèm mã khách đang chụp'); kt(['moiVao', 1, 'MF1-1204-07'] in PHIEN_GIA['khach'] and await pg.locator('#khHT:visible').count() == 1, 'lượt khách: Mời vào (1 nút) → hiện Hoàn tác')
        await pg.click('#khHTn'); await pg.wait_for_timeout(500)
        kt(['hoanTac', 'ht-1'] in PHIEN_GIA['khach'] and 'Đã hoàn tác' in await pg.inner_text('#khBao'), 'lượt khách: Hoàn tác')
        await pg.wait_for_timeout(2100); PHIEN_GIA['khDangMa'] = 'v99'; await pg.evaluate('Khach.mo()'); await pg.wait_for_timeout(400)   # bạn khác vừa gọi khách mới vào phòng 1
        await pg.click('#segKhach [data-l="goi"][data-p="1"]'); await pg.wait_for_timeout(200)
        kt(not any(c[:2] == ['bsLenh', 'goi'] for c in PHIEN_GIA['khach']) and 'vừa đổi khách' in await pg.inner_text('#khBao'), 'lượt khách: phòng vừa đổi khách, bấm Xong gọi tiếp ngay → không kết thúc nhầm lượt mới')
        await pg.wait_for_timeout(2000); await pg.click('#segKhach [data-moi="MF1-1204-07"]'); PHIEN_GIA['khLech'] = True; await pg.click('#segKhach [data-l="goi"][data-p="1"]'); await pg.wait_for_timeout(700); PHIEN_GIA.pop('khLech')
        kt('vừa có bạn khác bấm' in await pg.inner_text('#khBao') and await pg.locator('#segKhach button[disabled]').count() == 0, 'lượt khách: đang hỏi lại ở nút khác mà lệnh bị từ chối → danh sách vẽ lại, nút bấm được')
        await pg.click('#segKhach [data-l="goi"][data-p="1"]'); await pg.wait_for_timeout(500)
        kt(any(c[:2] == ['bsLenh', 'goi'] for c in PHIEN_GIA['khach']) and PHIEN_GIA['khDang'].count('v99') >= 2, 'lượt khách: xem lại rồi bấm → gọi tiếp, kèm đúng khách đang chụp'); PHIEN_GIA.pop('khDangMa')
        await pg.click('#khQRn'); await pg.wait_for_timeout(300)
        kt('4821' in await pg.inner_text('#khModal'), 'lượt khách: QR bốc số + mã quầy'); await pg.click('#khModal')
        await chup(pg, 'luot-khach')
        await pg.click('#segCa >> text=Ca của tôi')
        # Lịch – đăng ký ca
        kt(await pg.locator('#nDuyet:visible').count() == 0, 'nhân viên thường không thấy tab Duyệt')
        await pg.click('#thanh >> text=Thêm'); await pg.click('#nLichThem'); await pg.wait_for_timeout(700)
        t = await pg.inner_text('#tabLich'); kt('Tháng 12/2026' in t and '120.000' in t and 'Đổi ca / xoay gấp' in t, 'lịch: Ca của tôi – ca + lương ước tính')
        kt('Thưởng' in t and '20.000' in t and '1 ca đạt mốc' in t, 'lịch: ô Thưởng cả tháng')   # 25/12
        g = await pg.inner_text('.gn')   # 29/12 giờ cả năm + thâm niên từng đợt
        kt('Giờ làm năm 2027' in g and '24 giờ' in g and 'Cả năm 2026 bạn làm 1.380 giờ' in g, 'lịch: giờ làm năm nay + cả năm trước')
        kt('Đợt 01/01/2027, đã xét' in g and 'Đủ giờ, được cộng 1.000đ mỗi giờ' in g and 'Đợt 01/07/2027' in g and '180 / 500 giờ' in g and 'Còn 320 giờ nữa là đủ' in g and 'từ tháng 7/2026 đến hết tháng 6/2027' in g, 'lịch: tiến độ thâm niên theo từng đợt xét')
        await pg.click('#dkMoc summary'); m = await pg.inner_text('#dkMoc')
        kt('Ca 1, 2' in m and '3,5 triệu' in m and '+50.000' in m and 'Ca 3' in m and '3,6 triệu' not in m, 'lịch: mốc thưởng gộp ca cùng mốc, chỉ chi nhánh của mình')
        kt('Nghỉ bù (x2)' in m and '+45.000' in m and 'Lễ (x3)' in m and 'Lễ, nghỉ bù' not in m, 'lịch: mốc thưởng ngày nghỉ bù tách khỏi ngày lễ')   # 28/12
        await pg.click('#xdMo'); await pg.wait_for_timeout(500); await pg.select_option('#xdCa', 'Ca 3'); await pg.fill('#xdLy', 'Chị Thoa nhờ'); await pg.click('#xdGui'); await pg.wait_for_timeout(600)
        kt('Chờ quản lý duyệt' in await pg.inner_text('#tabLich'), 'lịch: gửi xin xoay gấp → chờ quản lý duyệt')
        await pg.click('#dkChe >> text=Bảng ca'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabLich'); kt(await pg.locator('#tabLich table.bc tr').count() == 5 and await pg.locator('#tabLich .tn:has-text("Thu Tâm")').count() >= 1, 'lịch: bảng chung rút gọn, tên thẻ màu')
        await pg.click('#dkNoi [data-loc="toi"]'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#tabLich'); kt('Chỉ ca của tôi' in t and 'Thu Tâm' not in t and ('Tuần này bạn' in t), 'lịch: lọc Chỉ ca của tôi (gom 3 chi nhánh, ẩn người khác)')
        PHIEN_GIA['dk'].append(['dkQL'])   # 28/12: có ca đã xếp thì nhãn là icon + chữ, không lòi mã SVG
        await pg.click('#dkChe >> text=Ca của tôi'); await pg.wait_for_timeout(400); await pg.click('#dkChe >> text=Bảng ca'); await pg.wait_for_timeout(700)
        if await pg.locator('#dkNoi [data-loc="toi"]').count(): await pg.click('#dkNoi [data-loc="toi"]'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#tabLich'); kt('đã xếp' in t and '<svg' not in t and await pg.locator('#tabLich .tag svg.ic').count() >= 1, 'lịch: ca đã xếp của tôi có icon, không lòi mã')
        PHIEN_GIA['dk'].remove(['dkQL']); await pg.click('#dkChe >> text=Ca của tôi'); await pg.wait_for_timeout(400); await pg.click('#dkChe >> text=Bảng ca'); await pg.wait_for_timeout(700); await pg.click('#dkNoi [data-loc="cn"]'); await pg.wait_for_timeout(300)
        await pg.click('#dkNoi [data-tuan] >> nth=1'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabLich'); kt('Tuần sau' in t and 'T2' in t and '07/12' in t and 'Thu Tâm' in t and 'Xếp ca' not in t, 'lịch: bảng ca tuần sau theo chi nhánh của mình')
        kt(await pg.locator('#tabLich .lex').count() == 1 and 'Lễ x3' in t and 'Lễ thử: x3 lương giờ' in t, 'lịch: ngày lễ có nhãn Lễ x3 + dòng chú thích')
        await pg.click('#dkNoi td[data-o="5"]'); await pg.wait_for_timeout(300)
        await pg.click('#dkO [data-bam]'); await pg.wait_for_timeout(500)
        kt(['dkBam', 'CN1', 5, False] in PHIEN_GIA['dk'] and await pg.locator('#dkO [data-bam]:has-text("Bỏ")').count() == 1, 'lịch: chạm ô ca → Đăng ký (không gõ PIN) → nút Bỏ')
        await pg.click('#dkODong'); await pg.wait_for_timeout(200)
        # Chốt ca
        PHIEN_GIA['khongCa'] = True
        await pg.click('#thanh >> text=Chốt ca'); await pg.wait_for_timeout(500)
        kt('Chưa tới ca của bạn' in await pg.inner_text('#tabChot') and await pg.locator('#ccXinDoi').count() == 1, 'chốt ca: chưa tới ca theo lịch → không mở, gợi ý xin đổi ca')
        PHIEN_GIA['khongCa'] = False
        # 22/12: CN2 self-booth ghi CK nhiều hơn tiền về → báo rõ, cho sửa tay số đổi tiền (bắt buộc giải trình)
        PHIEN_GIA['ccThem'] = {'cn2': True, 'ckTD': True, 'sb': {'tm': 0, 'ck': 1390000}, 'doiTien': {'t': 1260000, 'ds': [{'tien': 20000, 'gio': '17:58', 'caNhan': True}, {'tien': 150000, 'gio': '18:08'}, {'tien': 150000, 'gio': '18:09'}, {'tien': 150000, 'gio': '18:39'}, {'tien': 150000, 'gio': '20:27'}, {'tien': 150000, 'gio': '20:34'}, {'tien': 90000, 'gio': '21:00', 'caNhan': True}, {'tien': 150000, 'gio': '21:03'}, {'tien': 250000, 'gio': '21:24'}],
                                'tong': 3480000, 'n': 26, 'may': 2220000, 'mayN': 17, 'coc': 0, 'cocN': 0, 'hd': 3370000, 'hdN': 24, 'hdMG': [], 'caNhan': 110000}}
        await pg.click('#thanh >> text=Ca'); await pg.click('#thanh >> text=Chốt ca'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabChot'); kt('1.260.000' in t and '1.390.000' in t and 'nhiều hơn tiền về 130.000' in t and 'khoan gửi' in t and await pg.locator('#ccHoi').count() == 1, 'chốt ca CN2: báo self-booth CK ghi dư, không âm thầm về 0')
        await pg.fill('#ccNhan', '8000000'); await pg.press('#ccNhan', 'Tab'); await pg.wait_for_timeout(200)
        if LUU_ANH: await pg.locator('#tabChot .the:has(#ccPkCK)').screenshot(path='/tmp/kiem-thu/chot-ca-sb-du.png')
        await pg.fill('#ccDT', '0'); await pg.press('#ccDT', 'Tab'); await pg.wait_for_timeout(200)   # 30/12 bắt buộc, không có thì gõ 0
        await pg.click('#ccTayMo'); await pg.wait_for_timeout(200); await pg.fill('#ccTay', '20000'); await pg.press('#ccTay', 'Tab'); await pg.wait_for_timeout(200)
        await pg.fill('#ccBG', '7980000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#tabChot'); kt('7.980.000' in t and 'KHỚP KÉT' in t.upper() and await pg.locator('#ccGT').count() == 1 and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca CN2: sửa tay đổi tiền 20k → trừ két, bắt giải trình')
        if LUU_ANH: await pg.locator('#tabChot .cc2').screenshot(path='/tmp/kiem-thu/chot-ca-sua-tay.png')
        await pg.click('#ccTayBo'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#ccTay').count() == 0 and '8.000.000' in await pg.inner_text('#tabChot'), 'chốt ca CN2: dùng lại số máy tính')
        PHIEN_GIA.pop('ccThem'); await pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('mfcc')).forEach(k => localStorage.removeItem(k))")
        await pg.click('#thanh >> text=Ca'); await pg.click('#thanh >> text=Chốt ca'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabChot')
        if os.environ.get('CHUP'): await pg.screenshot(path='/tmp/chot-ca-dau.png'); await pg.evaluate('window.scrollTo(0, document.body.scrollHeight)'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/chot-ca-cuoi.png'); await pg.evaluate('window.scrollTo(0,0)')
        kt('Ca 2' in t and '13:30 – 17:30' in t and 'CN1' in t and 'tiền mặt | két' in t.lower() and 'chuyển khoản' in t.lower() and await pg.locator('[data-cn2]').count() == 0, 'chốt ca: thẻ đầu gọn ca · giờ · chi nhánh, 2 thẻ Tiền mặt / Chuyển khoản, nhân viên không chọn chi nhánh')
        kt('Ca 2' in t and '8.000.000' in t and 'Vân Uyên | giữ két' in t and 'Thế Hùng' in t, 'chốt ca: mở ca hiện tại, ca trước để lại, người đang trong ca')
        kt(await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: chưa điền đủ thì khoá nút Gửi')
        await pg.wait_for_timeout(300); kt('8.300.000' in await pg.inner_text('#ccXemO') and 'Thu Tâm' in await pg.inner_text('#ccXemO') and 'Khớp' in await pg.inner_text('#ccXemO'), 'chốt ca: bảng xem lại chốt ca hôm nay (Ca 1 đã gửi)')
        await pg.click('#ccXemO [data-xcn="CN3"]'); await pg.wait_for_timeout(400); await pg.click('#ccXemO [data-xn="1"]'); await pg.wait_for_timeout(300); await pg.click('#ccXemO [data-xn="0"]'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#ccXemO [data-xcn="CN1"]').count() == 1, 'chốt ca: xem lại chi nhánh khác thì ở yên chi nhánh đó, không nhảy về'); await pg.click('#ccXemO [data-xcn="CN1"]'); await pg.wait_for_timeout(400)
        await pg.fill('#ccNhan', '8000000'); await pg.press('#ccNhan', 'Tab'); await pg.wait_for_timeout(200)
        kt('Khớp' in await pg.inner_text('#tabChot'), 'chốt ca: nhận két khớp')
        kt('hiện sau khi đếm két' in await pg.inner_text('#tabChot'), 'chốt ca: chưa đếm thì chưa hiện Két phải còn')   # 30/12
        await pg.fill('#ccBG', '8300000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#tabChot'); kt('hiện sau khi đếm két' in t and 'Gõ Tiền mặt từ máy, không có thì gõ 0' in t and await pg.locator('#tabChot .kq.lech').count() == 0, 'chốt ca: đã đếm nhưng chưa gõ Tiền mặt từ máy → chưa so két')
        kt(await pg.locator('#ccGui[disabled]').count() == 1 and 'Còn thiếu: tiền mặt từ máy (không có thì gõ 0).' in t, 'chốt ca: bỏ trống Tiền mặt từ máy → khoá Gửi, nói rõ thiếu gì')
        await pg.fill('#ccDT', '500000'); await pg.fill('#ccCK', '200000'); await pg.press('#ccCK', 'Tab'); await pg.wait_for_timeout(200)
        kt('hiện sau khi đếm két' not in await pg.inner_text('#tabChot') and '8.300.000' in await pg.inner_text('#tabChot') and 'gõ bên Chuyển khoản' in await pg.inner_text('#tabChot'), 'chốt ca: ô CK chỉ tiền đổi ở quầy, CK máy booth không vào két')   # 07/12: 8.000.000 + 500.000 − 200.000
        await pg.click('#ccChiMo'); await pg.fill('#ccChiSo', '50000'); await pg.select_option('#ccChiK', 'Rác'); await pg.click('#ccChiLuu'); await pg.wait_for_timeout(500)
        kt('8.250.000' in await pg.inner_text('#tabChot') and 'Rác' in await pg.inner_text('#tabChot'), 'chốt ca: thêm khoản chi → trừ két')
        await pg.fill('#ccBG', '8200000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#tabChot')
        kt('12 album | 5 đồng ý | 2 không | 5 chưa trả lời' in t and 'Máy tự điền' in t and await pg.locator('#tabChot [data-viec="I"]').count() == 0, 'chốt ca: ô Ảnh story máy tự điền, không chọn tay (15/12)')
        if LUU_ANH: await pg.locator('#tabChot .the:has(.viec2)').screenshot(path='/tmp/kiem-thu/story-chot-ca.png')
        kt('Lệch' in t and await pg.locator('#ccGT').count() == 1 and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: bàn giao lệch → bắt giải trình, khoá Gửi')
        # 28/12: lệch quá 10.000đ → 4 câu hỏi + chọn lý do; hoàn tiền ghi riêng, két tự trừ
        kt('Két lệch −50.000' in t and await pg.locator('#ccHoiL .h1').count() == 4 and await pg.locator('#ccHoiL .lyL button').count() == 6, 'chốt ca: lệch quá 10.000đ → 4 câu hỏi và 6 lý do')
        await pg.click('[data-hoi="hoan"][data-gt="co"]'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#ccHoanF').is_visible(), 'chốt ca: có hoàn tiền mà chưa ghi → mở ô ghi khoản hoàn')
        await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Elevator'); await pg.select_option('#ccHoanLy', 'Khách không đợi được')
        await pg.click('[data-hoi="dem"][data-gt="co"]'); await pg.wait_for_timeout(100)
        kt(await pg.input_value('#ccHoanSo') == '30.000' and await pg.input_value('#ccHoanMay') == 'The Elevator' and await pg.locator('#ccHoanF').is_visible(), 'chốt ca: đang ghi khoản hoàn mà chạm câu khác → không mất chữ đã gõ')
        if LUU_ANH: await pg.locator('#tabChot .the:has(#ccBG)').screenshot(path='/tmp/kiem-thu/chot-ca-hoan.png')
        await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabChot'); kt('8.220.000' in t and 'Hoàn The Elevator' in t and 'Két lệch −20.000' in t, 'chốt ca: ghi khoản hoàn → két tự trừ, số lệch còn lại đúng')
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Elevator'); await pg.select_option('#ccHoanLy', 'Khách không đợi được'); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(400)
        kt('không cần ghi lại' in await pg.inner_text('#ccHoanBao') and len(PHIEN_GIA['chi']) == 2, 'chốt ca: ghi trùng khoản hoàn → hỏi lại, không lưu thêm'); await pg.click('#ccHoanMo')
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Velvet Noir'); await pg.select_option('#ccHoanLy', 'Khách không đợi được'); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(400)
        kt(len(PHIEN_GIA['chi']) == 3 and not await pg.locator('#ccHoanF').is_visible(), 'chốt ca: cùng số tiền nhưng khác máy → ghi luôn, không hỏi'); PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '10000'); await pg.select_option('#ccHoanMay', 'The Elevator'); await pg.select_option('#ccHoanLy', 'Khách không đợi được')
        PHIEN_GIA['chi'].append({'id': 99, 'so': 10000, 'khoan': 'Hoàn The Elevator', 'hoan': True, 'nd': '', 'nguoi': 'Máy booth', 'gio': '15:12', 'anh': '', 'cuaToi': False})
        await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(500)
        kt(not await pg.locator('#ccHoanF').is_visible() and 'Két lệch −10.000' not in await pg.inner_text('#tabChot') and '8.210.000' in await pg.inner_text('#tabChot'), 'chốt ca: máy booth vừa tự ghi khoản đó → tải số mới, đóng ô, không mời ghi thêm')
        PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        # bạn khác vừa ghi 1 khoản hoàn KHÁC (máy khác) trong lúc hỏi trùng → vẫn phải hỏi, không báo nhầm là đã trừ
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Elevator'); await pg.select_option('#ccHoanLy', 'Khách không đợi được')
        PHIEN_GIA['chi'].append({'id': 98, 'so': 5000, 'khoan': 'Hoàn The Velvet Noir', 'hoan': True, 'nd': '', 'nguoi': 'Máy booth', 'gio': '15:12', 'anh': '', 'cuaToi': False})
        PHIEN_GIA['giu_lenh'] = ('hoanThem', asyncio.Event()); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(200); khoa = await pg.locator('#ccHoanSo[disabled]').count(); PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500)
        kt(khoa == 1 and await pg.locator('#ccHoanSo:not([disabled])').count() == 1 and 'không cần ghi lại' in await pg.inner_text('#ccHoanBao') and 'Vẫn lưu' in await pg.inner_text('#ccHoanLuu'), 'chốt ca: đang lưu thì khoá ô; khoản khác vừa ghi không bị nhầm là khoản này')
        # vừa hỏi trùng xong lại có thêm 1 khoản cùng số, cùng máy → bấm Vẫn lưu phải hỏi lại theo khoản mới
        so_chi = len(PHIEN_GIA['chi']); PHIEN_GIA['chi'].append({'id': 99, 'so': 30000, 'khoan': 'Hoàn The Elevator', 'hoan': True, 'nd': '', 'nguoi': 'Máy booth', 'gio': '15:13', 'anh': '', 'cuaToi': False})
        await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(500); kt(len(PHIEN_GIA['chi']) == so_chi + 1, 'chốt ca: có khoản mới hơn khoản đã xác nhận → hỏi lại, không trừ két thêm'); PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        if await pg.locator('#ccHoanF').is_visible(): await pg.click('#ccHoanMo')
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Elevator'); await pg.select_option('#ccHoanLy', 'Khách không đợi được'); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(500)
        await pg.click('[data-hoi="hoan"][data-gt="khong"]'); await pg.wait_for_timeout(150)
        kt(await pg.locator('[data-hoi="hoan"][data-gt="co"].on').count() == 1 and await pg.locator('[data-hoi="hoan"][data-gt="khong"].on').count() == 0, 'chốt ca: ca đã có khoản hoàn thì không chọn Không được, câu gửi quản lý khớp với két')
        PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        for k, g in [('dem', 'co'), ('coc', 'khong'), ('pk', 'co')]: await pg.click(f'[data-hoi="{k}"][data-gt="{g}"]'); await pg.wait_for_timeout(80)
        await pg.click('[data-hoi="ly"][data-gt="Chưa rõ"]'); await pg.wait_for_timeout(100)
        kt(await pg.locator('#ccGui:not([disabled])').count() == 1 and 'báo ngay' in await pg.inner_text('#ccHoiL'), 'chốt ca: chưa rõ lý do vẫn gửi được, ghi rõ quản lý được báo ngay')
        await pg.click('#ccGui'); await pg.wait_for_timeout(150)
        kt(await pg.locator('#ccGui[data-chac="1"]').count() == 0 and PHIEN_GIA.get('cc') is None and await pg.locator('#ccHoanF').is_visible(), 'chốt ca: còn khoản hoàn chưa lưu → chưa cho gửi'); await pg.click('#ccHoanMo'); await pg.wait_for_timeout(100)
        await pg.click('[data-hoi="ly"][data-gt="Thối nhầm tiền"]'); await pg.wait_for_timeout(100); kt(await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: chọn lý do khác thì phải ghi rõ')
        if LUU_ANH: await pg.locator('#tabChot .the:has(#ccBG)').screenshot(path='/tmp/kiem-thu/chot-ca-hoi.png')
        await pg.fill('#ccGT', 'Thối nhầm khách 50k lúc 16:40')
        kt(await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: ghi giải trình → mở Gửi')
        # 01/01/2027: trả lời xong rồi số đổi → không giữ câu trả lời của số cũ
        async def chon_hoi(): return await pg.evaluate("[...document.querySelectorAll('[data-hoi].on')].map(b => b.dataset.hoi).join()")
        await pg.fill('#ccBG', '7500000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        kt(await chon_hoi() == 'hoan,coc,pk' and await pg.locator('#ccGui[disabled]').count() == 1 and 'Đếm lại két rồi chọn lại lý do' in await pg.inner_text('#ccHoiL') and '16:40' in await pg.input_value('#ccGT'), 'chốt ca: sửa số đếm sau khi trả lời → đếm lại, chọn lại lý do mới gửi được, chữ đã gõ còn')
        if LUU_ANH: await pg.locator('#tabChot .the:has(#ccBG)').screenshot(path='/tmp/kiem-thu/chot-ca-doi-so.png')
        await pg.click('[data-hoi="dem"][data-gt="co"]'); await pg.wait_for_timeout(80); kt('Chọn lại lý do' in await pg.inner_text('#ccHoiL') and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: đếm lại rồi vẫn phải chọn lại lý do')
        await pg.click('[data-hoi="ly"][data-gt="Nhập sót"]'); await pg.wait_for_timeout(80); kt(await pg.locator('#ccHoiL .doiSo').count() == 0 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: trả lời lại đủ → mở Gửi, hết câu nhắc')
        await pg.evaluate("(()=>{var g=document.getElementById('ccGui');g.click();var o=document.getElementById('ccBG');o.value='5000000';o.dispatchEvent(new Event('input'));g.click()})()"); await pg.wait_for_timeout(300)
        kt(PHIEN_GIA.get('cc') is None and 'Số tiền vừa đổi' in await pg.inner_text('#mfToast') and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: sửa số rồi chạm Gửi lần hai ngay → không gửi, app tính lại và hỏi lại')
        await pg.evaluate("(()=>{var o=document.getElementById('ccBG');o.value='7400000';o.dispatchEvent(new Event('input'));document.querySelector('[data-hoi=\"dem\"][data-gt=\"co\"]').click()})()"); await pg.wait_for_timeout(200)
        kt(await chon_hoi() == 'dem,hoan,coc,pk' and '7.400.000' == await pg.input_value('#ccBG') and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: gõ số rồi chạm luôn Đã đếm lại → nhận ngay lần đầu cho số mới, lý do vẫn phải chọn lại')
        await pg.fill('#ccBG', '7500000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        await pg.click('[data-hoi="dem"][data-gt="co"]'); await pg.wait_for_timeout(80); await pg.click('[data-hoi="ly"][data-gt="Nhập sót"]'); await pg.wait_for_timeout(80)
        await pg.evaluate("(()=>{var o=document.getElementById('ccPkTM');o.value='0';o.dispatchEvent(new Event('input'));document.querySelector('[data-hoi=\"ly\"][data-gt=\"Chưa rõ\"]').click()})()"); await pg.wait_for_timeout(200)
        kt(await pg.locator('[data-hoi="ly"][data-gt="Chưa rõ"].on').count() == 1 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: gõ ô không làm đổi số lệch rồi chạm luôn lý do khác → nhận ngay')
        await pg.evaluate("(()=>{var o=document.getElementById('ccPkTM');o.value='20000';o.dispatchEvent(new Event('input'));document.querySelector('[data-hoi=\"ly\"][data-gt=\"Thối nhầm tiền\"]').click()})()"); await pg.wait_for_timeout(200)
        kt(await chon_hoi() == 'dem,hoan,coc,pk' and await pg.locator('#ccHoiL .doiSo').count() == 1 and 'rồi chọn lý do' in await pg.inner_text('#mfToast') and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: gõ số rồi chạm luôn lý do → chưa nhận, xem số lệch mới rồi mới chọn')
        await pg.evaluate("localStorage.setItem('_mf', (k => JSON.stringify([k, localStorage.getItem(k)]))(Object.keys(localStorage).find(k => /^mfcc\\|/.test(k))))")
        await pg.evaluate("(()=>{var k=JSON.parse(localStorage.getItem('_mf'))[0],v=JSON.parse(localStorage.getItem(k));v.hoi={dem:'co'};localStorage.setItem(k,JSON.stringify(v));ChotCa.mo()})()"); await pg.wait_for_timeout(400)
        await pg.fill('#ccBG', '7600000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200); co1 = await pg.locator('#ccHoiL .doiSo').count()
        await pg.click('[data-hoi="dem"][data-gt="co"]'); await pg.wait_for_timeout(80); await pg.click('[data-hoi="ly"][data-gt="Nhập sót"]'); await pg.wait_for_timeout(80)
        kt(co1 == 1 and await chon_hoi() == 'dem,ly' and await pg.locator('#ccHoiL .doiSo').count() == 0 and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: đã đếm lại và chọn lại lý do, còn câu khác chưa trả lời → hết câu nhắc số đổi, vẫn khoá Gửi')
        await pg.evaluate("(()=>{var k=JSON.parse(localStorage.getItem('_mf'))[0],v=JSON.parse(localStorage.getItem(k));delete v.hoiSo;localStorage.setItem(k,JSON.stringify(v));ChotCa.mo()})()"); await pg.wait_for_timeout(400); t = await pg.inner_text('#ccHoiL')
        kt('Kiểm lại số lệch ở trên. Đếm lại két' in t and 'Số tiền vừa đổi' not in t, 'chốt ca: nháp lưu từ bản app cũ → hỏi lại mà không nói sai là số vừa đổi')
        await pg.evaluate("(()=>{var x=JSON.parse(localStorage.getItem('_mf')),v=JSON.parse(x[1]);v.pkTM='';v.hoi.ly='Nhập sót';localStorage.setItem(x[0],JSON.stringify(v));localStorage.removeItem('_mf');ChotCa.mo()})()"); await pg.wait_for_timeout(400)
        await pg.click('[data-hoi="ly"][data-gt="Nhập sót"]'); await pg.wait_for_timeout(80)
        PHIEN_GIA['chi'].append({'id': 97, 'so': 200000, 'khoan': 'Rác', 'nd': '', 'nguoi': 'x', 'gio': '15:14', 'anh': '', 'cuaToi': True}); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        kt(await chon_hoi() == 'dem,hoan,coc,pk' and await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: số lệch đổi vì khoản chi → chỉ chọn lại lý do')
        PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        await pg.fill('#ccBG', '8200000'); await pg.press('#ccBG', 'Tab'); await pg.wait_for_timeout(200)
        await pg.click('[data-hoi="dem"][data-gt="co"]'); await pg.wait_for_timeout(80); await pg.click('[data-hoi="ly"][data-gt="Thối nhầm tiền"]'); await pg.wait_for_timeout(100)
        ten = await pg.evaluate("[...document.querySelectorAll('#tabChot [data-bo]')].map(b => b.firstChild.textContent.split(' | ')[0].trim())")
        for _ in ten: await pg.locator('#tabChot [data-bo]').first.click(); await pg.wait_for_timeout(80)
        await pg.fill('#ccGT', 'Thối nhầm khách 50k lúc 16:40 ạ'); kt(await pg.locator('#ccGui[disabled]').count() == 1, 'chốt ca: gõ giải trình mà chưa có người trong ca → nút Gửi vẫn khoá')
        await pg.select_option('#ccThem', ten[0]); await pg.wait_for_timeout(80); await pg.fill('#ccGT', 'Thối nhầm khách 50k lúc 16:40')
        kt(await pg.locator('#tabChot [data-bo]').count() == 1 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: một người gánh cả ca vẫn gửi được')
        for x in ten[1:]: await pg.select_option('#ccThem', x); await pg.wait_for_timeout(80)
        await pg.fill('#ccGT', 'Thối nhầm khách 50k lúc 16:40'); kt(len(ten) > 0 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: đủ người lại → mở Gửi')
        # đăng xuất: người khác vào cùng ca không thấy khoản hoàn, khoản chi gõ dở; đúng người đó vào lại thì còn
        async def vao_lai(em):
            await pg.evaluate("document.getElementById('nThoat').click()"); await pg.wait_for_selector('#fDN', state='visible'); PHIEN_GIA['emNV'] = em
            await pg.fill('#em', 'NV01'); await pg.fill('#mk', 'Matkhau123'); await pg.click('#nDN'); await pg.wait_for_timeout(700); await pg.click('#thanh >> text=Chốt ca'); await pg.wait_for_timeout(500)
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '70000'); await pg.click('#ccChiMo'); await pg.fill('#ccChiSo', '45000')
        await vao_lai('nv@mirafilm.vn'); kt(await pg.locator('#ccHoanF').is_visible() and await pg.input_value('#ccHoanSo') == '70.000', 'chốt ca: đúng người đó đăng nhập lại → khoản hoàn gõ dở vẫn còn')
        await vao_lai('khac@example.test'); kt(await pg.locator('#ccHoanMo').count() == 1 and not await pg.locator('#ccHoanF').is_visible() and await pg.input_value('#ccHoanSo') == '' and await pg.input_value('#ccChiSo') == '', 'chốt ca: người khác đăng nhập → không còn khoản hoàn, khoản chi người trước gõ dở')
        # khoản hoàn đang gửi lúc đổi người: chưa lưu xong thì người sau chưa gửi được; lưu xong thì app tải lại số két trước, không gửi với số cũ
        async def bam_gui(): await pg.evaluate("document.getElementById('mfToast').textContent = ''; document.getElementById('ccGui').disabled = false; document.getElementById('ccGui').click()"); await pg.wait_for_timeout(500); return await pg.inner_text('#mfToast')
        async def ghi_hoan(em):
            await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '70000'); await pg.select_option('#ccHoanMay', 'The Velvet Noir'); await pg.select_option('#ccHoanLy', 'Khách không đợi được')
            PHIEN_GIA['giu_lenh'] = ('hoanThem', asyncio.Event()); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(200); await vao_lai(em)
        so_chi = len(PHIEN_GIA['chi']); await ghi_hoan('nv@mirafilm.vn')
        kt('Khoản hoàn đang lưu' in await bam_gui() and PHIEN_GIA.get('cc') is None, 'chốt ca: khoản hoàn người trước còn đang lưu → người sau chưa gửi được')
        PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500); bao = await bam_gui()
        kt(len(PHIEN_GIA['chi']) == so_chi + 1 and 'vừa đổi' in bao and PHIEN_GIA.get('cc') is None and '70.000' in await pg.inner_text('#tabChot'), 'chốt ca: khoản hoàn lưu xong sau khi đổi người → tải lại số két rồi mới cho gửi')
        PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        # máy booth ghi đúng khoản đó sau khi người sau đã tải số két: máy chủ trả "trùng" cho người trước, người sau vẫn phải tải lại
        await ghi_hoan('khac@example.test'); PHIEN_GIA['chi'].append({'id': 96, 'so': 70000, 'khoan': 'Hoàn The Velvet Noir', 'hoan': True, 'nd': '', 'nguoi': 'Máy booth', 'gio': '15:16', 'anh': '', 'cuaToi': False})
        PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500); bao = await bam_gui()
        kt('vừa đổi' in bao and PHIEN_GIA.get('cc') is None and '70.000' in await pg.inner_text('#tabChot'), 'chốt ca: khoản hoàn trùng với máy booth, câu trả lời về sau khi đổi người → vẫn tải lại số két')
        PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        # khoản chi của người trước lưu hỏng sau khi đổi người: không báo lỗi lên ô của người sau, không lỗi JS
        await pg.click('#ccChiMo'); await pg.fill('#ccChiSo', '45000'); PHIEN_GIA['chiHong'] = True; PHIEN_GIA['giu_lenh'] = ('chiThem', asyncio.Event()); await pg.click('#ccChiLuu'); await pg.wait_for_timeout(200); await vao_lai('nv@mirafilm.vn')
        await pg.click('#ccChiMo'); await pg.fill('#ccChiSo', '12000'); PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500)
        kt(await pg.inner_text('#ccChiBao') == '' and await pg.input_value('#ccChiSo') == '12.000' and await pg.locator('#ccChiLuu:not([disabled])').count() == 1 and 'có thể chưa lưu' in await pg.inner_text('#mfToast') and not pg._loi, 'chốt ca: khoản chi người trước lưu hỏng → có báo, không đụng ô chi của người sau %s' % pg._loi)
        # lưu khoản chi xong mà số két mới chưa về: chạm Lưu lần nữa không ghi hai khoản
        so_chi = len(PHIEN_GIA['chi']); PHIEN_GIA['giu_lenh'] = ('ccMo', asyncio.Event()); await pg.click('#ccChiLuu'); await pg.wait_for_timeout(400); await pg.evaluate("document.getElementById('ccChiLuu').click()"); await pg.wait_for_timeout(300)
        PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(500); kt(len(PHIEN_GIA['chi']) == so_chi + 1 and await pg.input_value('#ccChiSo') == '', 'chốt ca: chạm Lưu khoản chi hai lần lúc số két chưa về → chỉ ghi một khoản')
        PHIEN_GIA['chi'] = PHIEN_GIA['chi'][:so_chi]; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400); PHIEN_GIA.pop('emNV')
        await pg.click('#thanh >> text=Ca'); await pg.evaluate("document.getElementById('tabChot').innerHTML=''"); await pg.click('#thanh >> text=Chốt ca'); await pg.wait_for_timeout(500)
        kt(await pg.input_value('#ccBG') == '8.200.000' and 'mfcc|CN1|2026-12-04|Ca 2' in await pg.evaluate('Object.keys(localStorage).join()'), 'chốt ca: nháp tự lưu trong máy (mở lại vẫn còn)')
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        # vừa lưu khoản hoàn mà số két mới chưa về → chưa cho gửi chốt ca
        await pg.click('#ccHoanMo'); await pg.fill('#ccHoanSo', '30000'); await pg.select_option('#ccHoanMay', 'The Velvet Noir'); await pg.select_option('#ccHoanLy', 'Khách không đợi được')
        PHIEN_GIA['giu_lenh'] = ('ccMo', asyncio.Event()); await pg.click('#ccHoanLuu'); await pg.wait_for_timeout(300); await pg.click('#ccGui'); await pg.wait_for_timeout(200)
        chan = 'đang tải lại số két' in await pg.inner_text('#mfToast') and await pg.locator('#ccGui[data-chac="1"]').count() == 0 and PHIEN_GIA.get('cc') is None
        PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(600); await pg.click('#ccGui'); await pg.wait_for_timeout(150)
        kt(chan and await pg.locator('#ccGui[data-chac="1"]').count() == 1, 'chốt ca: vừa lưu khoản hoàn, số két chưa tải lại xong → chưa cho gửi; tải xong thì gửi được'); PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(500)
        # Codex lượt 4: câu trả lời cũ về muộn không đè số két mới; ô khoản chi đang gõ không mất; đang lưu khoản chi thì chưa cho gửi
        cu = asyncio.Event(); PHIEN_GIA['giu_cu'] = ('ccMo', cu); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(200); PHIEN_GIA.pop('giu_cu')
        PHIEN_GIA['chi'].append({'id': 97, 'so': 7777, 'khoan': 'Rác', 'nd': '', 'nguoi': 'Vân Uyên', 'gio': '15:20', 'anh': '', 'cuaToi': True}); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400); moi = '7.777' in await pg.inner_text('#tabChot'); cu.set(); await pg.wait_for_timeout(400)
        kt(moi and '7.777' in await pg.inner_text('#tabChot'), 'chốt ca: số két cũ về muộn → không đè số mới'); PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        await pg.click('#ccChiMo'); await pg.fill('#ccChiSo', '45000'); await pg.fill('#ccChiND', '2 bình nước'); await pg.click('#ccHoanMo'); await pg.wait_for_timeout(100)
        con = await pg.locator('#ccChiSo').is_visible() and await pg.input_value('#ccChiSo') == '45.000' and await pg.input_value('#ccChiND') == '2 bình nước'; await pg.click('#ccHoanMo'); so_chi = len(PHIEN_GIA['chi'])
        PHIEN_GIA['giu_lenh'] = ('chiThem', asyncio.Event()); await pg.click('#ccChiLuu'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(150); chan = 'đang lưu' in await pg.inner_text('#mfToast') and PHIEN_GIA.get('cc') is None
        PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(700); kt(con and chan and len(PHIEN_GIA['chi']) == so_chi + 1 and await pg.input_value('#ccChiSo') == '', 'chốt ca: mở ô hoàn tiền không mất khoản chi đang gõ; đang lưu khoản chi thì chưa cho gửi; lưu xong ô trống lại'); PHIEN_GIA['chi'].pop(); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(500)
        kt(await pg.evaluate('''async () => { const f = document.getElementById('ccChiAnh'), dt = new DataTransfer(), c = document.createElement('canvas'); c.width = c.height = 9;
          const b = await new Promise(r => c.toBlob(r, 'image/png')); dt.items.add(new File([b], 'a.png', { type: 'image/png' })); f.files = dt.files; f.dispatchEvent(new Event('change')); document.getElementById('ccChiF').removeAttribute('data-k'); document.getElementById('ccHoanMo').click(); document.getElementById('ccHoanMo').click();
          await new Promise(r => setTimeout(r, 400)); return document.getElementById('ccChiXem').classList.contains('an'); }'''), 'chốt ca: ảnh hoá đơn đọc xong muộn → không dính sang khoản khác')
        PHIEN_GIA['chenHoan'] = True; await pg.click('#ccGui'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(700)
        kt('33.000' in await pg.inner_text('#tabChot') and 'LỆCH' in (await pg.inner_text('#mfToast')).upper() and await pg.input_value('#ccBG') == '8.200.000', 'chốt ca: máy booth ghi khoản hoàn đúng lúc gửi → báo lệch, tải số két mới, giữ nháp')
        PHIEN_GIA['chi'] = [c for c in PHIEN_GIA['chi'] if c['id'] != 99]; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(500)
        # 01/01/2027: chọn bạn ở lại làm thêm → gửi kèm để máy chủ không cho bạn đó Ra ca, kể cả khi gửi lại lúc có mạng
        ol = await pg.locator('#tabChot [data-ol]').all_inner_texts(); kt(len(ol) == await pg.locator('#tabChot [data-bo]').count() and not await pg.locator('#tabChot [data-ol].on').count() and 'Không ai ở lại' in await pg.inner_text('#tabChot .ol'), 'chốt ca: dòng Ở lại làm thêm có đủ người trong ca, mặc định không chọn ai')
        await pg.locator('#tabChot [data-ol]').last.click(); await pg.wait_for_timeout(100); kt(await pg.locator('#tabChot [data-ol].on').all_inner_texts() == ol[-1:] and 'vẫn trong ca' in await pg.inner_text('#tabChot .ol') and await pg.input_value('#ccBG') == '8.200.000', 'chốt ca: chọn bạn ở lại, số đã nhập giữ nguyên')
        if LUU_ANH: await pg.locator('#tabChot .the').first.screenshot(path='/tmp/kiem-thu/chot-ca-o-lai.png')
        PHIEN_GIA['matMang'] = True
        await pg.click('#ccGui'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(500)
        kt('mất mạng' in (await pg.inner_text('#mfToast')).lower() and 'chưa gửi được' in (await pg.inner_text('#tabChot')).lower() and 'thay bản đang chờ' in await pg.inner_text('#tabChot'), 'chốt ca: mất mạng → giữ trong máy, báo sẽ tự gửi')
        cho = "JSON.stringify((JSON.parse(localStorage.getItem('mfcc_hop'))[0] || {}).oLai || [])"
        await pg.locator('#tabChot [data-ol]').last.click(); await pg.wait_for_timeout(100); bo = json.loads(await pg.evaluate(cho)); await pg.locator('#tabChot [data-ol]').last.click(); await pg.wait_for_timeout(100)
        kt(bo == [] and json.loads(await pg.evaluate(cho)) == ol[-1:], 'chốt ca: đang chờ mạng mà đổi bạn ở lại → bản chờ gửi đổi theo màn hình')
        nvHop = "JSON.stringify((JSON.parse(localStorage.getItem('mfcc_hop'))[0] || {v: {}}).v.nv)"; truocNV = json.loads(await pg.evaluate(nvHop)); await pg.locator('#tabChot [data-bo]').last.click(); await pg.wait_for_timeout(100)
        kt(json.loads(await pg.evaluate(nvHop)) == truocNV[:-1] and json.loads(await pg.evaluate(cho)) == [], 'chốt ca: đang chờ mạng mà bỏ người ở lại khỏi ca → bản chờ gửi bỏ theo, không giữ tên cũ')
        await pg.select_option('#ccThem', truocNV[-1]); await pg.wait_for_timeout(100); await pg.locator('#tabChot [data-ol]').last.click(); await pg.wait_for_timeout(100)
        kt(json.loads(await pg.evaluate(nvHop)) == truocNV and json.loads(await pg.evaluate(cho)) == ol[-1:], 'chốt ca: thêm lại người và chọn ở lại → bản chờ gửi có đủ cả hai'); hopCu = await pg.evaluate("localStorage.getItem('mfcc_hop')")
        kt(not await pg.evaluate("fetch('/nhan-vien/chot-ca.js').then(r => r.text()).then(t => { const el = document.createElement('div'); localStorage.setItem('mfcc_hop', localStorage.getItem('mfcc_hop')); let loi = ''; const nghe = e => { loi = e.message; }; window.addEventListener('error', nghe); const cu = window.ChotCa; (0, eval)(t); window.dispatchEvent(new Event('online')); window.ChotCa = cu; window.removeEventListener('error', nghe); return loi; })"), 'chốt ca: có mạng lại khi app chưa vào xong thì không lỗi')
        await pg.wait_for_timeout(500)   # lượt gửi thử do sự kiện online ở trên phải hỏng xong, kẻo lượt sau bị bỏ qua
        # 02/01/2027 Codex vòng 4: máy hết chỗ nhớ; gửi lúc xem như nhân viên (A.nv thêm xemNhu vào gói gửi)
        await pg.evaluate("() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mfcc_hop') throw new Error('QuotaExceeded'); return window.__set.call(this, k, v); }; }"); await pg.locator('#tabChot [data-ol]').last.click(); await pg.wait_for_timeout(100); t = await pg.inner_text('#mfToast')
        await pg.evaluate("() => { Storage.prototype.setItem = window.__set; }"); kt('hết chỗ nhớ' in t and await pg.locator('#tabChot [data-ol].on').all_inner_texts() == ol[-1:] and await pg.evaluate("localStorage.getItem('mfcc_hop')") == hopCu, 'chốt ca: máy hết chỗ nhớ → báo không đổi được, màn hình vẫn khớp bản chờ gửi')
        kt(await pg.evaluate("""async h => { const t = await (await fetch('/nhan-vien/chot-ca.js')).text(), cu = window.ChotCa; (0, eval)(t); const moi = window.ChotCa; window.ChotCa = cu; localStorage.setItem('mfcc_hop', h); let n = 0;
            moi.gan({ NV: { email: 'thu', chiXem: 1 }, bao() {}, nv() { n = 9; return new Promise(() => {}); } }); moi.guiHop(); if (n) return 'đã gửi lúc xem như';
            moi.gan({ NV: { email: JSON.parse(h)[0]._ai }, bao() {}, nv(l, x) { if (n++) return new Promise(() => {}); x.xemNhu = 'ai'; return Promise.reject(new Error('Đang xem như')); } }); moi.guiHop(); await new Promise(r => setTimeout(r, 100)); const con = localStorage.getItem('mfcc_hop'); localStorage.setItem('mfcc_hop', h); return con; }""", hopCu) == '[]', 'chốt ca: đang xem như nhân viên thì không gửi bản chờ; gói gửi bị thêm chữ mà máy chủ từ chối thì vẫn bỏ đúng bản')
        # 02/01/2027 Codex vòng 5, 6: lượt gửi còn treo thì không gửi chồng, hỏng xong mới gửi lại và vẫn còn bản chờ
        kt(await pg.evaluate("""async h => { const t = await (await fetch('/nhan-vien/chot-ca.js')).text(), cu = window.ChotCa; (0, eval)(t); const moi = window.ChotCa; window.ChotCa = cu; localStorage.setItem('mfcc_hop', h);
            const st = window.setTimeout, cho = ms => new Promise(r => st(r, ms)); window.setTimeout = (f, ms, ...a) => st(f, ms > 5000 ? 30 : ms, ...a);   // hẹn giờ dài thì cho tới ngay
            let n = 0, hong; moi.gan({ NV: { email: 'thu' }, bao() {}, nv() { n++; return new Promise((_, x) => { hong = x; }); } }); moi.guiHop(); await cho(100); moi.guiHop(); const a = n; window.setTimeout = st; hong(new Error('Mất kết nối')); await cho(30); const giu = localStorage.getItem('mfcc_hop') === h; moi.guiHop(); return [a, giu, n].join(); }""", hopCu) == '1,true,2', 'chốt ca: đang gửi thì không gửi chồng, mất mạng thì giữ bản chờ và gửi lại được')
        # xem như nhân viên: không đổi được bản chờ gửi; nháp cũ hơn bản chờ thì mở lại theo bản chờ
        await pg.evaluate("h => { const a = JSON.parse(h)[0], k = ['mfcc', a.cn, a.ngay, a.ca].join('|'), v = JSON.parse(localStorage.getItem(k)); v.nv = v.nv.slice(0, 1); v.oLai = []; localStorage.setItem(k, JSON.stringify(v)); ChotCa.mo(); }", hopCu); await pg.wait_for_timeout(400)
        kt(await pg.locator('#tabChot [data-ol].on').all_inner_texts() == ol[-1:] and await pg.locator('#tabChot [data-bo]').count() == len(truocNV), 'chốt ca: nháp cũ hơn bản chờ gửi → mở lại hiện đúng người trong bản chờ')
        PHIEN_GIA['matMang'] = False; PHIEN_GIA['khongGiu'] = True; caCu = PHIEN_GIA.get('ca'); PHIEN_GIA['ca'] = {'id': 3, 'cn': 'CN1', 'vao': '2026-12-04 09:25:00', 'ca': 'Ca 1', 'kt': '2026-12-04 13:30:00', 'oLai': True}
        await pg.evaluate("window.dispatchEvent(new Event('online'))"); await pg.wait_for_timeout(700)
        kt('Không giữ ' + ol[-1] in await pg.inner_text('#mfToast'), 'chốt ca: máy chủ không giữ bạn đó lại được thì báo rõ, kể cả lúc gửi lại khi có mạng'); PHIEN_GIA.pop('khongGiu')
        kt('nhớ bấm Ra ca' in await pg.text_content('#theCa'), 'chốt ca: gửi xong thì màn Ca đổi sang nhắc bạn ở lại bấm Ra ca')
        oLaiGui = PHIEN_GIA.get('oLai'); ccGui = PHIEN_GIA.get('cc')
        async def gui_lai(): await pg.evaluate("h => { localStorage.setItem('mfcc_hop', h); window.dispatchEvent(new Event('online')); }", hopCu); await pg.wait_for_timeout(700)
        await pg.evaluate("document.getElementById('raLy').classList.remove('an'); document.getElementById('raLyND').value = 'Khách đông'"); await gui_lai()
        kt(await pg.input_value('#raLyND') == 'Khách đông', 'chốt ca: gửi xong lúc đang ghi lý do Ra ca thì không mất chữ'); await pg.evaluate("document.getElementById('raLy').classList.add('an')")
        PHIEN_GIA['khongGiu'] = True; await pg.evaluate("h => { const a = JSON.parse(h)[0], b = JSON.parse(h)[0]; b.ca = 'Ca thử'; delete b.oLai; localStorage.setItem('mfcc_hop', JSON.stringify([a, b])); window.dispatchEvent(new Event('online')); }", hopCu); await pg.wait_for_timeout(1000); PHIEN_GIA.pop('khongGiu'); t = await pg.inner_text('#mfToast')
        kt('Đã gửi chốt ca Ca thử' in t and 'Không giữ ' + ol[-1] + ' lại trong ' + json.loads(hopCu)[0]['ca'] in t and await pg.evaluate("localStorage.getItem('mfcc_hop')") == '[]', 'chốt ca: gửi dồn 2 ca thì lời nhắc không giữ được vẫn còn ở câu báo sau cùng (%s)' % t)
        PHIEN_GIA['ca'] = None; PHIEN_GIA['caMo'] = [{'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 2', 'gio': '13:30 – 18:00'}]; await gui_lai()
        kt('Ca 2 | CN1' in await pg.text_content('#theCa') and 'Ca 1 | CN3' not in await pg.text_content('#theCa'), 'chốt ca: tự ra ca xong thì nút Vào ca theo ca đang mở mới nhất'); PHIEN_GIA.pop('caMo'); PHIEN_GIA['ca'] = caCu; await gui_lai(); PHIEN_GIA['oLai'] = oLaiGui; PHIEN_GIA['cc'] = ccGui
        kt(PHIEN_GIA.get('oLai') == ol[-1:] and not await pg.locator('#tabChot .ol').count(), 'chốt ca: gửi đúng tên bạn ở lại, gửi xong thì ẩn dòng này (%s)' % PHIEN_GIA.get('oLai'))
        t = await pg.inner_text('#tabChot'); kt(PHIEN_GIA.get('cc', {}).get('banGiao') == 8200000 and PHIEN_GIA['cc']['giaiTrinh'] == 'Thối nhầm tiền: Thối nhầm khách 50k lúc 16:40 (đã đếm lại két, có hoàn tiền, không có khách cọc, phụ kiện đủ)' and PHIEN_GIA['cc']['hoi']['ly'] == 'Thối nhầm tiền' and 'đã gửi 17:31' in t.lower() and 'chưa gửi được' not in t.lower() and 'cần sửa thì nhắn quản lý' in t.lower() and await pg.locator('#ccGui').count() == 0 and await pg.locator('#ccBG[disabled]').count() == 1, 'chốt ca: có mạng lại → tự gửi; đã gửi thì khoá, chỉ quản lý sửa')
        # 02/01/2027: dòng Thưởng ca, chỉ hiện sau khi gửi và khi máy chủ có trả
        kt(await pg.locator('#ccThuong').count() == 0, 'chốt ca: máy chủ chưa trả thưởng thì không có dòng thưởng')
        them0 = PHIEN_GIA.get('ccThem', {}); PHIEN_GIA['ccThem'] = {**them0, 'thuong': None}; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#ccThuong').count() == 0 and 'mốc' not in await pg.inner_text('#tabChot'), 'chốt ca: đã gửi mà không đạt mốc → không báo gì')
        PHIEN_GIA['ccThem'] = {**them0, 'thuong': {'tien': 45000, 'moc': 4500000}}; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400); t = await pg.inner_text('#ccThuong')
        kt('Ca này đạt mốc 4,5 triệu' in t and 'Mỗi bạn trong ca được thưởng 45.000đ' in t, 'chốt ca: đạt mốc → ghi tiền thưởng mỗi bạn'); await chup(pg, 'chot-ca-thuong-dat')
        cc0 = PHIEN_GIA.pop('cc'); await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400); kt(await pg.locator('#ccThuong').count() == 0 and await pg.locator('#ccGui').count() == 1, 'chốt ca: chưa gửi thì chưa hiện thưởng')
        PHIEN_GIA['cc'] = cc0; PHIEN_GIA['ccThem'] = them0; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        # 01/01/2027: quản lý mở lại phiếu lệch đã gửi, máy chủ có lưu số két phải còn lúc gửi
        g = PHIEN_GIA['cc']; cu_cc = dict(g); g.update(caTruoc=8000000, lechMay=0, phaiCon=sum(int(g.get(k) or 0) for k in ('nhan', 'dtTM', 'pkTM')) - int(g.get('ckDoi') or 0) - sum(c['so'] for c in PHIEN_GIA['chi'])); cu_ql = PHIEN_GIA.get('ql'); PHIEN_GIA['ql'] = True
        await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400)
        kt(await chon_hoi() == 'dem,hoan,coc,pk,ly' and await pg.locator('#ccHoiL .doiSo').count() == 0 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: quản lý mở lại phiếu đã gửi, số không đổi → giữ đủ câu trả lời')
        PHIEN_GIA['ccThem'] = {**them0, 'moCa': [{'cn': k, 'ngay': '2026-12-04', 'ca': 'Ca 2', 'gio': '13:30 – 17:30'} for k in ('CN1', 'CN3')]}   # để bài dưới đổi chi nhánh giữa lúc đang gửi
        PHIEN_GIA['ccSua'] = '2026-12-04 18:00:00'; await pg.evaluate('ChotCa.mo()'); await pg.wait_for_timeout(400); t = await pg.inner_text('#ccHoiL')
        kt(await chon_hoi() == 'dem,hoan,coc,pk' and 'Kiểm lại số lệch ở trên. Chọn lại lý do.' in t and 'Số tiền vừa đổi' not in t, 'chốt ca: phiếu đã sửa sau khi gửi → chỉ nhờ chọn lại lý do, không nói sai là số vừa đổi')
        await pg.click('[data-hoi="ly"][data-gt="Nhập sót"]'); await pg.wait_for_timeout(80); kt(await pg.locator('#ccHoiL .doiSo').count() == 0 and await pg.locator('#ccGui:not([disabled])').count() == 1, 'chốt ca: phiếu đã sửa, chọn lại lý do là gửi được')
        # chặn lượt tự gửi 30 giây một lần chen vào giữa bài này: app tưởng đang mất mạng, nút Gửi vẫn gửi
        await pg.evaluate("h => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); localStorage.setItem('mfcc_hop', h); }", hopCu); await pg.click('#ccGui'); await pg.wait_for_timeout(200)
        hopXua = json.loads(hopCu); hopXua[0]['v']['chuLay'] = 1; hopMoi = json.loads(hopCu); hopMoi[0]['v']['chuLay'] = 7; await pg.evaluate("h => localStorage.setItem('mfcc_hop', h)", json.dumps(hopXua))
        PHIEN_GIA['ccTuChoi'] = 1; await pg.click('#ccGui'); await pg.wait_for_timeout(600)
        kt('đã khoá' in await pg.inner_text('#mfToast') and await pg.evaluate("localStorage.getItem('mfcc_hop')") == '[]' and await pg.evaluate("JSON.parse(localStorage.getItem('mfcc|CN1|2026-12-04|Ca 2')).chuLay") != 1 and await pg.locator('#ccGui:not([disabled])').count() == 1 and 'app tự gửi lại' not in await pg.inner_text('#tabChot'), 'chốt ca: máy chủ không nhận bản sửa → không tự gửi lại số cũ, số mới còn trong nháp, bỏ câu hẹn tự gửi')
        await pg.evaluate("""h => { localStorage.setItem('mfcc_hop', h); const f = window.fetch; window.fetch = (u, o) => /"ccGui"/.test((o && o.body) || '') ? (window.fetch = f, Promise.resolve(new Response('<html>502</html>'))) : f(u, o); }""", json.dumps(hopXua)); await pg.click('#ccGui'); await pg.wait_for_timeout(200); await pg.click('#ccGui'); await pg.wait_for_timeout(500)
        con = json.loads(await pg.evaluate("localStorage.getItem('mfcc_hop')")); kt(len(con) == 1 and con[0]['v']['chuLay'] != 1 and 'tự gửi khi có mạng' in await pg.inner_text('#mfToast'), 'chốt ca: trả lời về là trang lỗi → coi như mất mạng, giữ bản mới để tự gửi lại')
        await pg.evaluate("h => localStorage.setItem('mfcc_hop', h)", json.dumps(hopXua)); await pg.click('#ccGui'); await pg.wait_for_timeout(200)
        gui0 = await pg.evaluate("""() => { const f = window.__f = window.fetch; window.fetch = (u, o) => /"ccGui"/.test((o && o.body) || '') ? new Promise(r => { window.__tha = r; }).then(() => f(u, o)) : f(u, o); document.getElementById('ccGui').click(); return localStorage.getItem('mfcc_hop'); }""")
        gui0 = json.loads(gui0); kt(len(gui0) == 1 and gui0[0]['v']['chuLay'] != 1, 'chốt ca: gửi bản sửa còn treo → bản chờ trong máy đã là bản mới, đóng app mở lại không gửi số cũ')
        await pg.evaluate("h => { localStorage.setItem('mfcc_hop', h); localStorage.setItem('mfcc|CN3|2026-12-04|Ca 2', JSON.stringify({ _luc: Date.now(), nv: ['Thu Tâm'], nhan: 1234000, dtTM: '', pkTM: '', pkCK: '', ckDoi: '', ck2: 1, banGiao: '', chuLay: '', giaiTrinh: '', hoi: {}, viec: {} })); }", json.dumps(hopMoi)); await pg.click('#tabChot [data-ca][data-cn="CN3"]'); await pg.wait_for_timeout(400)
        await pg.evaluate("() => { window.__tha(); window.fetch = window.__f; }"); await pg.wait_for_timeout(700); con = json.loads(await pg.evaluate("localStorage.getItem('mfcc_hop')"))
        kt(len(con) == 1 and con[0]['v']['chuLay'] == 7, 'chốt ca: lượt gửi cũ xong thì không xoá bản chờ mới hơn của cùng ca (%s)' % len(con))
        kt('1234000' in (await pg.evaluate("localStorage.getItem('mfcc|CN3|2026-12-04|Ca 2')") or '') and await pg.input_value('#ccNhan') == '1.234.000' and 'CN1' in await pg.inner_text('#mfToast'), 'chốt ca: gửi xong lúc đã mở chi nhánh khác → không xoá nháp bên đó, báo rõ đã gửi ca nào')
        await pg.evaluate("() => { localStorage.removeItem('mfcc_hop'); delete navigator.onLine; }"); await pg.click('#tabChot [data-ca][data-cn="CN1"]'); await pg.wait_for_timeout(400); PHIEN_GIA['ccThem'] = them0
        PHIEN_GIA.pop('ccSua'); PHIEN_GIA['cc'] = cu_cc; PHIEN_GIA.pop('ql') if cu_ql is None else PHIEN_GIA.update(ql=cu_ql)
        await pg.evaluate("Object.keys(localStorage).filter(k => /^mfcc\\|/.test(k)).forEach(k => localStorage.removeItem(k)); ChotCa.mo()"); await pg.wait_for_timeout(400)
        await pg.click('#thanh >> text=Thêm'); await pg.click('#nSoTayQL'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabSoTay'); kt('Chốt ca' in t and 'Xử lý khiếu nại' in t and await pg.locator('#stTim').count() == 1 and await pg.locator('#tabSoTay [data-st]').count() == 0, 'sổ tay: chung 3 chi nhánh, ô tìm + chủ đề (không còn chọn CN)')
        # 21/12 tab Hỏi đáp: hỏi → trợ lý trả lời ngay dưới câu hỏi, nút làm ngay + chip Sổ tay mở đúng bước
        await pg.click('#thanh >> text=Hỏi đáp'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabHoiDap'); kt('Chưa chắc làm sao' in t and 'các bạn khác không thấy' in t and 'Chỉ bạn thấy câu mình hỏi' in t and 'còn trả lời bạn 15 câu' in await pg.inner_text('#hdHan'), 'hỏi đáp: hỏi riêng, màn trống + còn 15 câu hôm nay')
        await pg.fill('#hdNhap', 'Két lệch 20k thì gửi chốt ca được không'); await pg.click('#hdGui'); await pg.wait_for_selector('#tabHoiDap .hd-lam', timeout=5000)
        t = await pg.inner_text('#hdLuong'); kt('Trợ lý' in t and 'Đếm lại két' in t and 'Mở Chốt ca' in t and 'Sổ tay: Chốt ca' in t and PHIEN_GIA['hdHoi'][-1].get('cn') == 'CN1', 'hỏi đáp: trợ lý trả lời ngay dưới câu hỏi, có nút Mở Chốt ca + chip Sổ tay')
        await pg.evaluate("window._kcn = document.getElementById('khoiCN').classList.contains('an'); document.getElementById('khoiCN').classList.remove('an'); const b = document.querySelector('#tabHoiDap .hd-lam'); b._cu2 = b.dataset.lam; b.dataset.lam = 'ban_giao'; b.click(); b.dataset.lam = b._cu2"); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("document.activeElement.id") == 'gND' and await pg.locator('#fGhi').is_visible(), 'hỏi đáp: nút Ghi bàn giao mở sẵn ô ghi chú')
        await pg.evaluate("document.getElementById('khoiCN').classList.toggle('an', window._kcn)"); await pg.click('#thanh >> text=Hỏi đáp'); await pg.wait_for_timeout(400)
        # 22/12 ảnh kèm câu: chọn ảnh → thu nhỏ jpeg, bỏ được, gửi không cần gõ chữ, xem to; dán cũng nhận
        px = await pg.evaluate("(() => { const c = document.createElement('canvas'); c.width = 2600; c.height = 1300; c.getContext('2d').fillRect(0, 0, 9, 9); return c.toDataURL('image/png').split(',')[1]; })()")
        tep = {'name': 'loi.png', 'mimeType': 'image/png', 'buffer': base64.b64decode(px)}
        await pg.set_input_files('#hdFile', [tep, tep, tep]); await pg.wait_for_function("document.querySelectorAll('#hdKem img').length === 2", timeout=5000)
        kt(await pg.locator('#hdChup.het').count() == 1 and await pg.is_enabled('#hdGui'), 'hỏi đáp ảnh: tối đa 2 ảnh, có ảnh thì gửi được dù chưa gõ')
        await pg.click('#hdKem [data-bo-hinh="1"]'); await pg.click('#hdGui'); await pg.wait_for_function("document.querySelectorAll('#hdLuong .hd-hinh img').length === 1 && !document.querySelector('#hdLuong .hd-dang')", timeout=5000)
        g = PHIEN_GIA['hdHoi'][-1]; co = await pg.evaluate("u => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = u; })", g['anh'][0])
        kt(len(g['anh']) == 1 and g['anh'][0].startswith('data:image/jpeg') and co == [1280, 640] and await pg.locator('#hdKem img').count() == 0, 'hỏi đáp ảnh: thu nhỏ 1280px jpeg trước khi gửi, ô ảnh trống lại')
        await pg.click('#hdLuong [data-phong]'); kt(await pg.locator('#hdPhong img').count() == 1, 'hỏi đáp ảnh: bấm xem to'); await pg.keyboard.press('Escape'); kt(await pg.locator('#hdPhong').count() == 0, 'hỏi đáp ảnh: Esc đóng')
        await pg.evaluate("b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), d = new DataTransfer(); d.items.add(new File([u], 'dan.png', { type: 'image/png' })); document.getElementById('hdNhap').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", px)
        await pg.wait_for_function("document.querySelectorAll('#hdKem img').length === 1", timeout=5000); kt(True, 'hỏi đáp ảnh: dán ảnh từ bộ nhớ tạm'); await pg.click('#hdKem [data-bo-hinh="0"]')
        PHIEN_GIA['hd'].pop(); await pg.click('#tabHoiDap [data-xem="chung"]'); await pg.wait_for_timeout(200)
        await pg.click('#thanh >> text=Chốt ca'); await pg.click('#thanh >> text=Hỏi đáp'); await pg.click('#tabHoiDap [data-xem="hoi"]'); await pg.wait_for_timeout(500)
        await pg.click('#tabHoiDap .hd-chip'); await pg.wait_for_timeout(500)
        kt(await pg.locator('#tabSoTay .sd-buoc li.chi').count() == 1 and 'Bàn giao két' in await pg.inner_text('#tabSoTay li.chi') and 'CN3: CK máy app tự điền' in await pg.inner_text('#tabSoTay li.chi') and await pg.locator('#tabSoTay [data-quay]').count() == 2, 'hỏi đáp → Sổ tay: sáng đúng bước 2, dòng CN3 riêng, có Quay lại câu hỏi')
        await pg.click('#tabSoTay [data-quay] >> nth=0'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#tabHoiDap:visible').count() == 1, 'Sổ tay → Quay lại câu hỏi về tab Hỏi đáp')
        await pg.click('#tabHoiDap [data-ro]'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#hdLuong [data-ro].ok').count() == 1 and 'không kèm tên bạn' in await pg.inner_text('#hdLuong'), 'hỏi đáp: bấm Rõ rồi → câu vào mục chung, không kèm tên')
        await pg.click('#tabHoiDap [data-xem="chung"]'); await pg.wait_for_timeout(400)
        t = await pg.inner_text('#hdLuong'); kt('Mới trả lời' in t and 'Khách mất QR' in t and 'Góp ý ẩn danh' in t and await pg.locator('#hdGoi.an').count() == 1, 'hỏi đáp: mục Cả tiệm hay hỏi + lối vào góp ý ẩn danh')
        await pg.click('#tabHoiDap [data-gopy]'); await pg.click('#tabHoiDap [data-cd="ql"]'); await pg.fill('#hdGyND', 'Ca tối dọn muộn không tính giờ'); await pg.click('#hdGyGui'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA.get('gopY', [{}])[-1].get('chu_de') == 'ql' and 'Mới trả lời' in await pg.inner_text('#hdLuong'), 'góp ý ẩn danh: gửi chủ đề + nội dung, quay về mục chung')
        await pg.click('#tabHoiDap [data-xem="hoi"]'); await pg.wait_for_timeout(400)
        await pg.click('#tabHoiDap .hd-lam'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#tabChot:visible').count() == 1, 'hỏi đáp: nút Mở Chốt ca mở đúng tab')
        # Ưu đãi (04/12): mã giảm giá + KM chờ
        await pg.click('#thanh >> text=Ưu đãi'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabUuDai'); kt('50k' in t and 'còn 12' in t and 'còn 9' in t and await pg.is_disabled('#udLay'), 'ưu đãi: thấy mệnh giá + số còn, chưa chọn thì chưa lấy được')
        await pg.click('#tabUuDai [data-gia="50000"]')
        kt(await pg.is_disabled('#tabUuDai [data-gia="90000"]') and 'hết mã' in await pg.inner_text('#tabUuDai [data-gia="90000"]'), 'ưu đãi: mệnh giá đúng giá phòng mà hết thì vẫn hiện, không bấm được (31/12)')
        kt(await pg.locator('#udLyDs .on').count() == 0 and await pg.is_disabled('#udLay') and 'Được tặng lượt vì' in await pg.inner_text('#udLyDs'), 'ưu đãi: không chọn sẵn lý do nào, mỗi lý do có giải thích (30/12)')
        await pg.click('#tabUuDai [data-ly="1"]'); await pg.click('#udLay'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#udMaMoi').count() == 0 and 'Bấm lần nữa' in await pg.inner_text('#udLay'), 'lấy mã phải bấm 2 lần')
        await pg.click('#udLay'); await pg.wait_for_timeout(600)
        kt(await pg.inner_text('#udMaMoi') == '480001' and 'còn 11' in await pg.inner_text('#tabUuDai') and 'Máy lỗi, bù lượt' in await pg.inner_text('#tabUuDai') and PHIEN_GIA.get('layMa', {}).get('lyId') == 1, 'ưu đãi: lấy mã theo lý do quản trị đặt, hiện mã to + vào danh sách đã lấy, số còn giảm')
        await pg.click('#tabUuDai [data-tra]'); await pg.click('#tabUuDai [data-tra]'); await pg.wait_for_timeout(600)
        kt('Chưa có.' in await pg.inner_text('#tabUuDai'), 'ưu đãi: trả lại mã lấy nhầm')
        # 30/12 (Hào): ghi "reviewer" mà chọn Máy lỗi → hỏi lại trước khi cấp mã
        await pg.click('#tabUuDai [data-gia="50000"]'); await pg.click('#tabUuDai [data-ly="1"]'); await pg.fill('#udLyGhi', 'reviewer'); await pg.click('#udLay'); await pg.click('#udLay'); await pg.wait_for_selector('#udDoi')
        kt('Marketing/Reviewer' in await pg.inner_text('.ud-hoi') and not PHIEN_GIA['ud']['da'] and not await pg.locator('#udLay').count(), 'lý do không khớp phần ghi: hỏi lại, chưa cấp mã'); await chup(pg, 'nv-uu-dai-hoi-ly', True)
        await pg.click('#udDoi'); await pg.wait_for_selector('#udMaMoi'); kt(PHIEN_GIA['ud']['da'][0]['ly'] == 'Marketing/Reviewer – reviewer', 'đổi rồi lấy mã: ghi đúng lý do'); PHIEN_GIA['ud']['con'][50000] += 1; PHIEN_GIA['ud']['da'].clear()
        await pg.click('#tabUuDai [data-gia="50000"]'); await pg.click('#tabUuDai [data-ly="5"]'); await pg.fill('#udLyGhi', 'Khách Thử Hai'); await pg.click('#udLay'); await pg.click('#udLay'); await pg.wait_for_selector('#udDoi'); await pg.click('#udDoi'); await pg.wait_for_timeout(500)
        kt(await pg.input_value('#kmQ') == '0900008551' and await pg.locator('#kmDs .kmd').count() == 1, 'khách có trong khuyến mãi chờ: mở đúng khách đó'); await pg.fill('#kmQ', ''); await pg.wait_for_timeout(600)
        await pg.click('#tabUuDai >> text=Mã giảm giá'); await pg.wait_for_timeout(400); await pg.click('#tabUuDai [data-ly="4"]'); kt(await pg.locator('#udLay').count() == 0, 'lý do KM chờ: không lấy mã ở đây'); await pg.click('#udSangKm'); await pg.wait_for_timeout(400)
        await pg.click('#tabUuDai >> text=Khuyến mãi chờ'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#tabUuDai'); kt('Khách Thử Một' in t and '20.000đ' in t and '2 khách còn khuyến mãi' in t, 'KM chờ: danh sách khách còn KM')
        await pg.fill('#kmQ', '5927'); await pg.wait_for_timeout(700)
        kt(await pg.locator('#kmDs [data-mo]').count() == 1 and 'Còn 4/4 lượt' in await pg.inner_text('#kmDs'), 'KM chờ: tìm theo vài số cuối SĐT, thấy số lượt còn')
        await pg.click('#kmDs [data-mo]'); await pg.wait_for_selector('#kmLay'); kt(await pg.is_disabled('#kmLay'), 'KM chờ: chưa chọn mệnh giá thì chưa lấy được'); await pg.click('#kmDs [data-kg="50000"]')
        await pg.click('#kmDs [data-tg="n"][data-b="1"]'); await pg.click('#kmDs [data-tg="n"][data-b="1"]'); await chup(pg, 'nv-km-cho-su-dung', True)
        await pg.click('#kmLay'); kt('Bấm lần nữa để lấy 3 mã 50k' in await pg.inner_text('#kmLay') and 'kmLay' not in PHIEN_GIA, 'KM chờ: lấy mã phải bấm 2 lần'); await pg.click('#kmLay'); await pg.wait_for_selector('.ud-xong')
        kt(await pg.locator('.ud-xong .ud-to').count() == 3 and 'Còn 1/4 lượt' in await pg.inner_text('#kmDs') and PHIEN_GIA['ud']['da'][0]['ly'] == 'Marketing/Reviewer – Khách Thử Một', 'KM chờ: lấy 3 mã 1 lần, tự trừ 3 lượt, tự ghi lý do + tên khách'); await chup(pg, 'nv-km-cho-da-lay', True)
        kt(await pg.locator('#kmDs [data-tg="n"]').count() == 0, 'KM chờ: còn 1 lượt thì không tăng được số mã'); await pg.click('#kmLay'); await pg.click('#kmLay'); await pg.wait_for_function("document.querySelectorAll('.ud-xong .ud-to').length==4")
        kt('Đã dùng 4/4 lượt, 04/12/2026' in await pg.inner_text('#kmDs') and not await pg.locator('#kmLay').count(), 'KM chờ: hết lượt thì tự đánh dấu đã dùng, mã vẫn còn trên màn hình')
        await pg.fill('#kmQ', '8551'); await pg.wait_for_timeout(700); await pg.click('#kmDs [data-mo]'); await pg.wait_for_selector('#kmGan'); await chup(pg, 'nv-km-cho-ma-cu', True); await pg.click('#kmGan'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA['kmGan'] == {'id': 2, 'cn': 'CN1', 'luot': 1, 'ds': ['410003']} and 'Đã dùng 04/12/2026' in await pg.inner_text('#kmDs'), 'KM chờ: mã đã lấy trước đó ghi tên khách thì trừ lượt, không lấy thêm %s' % PHIEN_GIA.get('kmGan'))
        await pg.click('#kmMoThem'); await pg.fill('#kmTen', 'Khách Mới'); await pg.fill('#kmSdt', '0912 345 678'); await pg.click('#tabUuDai [data-dv="Self-booth"]'); await pg.fill('#kmGiam', '100'); await pg.fill('#kmGhi', '5p SB'); await pg.click('#kmLuu'); kt('Chọn vì sao' in await pg.inner_text('#kmBao'), 'KM chờ: thêm khách phải chọn lý do'); await pg.click('#tabUuDai [data-tg="moi"][data-b="1"]'); await pg.click('#tabUuDai [data-mly="3"]'); kt(await pg.input_value('#kmTen') == 'Khách Mới', 'KM chờ: chọn lý do không mất chữ đã gõ'); await chup(pg, 'nv-km-cho-them', True); await pg.click('#kmLuu'); await pg.wait_for_timeout(900)
        t = await pg.inner_text('#kmDs'); kt('Khách Mới' in t and 'Self-booth | 100%' in t and 'mới thêm' in t and 'Còn 2/2 lượt' in t, 'KM chờ: thêm khách mới, hiện ngay')
        await pg.click('#tabUuDai >> text=Thân thiết'); await pg.wait_for_timeout(200)   # 27/12 tra khách thân thiết
        await pg.fill('#ttTra input', '090 123'); await pg.wait_for_timeout(200); kt('kqTra' not in PHIEN_GIA, 'thân thiết: chưa đủ 10 số thì chưa tra')
        await pg.fill('#ttTra input', '+84 901 234 569'); await pg.wait_for_timeout(400); t = await pg.inner_text('#ttTra')
        kt(PHIEN_GIA['kqTra']['sdt'] == '0901234569' and '3 lượt' in t and 'In thêm miễn phí' in t and 'hạn 25/02/2027' in t and 'Quà vẫn dùng được' in t and 'Các lượt gần nhất' not in t, 'thân thiết: tra ra số lượt, quà, đã đủ lượt hôm nay; nhân viên không thấy lịch sử')
        kt('Mai <b>Anh</b>' in t, 'thân thiết: tên khách không chạy thành HTML')
        if os.environ.get('ANH_TKQ'): await pg.fill('#ttTra input', '0901234568'); await pg.wait_for_timeout(900); await pg.screenshot(path=os.environ['ANH_TKQ'] + '-nv.png')
        await pg.fill('#ttTra input', '0900000000'); await pg.wait_for_timeout(300); kt('chưa tham gia' in await pg.inner_text('#ttTra'), 'thân thiết: số chưa tham gia')
        await pg.click('#tabUuDai >> text=Mã giảm giá'); await pg.click('#tabUuDai >> text=Thân thiết'); await pg.wait_for_timeout(700)   # Codex 27/12: kho mã tải xong sau khi đã sang Thân thiết
        kt(await pg.locator('#ttTra input').count() == 1, 'thân thiết: kho mã tải xong muộn không đè mất ô tra')
        kt(await pg.evaluate("window.MF_TRA_KQ && (()=>{var o=document.getElementById('tabUuDai'),i=o.querySelector('#ttTra input');i.value='0901234568';i.oninput();window.UuDai.dong();return new Promise(r=>setTimeout(()=>r(!o.textContent.includes('Mai Anh')&&!o.querySelector('input')),500))})()"), 'thân thiết: hết phiên thì xoá khách vừa tra')
        kt(await pg.evaluate("(()=>{var cu=window.MF_TRA_KQ;try{window.MF_TRA_KQ=undefined;window.UuDai.dong();window.UuDai.mo();return document.getElementById('ttTra').textContent.includes('Mạng yếu')}catch(e){return false}finally{window.MF_TRA_KQ=cu}})()"), 'thân thiết: thiếu file ô tra thì vẫn đăng xuất được, báo rõ')
        await pg.evaluate("window.UuDai.mo()"); await pg.wait_for_timeout(300)
        await pg.fill('#ttTra input', '0901234568'); await pg.wait_for_timeout(300); tk0 = PHIEN_GIA['tok']; PHIEN_GIA['tok'] = ''   # hết phiên thật: tra tiếp bị đẩy ra màn đăng nhập
        await pg.fill('#ttTra input', '0901234567'); await pg.wait_for_selector('#fDN', state='visible')
        kt('Mai Anh' not in await pg.evaluate("document.getElementById('tabUuDai').textContent"), 'thân thiết: phiên hết giữa chừng thì không còn khách vừa tra'); PHIEN_GIA['tok'] = tk0
        await pg.fill('#em', 'NV01'); await pg.fill('#mk', 'Matkhau123'); await pg.click('#nDN'); await pg.wait_for_timeout(900); kt(await pg.locator('#ttTra input:visible').count() == 1, 'thân thiết: đăng nhập lại thấy ô tra mới, không trắng màn')
        await pg.fill('#ttTra input', '0901234568'); await pg.wait_for_timeout(300); co = 'Mai Anh' in await pg.inner_text('#ttTra')
        kt(co and await pg.evaluate("(()=>{var g=window.UuDai;var cu={NV:{email:'nv@mirafilm.vn',cn:['CN1']},nv:function(){return Promise.resolve({})}};g.gan(cu);var con=document.getElementById('tabUuDai').firstChild;g.gan({NV:{email:'khac@mirafilm.vn',cn:['CN1']},nv:cu.nv});return !!con&&!document.getElementById('tabUuDai').firstChild})()"), 'thân thiết: đổi sang tài khoản khác thì xoá khách vừa tra')
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(900)   # mở lại app: hồ sơ thật về, vẽ lại ô tra
        kt(await pg.locator('#ttTra input:visible').count() == 1 and 'Mai Anh' not in await pg.inner_text('#tabUuDai'), 'thân thiết: tài khoản mới thấy ô tra trống')
        await pg.click('#tabUuDai >> text=Khuyến mãi chờ'); await pg.wait_for_timeout(500)
        await pg.click('#tabUuDai .hoi'); kt(await pg.locator('#tabUuDai .hoi-nd').count() == 1, 'dấu ? mở giải thích ngắn')
        await pg.click('#tabUuDai .hoi'); kt(await pg.locator('#tabUuDai .hoi-nd').count() == 0, 'bấm lại dấu ? thì ẩn')
        kt(not pg._loi, 'ưu đãi không lỗi JS %s' % pg._loi)
        await pg.wait_for_timeout(2500); await pg.evaluate("DEM.gui()"); ds = await pg.evaluate("DEM.ds"); k = json.loads(ds[0])['k'] if ds else {}   # 23/12 đếm thao tác ẩn danh
        kt(await pg.evaluate("DEM_DK = DEM.ds.length") >= 1 and k.get('ok_dk', 0) <= 3, 'app NV: đọc lịch (dkTuan3, dkThongTin3) không tính là đăng ký ca → %s' % k.get('ok_dk'))
        kt(k.get('mo') == 1 and k.get('tab_tabChot', 0) >= 1 and all(x == 'mo' or x.startswith(('tab_', 'ok_', 'loi_', 'tcc_')) for x in k) and not any('@' in x or 'CN' in x for x in ds), 'app NV: đếm tab + việc, không kèm tên, email, chi nhánh → %s' % ds)
        kt(not pg._loi, 'chốt ca không lỗi JS %s' % pg._loi); await chup(pg, 'chot-ca'); await pg.close()
        # 05/12: nhân viên trước ngày mở app → banner chỉ xem; admin → chọn "xem như"
        PHIEN_GIA['moTu'] = True
        pg = await trang(b, '/nhan-vien/', kich=(390, 844)); await pg.wait_for_timeout(900)
        kt('chế độ xem' in (await pg.inner_text('#theXem')) and 'thứ Hai 07/12' in await pg.inner_text('#theXem'), 'nhân viên: banner app chỉ xem tới T2 07/12')
        t = await pg.inner_text('#theCa'); kt('Ca tới' in t and 'T2 07/12 | Ca 1 | CN1' in t and 'mở lúc 09:00' in t, 'nhân viên: chưa tới ca → hiện Ca tới + giờ mở Vào ca')
        await pg.close(); PHIEN_GIA['moTu'] = False; PHIEN_GIA['admin'] = True
        pg = await trang(b, '/nhan-vien/', kich=(390, 844)); await pg.wait_for_timeout(900)
        kt(await pg.locator('#chonXem option').count() == 3, 'admin: danh sách xem như (QL + nhân viên)')
        kt('Quản lý CN1, CN3 | Ngọc Anh' in await pg.inner_text('#chonXem'), 'admin: xem như ghi đúng chi nhánh quản lý (CN1, CN3)')
        PHIEN_GIA['xemNhu'] = []
        async with pg.expect_navigation(timeout=3000):   # chọn → lưu lựa chọn rồi tải lại app (khung kiểm thử xoá localStorage mỗi lần nạp nên nạp lại bên dưới)
            await pg.select_option('#chonXem', 'nv@mirafilm.vn')
        kt(True, 'admin: chọn người → tải lại app')
        await pg.add_init_script("try{localStorage.setItem('mfnv_xem','nv@mirafilm.vn')}catch(e){}"); PHIEN_GIA['xemNhu'] = []
        await pg.goto(pg.url); await pg.wait_for_timeout(1200)
        kt('nv@mirafilm.vn' in PHIEN_GIA['xemNhu'] and (await pg.inner_text('#tenNV')) == 'Vân Uyên', 'admin xem như: mọi lệnh gửi xemNhu, app hiện như bạn đó')
        await chup(pg, 'nv-xem-nhu'); kt(not pg._loi, 'xem như không lỗi JS %s' % pg._loi)
        await pg.evaluate("localStorage.removeItem('mfnv_xem')"); await pg.close(); PHIEN_GIA['admin'] = False
        # Quản lý: Duyệt + Xếp ca
        PHIEN_GIA['ql'] = True; PHIEN_GIA['tok'] = ''; PHIEN_GIA['dk'] = []
        pg = await trang(b, '/nhan-vien/', kich=(390, 844))
        await pg.wait_for_selector('#fDN', state='visible'); await pg.click('#nQuen')
        await pg.fill('#qEm', 'NV06'); await pg.fill('#qPin', '1234'); await pg.fill('#qMoi', 'Moi2026ab'); await pg.click('#nQ'); await pg.wait_for_timeout(700)
        await pg.click('#nDuyet'); await pg.wait_for_timeout(700)
        t = await pg.inner_text('#vqlNoi')   # 09/12: mặc định Việc quản lý (thay Bảng điều hành sheet)
        kt(await pg.evaluate("(function(){DEM.bat(true);DEM.gui();return DEM.ds.length})()") == 0, 'app NV: quản lý không bị đếm')
        kt('Việc hằng ngày' in t and 'Kho | Phụ kiện | Đặt hàng' in t and 'Mở tiệm' in t, 'quản lý: Việc quản lý – việc ngày, kho có món cần đặt')
        kt('Góp ý kho: Mắt kính' in t and '1 góp ý mới' in t and 'Dạ em đặt rồi' in t, 'quản lý: góp ý kho của chủ hiện trong việc cần làm + mục Kho (18/12)')
        await pg.fill('#vqGyT2', 'Dạ em nhắc ca tối nay'); await pg.click('#vqlNoi [data-gyd="2"]'); await pg.wait_for_timeout(600)
        t = await pg.evaluate("document.getElementById('vqlNoi').textContent")
        kt('Góp ý kho: Mắt kính' not in t and 'Ngọc Anh đã xem 18/12 11:20: Dạ em nhắc ca tối nay' in t, 'quản lý: bấm Đã xem + trả lời → hết việc cần làm')
        kt('Phân ca & công bố lịch' in t and 'story' not in t.lower(), 'quản lý: việc tuần không còn đăng story ảnh khách (29/12)')
        cl = await pg.inner_text('#vqlNoi .vq-cl')   # 14/12 (Hào): danh sách Cần làm theo độ gấp ở đầu, mục chi tiết thu gọn
        kt(cl.strip().startswith('Trễ hạn') and 'Giải trình lệch' in cl and 'Hoá đơn CN3' in cl and await pg.locator('#vqlNoi details[open]').count() == 0, 'quản lý: Cần làm – trễ hạn trước hôm nay, chi tiết thu gọn')
        if LUU_ANH: await pg.locator('#vqlNoi .vq-cl').screenshot(path='/tmp/kiem-thu/viec-ql.png')
        await pg.click('#vqlNoi input[data-key="N|40|9"]'); await pg.wait_for_timeout(400)
        await pg.click('#vqlNoi [data-lyo="0"]'); await pg.wait_for_timeout(200); await pg.fill('#vqLyNd', 'Thối nhầm 40k'); await pg.click('#vqLyLuu'); await pg.wait_for_timeout(400)
        await pg.click('#vqlNoi details:has-text("Kho | Phụ kiện") summary')
        await pg.click('#vqlNoi .vq-dai[data-dh="PK|CN3"]'); await pg.wait_for_timeout(300)   # 15/12 (Hào): màn Đặt hàng – link mua từ sheet, dán link mới
        kt(await pg.evaluate("[...document.querySelectorAll('#vqDH0 a')].map(a => a.textContent + '=' + a.href).join(',')") == 'Link 1=https://vn.shp.ee/a,Link 2=https://vn.shp.ee/b' and (await pg.inner_text('#vqDH1')).strip() == '+ Link', 'Đặt hàng: món có 2 link hiện Link 1/2, món chưa có link hiện + Link')
        await pg.click('#vqDH1 [data-sua]'); await pg.fill('#vqDHi1', 'Shopee film https://vn.shp.ee/film?x=1'); await chup(pg, 'nv-dat-hang-dan-link', False); await pg.click('#vqDHl1'); await pg.wait_for_timeout(300)
        kt(await pg.get_attribute('#vqDH1 a', 'href') == 'https://vn.shp.ee/film?x=1', 'Đặt hàng: dán cả câu có link → lấy đúng link, hiện Mở link')
        await chup(pg, 'nv-dat-hang', False); await pg.click('#vqDong')
        await pg.click('#vqlNoi [data-kiem="PK|CN3"]'); await pg.wait_for_timeout(300); await pg.click('#vqO [data-co="0"]')
        await pg.click('#vqS1'); await pg.keyboard.type('2,5'); await pg.keyboard.press('Enter')   # 15/12 (Hào): gõ thẳng số, Enter sang món sau
        kt(await pg.evaluate("document.activeElement.id") == 'vqS2' and (await pg.text_content('#vqT1')) == ' | trước 1' and (await pg.text_content('#vqT0')) == ' | trước 10' and (await pg.text_content('#vqT2')) == '', 'Kiểm: gõ số thay − / +, Enter sang món sau, hiện "trước X" khi khác lần kiểm trước')
        await chup(pg, 'nv-kiem-go-so', False)
        await pg.click('#vqXongKiem'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA.get('vql') == [['vqlTick', {'key': 'N|40|9', 'xong': True}], ['vqlLyDo', {'key': 'S|CN3|30|Ngọc Anh', 'nd': 'Thối nhầm 40k'}], ['vqlLink', {'loai': 'PK', 'cn': 'CN3', 'dong': 8, 'link': 'https://vn.shp.ee/film?x=1'}], ['vqlKiem', {'loai': 'PK', 'cn': 'CN3', 'so': {'7': 11, '8': 2.5, '9': 4}}]], 'quản lý: tick hoá đơn, ghi lý do lệch, đếm phụ kiện (%s)' % PHIEN_GIA.get('vql'))
        # 01/01: ghi số điện bằng ảnh có sẵn trong máy (trước đó ô ảnh chỉ mở máy ảnh)
        await pg.click('#vqlNoi .vq-cl [data-dn]'); await pg.fill('#vqDnSo', '20608'); await pg.click('#vqDnLuu')
        kt('Thêm ảnh mặt công tơ' in await pg.inner_text('#vqDnTinh') and not PHIEN_GIA.get('dnGhi'), 'Ghi số điện: thiếu ảnh thì chưa lưu')
        await chup(pg, 'nv-ghi-so-dien', False)
        async with pg.expect_file_chooser() as fc: await pg.click('#vqDnChon')
        f = await fc.value
        kt(await f.element.get_attribute('capture') is None and await pg.get_attribute('#vqDnFile', 'capture') == 'environment', 'Ghi số điện: nút Chọn ảnh có sẵn không ép mở máy ảnh, chạm khung vẫn chụp')
        await f.set_files({'name': 'hong.jpg', 'mimeType': 'image/jpeg', 'buffer': b'hong'}); await pg.wait_for_timeout(300)
        kt('Không mở được ảnh này' in await pg.inner_text('#vqDnTinh') and not await pg.locator('#vqDnKhung img').count(), 'Ghi số điện: ảnh hỏng thì báo chọn lại')
        await pg.set_input_files('#vqDnCoSan', {'name': 'cong-to.png', 'mimeType': 'image/png', 'buffer': __import__('base64').b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')})
        await pg.wait_for_selector('#vqDnKhung img'); t = await pg.inner_text('#vqDnTinh'); await pg.click('#vqDnLuu'); await pg.wait_for_timeout(500)
        g = PHIEN_GIA.get('dnGhi') or [{}]
        kt('Dùng 1.396 kWh' in t and len(g) == 1 and g[0].get('key') == 'DN|CN1|dien|2026-12' and g[0].get('so') == 20608 and str(g[0].get('anh')).startswith('data:image/jpeg;base64,') and not await pg.locator('#vqO').count(), 'Ghi số điện: chọn ảnh có sẵn rồi lưu được (%s)' % t)
        await pg.click('#vqlNoi details:has-text("Chi từ két") summary'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#vqChi')   # 10/12: Chi từ két
        kt('Ngoài ca, trước Ca 1' in t and '−300.000' in t and 'chưa ảnh' in t, 'quản lý: Chi từ két – danh sách 3 ngày, chi ngoài ca ghi rõ')
        await pg.click('#vqChiThem'); await pg.wait_for_timeout(400)
        t = await pg.inner_text('.ck-the'); v0 = await pg.eval_on_selector('#ckLuc', 'e => e.options[e.selectedIndex].text')
        kt(v0 == 'Ngoài ca, trước Ca 1 ngày mai' and 'Trong Ca 3 hôm nay (đã chốt)' in t and 'nhận két ít hơn' in t, 'Chi từ két: ca đang chạy đã chốt → mặc định "ngoài ca, trước ca kế" (%s)' % v0)
        await chup(pg, 'nv-chi-ket', False)
        await pg.fill('#ckSo', '300000'); await pg.select_option('#ckK', 'Khác'); await pg.fill('#ckND', 'Mua bóng đèn'); await pg.click('#ckLuu'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA.get('chiKet') == [['chiKetThem', {'cn': 'CN1', 'loai': 'truoc', 'ngay': '2026-12-05', 'ca': 'Ca 1', 'so': 300000, 'khoan': 'Khác', 'nd': 'Mua bóng đèn', 'anh': ''}]] and not await pg.locator('.ck-o').count(), 'Chi từ két: lưu chi ngoài ca trước Ca 1 ngày mai (%s)' % PHIEN_GIA.get('chiKet'))
        await chup(pg, 'nv-viec-ql-chi')
        await pg.click('#segQL [data-q=dyNoi]'); await pg.wait_for_timeout(300)   # tab Quản lý = Việc quản lý | Cần duyệt
        t = await pg.inner_text('#tabDuyet')
        kt('Cần duyệt' in t and 'xoay gấp' in t, 'quản lý: thấy yêu cầu xoay gấp chờ duyệt')
        kt('làm thêm 40 phút' in t and 'vào ca không xác minh vị trí' in t.lower(), 'quản lý: làm thêm chờ duyệt + vào ca không xác minh vị trí')
        kt('có ở lại làm thêm. Hỏi lại rồi cộng' in t, 'quản lý: bạn ở lại mà quên Ra ca thì nhắc cộng phút')
        kt('Đối chiếu công 7 ngày' in t and '2 cần duyệt' in t and 'Quên vào ca' in t and 'Em làm liền Ca 2 sang Ca 3' in t, 'quản lý: đối chiếu công – quên vào ca + lời báo nhân viên')
        # 01/01/2027: quản lý cộng thêm giờ công khi app không tự ghi
        await pg.click('#tgMo'); await pg.wait_for_selector('#tgLuu')
        await pg.click('#tgLuu'); kt('Chọn bạn' in await pg.inner_text('#tgBao') and 'tgThem' not in PHIEN_GIA, 'thêm giờ công: chưa chọn tên thì không gửi')
        await pg.click('#tgO [data-ten="Bảo Hân"]'); await pg.fill('#tgPhut', '300'); await pg.click('#tgLuu'); kt('1 tới 240' in await pg.inner_text('#tgBao'), 'thêm giờ công: quá 240 phút thì báo')
        await pg.click('#tgO [data-phut="15"]'); await pg.click('#tgLuu'); kt('lý do' in await pg.inner_text('#tgBao') and 'tgThem' not in PHIEN_GIA, 'thêm giờ công: thiếu lý do thì báo')
        await pg.fill('#tgLy', 'Ca 2 đến trễ'); kt(await pg.inner_text('#tgLuu') == 'Cộng 15 phút cho Bảo Hân', 'thêm giờ công: nút ghi rõ số phút và tên')
        await pg.select_option('#tgNgay', '2026-12-03'); kt(await pg.locator('#tgO [data-ten]').all_inner_texts() == ['Huỳnh Như'] and await pg.inner_text('#tgLuu') == 'Cộng giờ' and await pg.input_value('#tgLy') == 'Ca 2 đến trễ', 'thêm giờ công: đổi ngày thì bỏ tên không có trong ca, giữ lý do')
        await pg.select_option('#tgNgay', '2026-12-04'); await pg.click('#tgO [data-ten="Bảo Hân"]'); await pg.fill('#tgPhut', '99'); await pg.click('#tgLuu'); await pg.wait_for_timeout(300)
        kt('đã được cộng' in await pg.inner_text('#tgBao') and await pg.input_value('#tgPhut') == '99' and await pg.locator('#tgLuu').is_enabled(), 'thêm giờ công: máy chủ từ chối thì báo, giữ chữ đã nhập')
        await pg.click('#tgO [data-phut="15"]'); await pg.click('#tgLuu'); await pg.wait_for_selector('#tgO [data-huy]')
        kt(PHIEN_GIA.get('tgThem') == {'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'ten': 'Bảo Hân', 'phut': 15, 'lyDo': 'Ca 2 đến trễ'} and '+15 phút' in await pg.inner_text('#tgO') and 'đang tính 2 lần' in await pg.inner_text('#tgO'), 'thêm giờ công: gửi đúng ca, tên, phút, lý do (%s)' % PHIEN_GIA.get('tgThem'))
        await chup(pg, 'nv-them-gio', False)
        await pg.click('#tgO [data-huy]'); await pg.wait_for_timeout(200); chua = 'tgXoa' not in PHIEN_GIA
        kt(await pg.evaluate("() => { document.querySelector('#tgO [data-huy]').click(); document.querySelector('#tgO [data-phut=\"30\"]').click(); return document.querySelector('#tgO [data-huy]').disabled; }"), 'thêm giờ công: đang huỷ mà chọn nút khác thì nút Huỷ vẫn khoá'); await pg.wait_for_timeout(400)
        kt(chua and PHIEN_GIA.get('tgXoa') == {'id': 5} and not await pg.locator('#tgO [data-huy]').count(), 'thêm giờ công: huỷ phải bấm 2 lần')
        kt('trừ lại số phút đó' not in await pg.inner_text('#mfToast') and 'nhận lệnh huỷ' in await pg.inner_text('#mfToast'), 'thêm giờ công: huỷ xong chưa nói là lương đã trừ')
        tg = await pg.inner_text('#tgO'); kt('Chưa vào lương' in tg and 'có dòng sửa tay nên app chưa trừ' in tg, 'thêm giờ công: dòng Google Sheets không nhận thì báo rõ, không có nút Huỷ')
        await chup(pg, 'nv-them-gio-sheets', False)
        await pg.keyboard.press('Escape'); kt(not await pg.locator('#tgO').count(), 'thêm giờ công: Escape đóng màn')
        await pg.click('#tgMo'); await pg.wait_for_selector('#tgLuu'); await pg.focus('#tgDong'); await pg.keyboard.press('Shift+Tab'); t1 = await pg.evaluate("document.activeElement.closest('#tgO') && document.activeElement.id !== 'tgDong'"); await pg.keyboard.press('Tab')
        kt(t1 and await pg.evaluate("document.activeElement.id") == 'tgDong', 'thêm giờ công: phím Tab chỉ đi trong hộp'); await pg.keyboard.press('Escape')
        # mạng chậm: giữ câu trả lời của 1 lệnh lại, thả ra sau
        await pg.evaluate("() => { const g = window.fetch; window.__fetch = g; window.fetch = function (u, o) { const p = g.apply(window, arguments); if (!window.__giu || !o || String(o.body).indexOf(window.__giu) < 0) return p; window.__giu = ''; return new Promise(r => { window.__tha = () => r(p); }); }; }")
        cuTG = PHIEN_GIA['tg']
        async def dien(ten, phut, ly):
            await pg.click('#tgMo'); await pg.wait_for_selector('#tgLuu'); await pg.click('#tgO [data-ten="%s"]' % ten); await pg.fill('#tgPhut', str(phut)); await pg.fill('#tgLy', ly)
        for phut, ten in ((99, 'báo lỗi'), (20, 'lưu xong')):
            await dien('Bảo Hân', phut, 'lượt cũ'); await pg.evaluate("window.__giu = 'tgThem'"); await pg.click('#tgLuu'); await pg.keyboard.press('Escape')
            await dien('Huỳnh Như', 30, 'lượt mới'); await pg.evaluate("document.getElementById('tgLuu').dataset.moc = '1'"); await pg.evaluate('window.__tha()'); await pg.wait_for_timeout(500)
            kt(await pg.locator('#tgLuu[data-moc]').count() == 1, 'thêm giờ công: màn cũ %s thì màn mới không bị vẽ lại' % ten)
            kt(await pg.input_value('#tgPhut') == '30' and await pg.input_value('#tgLy') == 'lượt mới' and await pg.inner_text('#tgLuu') == 'Cộng 30 phút cho Huỳnh Như' and not await pg.inner_text('#tgBao') and 'Bảo Hân' in await pg.inner_text('#mfToast'), 'thêm giờ công: màn cũ %s muộn thì không đụng vào màn mới đang gõ' % ten)
            await pg.keyboard.press('Escape')
        PHIEN_GIA['tg'] = [{'id': 8, 'cn': 'CN1', 'ngay': '2026-12-04', 'ca': 'Ca 1', 'ten': 'Dòng cũ', 'phut': 15, 'lyDo': 'x', 'nguoi': 'x'}]
        await pg.evaluate("window.__giu = 'tgDS'"); await pg.click('#tgMo'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape')
        PHIEN_GIA['tg'] = []; await pg.click('#tgMo'); await pg.wait_for_selector('#tgLuu'); await pg.evaluate('window.__tha()'); await pg.wait_for_timeout(300)
        kt('Dòng cũ' not in await pg.inner_text('#tgO'), 'thêm giờ công: danh sách tải về trễ không đè danh sách mới hơn')
        await pg.keyboard.press('Escape'); await pg.evaluate('window.fetch = window.__fetch'); PHIEN_GIA['tg'] = cuTG
        # 18/12: vào muộn – QL soi cam, sửa giờ vào thật 17:45 → app tự tính muộn 15′ (app bấm 18:09 = 39′)
        k = 'CN2|2026-12-17|Ca 3|Ngọc Bích|vao_muon'
        kt(await pg.input_value('[id="dcP%s"]' % k) == '39' and await pg.input_value('[id="dcG%s"]' % k) == '18:09', 'vào muộn: mặc định 39′ theo giờ bấm app 18:09')
        await pg.fill('[id="dcG%s"]' % k, '17:45'); await pg.wait_for_timeout(100)
        kt(await pg.input_value('[id="dcP%s"]' % k) == '15' and await pg.inner_text('[id="dcT%s"]' % k) == 'Trừ 15 phút', 'vào muộn: sửa giờ vào thật 17:45 → muộn 15 phút')
        await pg.fill('[id="dcP%s"]' % k, '20'); await pg.wait_for_timeout(100)
        kt(await pg.input_value('[id="dcG%s"]' % k) == '17:50', 'vào muộn: gõ 20 phút → giờ vào thật 17:50')
        await chup(pg, 'nv-vao-muon-sua', False)
        await pg.click('[id="dcT%s"]' % k); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA.get('dcDuyet') == {'id': k, 'kq': 'tru', 'phut': 20, 'vaoThat': '17:50'}, 'vào muộn: gửi trừ 20 phút + giờ vào thật (%s)' % PHIEN_GIA.get('dcDuyet'))
        await pg.click('#tabDuyet [data-kq="du"]'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA.get('dcDuyet') == {'id': 'CN2|2026-12-09|Ca 3|Trúc Anh|quen_vao', 'kq': 'du', 'phut': 0, 'vaoThat': ''} and 'Đối chiếu công' not in await pg.inner_text('#dyNoi'), 'quản lý: bấm Đã làm đủ ca → gửi máy chủ, mục biến mất')
        await pg.fill('#dgP7', '30'); await pg.click('#tabDuyet [data-gd="7"]'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA.get('duyetGio') == {'id': 7, 'dong': True, 'phut': 30}, 'quản lý: duyệt làm thêm 30 phút')
        await pg.click('#tabDuyet [data-dd="1"]'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA['doi'][0]['tt'] == 'dong' and 'Cần duyệt' not in await pg.inner_text('#dyNoi'), 'quản lý: duyệt yêu cầu')
        kt('Lệch −50.000' in t and 'Thối nhầm 50k' in t and 'Bảo Hân' in t and 'Còn 1 xấp bọc ảnh' in t and await pg.locator('span:has-text("Sheets") > svg.ic').count() >= 1, 'quản lý: tab Duyệt – chốt ca 3 CN, ca lệch, đang trong ca, đặt hàng')
        await pg.click('#thanh >> text=Thêm'); await pg.click('#nLichThem'); await pg.wait_for_timeout(500); await pg.click('#dkChe >> text=Xếp ca'); await pg.wait_for_timeout(500)
        kt(any(c[0] == 'dkTuan3' and c[-1] for c in PHIEN_GIA['dk']), 'quản lý: Lịch › Bảng ca · Xếp ca')
        t = await pg.inner_text('#tabLich table.bc tr >> nth=0'); kt('09:30–13:30' in t and 'T7–CN 08:30–13:30' in t and '17:30–22:30' in t and 'T7–CN 17:30–23:30' in t and 'T7–CN 13:30' not in t, 'bảng ca: tiêu đề ghi giờ riêng T7–CN (Ca 1 08:30, Ca 3 tới 23:30) %r' % t)
        await pg.click('#dkNoi td[data-o="5"]'); await pg.wait_for_timeout(300)
        await pg.select_option('#dkOThem', 'Vân Uyên'); await pg.wait_for_timeout(500)
        kt(['dkQL', 'CN1', 5, 'Vân Uyên', 'XẾP', True] in PHIEN_GIA['dk'] and await pg.locator('#tabLich .tn:has-text("Vân Uyên") svg.ic').count() >= 1, 'quản lý: chạm ô ca → xếp người vào ca')
        await pg.click('#dkODong'); await pg.wait_for_timeout(200)
        # 30/12 cảnh báo xếp ca dồn: Vân Uyên đã xếp Ca 1, xếp thêm Ca 3 → hỏi lại, chưa gửi máy chủ
        dem = lambda: [c for c in PHIEN_GIA['dk'] if c[0] == 'dkQL']
        n0 = len(dem()); await pg.click('#dkNoi td[data-o="7"]'); await pg.wait_for_timeout(200); await pg.select_option('#dkOThem', 'Vân Uyên'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#dkOCanh'); kt(len(dem()) == n0 and 'Vân Uyên sẽ làm Ca 1 và Ca 3' in t and 'Xếp Thu Tâm' in t, 'xếp ca dồn: Ca 1 + Ca 3 → cảnh báo trước khi lưu, gợi ý bạn đã đăng ký %r' % t)
        await chup(pg, 'nv-xep-don', False)
        await pg.evaluate("window.DangKy.mo()"); await pg.wait_for_timeout(500); kt(len(dem()) == n0 and 'Vân Uyên sẽ làm Ca 1 và Ca 3' in await pg.inner_text('#dkOCanh'), 'xếp ca dồn: lịch tải lại giữa lúc chờ → cảnh báo vẫn còn, không tự lưu')
        await pg.click('#dkOThoi'); await pg.wait_for_timeout(200); kt(len(dem()) == n0 and not await pg.is_visible('#dkOCanh') and await pg.input_value('#dkOThem') == '', 'xếp ca dồn: Không xếp → không lưu')
        await pg.select_option('#dkOThem', 'Vân Uyên'); await pg.click('#dkOCanh [data-thay="Thu Tâm"]'); await pg.wait_for_timeout(400)
        kt(dem()[-1] == ['dkQL', 'CN1', 7, 'Thu Tâm', 'XẾP', True] and len(dem()) == n0 + 1, 'xếp ca dồn: chạm bạn gợi ý → xếp bạn đó')
        await pg.select_option('#dkOThem', 'Vân Uyên'); await pg.click('#dkOVan'); await pg.wait_for_timeout(400)
        kt(dem()[-1] == ['dkQL', 'CN1', 7, 'Vân Uyên', 'XẾP', True], 'xếp ca dồn: Vẫn xếp → lưu bình thường'); await pg.click('#dkODong'); await pg.wait_for_timeout(150)
        n0 = len(dem()); await pg.click('#dkNoi td[data-o="6"]'); await pg.wait_for_timeout(200); await pg.select_option('#dkOThem', 'Vân Uyên'); await pg.wait_for_timeout(400)
        kt(len(dem()) == n0 + 1, 'xếp ca dồn: 2 ca cạnh nhau (Ca 1 + Ca 2, định mức 2 người) → không hỏi'); await pg.click('#dkODong'); await pg.wait_for_timeout(150)
        await pg.click('#thanh >> text=Thêm'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#theDay'); kt('Thông báo trên điện thoại' in t and ('sự cố' in t or 'Đã chặn' in t), 'quản lý: mục thông báo đẩy (Chromium thử tự chặn → báo cách cho phép lại)')
        kt(await pg.locator('#nSoTay:visible').count() == 0 and await pg.locator('#theSoTayQL:visible').count() == 1, 'quản lý: Sổ tay nằm trong Thêm')
        await pg.click('#nSoTayQL'); await pg.wait_for_selector('#tabSoTay .st-o button', timeout=5000); await pg.wait_for_timeout(200)
        n = await pg.locator('#tabSoTay .st-o button').count(); t = await pg.inner_text('#tabSoTay'); kt(n == 2 and 'THEO CA LÀM' in t.upper(), 'sổ tay sơ đồ: ô chủ đề theo nhóm %s %r' % (n, t[:120]))
        await pg.click('#tabSoTay [data-mo="chot-ca"]'); await pg.wait_for_timeout(200)
        kt(await pg.locator('.sd-buoc li').count() == 2 and await pg.locator('.sd-buoc li.nhan').count() == 1 and await pg.locator('.sd-nh li').count() == 1 and await pg.locator('.sd-ghep b').count() == 1, 'sổ tay sơ đồ: chủ đề vẽ bước, rẽ nhánh, khoản → ô')
        await pg.click('#tabSoTay [data-lui]'); await pg.fill('#stTim', 'kiem chung'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#tabSoTay .st-o button').count() == 1 and 'Xử lý khiếu nại' in await pg.inner_text('#stLuoi'), 'sổ tay sơ đồ: tìm không dấu ra đúng chủ đề')
        kt(re.search(r'CN1\s*Chưa ghim', await pg.inner_text('#vtTT')) and await pg.locator('#vtNut [data-vt]').count() == 3, 'quản lý: mục ghim vị trí 3 chi nhánh')
        await chup(pg, 'quan-ly-duyet')
        kt(await pg.evaluate("i=>{scrollTo(0,1e6);const n=document.getElementById(i),r=n.getBoundingClientRect(),c=getComputedStyle(n);return r.left>=10&&innerWidth-r.right>=10&&innerHeight-r.bottom>=8&&r.height<=64&&parseFloat(c.borderRadius)>=r.height/2&&[...n.querySelectorAll('button')].filter(b=>b.offsetParent).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)&&[...document.querySelectorAll('#mChinh section:not(.an)')].filter(e=>e.offsetParent&&e.offsetHeight).every(e=>e.getBoundingClientRect().bottom<=r.top)}", 'thanh'), '24/12 thanh tab nổi app NV: bo tròn, nhấc khỏi đáy, cuộn hết không che nội dung'); await pg.evaluate('scrollTo(0,0)')
        # 08/12: bấm thông báo "Cọc chưa tự khớp · CN3" → mở thẳng Ca › Lượt khách CN3
        PHIEN_GIA['khachCN'] = None; await pg.evaluate("location.hash = '#khach-CN3'; location.reload()"); await pg.wait_for_timeout(1500)
        kt(await pg.locator('#segKhach:visible').count() == 1 and PHIEN_GIA.get('khachCN') == 'CN3' and await pg.locator('#khCN').input_value() == 'CN3', 'quản lý: mở /nhan-vien/#khach-CN3 → Lượt khách CN3 (%s)' % PHIEN_GIA.get('khachCN'))
        await chup(pg, 'quan-ly-coc-thong-bao')
        kt(not pg._loi, 'quản lý app không lỗi JS %s' % pg._loi); await pg.close()
        # 30/12 (Hào): quản lý làm hết trong app NV – tạo mã ưu đãi. Giữ hẹn 3 giây (đọc cấu hình nền) để cho chạy đúng lúc vừa bấm nút
        pg = await trang(b, '/nhan-vien/', kich=(390, 844), init="{const s=window.setTimeout;window.HEN3=[];window.setTimeout=(f,t,...a)=>t===3000?(HEN3.push(f),0):s(f,t,...a)}"); await pg.wait_for_timeout(900)
        await pg.click('#nUuDai') if await pg.locator('#nUuDai').count() else await pg.evaluate("chonTabNV('tabUuDai')")
        await pg.wait_for_timeout(500); await pg.click('#udTao'); await pg.select_option('#tmGia', '30000'); await pg.fill('#tmSl', '500'); await pg.click('#tmLuu'); await pg.wait_for_timeout(200)
        kt('từ 1 đến 200' in await pg.inner_text('#tmBao') and not PHIEN_GIA.get('udTao'), 'tạo mã: quá 200 mã thì báo, không gửi')
        async def cham(route): await asyncio.sleep(1.5); await route.continue_()
        await pg.route('**/cau-hinh/mirafilm.json*', cham); await pg.click('#tmLuu'); kt(await pg.evaluate("HEN3.forEach(f=>f()),HEN3.length") > 0 and await pg.get_attribute('#tmLuu', 'aria-busy') is None, 'việc đọc cấu hình nền không khoá nút vừa bấm')
        await chup(pg, 'nv-tao-ma', False)
        await pg.fill('#tmSl', '25'); await pg.click('#tmLuu'); await pg.wait_for_timeout(200)
        kt(not PHIEN_GIA.get('udTao') and '25 mã 30k' in await pg.inner_text('#tmLuu'), 'tạo mã: phải bấm 2 lần')
        await pg.select_option('#tmGia', '40000'); kt((await pg.inner_text('#tmLuu')).strip() == 'Tạo mã', 'tạo mã: đổi số sau lần bấm đầu thì phải bấm lại từ đầu')
        await pg.select_option('#tmGia', '30000'); await pg.click('#tmLuu'); await pg.wait_for_timeout(150)
        PHIEN_GIA['giu_lenh'] = ('udTao', asyncio.Event()); await pg.click('#tmLuu'); await pg.wait_for_timeout(200); await pg.evaluate("window.UuDai.mo()"); await pg.wait_for_timeout(300)
        kt(await pg.locator('#tmLuu').is_disabled() and await pg.input_value('#tmSl') == '25', 'tạo mã: đang gửi mà tab vẽ lại thì nút vẫn khoá, giữ số đang gõ'); PHIEN_GIA.pop('giu_lenh')[1].set()
        await pg.wait_for_timeout(600); t = await pg.inner_text('#tabUuDai')
        kt(PHIEN_GIA['udTao']['gia'] == 30000 and PHIEN_GIA['udTao']['sl'] == 25 and re.match(r'20\d\d-', PHIEN_GIA['udTao']['het']) and 'Đã thêm 25 mã 30k' in t and re.search(r'30k\s+còn 25', t), 'tạo mã: vào kho, thấy ngay ở mệnh giá')
        # 31/12 soát độc lập: mạng chậm, bấm lấy cho khách A rồi mở khách B thì mã của A không được hiện ở khách B
        PHIEN_GIA['ud']['con'][70000] = PHIEN_GIA['ud']['con'].get(70000, 0) + 5; await pg.evaluate('window.UuDai.mo()'); await pg.wait_for_timeout(300); await pg.click('#tabUuDai [data-ud="km"]'); await pg.wait_for_selector('#kmQ'); PHIEN_GIA['km'] += [{'id': i, 'ten': t, 'sdt': '09000077' + str(i), 'dv': 'Photobooth', 'pt': 100, 'tien': 0, 'ghi': '', 'dung': False, 'ngay': '', 'cn': '', 'boi': '', 'moi': False, 'luot': 2, 'goiY': 0, 'tranGia': 0 if i == 21 else 60000, 'ly': 'Khác', 'lyId': 5} for i, t in ((21, 'Khách A'), (22, 'Khách B'))]
        await pg.fill('#kmQ', '09000077'); await pg.wait_for_timeout(700); await pg.click('#kmDs [data-mo="21"]'); await pg.click('#kmDs [data-kg="70000"]')
        PHIEN_GIA['giu_lenh'] = ('kmLay', asyncio.Event()); await pg.click('#kmLay'); await pg.click('#kmLay'); await pg.wait_for_timeout(200); await pg.click('#kmDs [data-mo="21"]'); await pg.click('#kmDs [data-mo="21"]'); kt(await pg.locator('#kmDs .ud-dung button:not([disabled])').count() == 0, 'KM chờ: đang gửi thì đóng mở lại khách cũng không bấm lấy lần hai'); await pg.click('#kmDs [data-mo="22"]'); kt(await pg.locator('#kmDs [data-kg="50000"]').count() == 1 and await pg.locator('#kmDs [data-kg="70000"]').count() == 0, 'KM chờ: mệnh giá cao hơn mức khách được giảm thì không hiện'); await pg.wait_for_timeout(200); som = await pg.inner_text('#kmDs'); PHIEN_GIA.pop('giu_lenh')[1].set(); await pg.wait_for_timeout(700)
        kt('Còn 2/2 lượt' in som and 'Còn 1/2 lượt' in await pg.inner_text('#kmDs') and not await pg.locator('.ud-xong').count(), 'KM chờ: mã về trễ không hiện nhầm sang khách khác'); await pg.click('#kmDs [data-mo="22"]')
        PHIEN_GIA['km'].append({'id': 23, 'ten': 'Khách C', 'sdt': '0900008823', 'dv': 'Bất kì', 'pt': 100, 'tien': 0, 'ghi': '', 'dung': False, 'ngay': '', 'cn': '', 'boi': '', 'moi': False, 'luot': 2, 'goiY': 0, 'ly': 'Khác', 'lyId': 5, 'tay': 1, 'lan': [1], 'ma': [{'ma': '589999', 'gia': 50000, 'tt': 'Chưa dùng', 'luc': '2026-12-04 18:40:00'}]})
        await pg.fill('#kmQ', '8823'); await pg.wait_for_timeout(700); dau = await pg.inner_text('#kmDs'); await pg.click('#kmDs [data-bo="23"]'); await pg.click('#kmDs [data-bo="23"]'); await pg.wait_for_timeout(400)
        kt('Đã dùng 2/2 lượt' in dau and 'Còn 1/2 lượt' in await pg.inner_text('#kmDs'), 'KM chờ: hết lượt vì vừa lấy mã vừa trừ ở quầy thì vẫn bỏ được lần trừ ở quầy');
        # 31/12 (Hào): khách "Bất kì" chọn self-booth, đang đứng ở CN1 vẫn thấy nút, bấm thì sang CN2
        cn0 = await pg.inner_text('#tabUuDai [data-cn].on')
        async def ho_so(ds): PHIEN_GIA['qlCN'] = ds; await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(900)
        await ho_so(['CN1', 'CN3']); await pg.fill('#kmQ', '8823'); await pg.wait_for_timeout(700); await pg.click('#kmDs [data-mo="23"]'); await pg.wait_for_selector('#kmLay'); kt('qua quầy CN2' in await pg.inner_text('#kmDs') and not await pg.locator('#kmDs [data-noi]').count(), 'KM chờ: quản lý không phụ trách CN2 thì chỉ thấy câu chỉ dẫn, không có nút chết'); await pg.click('#kmDs [data-mo="23"]')
        await ho_so(['CN1', 'CN2', 'CN3']); await pg.fill('#kmQ', ''); await pg.fill('#kmQ', '8823'); await pg.wait_for_timeout(700); await pg.click('#kmDs [data-mo="23"]'); await pg.wait_for_selector('#kmDs [data-noi="sb"]'); await chup(pg, 'nv-km-cho-chon-may', True); await pg.click('#kmDs [data-noi="sb"]'); await pg.click('#kmDs [data-noi="pb"]'); kt(await pg.inner_text('#tabUuDai [data-cn].on') == cn0, 'KM chờ: đổi ý về máy chụp thì trở lại chi nhánh cũ'); await pg.click('#kmDs [data-noi="sb"]'); await pg.wait_for_timeout(200); t = await pg.inner_text('#kmDs'); await chup(pg, 'nv-km-cho-self-booth', True)
        kt(cn0 != 'CN2' and await pg.inner_text('#tabUuDai [data-cn].on') == 'CN2' and 'Trừ 1 lượt ở quầy CN2' in t and 'gõ Thực thu 0' in t and not await pg.locator('#kmDs [data-kg]').count(), 'KM chờ: chọn quầy self-booth từ %s thì tự sang CN2, chỉ rõ bước ở app quầy' % cn0)
        await pg.click('#kmLay'); await pg.click('#kmLay'); await pg.wait_for_timeout(400); kt(PHIEN_GIA['kmDung'] == {'id': 23, 'cn': 'CN2', 'n': 1} and 'Đã dùng 2/2 lượt' in await pg.inner_text('#kmDs'), 'KM chờ: trừ lượt ở quầy CN2 %s' % PHIEN_GIA.get('kmDung')); await pg.click('#tabUuDai [data-cn="%s"]' % cn0)
        PHIEN_GIA['km'] = PHIEN_GIA['km'][:-3]; PHIEN_GIA['ud']['da'].pop(0); PHIEN_GIA['ud']['con'][70000] -= 4; await pg.fill('#kmQ', ''); await pg.wait_for_timeout(700); await pg.click('#tabUuDai [data-ud="ma"]')
        # 30/12 (Hào): quản lý soát lý do ngay trong app NV
        PHIEN_GIA['ud']['da'][:0] = [{'ma': '410001', 'gia': 50000, 'het': '', 'tt': 'Đã dùng', 'dung': '2026-12-04 15:40:00', 'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'luc': '2026-12-04 15:31:00', 'boi': 'Vân Uyên', 'ly': 'Máy lỗi, bù lượt – reviewer', 'lyId': 1, 'cn': 'CN1', 'cuaToi': False, 'nghi': {'id': 3, 'ten': 'Marketing/Reviewer'}},
                                     {'ma': '410002', 'gia': 50000, 'het': '', 'tt': 'Đã dùng', 'dung': '2026-12-04 13:20:00', 'may': 'DESKTOP-VJIDHJL', 'phong': 'The Velvet Noir', 'luc': '2026-12-04 13:14:00', 'boi': 'Vân Uyên', 'ly': 'Máy lỗi, bù lượt – Khách Quen', 'lyId': 1, 'cn': 'CN1', 'cuaToi': False}]
        await pg.evaluate("window.UuDai.mo()"); await pg.wait_for_selector('#udXem'); await chup(pg, 'nv-uu-dai-quan-ly-soat', True); await pg.click('#udXem [data-doi="410001"]'); await pg.wait_for_function("!document.getElementById('udXem')")
        kt(PHIEN_GIA['suaLy'] == {'ma': '410001', 'lyId': 3, 'ghi': 'reviewer'} and 'Trước là: Máy lỗi, bù lượt' in await pg.inner_text('#tabUuDai'), 'quản lý: đổi lý do ghi nhầm 1 chạm, vẫn thấy lý do cũ')
        await pg.click('[data-sua="410002"]'); await pg.click('#suaLyDs [data-sly="5"]'); await chup(pg, 'nv-uu-dai-sua-ly', True); await pg.click('#suaLuu'); await pg.wait_for_timeout(600)
        kt(PHIEN_GIA['suaLy'] == {'ma': '410002', 'lyId': 5, 'ghi': 'Khách Quen'} and not await pg.locator('#suaLuu').count(), 'quản lý: tự sửa lý do của mã bất kỳ')
        kt(not pg._loi, 'tạo mã không lỗi JS %s' % pg._loi); await pg.close()
        # 30/12 (Hào): quản lý mở trên máy tính có bố cục rộng, nhân viên giữ khung điện thoại; mọi tab không tràn ngang, không cắt chữ
        KHUNG = "(()=>{var n=document.getElementById('thanh').getBoundingClientRect(),k=document.querySelector('.khung').getBoundingClientRect();return [n.width,n.height,k.width].map(Math.round)})()"
        TRAN = "document.documentElement.scrollWidth - innerWidth"
        # .vq-c: anh Hào muốn mỗi việc một dòng, bấm vào mới xem đủ (30/12)
        CAT = "[...document.querySelectorAll('button, .the, .tn, .kn, .kn2, small, h2')].filter(e=>e.offsetParent&&!e.closest('.tb-m, .vq-dai, .vq-c')&&getComputedStyle(e).textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,30))"
        for w, h in ((1280, 800), (390, 844), (320, 640)):
            pg = await trang(b, '/nhan-vien/', kich=(w, h)); await pg.wait_for_timeout(900); n = await pg.evaluate(KHUNG); xau = []
            for tab in ('tabCa', 'tabChot', 'tabHoiDap', 'tabDuyet', 'tabLich', 'tabUuDai', 'tabThem', 'tabTB', 'tabSoTay'):
                await pg.evaluate("t=>chonTabNV(t)", tab); await pg.wait_for_timeout(450)
                for m in (('vqlNoi', 'dyNoi', 'lgNoi') if tab == 'tabDuyet' else ('',)):
                    if m: await pg.click('#segQL [data-q=%s]' % m); await pg.wait_for_timeout(400)
                    r = await pg.evaluate(TRAN); c = await pg.evaluate(CAT); xau += [(tab + m, r, c)] if r > 0 or c else []
                    await chup(pg, 'ra-soat-%d-%s%s' % (w, tab, m), w < 700)
            if w > 1000:   # bảng xếp ca mở bằng bàn phím, đóng theo tab; cửa sổ thấp vẫn cuộn tới nút cuối
                await pg.evaluate("chonTabNV('tabLich')"); await pg.wait_for_timeout(600); await pg.click('#dkChe >> text=Bảng ca'); await pg.wait_for_timeout(600); await pg.click('#dkNoi [data-tuan] >> nth=1'); await pg.wait_for_timeout(600); o = pg.locator('#dkNoi td[tabindex="0"]').first
                if await o.count():
                    await o.focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200); mo = await pg.locator('#dkO').count(); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
                    kt(mo == 1 and await pg.locator('#dkO').count() == 0 and await pg.evaluate("document.activeElement.tagName") == 'TD', 'xếp ca: Enter mở, Esc đóng, con trỏ về ô cũ')
                    await o.click(); await pg.wait_for_timeout(200); await pg.evaluate("chonTabNV('tabChot')"); kt(await pg.locator('#dkO').count() == 0, 'xếp ca: sang tab khác thì bảng bên phải đóng')
                else: kt(False, 'xếp ca: không có ô nào chọn được bằng bàn phím')
                await pg.set_viewport_size({'width': 1280, 'height': 420}); kt(await pg.evaluate("(()=>{var t=document.getElementById('thanh');t.scrollTop=9999;var b=[...t.querySelectorAll('button')].filter(x=>x.offsetParent).pop().getBoundingClientRect();return b.bottom<=innerHeight})()"), 'thanh trái: cửa sổ thấp cuộn tới nút cuối')
            kt((n[0] < 100 and n[1] > 700 and n[2] > 1000) if w > 1000 else (n[1] <= 64 and n[2] <= w), 'quản lý %dpx: %s %s' % (w, 'cột tab bên trái, nội dung rộng' if w > 1000 else 'như điện thoại', n))
            kt(not xau, 'quản lý %dpx: mọi tab không tràn ngang, không cắt chữ %s' % (w, xau)); kt(not pg._loi, 'quản lý %dpx: không lỗi JS %s' % (w, pg._loi)); await pg.close()
        await kiem_chot_ql(b)
        PHIEN_GIA['ql'] = False
        pg = await trang(b, '/nhan-vien/', kich=(1280, 800)); await pg.wait_for_timeout(900); n = await pg.evaluate(KHUNG); await pg.evaluate("chonTabNV('tabUuDai')"); await pg.wait_for_timeout(500)
        kt(n[2] < 700 and await pg.locator('#tabUuDai .hang2').count() > 0 and not await pg.evaluate("document.body.classList.contains('ql-pc')") and await pg.locator('#udTao').count() == 0, 'nhân viên trên máy tính: giữ khung như cũ %s' % n); await pg.close()
        PHIEN_GIA['tok'] = ''

        print('Quản trị booth')
        pg = await trang(b, '/booth/', kich=(1280, 800))
        await pg.fill('#dnEmail', 'hoatruc@mirafilm.vn'); await pg.fill('#dnMk', 'sai'); await pg.click('#dnNut'); await pg.wait_for_timeout(500)
        kt('Sai email' in await pg.inner_text('#baoDN'), 'quản trị booth: sai mật khẩu bị từ chối')
        await pg.fill('#dnMk', 'Matkhau123'); await pg.click('#dnNut'); await pg.wait_for_timeout(800)
        kt((await pg.inner_text('#nav')).upper().split() == 'TỔNG QUAN ẢNH & KHÁCH VẬN HÀNH NHÂN VIÊN'.split(), 'quản trị booth: quản lý thấy 4 mục gom (17/12: Tổng quan = + Chốt ca, Đối soát, Hoá đơn chi; Vận hành = Vào ca, Mã ưu đãi, Kho, Dự phòng)')
        kt(not await pg.is_visible('#viecGap'), '16/12 Việc gấp: quản lý không thấy (chỉ admin)')
        await pg.evaluate("tab('sb')"); await pg.wait_for_timeout(600)   # 25/12 Cần nhắc khách: hiện SĐT khách để lại, bấm gọi được, không mở Phiên chụp
        t = await pg.inner_text('#sb .sbNhac'); kt('0901 234 567' in t and t.count('chưa có SĐT') == 1 and await pg.get_attribute('#sb .sbGoi', 'href') == 'tel:0901234567', 'Cần nhắc khách: hiện SĐT, khách không để số ghi rõ')
        kt(await pg.evaluate("(()=>{var a=document.querySelector('#sb .sbGoi');a.addEventListener('click',e=>e.preventDefault());a.click();return getComputedStyle(document.getElementById('sb')).display!=='none'&&a.offsetHeight>=32&&!document.querySelector('#kemNgan.mo')})()"), 'Cần nhắc khách: bấm số không nhảy sang Phiên chụp')
        kt(await pg.evaluate("(async()=>{var cu=goi,xong,kho=document.getElementById('sb').innerHTML,d=await cu('sbBC');goi=function(){return new Promise(function(r){xong=function(){r(d)}})};veSb();sbQuen();var t1=document.getElementById('sb').innerHTML;xong();await new Promise(r=>setTimeout(r,50));var t2=document.getElementById('sb').innerHTML;goi=cu;veSb();await new Promise(r=>setTimeout(r,500));return kho.includes('0901')&&!t1&&!t2})()"), 'đăng xuất: xoá SĐT khách khỏi tab Self-booth, kết quả tải dở không hiện lại')
        if os.environ.get('ANH_SB'):
            for ten, (w, h) in (('dt', (390, 844)), ('pc', (1280, 800))):
                await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(400); await pg.screenshot(path=os.environ['ANH_SB'] + '-' + ten + '.png')
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Khách thân thiết")'); await pg.wait_for_timeout(600)   # 15/12 Khách thân thiết: báo cáo
        t = await pg.inner_text('#kq')
        kt('Khách quay lại' in t and '56' in t and 'Theo chi nhánh' in t and 'Quà đã phát theo chi nhánh' in t and PHIEN_GIA.get('kq', {}).get('tu'), 'Khách thân thiết: số liệu kỳ 30 ngày, theo chi nhánh, quà')
        kt(await pg.locator('#kqBd svg path, #kqBd svg rect').count() >= 12, 'Khách thân thiết: biểu đồ 12 tuần')
        kt(not re.search(r'0\d{9}', t), 'Khách thân thiết: không hiện số điện thoại')
        if os.environ.get('ANH_KQ'):
            await pg.screenshot(path=os.environ['ANH_KQ'] + '-pc.png', full_page=True)
            vp = pg.viewport_size; await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(500); await pg.evaluate("veKq()"); await pg.wait_for_timeout(600)
            an = await pg.add_style_tag(content='#navDuoi{display:none!important}'); await pg.screenshot(path=os.environ['ANH_KQ'] + '-dt.png', full_page=True); await an.evaluate('e => e.remove()'); await pg.set_viewport_size(vp); await pg.evaluate("veKq()"); await pg.wait_for_timeout(400)
        await pg.fill('#kqTra input', '0901234568'); await pg.wait_for_timeout(400); t = await pg.inner_text('#kqTra')   # 27/12 tra 1 khách
        kt('Mai Anh' in t and 'In thêm miễn phí' in t and 'Các lượt gần nhất (2)' in t, '/booth Khách thân thiết: tra 1 số ra lượt, quà, lịch sử')
        if os.environ.get('ANH_TKQ'):
            vp = pg.viewport_size; await pg.wait_for_timeout(600); await pg.screenshot(path=os.environ['ANH_TKQ'] + '-booth-pc.png')
            await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.locator('#kqTra').scroll_into_view_if_needed(); await pg.wait_for_timeout(400); await pg.screenshot(path=os.environ['ANH_TKQ'] + '-booth-dt.png')
            await pg.set_viewport_size({'width': 320, 'height': 700}); await pg.wait_for_timeout(300); kt(await pg.evaluate("document.getElementById('kqTra').scrollWidth <= document.getElementById('kqTra').clientWidth"), '/booth tra khách: 320px không tràn ngang'); await pg.set_viewport_size(vp); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("(()=>{var a=document.getElementById('kq').innerHTML;kqQuen();var r=!document.getElementById('kq').innerHTML&&a.length>0;veKq();return r})()"), 'đăng xuất: xoá khách vừa tra'); await pg.wait_for_timeout(500)
        await pg.select_option('#kq select >> nth=1', 'CN3'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#kq')
        kt(PHIEN_GIA['kq'].get('cn') == 'CN3' and 'Theo chi nhánh' not in t and '31' in t, 'Khách thân thiết: lọc CN3 gửi máy chủ, bỏ bảng theo chi nhánh')
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Gợi ý nền")'); await pg.wait_for_timeout(600)   # 19/12 Gợi ý nền & phụ kiện
        t = await pg.inner_text('#gn')
        kt('3 gợi ý | 2 mới | 1 sẽ làm' in t and 'Tường hoa cẩm tú cầu' in t and 'Rèm kim tuyến' not in t and await pg.locator('#gn .gnThe >> nth=0 >> .gnDai a').count() == 4, 'Gợi ý nền: đếm, lọc Mới mặc định, ảnh nền + phụ kiện')
        await pg.click('#gn .gnThe >> nth=0 >> button:text-is("Sẽ làm")'); await pg.wait_for_timeout(300)
        kt(PHIEN_GIA.get('goiYTT', {}).get('tt') == 'se_lam' and await pg.locator('#gn .gnThe').count() == 1, 'Gợi ý nền: bấm Sẽ làm gửi máy chủ, rời mục Mới')
        await pg.select_option('#gn select >> nth=0', 'se_lam'); await pg.wait_for_timeout(200); t = await pg.inner_text('#gn')
        kt('Ghi chú: Đặt rèm tháng 1' in t and '1 ảnh khách gửi lỗi' in t, 'Gợi ý nền: mục Sẽ làm có ghi chú + báo ảnh thiếu')
        await pg.select_option('#gn select >> nth=0', 'moi')
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Ảnh story")'); await pg.wait_for_timeout(600)   # 10/12 Ảnh story
        # 28/12 (Hào): xem như Phiên chụp – lưới dày, một danh sách, album đứng yên tới hết hạn, đánh dấu ngay trong chi tiết
        o = lambda al: '#st .o[data-al="%s"]' % al
        thuTu = lambda: pg.eval_on_selector_all('#st .luoiPh .o', "ds => ds.map(b => b.dataset.al[0]).join('')")
        kt(PHIEN_GIA['story'].get('gon') == 1 and await thuTu() == 'cbagh', 'Ảnh story: lưới mọi album còn hạn, mới nhất trước (%s)' % await thuTu())
        t = await pg.inner_text('#stLoc'); kt(' '.join(t.split()) == 'Đã đăng 2' and await pg.get_attribute('#stLoc', 'aria-pressed') == 'false' and await pg.locator('#st .o.mo1').count() == 2, 'Ảnh story: một danh sách duy nhất, nút Đã đăng 2 đang tắt, 2 ô đã đăng mờ nhẹ (%s)' % t.replace('\n', ' '))
        kt(await pg.locator('#st select').count() == 2 and 'Để dành' not in await pg.inner_text('#st .stHaiO'), 'Ảnh story: chỉ còn 2 ô chọn (chi nhánh, sắp xếp)')
        kt('38% khách đồng ý' in await pg.inner_text('#st .stTlO summary'), 'Ảnh story: tỉ lệ đồng ý trong dòng số liệu thu gọn')
        await pg.click('#st .stTlO summary'); await pg.wait_for_timeout(200)
        kt([await pg.locator('#st .stTlDs >> nth=1 >> .ten').nth(i).inner_text() for i in range(2)] == ['Vy', 'Kim Thoa'], 'Ảnh story: nhân viên xếp theo tỉ lệ đồng ý')
        await pg.click('#st .stTlO summary')
        await pg.select_option('#st select >> nth=1', 'cu'); await pg.wait_for_timeout(200); kt(await thuTu() == 'hgabc', 'Ảnh story: Cũ nhất trước (%s)' % await thuTu())
        await pg.select_option('#st select >> nth=1', 'moi'); await pg.wait_for_timeout(200)
        # 29/12 (Hào): lọc theo phòng – 1 ô chọn gom theo chi nhánh, lọc tại chỗ không tải lại; sang phòng của chi nhánh khác thì tải đúng chi nhánh đó
        opSt = lambda: pg.eval_on_selector_all('#st select >> nth=0 >> option', "ds => ds.map(b => b.value).join()")
        kt(await opSt() == ',cn:CN1,cn:CN2,cn:CN3,The Marquee,The Cabin,The Spotlight', 'Ảnh story: ô chọn có Cả tiệm, từng chi nhánh, từng phòng có ảnh (%s)' % await opSt())
        await pg.evaluate("window._goi=goi;window._lan=0;goi=(l,a)=>{_lan+=l==='story';return _goi(l,a)};0")
        await pg.select_option('#st select >> nth=0', 'The Cabin'); await pg.wait_for_timeout(200)
        kt(await thuTu() == 'cg' and await pg.evaluate('_lan') == 0 and ' '.join((await pg.inner_text('#stLoc')).split()) == 'Đã đăng 1' and 'The Cabin' in await pg.inner_text('#st .stTlO summary') and '38%' not in await pg.inner_text('#st .stTlO summary') and '| 2 album' in await pg.inner_text('#st .ngayPh'), 'Ảnh story: chọn The Cabin chỉ còn album phòng đó, số đếm theo phòng, không tải lại (%s)' % await thuTu())
        await pg.click('#stLoc'); await pg.wait_for_timeout(200); kt(await thuTu() == 'g', 'Ảnh story: lọc phòng cùng nút Đã đăng (%s)' % await thuTu()); await pg.click('#stLoc')
        await pg.select_option('#st select >> nth=0', 'The Spotlight'); await pg.click('#stLoc'); await pg.wait_for_timeout(200); kt('The Spotlight: chưa có ảnh nào' in await pg.inner_text('#stDs'), 'Ảnh story: phòng chưa đăng ảnh nào thì nói rõ tên phòng'); await pg.click('#stLoc')
        await pg.select_option('#st select >> nth=0', 'cn:CN1'); await pg.wait_for_timeout(500); kt(PHIEN_GIA['story'].get('cn') == 'CN1' and await thuTu() == '' and 'The Cabin' in await opSt(), 'Ảnh story: xem Cả CN1 vẫn chọn được phòng của CN3')
        await pg.select_option('#st select >> nth=0', 'The Cabin'); await pg.wait_for_timeout(500); kt(PHIEN_GIA['story'].get('cn') == 'CN3' and await thuTu() == 'cg' and await pg.input_value('#st select >> nth=0') == 'The Cabin', 'Ảnh story: từ CN1 sang phòng CN3 thì tải đúng chi nhánh')
        await pg.select_option('#st select >> nth=0', ''); await pg.wait_for_timeout(500); kt(await thuTu() == 'cbagh' and PHIEN_GIA['story'].get('cn') == '', 'Ảnh story: về Cả tiệm đủ mọi phòng')
        kt(await pg.evaluate("(()=>{var c=CN;CN=['CN3'];var d=document.createElement('select');d.innerHTML=stChonPhong();CN=c;return [].map.call(d.options,o=>o.text).join()})()") == 'Cả CN3,Marquee,Cabin,Spotlight', 'Ảnh story: quản lý 1 chi nhánh thấy các phòng của mình')
        await pg.evaluate('goi=_goi;0')
        # Codex 29/12: đang chọn ảnh tải về mà đổi phòng → thôi chế độ tải; phòng hết ảnh lúc tải ngầm → ô chọn bỏ phòng đó, giữ phòng đang chọn
        cx = await pg.evaluate('''async()=>{var r={},that=goi,cho=()=>new Promise(k=>setTimeout(k,500)),op=()=>[...document.querySelector('#st select').options].map(o=>o.value);
          stMo('cccccccccccc');ST_TAI=true;stDoiPhong('The Marquee');r.tai=ST_TAI;r.chon=ST_CHON;
          ST_TAI=true;goi=(l,a)=>l!=='story'?that(l,a):that(l,a).then(d=>(d=JSON.parse(JSON.stringify(d)),d.ds=d.ds.filter(x=>x.phong!=='The Spotlight'),d));
          veSt(true);await cho();r.op=op().indexOf('The Spotlight')<0;r.giu=document.querySelector('#st select').value;goi=that;ST_TAI=false;stDoiPhong('');veSt();await cho();r.lai=op().indexOf('The Spotlight')>0;return r}''')
        kt(cx == {'tai': False, 'chon': '', 'op': True, 'giu': 'The Marquee', 'lai': True}, 'Ảnh story: đổi phòng thôi chế độ tải, phòng hết ảnh rời ô chọn (%s)' % cx)
        # khách có khi chỉ chỉnh 1–2 ảnh: hiện đủ, ảnh khách chỉnh đứng đầu và có nhãn (Hào 28/12)
        kt('3 ảnh khách chỉnh' in await pg.inner_text(o('bbbbbbbbbbbb')) and (await pg.get_attribute(o('bbbbbbbbbbbb') + ' img', 'src')).endswith('/n-k1.jpg'), 'Ảnh story: ô album khách đã gửi ảnh hiện ảnh khách chỉnh, bản nhỏ')
        await pg.click(o('bbbbbbbbbbbb')); await pg.wait_for_timeout(200)
        kt(await pg.eval_on_selector_all('#stCt .stNhom', 'ds => ds.map(b => b.textContent).join()') == 'Khách đã chỉnh | 3,Ảnh gốc | 3' and await pg.locator('#stCt .stAnh').count() == 6 and await pg.locator('#stCt .stKc').count() == 3 and 'data-kt="ph"' in await pg.inner_html('#stCt'), 'Ảnh story: chi tiết đủ ảnh gốc lẫn ảnh khách chỉnh, chia 2 nhóm, có nhãn')
        await pg.click('#stCt .stAnh >> nth=0'); await pg.wait_for_timeout(300); a1 = await pg.inner_text('#sxSo'); await pg.evaluate('stDong()')
        await pg.click('#stCt .stAnh >> nth=3'); await pg.wait_for_timeout(300); a2 = await pg.inner_text('#sxSo'); await pg.evaluate('stDong()'); kt('Khách chỉnh' in a1 and 'Khách chỉnh' not in a2, 'Ảnh story: xem to cũng biết tấm nào khách đã chỉnh (%s, %s)' % (a1, a2))
        await pg.click('#stCt button:text-is("Tải về")'); kt(await pg.eval_on_selector_all('#stCt .stChon button', "ds => ds.map(b => b.dataset.t)") == ['k1.jpg', 'k2.jpg', 'k3.mp4', 'anh1.jpg', 'anh2.jpg', 'hieu-ung.mp4'], 'Ảnh story: chọn tải được cả ảnh khách chỉnh và ảnh gốc')
        await pg.click('#stHet'); kt('(6)' in await pg.inner_text('#stTaiNut'), 'Ảnh story: Chọn hết lấy cả 2 nhóm')
        await pg.click('#stCt button:text-is("Huỷ")')
        nl = await pg.evaluate('''async()=>{var r={},im=document.createElement('img');im.src='/f/abc/n-nho.jpg';r.a=nhoLoi(im)+im.getAttribute('src').slice(-14);r.b=nhoLoi(im);
          var that=goi,lan=0;goi=(l,a)=>{lan+=l==='story';return that(l,a)};var o1=document.querySelector('#stDs .o');tab('ph');tab('st');r.ngay=document.querySelector('#stDs .o')===o1;await new Promise(k=>setTimeout(k,700));r.giu=document.querySelector('#stDs .o')===o1;r.lan=lan;goi=that;return r}''')
        kt(nl['a'] == 'true/f/abc/nho.jpg' and nl['b'] is False, 'lưới ảnh: chưa có bản nhỏ thì lấy ảnh cũ, chỉ thử 1 lần (%s)' % nl)
        kt(nl['ngay'] and nl['giu'] and nl['lan'] == 1, 'Ảnh story: mở lại tab hiện ngay danh sách đang có, tải số mới phía sau (%s)' % nl)
        # Codex 28/12: đang xem dở mà khách rút đồng ý → gỡ ngay, đóng trình xem; số liệu đổi cũng vẽ lại; đăng xuất đóng trình xem, bỏ tệp đã tải sẵn
        gh = await pg.evaluate('''async()=>{var that=goi,cho=k=>new Promise(r=>setTimeout(r,k)),r={},bo=[],tl0=null,them='';
          goi=(l,a)=>l!=='story'?that(l,a):that(l,a).then(d=>{d=JSON.parse(JSON.stringify(d));d.ds=d.ds.filter(x=>bo.indexOf(x.album)<0);if(tl0)d.tl=tl0;if(them)d.ds.forEach(x=>{if(x.album==='abcdefgh2345')x.kf=x.kf.concat([them])});return d});
          stMo('abcdefgh2345');ST_TAI=true;ST_BLOB['abcdefgh2345/anh1.jpg']=1;stXem('abcdefgh2345','anh1.jpg');r.nen=getComputedStyle(document.querySelector('#stXem .sxO')).backgroundImage.indexOf('n-anh1')>0||document.querySelector('#stXem .sxO img').complete;
          var g=document.querySelector('#stDs .o[data-al="bbbbbbbbbbbb"]');bo=['abcdefgh2345'];stMoTab();await cho(400);
          r.go=!document.querySelector('#stDs .o[data-al="abcdefgh2345"]')&&!SX&&!ST_CHON&&!ST_TAI&&$('stCt').textContent.indexOf('không còn được xem')>0&&!ST_BLOB['abcdefgh2345/anh1.jpg'];r.dung=g.isConnected;r.ve=ST_VE===document.querySelectorAll('#stDs .o').length;
          bo=[];stMoTab();await cho(400);r.lai=!!document.querySelector('#stDs .o[data-al="abcdefgh2345"]');
          tl0={cn:[{cn:'CN1',n:10,dy:9,kh:0}],nv:[]};stMoTab();await cho(400);r.tl=document.querySelector('#st .stTlO summary').textContent.indexOf('90%')>=0;tl0=null;stMoTab();await cho(400);
          stMo('abcdefgh2345');stXem('abcdefgh2345','anh1.jpg');await cho(100);SX.chon['anh1.jpg']=1;them='k9.jpg';stMoTab();r.boc=!Object.keys(ST_BLOB).length;await cho(400);r.xem=!!SX&&SX.ds.indexOf('k9.jpg')>=0&&SX.ds[SX.i]==='anh1.jpg'&&!!SX.chon['anh1.jpg'];them='';stDong();
          var so=()=>[...document.querySelectorAll('#stDs .ngayPh')].every(n=>+n.textContent.match(/(\\d+) album/)[1]===n.nextElementSibling.children.length);stMoTab();await cho(400);stMo('abcdefgh2345');ST_TAI=true;bo=['bbbbbbbbbbbb'];tl0={cn:[{cn:'CN1',n:10,dy:7,kh:0}],nv:[]};stMoTab();await cho(400);r.tlDo=document.querySelector('#st .stTlO summary').textContent.indexOf('70%')>=0&&!!ST_MAT.bbbbbbbbbbbb;tl0=null;r.so=so()&&document.querySelector('#stCt .stDieu .nho').textContent.endsWith('/ '+ST_DS.length)&&ST_CHON==='abcdefgh2345';bo=[];ST_TAI=false;stMoTab();await cho(400);
          stXem('abcdefgh2345','anh1.jpg');stQuen();r.ra=!SX&&!document.querySelector('#stXem.mo')&&!Object.keys(ST_BLOB).length&&!ST_KHO.chu;goi=that;veSt();await cho(500);return r}''')
        kt(all(gh.values()) and len(gh) == 11, 'Ảnh story: album khách vừa rút bị gỡ ngay cả khi đang xem dở, đăng xuất đóng trình xem (%s)' % gh)
        await pg.click(o('cccccccccccc')); await pg.wait_for_timeout(200); kt('chưa gửi ảnh lên' in await pg.inner_text('#stCt') and 'Chờ khách gửi' in await pg.inner_text(o('cccccccccccc')), 'Ảnh story: album chờ khách gửi ảnh chỉnh ghi rõ')
        # album thường: chi tiết, trình xem, chọn tệp tải
        await pg.click(o('abcdefgh2345')); await pg.wait_for_timeout(200); t = await pg.inner_text('#stCt')
        kt('The Marquee | 14:05' in t and 'Vy' in t and '3 / 5' in t, 'Ảnh story: chạm ô mở chi tiết bên cạnh, có đề cử và số thứ tự')
        lk = await pg.eval_on_selector_all('#stCt .stAnh', "ds => ds.filter(a => a.querySelector('img')).map(a => [a.getAttribute('onclick').split(\"'\")[3], a.querySelector('img').getAttribute('src').split('/').pop()])")
        kt(lk[:2] == [['anh1.jpg', 'n-anh1.jpg'], ['anh2.jpg', 'n-anh2.jpg']] and len(lk) == 5, 'ảnh story: album thiếu bản nhỏ t- thì lấy bản nhỏ n-, không lặp ảnh ' + str(lk))
        await pg.click('#stCt .stAnh >> nth=1'); await pg.wait_for_timeout(400)   # 13/12 trình xem toàn màn hình trong /booth (không mở album khách)
        kt(await pg.is_visible('#stXem') and (await pg.inner_text('#sxSo')) == '2 / 6', 'ảnh story: chạm ảnh mở trình xem toàn màn hình đúng ảnh 2/6 (%s)' % await pg.inner_text('#sxSo'))
        await pg.click('#sxChon'); kt((await pg.inner_text('#sxChon')) == '✓ Đã chọn' and '1 đã chọn' in await pg.inner_text('#sxLuu'), 'ảnh story: chọn ảnh trong trình xem → nút lưu ảnh đã chọn')
        await pg.click('#stXem .sxDau button >> nth=0'); kt(not await pg.is_visible('#stXem'), 'ảnh story: đóng trình xem')
        n = len(pg._loi); await pg.evaluate("stXem('abcdefgh2345','anh1.jpg');window.__im=document.querySelector('#stXem .sxO img');document.getElementById('sxDai').innerHTML='';__im.remove();sxXong(__im);stDong()"); await pg.wait_for_timeout(100)
        kt(len(pg._loi) == n, 'ảnh story: đóng trình xem khi ảnh còn đang tải thì không báo lỗi %s' % pg._loi[n:])
        await pg.click('#stCt button:text-is("Tải về")'); await pg.wait_for_timeout(150)
        ct = await pg.eval_on_selector_all('#stCt .stChon button', "ds => ds.map(b => b.dataset.t)")
        kt(ct == ['anh1.jpg', 'anh2.jpg', 'anh3.jpg', 'anh4.jpg', 'ghep.jpg', 'hieu-ung.mp4'], 'ảnh story: Tải về mở bảng chọn từng tệp, không có ảnh nhỏ t- ' + str(ct))
        kt(await pg.locator('#stCt .stChon .on').count() == 0 and await pg.is_disabled('#stTaiNut'), 'ảnh story: mở bảng chọn thì chưa chọn sẵn tệp nào')
        await pg.click('#stCt .stChon button >> nth=1'); await pg.click('#stCt .stChon button >> nth=5'); kt((await pg.inner_text('#stTaiNut')) in ('Tải về (2)', 'Lưu vào Ảnh (2)'), 'ảnh story: chạm 2 tệp → đếm đúng 2')
        await pg.click('#stHet'); await pg.click('#stCt .stChon button >> nth=1'); await pg.click('#stCt .stChon button >> nth=5')
        kt((await pg.inner_text('#stTaiNut')) in ('Tải về (4)', 'Lưu vào Ảnh (4)'), 'ảnh story: bỏ chọn 2 tệp → nút "Tải về (4)" / iPhone "Lưu vào Ảnh (4)"')
        await pg.click('#stCt button:text-is("Huỷ")'); await pg.wait_for_timeout(150)
        # Antigravity 28/12: đăng xuất phải bỏ chi nhánh đang lọc, không thì quản lý 1 chi nhánh vào sau thấy lưới trống; tải lại danh sách giữ chỗ đang cuộn trong chi tiết
        kt(await pg.evaluate('''async()=>{var c=$('stCt');c.style.maxHeight='120px';c.style.overflowY='auto';ST_CN='CN3';ST_PH='The Cabin';ST_DA=true;stQuen();var r=ST_CN===''&&ST_PH===''&&!Object.keys(ST_PHG).length&&ST_DA===false&&!$('st').innerHTML;veSt();await new Promise(k=>setTimeout(k,600));return r}'''), 'Ảnh story: đăng xuất bỏ chi nhánh và nút Đã đăng của người trước')
        # đánh dấu: ô đứng yên, có dấu, số trên nút đổi
        await pg.click(o('abcdefgh2345')); await pg.click('#stCt .stNen button >> nth=0'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA.get('storyKenh') == [{'album': 'abcdefgh2345', 'kenh': 'ig', 'bat': True}], 'Ảnh story: chạm Instagram = đánh dấu ngay (%s)' % PHIEN_GIA.get('storyKenh'))
        kt(await thuTu() == 'cbagh' and await pg.locator(o('abcdefgh2345') + '.mo1 .stTick i').count() == 1 and await pg.get_attribute('#stCt .stNen button >> nth=0', 'aria-pressed') == 'true' and 'Đã đăng 3' in (await pg.inner_text('#stLoc')).replace('\n', ' '), 'Ảnh story: đánh dấu xong ô vẫn ở yên trong lưới, có dấu Instagram')
        await pg.click('#stCt .stNen button >> nth=1'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA['storyKenh'][-1] == {'album': 'abcdefgh2345', 'kenh': 'tiktok', 'bat': True} and await pg.locator(o('abcdefgh2345') + ' .stTick i').count() == 2, 'Ảnh story: đăng thêm TikTok → 2 dấu')
        kt(await pg.evaluate("ST_KHO.chu===''"), 'Ảnh story: đánh dấu xong thì lần mở lại tab luôn vẽ theo số mới của máy chủ')
        await pg.click('#stCt button:has-text("Giữ 90 ngày")'); await pg.wait_for_timeout(400)
        kt(PHIEN_GIA.get('storyDeDanh') == {'album': 'abcdefgh2345', 'bat': True} and 'Đang giữ lâu' in await pg.inner_text('#stCt') and '10/03' in await pg.inner_text('#stCt'), 'Ảnh story: giữ ảnh đẹp 90 ngày')
        await pg.click('#stLoc'); await pg.wait_for_timeout(200); kt(await thuTu() == 'agh' and await pg.get_attribute('#stLoc', 'aria-pressed') == 'true' and await pg.locator('#st .o.mo1').count() == 0, 'Ảnh story: bật Đã đăng chỉ còn ảnh đã đăng, không làm mờ (%s)' % await thuTu())
        await pg.click(o('gggggggggggg')); t = await pg.inner_text('#stCt'); kt('Hào 10/12' in t and 'Ngọc Anh 10/12' in t, 'Ảnh story: ai đăng nền tảng nào, lúc nào')
        await pg.click('#stLoc'); await pg.wait_for_timeout(100); await pg.click(o('bbbbbbbbbbbb')); await pg.click('#stCt button:text-is("Bỏ qua")'); await pg.wait_for_timeout(300)
        kt(PHIEN_GIA['storyTT'] == {'album': 'bbbbbbbbbbbb', 'tt': 'bo_qua'} and await thuTu() == 'cbagh' and 'Bỏ qua' in await pg.inner_text(o('bbbbbbbbbbbb')), 'Ảnh story: Bỏ qua chỉ làm mờ ô, không mất khỏi lưới')
        await pg.evaluate("(()=>{window._goi=goi;goi=()=>Promise.reject(new Error('Mất mạng'));stKenh('gggggggggggg','fb')})()"); await pg.wait_for_timeout(200)
        kt(await pg.locator(o('gggggggggggg') + ' .stTick i').count() == 2, 'Ảnh story: máy chủ báo lỗi → dấu vừa bấm tự gỡ'); await pg.evaluate("goi=window._goi;bao('')")
        # Codex 28/12: hỏng một bước chỉ gỡ bước đó; gửi lần lượt; tải lại danh sách giữa chừng; giữ ảnh đang chọn
        kq = await pg.evaluate("""(async()=>{
          var that=goi,g=[],mo=[],r={},id='bbbbbbbbbbbb',cho=()=>new Promise(k=>setTimeout(k,20)),X=()=>stTim(id);
          goi=(l,a)=>new Promise((ok,hong)=>{g.push(l+(a.kenh||a.tt||''));mo.push([ok,hong])});
          r.dau=X().tt; stKenh(id,'ig'); r.lac=X().tt; await cho(); mo[0][1](new Error('Mất mạng')); await cho(); r.hong=X().tt;
          g=[];mo=[]; stKenh(id,'ig');stKenh(id,'tiktok');stTT(id,'bo_qua'); await cho(); r.g1=g.join(); r.man=X().tt;
          mo[0][0]({}); await cho(); mo[1][1](new Error('Mất mạng')); await cho(); r.g3=g.join(); r.giua=X().tt+Object.keys(X().dang); mo[2][0]({}); await cho(); r.cuoi=X().tt+Object.keys(X().dang)+!!X()._goc;
          g=[];mo=[]; stMo(id); ST_TAI=true; stCt(X()); var nt=document.querySelectorAll('#stCt .stChon button'); if(nt.length)stTick(nt[0]); stKenh(id,'fb'); r.chon=document.querySelectorAll('#stCt .stChon .on').length+'/'+!!$('stTaiNut').disabled+'/'+nt.length;
          await cho(); ST_D.d.ds=ST_D.d.ds.map(x=>x.album===id?Object.assign({},x,{_goc:undefined,_cho:undefined,dang:{ig:x.dang.ig},phong:'Moi'}):x); veSt2(); mo[0][0]({}); await cho();
          r.moi=X().phong+Object.keys(X().dang)+(ST_DS.indexOf(X())>=0)+document.querySelector('#stCt .stDieu .nho').textContent.startsWith('0 '); ST_TAI=false;
          // tải lại danh sách lúc còn 2 bước đang gửi (bước 1 xong trước khi danh sách về)
          g=[];mo=[]; X().dang={};X().tt='bo_qua';veSt2(); var cu=JSON.parse(JSON.stringify(ST_D.d)); stKenh(id,'ig');stKenh(id,'tiktok'); await cho(); var gk=goi; goi=(l,a)=>l==='story'?new Promise(k=>{r.tra=()=>k(cu)}):gk(l,a);
          veSt(); mo[0][0]({}); await cho(); r.tra(); delete r.tra; await cho(); r.lai=X().tt+Object.keys(X().dang); mo[1][0]({}); await cho(); r.lai2=Object.keys(X().dang)+!!X()._goc;
          // Hoàn tác dấu trên album đang Bỏ qua → trở lại Bỏ qua
          X().dang={};X().tt='bo_qua';veSt2(); g=[];mo=[]; var ht,tk=stToast; stToast=(c,x,l)=>{ht=ht||l}; stKenh(id,'ig'); ht(); stToast=tk; r.ht=X().tt; for(var i=0;i<3;i++){await cho();mo[i][0]({})} await cho(); r.htg=g.join(); r.ht2=X().tt+Object.keys(X().dang);
          // người khác đăng nhập giữa chừng: bước chưa gửi không được gửi
          g=[];mo=[]; var toi=TOI; stKenh(id,'ig');stKenh(id,'fb'); await cho(); TOI={email:'khac@example.test',ten:'Khác'}; mo[0][0]({}); await cho(); r.doi=g.join(); TOI=toi; X().dang={}; X().tt='bo_qua'; delete X()._goc; veSt2();
          goi=that; return r})()""")
        kt(kq['dau'] == 'bo_qua' and kq['lac'] == 'da_dang' and kq['hong'] == 'bo_qua', 'Ảnh story: đánh dấu hỏng thì album đang Bỏ qua trở lại Bỏ qua %s' % kq)
        kt(kq['g1'] == 'storyKenhig' and kq['g3'] == 'storyKenhig,storyKenhtiktok,storyTTbo_qua' and kq['man'] == 'bo_qua' and kq['giua'] == 'bo_quaig' and kq['cuoi'] == 'bo_quaigfalse', 'Ảnh story: bấm liên tiếp thì gửi lần lượt đúng thứ tự, bước hỏng không kéo theo bước khác')
        kt(kq['lai'] == 'da_dangig,tiktok' and kq['lai2'] == 'ig,tiktokfalse', 'Ảnh story: tải lại danh sách lúc đang gửi → không mất dấu nào (%s, %s)' % (kq['lai'], kq['lai2']))
        kt(kq['ht'] == 'bo_qua' and kq['htg'] == 'storyKenhig,storyKenhig,storyTTbo_qua' and kq['ht2'] == 'bo_qua', 'Ảnh story: Hoàn tác dấu trên album Bỏ qua → trở lại Bỏ qua (%s)' % kq['htg'])
        kt(kq['doi'] == 'storyKenhig', 'Ảnh story: người khác đăng nhập giữa chừng → bước chưa gửi bị bỏ (%s)' % kq['doi'])
        kt(kq['chon'].startswith('1/false'), 'Ảnh story: đang chọn ảnh mà đánh dấu nền tảng → ảnh đã chọn còn nguyên (%s)' % kq['chon'])
        kt(kq['moi'] == 'Moiig,fbtruefalse', 'Ảnh story: danh sách tải lại giữa chừng → dữ liệu mới, không vẽ bản cũ (%s)' % kq['moi'])
        # nhiều album: vẽ từng lô, bấm Sau tới ô chưa vẽ, không lặp, không sót
        await pg.evaluate("(()=>{var g=ST_D.d.ds[0];window._ds=ST_D.d.ds;ST_D.d.ds=Array.from({length:500},(_,i)=>Object.assign({},g,{album:'t'+String(i).padStart(11,'0'),ngay:new Date(Date.UTC(2026,11,10)-Math.floor(i/37)*864e5).toISOString().slice(0,10),dang:{}}));veSt2()})()"); await pg.wait_for_timeout(300)
        n1 = await pg.locator('#st .luoiPh .o').count(); await pg.evaluate('while(ST_VE<ST_DS.length)stThem()')
        kt(n1 < 500 and await pg.evaluate("(()=>{var a=[].map.call(document.querySelectorAll('#st .luoiPh .o'),o=>o.dataset.al);return a.length===500&&new Set(a).size===500&&document.querySelectorAll('#st .ngayPh').length===14&&a.join()===ST_DS.map(x=>x.album).join()})()"), 'Ảnh story: 500 album vẽ từng lô (%d ô đầu), đủ, đúng thứ tự, mỗi ngày 1 dòng' % n1)
        await pg.evaluate("ST_D.d.ds=window._ds;ST_CHON='';veSt2()")
        for x in ST_QL: x.update({'tt': 'cho', 'kenh': [], 'dang': {}, 'tt_boi': '', 'tt_luc': '', 'de_danh': ''}) if x['album'] in ('abcdefgh2345', 'bbbbbbbbbbbb') else None
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Tổng quan")'); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelectorAll('#tq details.cnDong').forEach(d => d.open = true)")   # 17/12: phòng nằm trong dòng chi nhánh, bấm mở
        t = await pg.inner_text('#tq'); kt('The Spotlight' in t and 'còn 22 tờ' in t and 'mất kết nối 8 giờ' in t, 'Tổng quan › Theo máy: từng phòng + trạng thái máy')
        kt('Cấu hình máy: droplet_bat=false' in t and 'CN3' in t, 'Dòng chi nhánh dưới doanh thu (17/12, thay Theo máy): cảnh báo cấu hình máy (app tự soi booth.json) hiện dưới tên phòng')
        await chup(pg, 'booth-theo-may')
        await pg.click('.cnPhong[data-phong="The Spotlight"]'); await pg.wait_for_timeout(2500)   # 24/12: màn rộng mở kèm ở ngăn bên phải, Tổng quan giữ nguyên
        k = next((x for x in pg.frames if x.name == 'mfkem'), None)
        kt(k is not None and await k.is_visible('#ph') and await k.input_value('#ph select.phongSel') == 'The Spotlight' and await pg.is_visible('#tq'), 'Theo máy: bấm phòng → ngăn bên phải mở Phiên chụp đúng phòng, Tổng quan vẫn còn')
        await pg.evaluate("kemDong();kemDat('ph',{ky:TQK,phong:'The Spotlight'})"); await pg.wait_for_timeout(600)
        kt(not await pg.is_hidden('#ph') and await pg.input_value('#ph select.phongSel') == 'The Spotlight', 'Theo máy: bấm phòng → Phiên chụp lọc đúng phòng')
        kt(await pg.locator('#ph .locPh button', has_text='Cần kiểm').count() == 0 and await pg.locator('#ph .locPh button', has_text='test').count() == 0 and await pg.eval_on_selector('#ph select.loaiSel', "e => [...e.options].map(o => o.value).join()") == ',pb,sb,ck,test', '17/12 Phiên chụp: Cần kiểm + Lượt test nằm trong ô Loại (không còn nút riêng)')
        await pg.select_option('#ph select.loaiSel', 'test'); await pg.wait_for_timeout(500)
        kt(await pg.evaluate('PH_TEST && !PH_CANH && PH_LOAI === ""'), '17/12 Phiên chụp: chọn Lượt test trong ô Loại bật lọc test')
        await pg.select_option('#ph select.loaiSel', ''); await pg.wait_for_timeout(500)
        kt(await pg.locator('#ph .kpi').count() == 0 and await pg.locator('#ph .phTom').count() == 0 and ' | 1 phiên' in await pg.inner_text('#ph tr.ngayTr >> nth=0'), 'Phiên chụp: số phiên + lượt test gom vào dòng ngày "Hôm nay | T5 10/12 | N phiên" (10/12)')
        d = await pg.evaluate("(()=>{var cu=PH_DS,n=ngay(new Date());PH_DS=['Đã in','Mã 100%','Chưa in','Chụp bù','Hoàn tiền','In thêm','In lại','Test'].map((tt,i)=>({luc:n+' 10:0'+i+':00',tt:tt,tm:0,ck:0}));var d=document.createElement('p');d.innerHTML=dongNgayPh(n);var g=gom(PH_DS.filter(laMay)).n;PH_DS=cu;return [d.textContent,g]})()")
        kt(d[0].endswith('| %d phiên | 5 dòng khác | 1 lượt test' % d[1]) and d[1] == 2, 'Phiên chụp: dòng chưa in, chụp bù, hoàn tiền, in thêm, lượt test không đếm là phiên, khớp Tổng quan (01/01)')
        await chup(pg, 'booth-ph-pc')
        await pg.wait_for_timeout(500); t = await pg.inner_text('#tq')
        kt('Doanh thu' in t and 'Máy MRF' not in t and '190.000' in t and '230.000' not in t and 'chưa go live' not in t and 'cùng giờ' in t and await pg.locator('#bdGio svg, #bdTuan svg').count() == 2 and 'The Spotlight' in t, 'quản trị booth: Tổng quan Máy MRF – doanh thu hôm nay chỉ CN đã go live (CN1 từ 09/12, bỏ In thêm), so hôm qua cùng giờ, 2 biểu đồ, theo máy')
        await chup(pg, 'booth-tq-pc')
        # 01/01 (Hào "chỉ nên so với hôm qua thôi"): Hôm nay so hôm qua tới cùng giờ; số tuần trước và số hôm qua sau giờ này không được lẫn vào
        r = await pg.evaluate("""()=>{const cu=TQD,hn=ngay(new Date()),p=(n,h,tm)=>({luc:cong(hn,-n)+' '+h,cn:'CN1',phong:'The Velvet Noir',tm:tm,ck:0,giam:0});
          TQK='nay';TQC='tat';TQD=[p(7,'00:00:01',900000),p(1,'00:00:01',100000),p(1,'23:59:59',500000),p(0,'00:00:01',150000)];veTqMoi();
          const ra=[document.querySelector('.tqHero .ss').innerText,document.querySelector('.cnDong summary>small').innerText,document.querySelector('.tqBa small').innerText,document.querySelector('#bdGio').closest('.the').querySelector('h3').innerText.endsWith(thuNgay(cong(hn,-1)))];
          const xem=ds=>{TQD=ds;veTqMoi();return document.querySelector('.tqHero .ss').innerText+(/[▲▼]/.test(document.querySelector('.tqHero').innerText)?' | co':' | khong')};
          ra.push(xem([p(1,'00:00:01',100000),p(1,'00:00:02',-100000),p(0,'00:00:01',150000)]),xem([p(1,'00:00:01',-100000),p(0,'00:00:01',150000)]),xem([p(1,'00:00:01',100000),p(0,'00:00:01',50000)]));
          const g=TQ_GIO;TQ_GIO=new Date().setHours(0,0,30,0);ra.push(xem([p(1,'00:00:20',100000),p(1,'00:00:40',500000),p(0,'00:00:20',150000)]));TQ_GIO=g;TQD=cu;veTqMoi();return ra}""")
        kt(r == ['▲ +50% so với hôm qua cùng giờ', '▲ 50%', '▲ 0%', True, 'hôm qua cùng giờ: chưa có số | khong', 'hôm qua cùng giờ: chưa có số | khong', '▼ 50% so với hôm qua cùng giờ | co', '▲ +50% so với hôm qua cùng giờ | co'], 'Tổng quan hôm nay: mọi mũi tên so hôm qua tới giờ lấy số, hôm qua không có tiền thì không mũi tên nào (%s)' % r)
        r = await pg.evaluate("""async()=>{const g=goi,cho=()=>new Promise(x=>setTimeout(x,500)),t=()=>document.querySelector('.tqHero').innerText;
          goi=(l,a)=>l==='caChot'?Promise.reject(new Error('hong')):g(l,a);TQ_LUC=0;veTq();await cho();const a=t();TQK='7';veTqMoi();const b=t();goi=g;TQ_LUC=0;veTq();await cho();const c=t();TQK='nay';veTqMoi();return [a,b,c].map(x=>x.includes('Chưa đọc được Chốt ca')+'|'+/[▲▼]/.test(x))}""")
        kt(r[:2] == ['true|false', 'true|false'] and r[2].startswith('false'), 'Tổng quan: lệnh Chốt ca hỏng thì mọi kỳ không so, đọc lại được thì hết báo (%s)' % r)
        # 17/12 (Hào) liên kết số liệu: số Mã ưu đãi gạch chân chấm → ngăn từng mã đã dùng; dòng › sang tab khác; ☰ tab con dạng dọc (điện thoại)
        await pg.evaluate("TQK='nay';TQC='tat';tab('tq')"); await pg.wait_for_timeout(800)
        await pg.click('.tqBa a.lk >> nth=1'); await pg.wait_for_timeout(600)
        t = await pg.inner_text('#ngan')
        kt(await pg.is_visible('#ngan .nganHop') and 'Mã ưu đãi đã dùng' in t and '1 phiên dùng mã' in t and 'Không có trong kho mã' in t and 'The Velvet Noir' in t, 'liên kết: Tổng quan › Mã ưu đãi mở ngăn từng mã dùng trong kỳ (17/12)')
        await pg.click('.nganDong'); kt(not await pg.is_visible('#ngan .nganHop'), 'liên kết: đóng ngăn chi tiết')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
        kt(await pg.is_visible('#gopThanh .gopNutDoc') and not await pg.is_visible('#gopThanh .gopDs'), 'tab con: điện thoại có nút ☰, danh sách dọc đóng sẵn')
        await pg.click('#gopThanh .gopNutDoc'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#gopThanh .gopDs button').count() == 4 and 'Lệch tiền mặt' in await pg.inner_text('#gopThanh .gopDs'), 'tab con: ☰ mở danh sách dọc 4 tab Tổng quan kèm mô tả')
        await pg.click('#gopThanh .gopDs button:has-text("Đối soát ca")'); await pg.wait_for_timeout(500)
        kt(await pg.is_visible('#ds') and not await pg.is_visible('#gopThanh .gopDs'), 'tab con: chọn trong danh sách dọc → sang tab, danh sách đóng')
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(300)
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Tổng quan")'); await pg.wait_for_timeout(400)
        await pg.select_option('#tq .locTq select >> nth=0', 'qua'); await pg.wait_for_timeout(300)
        kt('Chưa có phiên nào hôm qua' in await pg.inner_text('#tq') and await pg.locator('#bdGio svg').count() == 0, 'Tổng quan: Theo giờ trống → 1 dòng chữ, không vẽ ô biểu đồ trống')
        await pg.evaluate("document.querySelectorAll('#tq details.cnDong').forEach(function (d) { d.open = true })"); t = await pg.inner_text('#tq')
        kt('580.000' in t and 'Thêm theo chốt ca' in t and '1 ca đã chốt' in t, 'Tổng quan: ca đã chốt dùng số Chốt ca (CN1 hôm qua 500k + máy 80k), từng máy vẫn chỉ tính máy (17/12)')
        await pg.select_option('#tq .locTq select >> nth=0', 'nay'); await pg.wait_for_timeout(300)
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Chốt ca")'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#cc'); kt('T3 01/12' in t and '4.500.000' in t and await pg.locator('#bd1 svg').count() == 1 and 'Dự báo cả tháng' in t and '6 tuần tới' in t, 'quản trị booth: tab Doanh thu chốt ca: bảng nhanh, dự báo, biểu đồ tuần + bảng 14 ngày có thứ (17/12)')
        # 26/12 biểu đồ doanh thu: Ngày | Tuần | Tháng, tự chọn khoảng, giữ dự báo (du-bao.js veBd1Db)
        dbThe = await pg.inner_text('.ccKpi > div >> nth=1'); cot = "document.querySelectorAll('#bd1 svg rect[rx]').length"
        await pg.click('[data-kieu=thang]'); t = await pg.inner_text('#ccTuanDb'); so = await pg.evaluate("[...document.querySelectorAll('#bd1 svg text.truc')].pop().textContent")
        kt(await pg.get_attribute('[data-kieu=thang]', 'aria-pressed') == 'true' and '2 tháng tới' in t and so.replace(' ', '') in dbThe, 'biểu đồ tháng: cột tháng này kèm dự báo bằng đúng thẻ Dự báo cả tháng (%s)' % so)
        await pg.click('[data-kieu=ngay]'); t = await pg.inner_text('#ccTuanDb')
        kt('7 ngày tới' in t and await pg.evaluate(cot) == 7, 'biểu đồ ngày: 30 ngày + dự báo 7 ngày tới')
        await pg.select_option('.bdKy', 'truoc'); t = await pg.inner_text('#ccTuanDb')
        kt('Đã chốt: 300tr | TB 10tr/ngày' in t and 'tới' not in t and await pg.evaluate(cot) == 0 and 'Dự báo' not in await pg.inner_text('#bdGiai'), 'biểu đồ ngày: Tháng trước đúng tổng, khoảng đã qua thì không có dự báo')
        await pg.select_option('.bdKy', 'tu'); await pg.fill('.bdTu input >> nth=1', '2026-11-10'); await pg.dispatch_event('.bdTu input >> nth=1', 'change')
        kt('Đã chốt: 100tr' in await pg.inner_text('#ccTuanDb'), 'biểu đồ ngày: tự chọn 01/11 tới 10/11')
        await pg.fill('.bdTu input >> nth=0', '2026-11-20'); await pg.dispatch_event('.bdTu input >> nth=0', 'change')
        kt('Đã chốt: 110tr' in await pg.inner_text('#ccTuanDb'), 'biểu đồ ngày: chọn ngược Từ sau Đến vẫn ra 10/11 tới 20/11')
        await pg.evaluate("bdTu(0, '0002-11-01')"); kt('Đã chốt: 110tr' in await pg.inner_text('#ccTuanDb'), 'biểu đồ ngày: gõ dở năm thì giữ biểu đồ cũ')
        await pg.click('[data-kieu=tuan]'); await pg.select_option('.bdKy', 'tu'); await pg.select_option('.bdTu select >> nth=0', '2026-11-02'); await pg.select_option('.bdTu select >> nth=1', '2026-11-09')
        kt('Đã chốt: 140tr | TB 70tr/tuần' in await pg.inner_text('#ccTuanDb'), 'biểu đồ tuần: tự chọn 2 tuần đúng tổng')
        tran = []
        for w in (320, 390):
            await pg.set_viewport_size({'width': w, 'height': 800}); await pg.wait_for_timeout(350)
            for kieu in ('ngay', 'tuan', 'thang'):
                await pg.evaluate("k => { bdDoi(k); bdKy('tu'); }", kieu)
                if await pg.evaluate("(() => { const e = document.querySelector('.the:has(#bd1)'); return e.scrollWidth > e.clientWidth || document.documentElement.scrollWidth > innerWidth })()"): tran.append((w, kieu))
        kt(not tran, 'biểu đồ doanh thu: 320 và 390px không tràn ngang ' + str(tran))
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(350); await pg.evaluate("BD_KY = { ngay: '30', tuan: '12', thang: '12' }; bdDoi('tuan')")
        kt('6 tuần tới' in await pg.inner_text('#ccTuanDb') and await pg.evaluate(cot) >= 6, 'biểu đồ tuần: về mặc định vẫn 12 tuần + dự báo 6 tuần tới')
        # chủ nhật mới chốt 1 ca; chi nhánh mới mở 10/10; ngày cuối tháng; sáng 01/01
        t = await pg.evaluate("""(() => { const cu = TQ, cn = CN, ky = BD_KY, kq = {}, O = () => document.getElementById('ccTuanDb').innerText;
          const dt = (tu, den, cs, cuoi) => { const r = []; for (let n = tu; n <= den; n = cong(n, 1)) cs.forEach(c => r.push({ ngay: n, cn: c, tong: n === den ? cuoi : 1e7, pk: 0 })); return r; };
          const dat = (hom, d) => { TQ = Object.assign({}, cu, { hom: hom, dt: d, may: [] }); veTqNoi(); };
          const re = i => { const s = document.querySelector('#bd1 svg'), b = s.getBoundingClientRect(), k = 46 + (b.width - 54) * i; s.dispatchEvent(new MouseEvent('mousemove', { clientX: b.left + k, clientY: b.top + 40 })); return document.getElementById('tip').innerText; };
          BD_KY = { ngay: '30', tuan: '12', thang: '12' }; BD_KIEU = 'tuan'; dat('2026-12-27', dt('2025-08-04', '2026-12-27', CN, 1e6)); kq.cn = O(); kq.tip = re(11.5 / 18);
          CN = ['CN3']; BD_KIEU = 'tuan'; BD_KY.tuan = '52'; dat('2026-12-26', dt('2026-10-10', '2026-12-26', CN, 1e7)); kq.moi = O(); bdDoi('thang'); bdKy('tu'); kq.tu = document.querySelector('.bdTu select').value;
          BD_KIEU = 'ngay'; BD_KY.ngay = 'nay'; dat('2026-12-05', dt('2026-10-10', '2026-12-05', CN, 1e7)); bdKy('tu'); bdTu(1, '2026-12-20'); kq.han = BD_R.ngay[1];
          BD_KIEU = 'thang'; BD_KY.thang = 'nam'; dat('2027-01-01', dt('2026-10-10', '2026-12-31', CN, 1e7)); kq.nam = O();
          TQ = cu; CN = cn; BD_KY = ky; BD_R = {}; BD_KIEU = 'tuan'; tip(); veTqNoi(); return kq; })()""")
        kt('TB 210tr/tuần' in t['cn'] and 'đang chạy' in t['tip'] and 'So tuần trước' not in t['tip'], 'biểu đồ: chủ nhật chưa chốt đủ ca thì tuần này vẫn là đang chạy, không kéo thấp trung bình')
        kt('TB 70tr/tuần' in t['moi'] and t['tu'] == '2026-10-01', 'biểu đồ: chi nhánh mới mở không tính các tuần chưa mở là 0đ, ô Từ đúng tháng đầu')
        kt(t['han'] == '2026-12-20', 'biểu đồ ngày: tự chọn được tới hết tháng này')
        kt('Đã chốt' not in t['nam'] and 'tháng tới' in t['nam'], 'biểu đồ tháng: sáng 01/01 Năm nay là năm mới')
        # 26/12 doanh thu theo ca, từng ngày, từng chi nhánh (du-bao.js veCcNgay)
        kt(await pg.locator('#ccNgay .ccNut').count() == 1 and await pg.locator('#ccNgay .ccCa').count() == 0, 'Chốt ca theo ngày: chỉ ngày có số từng ca mới bấm được, ngày cũ chưa có số ca không hiện 0đ')
        await pg.click('#ccNgay .ccNut'); ca = [x.replace('đ', '').split() for x in await pg.locator('#ccNgay .ccCa').all_inner_texts()]
        kt([x[2:] for x in ca] == [['0', '–', '500.000', '500.000'], ['300.000', '–', '1.200.000', '1.500.000'], ['700.000', '–', '2.800.000', '3.500.000']] and await pg.evaluate("document.activeElement.getAttribute('aria-expanded')") == 'true', 'Chốt ca: bấm ngày thì bung Ca 1, 2, 3 của từng chi nhánh, có tổng ca')
        await pg.select_option('#ccNgay select >> nth=0', 'CN3'); t = (await pg.inner_text('#ccNgay')).replace('đ', '')
        kt('CA 3' in t.upper() and re.search(r'T3 01/12\s+500\.000\s+1\.200\.000\s+2\.800\.000\s+4\.500\.000', t) is not None and re.search(r'T2 30/11\s+–\s+–\s+–\s+5\.000\.000', t) is not None, 'Chốt ca: chọn CN3 thì 3 ca thành 3 cột, cộng đúng cả ngày')
        kt(await pg.locator('#ccNgay .ccT a[data-kt=ds]').count() > 0 and await pg.locator('#ccNgay a[data-kt=ph]').inner_text() == '12', 'Chốt ca: chọn 1 chi nhánh vẫn có số phiên và bấm được sang Đối soát')
        await pg.select_option('#ccNgay select >> nth=1', 'truoc'); t = await pg.inner_text('#ccNgay'); kt('CN 01/11' in t and '01/12' not in t, 'Chốt ca: xem được Tháng trước')
        t = await pg.evaluate("(() => { const cu = TQ; TQ = Object.assign({}, cu, { hom: '2026-12-01', dt: cu.dt.filter(r => r.ngay < '2026-12-01') }); CC_KY = 'truoc'; veCcNgay(); const x = document.getElementById('ccNgay').innerText; CC_KY = 'thang'; veCcNgay(); const y = document.getElementById('ccNgay').innerText; TQ = cu; return [x, y] })()")
        kt('30/11' in t[0] and '31/10' not in t[0] and '01/12' in t[1] and '30/11' not in t[1], 'Chốt ca: ngày 1 chưa có số thì Tháng này, Tháng trước vẫn đúng tháng')
        tran = []
        for w in (320, 390):
            await pg.set_viewport_size({'width': w, 'height': 800}); await pg.wait_for_timeout(350)
            for cn in ('', 'CN3'):
                await pg.evaluate("c => { CC_CN = c; CC_KY = '14'; ccCaHet(true); }", cn)
                if await pg.evaluate("(() => { const e = document.getElementById('ccNgay'); return e.scrollWidth > e.clientWidth || document.documentElement.scrollWidth > innerWidth })()"): tran.append((w, cn))
        kt(not tran, 'Chốt ca theo ca: 320 và 390px không tràn ngang ' + str(tran))
        await pg.set_viewport_size({'width': 1280, 'height': 800}); await pg.wait_for_timeout(350); await pg.evaluate("CC_CN = ''; ccCaHet(false)")
        await pg.click('#cc details.ccThem summary'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#bd2 svg, #bd3 svg').count() == 2, 'quản trị booth: Chốt ca: mở Từng chi nhánh mới vẽ 2 biểu đồ còn lại (17/12)')
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Đối soát ca")'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#ds'); kt('40.000' in t and 'Khách đổi tiền' in t and 'CN1' in t and '1.720.000' in t, 'quản trị booth: Đối soát ca – lệch tiền mặt máy + giải trình')
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Phiên chụp")'); await pg.wait_for_timeout(500); await pg.click('.doiXem button:nth-child(2)'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#ph .luoiPh .o').count() >= 3, 'quản trị booth: phiên dạng lưới ảnh')
        await pg.fill('#phTim', 'https://mirafilm.vn/a/#abcdefgh2345'); await pg.press('#phTim', 'Enter'); await pg.wait_for_timeout(400)
        kt(await pg.locator('#ph .luoiPh .o').count() == 1, 'quản trị booth: tìm theo link album')
        await pg.fill('#phTim', ''); await pg.press('#phTim', 'Enter'); await pg.click('.doiXem button:nth-child(1)'); await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Tổng quan")')
        await pg.click('button.ra'); await pg.wait_for_timeout(400)
        await pg.fill('#dnEmail', 'na@gmail.com'); await pg.fill('#dnMk', '6060'); await pg.click('#dnNut'); await pg.wait_for_timeout(600)
        kt(await pg.is_visible('#doiForm') and not await pg.is_visible('#vo') and not await pg.is_visible('#doiCu'), 'quản trị booth: quản lý vào bằng PIN → bắt đặt mật khẩu riêng, không thấy dữ liệu')
        await pg.fill('#doiMk1', 'NgocAnh2026'); await pg.fill('#doiMk2', 'NgocAnh2026'); await pg.click('#doiForm button'); await pg.wait_for_timeout(800)
        kt(await pg.is_visible('#vo') and not await pg.is_visible('#doiForm'), 'quản trị booth: đặt mật khẩu xong vào thẳng trang quản trị')
        await pg.wait_for_timeout(500); t = await pg.inner_text('#vo')
        kt('CN1' in t and 'CN3' in t and await pg.locator('#vo button:text-is("CN2"):visible').count() == 0, 'quản trị booth: quản lý CN1+CN3 không thấy nút CN2')
        await pg.click('button.ra'); await pg.wait_for_timeout(400)
        await pg.fill('#dnEmail', 'admin@mirafilm.vn'); await pg.fill('#dnMk', 'Matkhau123'); await pg.click('#dnNut'); await pg.wait_for_timeout(800)
        await pg.evaluate("tab('tk')"); await pg.wait_for_timeout(500)
        kt('hoatruc@mirafilm.vn' in await pg.inner_text('#tk') and 'Hoa Trúc' in await pg.inner_text('#mgD-tk-ds') and 'Tạo 3 mã' in await pg.inner_text('#tk'), 'quản trị booth: admin thấy tab Tài khoản + nhật ký')
        await moMuc(pg, 'tk', 'pin')
        kt('PIN in thử của tôi' in await pg.inner_text('#tk') and 'Chưa đặt' in await pg.inner_text('#tk'), 'quản trị booth: thẻ PIN in thử – chưa đặt')
        pg.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.fill('#tkPinTest', '2468'); await pg.click('#tk button:text-is("Đặt PIN")'); await pg.wait_for_timeout(700)
        kt('Đã đặt' in await pg.inner_text('#tk') and await pg.locator('#tk button:text-is("Đổi PIN")').count() == 1, 'quản trị booth: admin đặt PIN in thử → Đã đặt + nút Đổi/Xoá')
        await pg.locator('#tk .the:has-text("PIN in thử")').screenshot(path='/tmp/kiem-thu/booth-pin-in-thu.png') if LUU_ANH else None
        await kiem_hai_lop(b)
        await kiem_dieu_hanh(b); await kiem_hoa_von(b); await kiem_cho_mang(b)
        for t in ('Phiên chụp', 'Mã ưu đãi'):
            await pg.evaluate("tab('%s')" % {'Phiên chụp': 'ph', 'Mã ưu đãi': 'ma'}[t]); await pg.wait_for_timeout(500)
        await pg.click('#nav >> text=Máy & giá'); await pg.wait_for_timeout(500); await pg.click('#gopThanh .gopCuon button:text-is("Giá & khung")'); await pg.wait_for_timeout(500)
        kt(await pg.locator('#nav button.on').inner_text() == 'Máy & giá' and await pg.locator('#gopThanh .gopCuon button').all_inner_texts() == ['Máy chụp', 'Giá & khung', 'Sổ lỗi'] and not await pg.is_visible('#may'), '12/12 gom tab: Máy & giá có hàng nút Máy chụp | Giá & khung')
        loiTruoc = list(pg._loi); L0 = await pg.evaluate("MF_LOI.ds.length"); await pg.evaluate("setTimeout(function () { window.khongCoHam1(); }, 0); Promise.reject(new TypeError('thu o https://mirafilm.vn/a/?v=1#maAlbum9')); Promise.reject(new Error('Sai mật khẩu')); Promise.reject(new TypeError('Failed to fetch')); 0"); await pg.wait_for_timeout(300)
        L1 = await pg.evaluate("MF_LOI.ds"); kt(len(L1) == L0 + 2 and any('khongCoHam1' in x for x in L1) and not any('maAlbum9' in x or 'mật khẩu' in x or 'fetch' in x for x in L1), '23/12 bao-loi.js: bắt lỗi mã, bỏ lỗi mạng + câu báo người dùng, không kèm mã album: ' + str(L1)); pg._loi[:] = loiTruoc   # lỗi cố ý ở trên không tính
        await pg.evaluate("tab('loi')"); await pg.wait_for_timeout(600); t = await pg.inner_text('#loi')   # 23/12 Sổ lỗi
        kt('Khách bị ngắt' in t and 'The Velvet Noir (CN1) ×2' in t and 'Chưa xong (5)' in t and 'Chưa gửi báo cáo: The Marquee (CN3)' in t, 'Sổ lỗi: danh sách gộp, mức, máy chưa gửi báo cáo')
        await pg.click('#loi .loiDong .loiNut'); await pg.wait_for_timeout(400); await pg.click('#loi .loiCt summary'); t = await pg.inner_text('#loi')
        kt('coreclr.dll' in t and 'Nhật ký trước lúc tắt' in t, 'Sổ lỗi: mở 1 dòng xem nhật ký kèm theo')
        kt('Chờ anh duyệt 1' in t.replace('\n', ' ') and 'Nên sửa' in t and 'Khi mất hình live view' in t, 'Sổ lỗi: thấy đề xuất của agent'); await pg.fill('#loiGhi', 'Thử ở Velvet trước'); await pg.evaluate("loiBcMo('SB-ADMIN'); loiBcNgay(1)"); await pg.wait_for_timeout(600); kt(await pg.input_value('#loiGhi') == 'Thử ở Velvet trước', 'Sổ lỗi: lời dặn đang gõ không mất khi vẽ lại'); await pg.click('#loi button:text-is("Duyệt cho Claude sửa")'); await pg.wait_for_timeout(700); t = await pg.inner_text('#loi')
        kt(PHIEN_GIA.get('loiDuyet') == {'k': 'l1', 'luc': 1, 'ok': True, 'ghi': 'Thử ở Velvet trước'} and 'Anh đã duyệt' in t and 'Duyệt cho Claude sửa' not in t and 'Chờ anh duyệt' not in t, 'Sổ lỗi: duyệt đề xuất kèm lời dặn')
        nutLoi = lambda: pg.locator('#loi .loiDong:not(.loiMay) .loiCt button').all_inner_texts()   # 27/12: chỉ còn Duyệt cho Claude sửa / Bỏ qua
        kt(await nutLoi() == ['Bỏ qua'] and not any(x in t for x in ('Anh làm', 'Đang xử lý', 'Đã sửa')) and 'Claude đang sửa 2' in t.replace('\n', ' ') and 'Cần xem tại máy 1' in t.replace('\n', ' '), 'Sổ lỗi: không còn nút tự sửa, việc tại máy nằm nhóm riêng')
        await pg.click('#loi .loiNut:has-text("DS-RX1")'); await pg.wait_for_timeout(400); t = await pg.inner_text('#loi .loiDong:not(.loiMay) .loiCt')
        kt(await nutLoi() == ['Bỏ qua'] and 'Cần xem' in t and 'cần người xem tại máy' in t, 'Sổ lỗi: việc tại máy không có nút duyệt')
        await pg.click('#loi .loiCt button:text-is("Bỏ qua")'); await pg.wait_for_timeout(700); kt('DS-RX1' not in await pg.inner_text('#loi') and 'Bỏ qua (1)' in await pg.inner_text('#loi'), 'Sổ lỗi: Bỏ qua → ra khỏi danh sách')
        await pg.evaluate("loiLoc('tt','xong')"); await pg.wait_for_timeout(600); await pg.click('#loi .loiNut:has-text("btCKTao")'); await pg.wait_for_timeout(400); t = await pg.inner_text('#loi')
        kt('Đã xong (1)' in t and 'chưa gặp lại' in t and await nutLoi() == ['Mở lại'] and await pg.get_attribute('#loi .loiDx a', 'href') == 'https://github.com/mirafilm/may-chu/pull/130', 'Sổ lỗi: lỗi Claude đã đóng có lý do + link, mở lại được')
        await pg.evaluate("loiLoc('tt','mo')"); await pg.wait_for_timeout(600)
        await pg.click('#loi .loiMay .loiNut:has-text("Velvet")'); await pg.wait_for_timeout(200); t = await pg.inner_text('#loi .loiBcCt')
        kt('Card màn hình bị treo' in t and 'Chạy 10 giờ 12 phút' in t and 'Lỗi mạng 4' in t, 'Sổ lỗi: báo cáo ngày của từng máy')
        await pg.evaluate("tab('gia')"); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("location.hash") == '#gia', '12/12 gom tab: địa chỉ ghi #gia (mở lại đúng tab con)')
        kt(await pg.locator('#nav button').count() == 9 and (await pg.locator('#nav button').all_inner_texts())[0].lower() == 'bản đồ' and (await pg.locator('#nav button').all_inner_texts())[-1].lower() == 'tài khoản' and 'tài chính' in [x.lower() for x in await pg.locator('#nav button').all_inner_texts()], '18/12 gom tab: admin 9 mục menu (Bản đồ …  Tài chính + Cấu hình: Máy & giá, Dịch vụ, Tài khoản)')
        await pg.evaluate(open(os.path.join(GOC, 'booth', 'tai-chinh-mau.js')).read()); await pg.evaluate("tab('hvc')"); await pg.wait_for_timeout(500)   # 18/12 bản thử Tài chính (dữ liệu mẫu)
        t = await pg.inner_text('#hvc'); kt('Ca nào bù được chi phí' in t and 'Gợi ý số người' in t and await pg.locator('#hvc .tcNhiet .o:not(.trong)').count() >= 20, 'Tài chính › Hoà vốn ca: 4 số, bảng nhiệt tuần, gợi ý người/ca')
        kt([x.split('\t')[0].strip() for x in await pg.locator('#hvc .tcLlB tr.nh').all_inner_texts()] == ['Biến đổi', 'Cố định', 'Được trả lại'] and (await pg.locator('#hvc .tcLlB tr.con').nth(2).inner_text()).startswith('Thuê mặt bằng') and 'Lợi nhuận' in t, '19/12 Lãi lỗ kiểu BCTC: biến đổi / cố định (thuê lớn nhất lên đầu) / được trả lại ở cuối')
        await pg.evaluate("hcKy('dp')"); await pg.wait_for_timeout(300); t = await pg.inner_text('#hvc')
        kt('Lãi lỗ dự phóng cả T' in t and 'Lãi dự phóng' in t and await pg.evaluate("HC_D.duBao.length > 0 && hcLoc(HC_TU, hcDen()).some(function (c) { return c.du; })"), '19/12 Hoà vốn ca › Dự phóng: cả tháng = thực + TB 8 tuần cho ngày còn lại')
        await pg.evaluate("hcKy('tuan')")
        await pg.evaluate("tab('dtn')"); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#dtn'); kt('Tiền vào theo nguồn' in t and 'Sắp chi' in t and await pg.locator('#dtnBd svg rect').count() > 40, 'Tài chính › Dòng tiền: vào/ra theo ngày, số dư, sắp chi')
        # 26/12 (Hào): ẩn tab Hoà vốn ca, link cũ #hvc mở Dòng tiền
        kt(await pg.is_hidden('#gopThanh') and not await pg.evaluate("tabCo(TOI).some(x => x[0] === 'hvc')"), 'Tài chính: không còn tab Hoà vốn ca trong menu %s' % await pg.evaluate("[$('gopThanh').outerHTML.slice(0,200), getComputedStyle($('gopThanh')).display, tabCo(TOI).map(x => x[0]).join()]"))
        await pg.evaluate("history.replaceState(null, '', '#hvc'); moVo(TOI)"); await pg.wait_for_timeout(500)
        kt(await pg.is_visible('#dtn') and await pg.is_hidden('#hvc'), 'link cũ #hvc mở Dòng tiền')
        # 26/12 số dư MB gõ tay + phong bì Đã nhận (so-du-mb.js)
        kt('61.200.000đ cuối ngày 02/12' in t and 'nên nhập lại' in t and 'Hoà vốn' not in t, 'Dòng tiền: nói rõ số dư tính từ đâu, cũ quá thì nhắc nhập lại')
        await pg.click('.mbThe button:has-text("Nhập số dư")'); await pg.fill('#mbO', '58400000'); await pg.click('.pbD button:has-text("Đếm khác") >> nth=1'); await pg.wait_for_timeout(150)
        kt(await pg.input_value('#mbO') == '58.400.000', 'số dư: chấm hàng nghìn khi gõ, bấm chỗ khác không mất số đang gõ')
        await pg.click('.mbForm button:has-text("Lưu số dư")'); await pg.wait_for_timeout(400); t = await pg.inner_text('.mbThe')
        kt('58.400.000đ' in t and 'thấp hơn' in t and 'Phí dịch vụ kế toán' in t, 'số dư: lưu xong hiện số mới, lệch với máy tính, lệnh chi ngân hàng chưa trừ')
        await pg.click('#mfToast button'); await pg.wait_for_timeout(400); kt('61.200.000đ' in await pg.inner_text('.mbThe'), 'số dư: Hoàn tác về số cũ')
        kt(await pg.evaluate("['58400000','58.400.000','58,400,000','58.400.000,00','58,400,000.00','58.400.000 đ','0'].map(mbSoGo).join()") == '58400000,58400000,58400000,58400000,58400000,58400000,0' and await pg.evaluate("['','-5','58tr','99999999999','abc'].every(x => isNaN(mbSoGo(x)))"), 'số tiền dán có phần lẻ đọc đúng, số lạ thì báo lỗi chứ không tự sửa')
        ong = await pg.evaluate("""async () => { var ds = DTN_D.pb.cho.filter(x => x.cn === 'CN3'), cn1 = DTN_D.pb.cho.find(x => x.cn === 'CN1'), cu = PB_MO; PB_MO = pbK(cn1); mbVe(); $('pbO').value = '1.150.000'; $('pbG').value = 'thiếu tờ 50';
          var g = pbGui({ ds: [pbTach(pbK(ds[0]))], nhan: 1, dem: ds[0].so - 1000, ghi: 'rách' }, () => 'a'); pbNhanCN('CN3'); await PB_GUI;
          var x = DTN_D.pb.da.find(y => pbK(y) === pbK(ds[0])), r = [x.dem === ds[0].so - 1000, x.ghi, DTN_D.pb.cho.some(y => y.cn === 'CN3'), $('pbO') && $('pbO').value, $('pbG') && $('pbG').value].join('|');
          await pbGui({ ds: ds.map(y => pbTach(pbK(y))), nhan: 0 }, () => 'b'); PB_MO = cu; mbVe(); return r; }""")
        kt(ong == 'true|rách|false|1.150.000|thiếu tờ 50', 'phong bì: Nhận cả ngay sau khi lưu số đếm không xoá số đếm, form đang gõ ở chỗ khác còn nguyên %s' % ong)
        await pg.fill('#pbO', '800000'); await pg.fill('#pbG', '<b>mua nước</b>'); await pg.click('.pbD form button'); await pg.wait_for_timeout(400); await pg.evaluate("document.querySelectorAll('.pbThe details').forEach(x=>x.open=true)"); t = await pg.inner_text('.pbThe')
        kt('8 phong bì, 16.960.000đ' in t and 'thiếu 50.000đ' in t and '<b>mua nước</b>' in t, 'phong bì: đếm khác ghi lệch, tổng giảm, ghi chú không thành HTML')
        await pg.click('.pbCN button >> nth=2'); await pg.wait_for_timeout(400); kt('Không còn phong bì nào' in await pg.inner_text('.pbThe') and 'Đã nhận 4 phong bì CN3' in await pg.inner_text('#mfToast'), 'phong bì: nhận cả chi nhánh 1 lần bấm')
        await pg.click('#mfToast button'); await pg.wait_for_timeout(400); kt('8 phong bì' in await pg.inner_text('.pbThe'), 'phong bì: Hoàn tác trả lại đủ')
        # 29/12 tổng đã nhận từng chi nhánh, cộng dồn tới khi bấm Đã nộp ngân hàng
        PBN = "[...document.querySelectorAll('.pbTuan')].map(x => x.querySelector('.tcTieu').textContent + '|' + [...x.querySelectorAll('.pbLuoi>*,.pbTong')].map(y => (y.querySelector('summary') || y).textContent).join('|'))"
        tn = await pg.evaluate(PBN)
        kt(tn[0] == 'Đã nhận, chưa nộp ngân hàng 11 phong bì|CN15 phong bì, 01/12 đến 14/126.750.000đ|CN23 phong bì, 02/12 đến 09/123.730.000đ|CN33 phong bì, 04/12 đến 09/1210.420.000đ|Tổng 3 chi nhánh20.900.000đ', 'phong bì chưa nộp: tổng từng chi nhánh, lấy số đếm được, thu khác ngày vẫn cộng dồn %s' % tn[0])
        kt('Nộp lúc 10:20 ngày 07/12 2 phong bì' in tn[1] and 'Tổng 3 chi nhánh4.150.000đ' in tn[1], 'phong bì: các lần nộp trước có tổng %s' % tn[1])
        await pg.click('.pbTuan details[open] button:text-is("Bỏ tick") >> nth=0'); await pg.wait_for_timeout(400)
        kt('10 phong bì' in (await pg.evaluate(PBN))[0] and await pg.locator('.pbTuan details[open]').count() >= 3, 'phong bì: bỏ tick thì tổng chưa nộp giảm, chi nhánh đang mở vẫn mở'); await pg.evaluate("pbGui({ds:[pbTach(pbK(DTN_D.pb.cho[0]))],nhan:1},()=>'x')"); await pg.wait_for_timeout(300)
        await pg.click('button:text-is("Đã nộp ngân hàng")'); await pg.wait_for_timeout(400); tn = await pg.evaluate(PBN)
        kt('không còn phong bì nào' in tn[0] and 'Nộp lúc 15:30 ngày 18/12 11 phong bì' in tn[1] and await pg.locator('button:text-is("Đã nộp ngân hàng")').count() == 0 and await pg.locator('button:text-is("Bỏ lần nộp này")').count() == 1, 'phong bì: bấm Đã nộp thì tổng về 0, lần nộp vào danh sách, chỉ lần mới nhất bỏ được %s' % tn[:2])
        await pg.click('#mfToast button'); await pg.wait_for_timeout(400); kt('11 phong bì' in (await pg.evaluate(PBN))[0], 'phong bì: Hoàn tác lần nộp')
        await pg.evaluate("(()=>{const x=DTN_D.pb.da[0];pbBo(pbK(x));pbNop();window._x=pbK(x)})()"); await pg.wait_for_timeout(400); tn = await pg.evaluate(PBN)
        kt('10 phong bì' in tn[0] and 'vừa đổi' in await pg.inner_text('#mfToast') and await pg.evaluate("DTN_D.pb.nop.length") == 1, 'phong bì: bỏ tick rồi bấm Đã nộp ngay thì từ chối, không ghi nộp số cũ'); await pg.evaluate("pbGui({ds:[pbTach(_x)],nhan:1},()=>'x')"); await pg.wait_for_timeout(300)
        await pg.evaluate("(()=>{const k=pbK(DTN_D.pb.da[0]);pbNop();pbBo(k)})()"); await pg.wait_for_timeout(400)
        kt('đã nộp ngân hàng' in await pg.inner_text('#mfToast') and await pg.evaluate("DTN_D.pb.nop.length==2&&!DTN_D.pb.da.length"), 'phong bì: bấm Đã nộp rồi bỏ tick ngay thì từ chối, lần nộp giữ nguyên'); await pg.evaluate("pbNopBo(DTN_D.pb.nop[0].id)"); await pg.wait_for_timeout(300)
        t = await pg.evaluate("(()=>{const c=DTN_D.pb;DTN_D.pb={...c,lech:[{cn:'CN1',ngay:'2026-12-07',ca:'Ca 3',nhan:500000,nop:0,so:550000,bo:0},{cn:'CN2',ngay:'2026-12-08',ca:'Ca 3',nhan:300000,nop:1,so:300000,bo:1}]};mbVe();const r=document.querySelector('.pbLech').innerText;DTN_D.pb=c;mbVe();return r+(document.querySelector('.pbLech')?'CÒN':'')})()")
        kt('đã nhận 500.000đ, sổ đang ghi 550.000đ' in t and 'đã nộp 300.000đ, sổ đã bỏ tick' in t and 'CÒN' not in t, 'phong bì: sổ sửa sau khi nộp thì báo lệch %s' % t)
        kt(await pg.evaluate("(()=>{const c=DTN_D.pb;DTN_D.pb={...c,nop:undefined};mbVe();const r=!document.querySelector('.pbTuan')&&/Đã nhận gần đây/.test(document.querySelector('.pbThe').textContent);DTN_D.pb=c;mbVe();return r})()"), 'phong bì: máy chủ cũ trả thiếu thì không cộng tổng')
        await pg.evaluate("TOI.dh = true; PB_MO = ''; dtnVe()"); kt(await pg.locator('.mbThe').count() == 1 and await pg.locator('.pbThe').count() == 1 and await pg.locator('.mbThe button, .pbThe button').count() == 0, 'vai điều hành: xem số dư và phong bì, không có nút nhập hay tick'); await pg.evaluate("delete TOI.dh; dtnVe()")
        await pg.evaluate("DTN_D.mb=null;DTN_D.pb=null;dtnVe()"); kt(await pg.locator('.mbThe,.pbThe').count() == 0 and 'Số dư hôm nay' in await pg.inner_text('#dtn'), 'máy chủ cũ chưa có số dư MB → trang như trước')
        await pg.evaluate("tab('dg')"); await pg.wait_for_timeout(800); t = await pg.inner_text('#dg')
        kt('Soi camera' in t and 'Khách bí mật' in t and 'Review Google' in t and await pg.locator('#mg-dg .htDau').count() == 3 and 'phiếu chờ duyệt' in t and 'Bạn Vy dễ thương' in await pg.text_content('#rv') and 'Phòng đẹp' not in ' '.join(await pg.locator('#rv > .rvThe').all_inner_texts()), '18/12 Đánh giá NV: 3 phần trên 1 tab, review chỉ hiện cái nêu tên NV (còn lại gập)')
        kt(await pg.evaluate("location.hash") == '#dg' and await pg.evaluate("tab('rv'), !$('dg').hidden && !$('mgT-dg-rv').hidden"), '18/12 link cũ #rv/#soi/#kbm mở tab Đánh giá NV')
        await pg.evaluate("tab('dt')"); await pg.wait_for_timeout(600); await pg.click('#dt .dtNv:has-text("Kim Thoa") .dtHang'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("[...document.querySelectorAll('#dt .dtNv')].map(x=>x.classList.contains('mo')&&getComputedStyle(x.querySelector('.dtCt')).display!=='none'?x.dataset.ten:'').join('')") == 'Kim Thoa', '18/12 Điểm tuần: chi tiết mở ngay trong ô người vừa bấm')
        await pg.click('#nav >> text=Vận hành'); await pg.click('#gopThanh .gopCuon button:text-is("Dự phòng")'); await pg.wait_for_timeout(500)   # 16/12 tab Dự phòng
        await moMuc(pg, 'dp', 'mdp'); t = await pg.inner_text('#dp'); kt('CN3 kiểm sáng thấy sai' in t and 'CN3 hết mã' in t, '24/12 Dự phòng: dòng thu gọn ghi sẵn chi nhánh cần xem'); await moMuc(pg, 'dp', 'hd'); t += await pg.inner_text('#dp')
        kt('Hoá đơn tự động' in t and 'Đang tự xuất' in t and 'SAI: HD161226-0041' in t and 'Mã dự phòng CN1' in t and 'còn 6 mã' in t and '4821 3907' in t and 'Đã dùng 1 mã' in t, 'Dự phòng: trạng thái hoá đơn, kiểm sáng sai, mã dự phòng')
        await pg.screenshot(path='/tmp/kiem-thu/booth-du-phong-1.png', full_page=True) if LUU_ANH else None
        await pg.click('#dp button:text-is("Tạm dừng, chuyển xuất tay") >> nth=1'); await pg.wait_for_timeout(300)
        kt('Ghi lý do' in await pg.inner_text('#mfToast'), 'Dự phòng: tạm dừng phải ghi lý do')
        await pg.fill('#dpLyCN3', 'POS365 xuất sai VAT'); pg.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.click('#dp button:text-is("Tạm dừng, chuyển xuất tay") >> nth=1'); await pg.wait_for_timeout(600)
        t = await pg.inner_text('#dp')
        kt('Đang tạm dừng' in t and 'POS365 xuất sai VAT' in t and 'Bật lại hoá đơn tự động' in t and '4 khoản CK cần xuất tay' in t, 'Dự phòng: tạm dừng CN3 → thẻ đỏ, lý do, nút Bật lại')
        pg.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await moMuc(pg, 'dp', 'mdp')
        await pg.click('#dp button:text-is("Tạo 20 mã")'); await pg.wait_for_timeout(600)
        kt('Mã dự phòng CN3' in await pg.inner_text('#dp') and await pg.locator('#dp .the:has-text("Mã dự phòng CN3") code').count() == 20, 'Dự phòng: tạo 20 mã cho CN3')
        await pg.screenshot(path='/tmp/kiem-thu/booth-du-phong-2.png', full_page=True) if LUU_ANH else None
        pg.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await moMuc(pg, 'dp', 'hd')
        await pg.click('#dp button:text-is("Bật lại hoá đơn tự động")'); await pg.wait_for_timeout(600)
        kt('Đang tạm dừng' not in await pg.inner_text('#dp'), 'Dự phòng: bật lại → hết tạm dừng')
        await pg.click('#gopThanh .gopCuon button:text-is("Kho")'); await pg.wait_for_timeout(500)   # 17/12 tab Kho
        t = await pg.inner_text('#kho')
        kt(re.search(r'Trễ \d+ ngày', t) and 'Tồn kho' in t and await pg.locator('#kho table.khoBang th').count() == 5 and await pg.locator('#kho td.duoi').count() == 3, 'Kho: lưới món × 3 CN, ô đỏ dưới tối thiểu (18/12)')
        await pg.click('#kho tr.r:has-text("Film DNP 4x6")'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#kho tr.ct')
        kt('đã in 980 tờ' in t and 'cần 1' in t and 'đặt sớm 2 thùng' in t, 'Kho: bấm dòng mở chi tiết ngay dưới + góp ý cũ')
        await pg.fill('#khoGyNd', 'Đặt thêm 1 thùng cho CN3'); await pg.click('#kho tr.ct button'); await pg.wait_for_timeout(300)
        kt('Đặt thêm 1 thùng cho CN3' in await pg.inner_text('#kho tr.ct'), 'Kho: gửi góp ý cho quản lý')
        await pg.click('#kho .khoTab button:has-text("Chỉ món cần đặt")'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#kho tr.r').count() == 3, 'Kho: lọc chỉ món cần đặt')
        await pg.click('#kho .khoTab button:has-text("Chỉ món cần đặt")'); await pg.wait_for_timeout(200)
        kt('hết ~08/01' in await pg.inner_text('#kho tr.r:has-text("Film DNP 4x6")'), 'Kho: Tồn kho nhắc món sẽ hết trước Tết (19/12)')
        await pg.click('#kho .khoTab button:has-text("Dự phóng")'); await pg.wait_for_timeout(200)   # 19/12 Dự phóng tới hết Tết
        t = await pg.inner_text('#kho')
        kt('Đơn cuối trước Tết đặt trước 25/01' in t and '3 món sẽ hết trước 20/02' in t and await pg.locator('#kho tr.r').count() == 5 and await pg.locator('#kho td.duoi').count() == 7 and 'Chỉ món cần đặt' not in t, 'Dự phóng: lưới món × CN, ô đỏ = ngày hết, tóm tắt mốc Tết')
        await pg.screenshot(path='/tmp/kiem-thu/booth-kho-du-phong.png', full_page=True) if LUU_ANH else None
        await pg.click('#kho tr.r:has-text("Bao thư self-booth")'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#kho tr.ct')
        kt('đặt ngay 646' in t and 'Tết' in t and await pg.locator('#kho tr.ct .kgTuan tr.tet').count() == 1, 'Dự phóng: bấm dòng → từng CN (đặt ngay) + bảng từng tuần có tuần Tết')
        await pg.locator('#kho').screenshot(path='/tmp/kiem-thu/booth-kho-du-phong-mo.png') if LUU_ANH else None
        await pg.click('#kho .khoTab button:has-text("Phụ kiện")'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#kho table')
        kt('Cài Mickey' in t and 'hỏng 1' in t, 'Kho: tab Phụ kiện có số hỏng')
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Tổng quan")'); await pg.wait_for_timeout(600)   # 16/12 Việc gấp (admin) trên Tổng quan
        t = await pg.inner_text('#viecGap')
        kt('Việc gấp' in t and '2 làm ngay' in t and '2 trong tuần' in t and 'Quét cọc' in t and 'Máy in The Cabin' in t and 'Marquee' not in t and 'GitHub' not in t and 'Xem thêm 2 việc trong tuần, 2 việc nên xem' in t and await pg.locator('#viecGap .vgDong').count() == 2, 'Việc gấp: hiện sẵn 2 việc gấp nhất, còn lại sau Xem thêm')
        kt(await pg.evaluate("(()=>{const c=JSON.stringify(VG),d=JSON.parse(c);d.ds=[1,2,3].map(i=>({id:'x|'+i,muc:'do',nhom:'n',tieu:'Đỏ '+i,nd:'2026-12-22'})).concat(d.ds.filter(x=>x.muc!='do'));vgVe(d);const o=document.querySelectorAll('#viecGap .vgDong').length,t=document.getElementById('viecGap').innerText;vgVe(JSON.parse(c));return o===3&&!/2026-12/.test(t)&&/22\\/12/.test(t)})()"), 'Việc gấp: 3 việc đỏ thì hiện cả 3, ngày viết 22/12')
        kt(await pg.evaluate("getComputedStyle(document.querySelector('header .ten')).textTransform") == 'none', '/booth: đầu trang không in hoa')
        cu = pg.viewport_size
        for rong in (320, 390):
            await pg.set_viewport_size({'width': rong, 'height': 844}); await pg.wait_for_timeout(500)
            d = await pg.evaluate("['bdGio','bdTuan'].map(id=>{const s=document.querySelector('#'+id+' svg');if(!s)return [11,true];const k=s.getBoundingClientRect(),t=[...s.querySelectorAll('text')];return [Math.min(...t.map(x=>parseFloat(getComputedStyle(x).fontSize)*k.width/s.viewBox.baseVal.width)),t.every(x=>{const r=x.getBoundingClientRect();return r.left>=k.left-1&&r.right<=k.right+1})]})")
            kt(all(x[0] >= 10.8 and x[1] for x in d), 'Tổng quan %dpx: chữ trong biểu đồ đủ 11px, không cụt mép %s' % (rong, d))
            kt(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Tổng quan %dpx: không tràn ngang' % rong)
            v = await pg.evaluate("(()=>{const a=document.querySelector('#tq a.lk'),r=a.getBoundingClientRect();a.scrollIntoView({block:'center'});const q=a.getBoundingClientRect();return [-10,10].every(d=>document.elementFromPoint(q.left+q.width/2,(d<0?q.top:q.bottom)+d)===a)})()")
            kt(v, 'Tổng quan %dpx: số bấm được có vùng chạm nới thêm trên dưới' % rong)
        await pg.set_viewport_size(cu); await pg.wait_for_timeout(500)
        kt(await pg.evaluate("document.querySelector('#nav button[data-gop=tq]').classList.contains('coDo')"), 'Việc gấp: chấm đỏ trên menu Tổng quan khi có việc làm ngay')
        await pg.locator('#viecGap').screenshot(path='/tmp/kiem-thu/booth-viec-gap.png') if LUU_ANH else None
        # 23/12 phương án: đỏ + cam tự soạn, vàng bấm mới soạn; bỏ bước, sửa tin, duyệt 1 lần
        G = PHIEN_GIA['pxGoi']; kt([x['id'] for l, v in G if l == 'pxSoan' and v['nguon'] == 'vg' for x in v['ds']].count('in|DESKTOP-HL6JP78') == 1 and not any(x['muc'] == 'vang' for l, v in G if l == 'pxSoan' and v['nguon'] == 'vg' for x in v['ds']), 'Phương án: tự soạn việc đỏ + cam 1 lần, không soạn việc nên xem')
        o = pg.locator('#viecGap .vgDong:has-text("Máy in The Cabin") + .pxO')
        kt('phương án 3 bước' in await o.inner_text() and not any(l == 'pxDuyet' for l, v in G), 'Phương án: 1 dòng dưới việc, chưa duyệt thì không làm gì')
        await o.locator('.pxDau').click(); await o.locator('li').nth(1).locator('input').uncheck(); await o.locator('textarea').first.fill('Các em thay ruy băng nhé.')
        kt('Duyệt 2 bước' in await o.inner_text(), 'Phương án: bỏ 1 bước → Duyệt 2 bước')
        await o.locator('button.chinh').click(); await pg.wait_for_timeout(300)
        D = [v for l, v in G if l == 'pxDuyet']; kt(len(D) == 1 and [b['bat'] for b in D[0]['buoc']] == [1, 0, 1] and D[0]['buoc'][0]['nd'] == 'Các em thay ruy băng nhé.' and 'Đã gửi tới 2 máy' in await o.inner_text(), 'Phương án: duyệt gửi đúng bước đã chọn + chữ đã sửa, hiện kết quả')
        # 23/12 góp ý ẩn danh: trợ lý soạn sẵn → anh duyệt / hẹn giờ
        await pg.click('#nav >> text=Vận hành'); await pg.click('#gopThanh .gopCuon button:text-is("Hỏi đáp")'); await pg.wait_for_timeout(600)
        HG = lambda: [x for x in PHIEN_GIA['hdGoi'] if x[0] != 'hdCho']
        await moMuc(pg, 'hdn', 'gy')
        t = await pg.inner_text('#hdn')
        kt('Trợ lý soạn sẵn' in t and 'Nên nói riêng' in t and 'Anh cần quyết' in t and (await pg.input_value('#hdnGyL3')).startswith('Có nha tụi em') and not await pg.is_checked('#hdnGyC2') and await pg.locator('#hdnGy1 button').all_inner_texts() == ['Trả lời chung'] and not HG(), 'góp ý: nháp điền sẵn, chuyện riêng bỏ tick đăng, góp ý cũ không có nút AI, chưa đăng gì')
        if os.environ.get('ANH_GOPY'):
            for ten, kich in (('pc', (1280, 1500)), ('dt', (390, 1700))):
                await pg.set_viewport_size({'width': kich[0], 'height': kich[1]}); await pg.wait_for_timeout(300); await pg.locator('.the:has(#hdnGy3)').screenshot(path=os.environ['ANH_GOPY'] + '-nhap-' + ten + '.png')
                kt(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'góp ý: không tràn ngang ' + ten)
        await pg.fill('#hdnGyL2', 'Anh đang gõ dở'); await pg.click('#hdnGy3 button:text-is("Soạn lại")'); await pg.wait_for_timeout(300)
        kt(await pg.input_value('#hdnGyL3') == 'Bản soạn lại nha tụi em.' and await pg.input_value('#hdnGyL2') == 'Anh đang gõ dở', 'góp ý: soạn lại đổi đúng ô, giữ chữ đang gõ ở ô khác')
        await pg.fill('#hdnGyH3', '2020-01-01T10:00'); await pg.click('#hdnGyN3'); await pg.wait_for_timeout(200)
        kt(not any(l == 'hdGYTL' for l, v in HG()), 'góp ý: giờ hẹn đã qua thì không gửi')
        await pg.fill('#hdnGyH3', '2098-12-28T14:00'); kt(await pg.inner_text('#hdnGyN3') == 'Duyệt, hẹn đăng', 'góp ý: có giờ thì nút đổi chữ')
        await pg.click('#hdnGyN3'); await pg.wait_for_timeout(300); v = HG()[-1][1]; t = await pg.inner_text('#hdnGy3')
        kt(time.strftime('%Y-%m-%d %H:%M', time.gmtime(v['hen'] + 25200)) == '2098-12-28 14:00', 'góp ý: giờ hẹn tính theo giờ Việt Nam')
        kt('14:00 28/12' in t and 'Huỷ hẹn để sửa' in t, 'góp ý: hiện giờ tự đăng')
        if os.environ.get('ANH_GOPY'): await pg.locator('.the:has(#hdnGy3)').screenshot(path=os.environ['ANH_GOPY'] + '-hen-dt.png'); await pg.set_viewport_size({'width': 1280, 'height': 800})
        await pg.click('#hdnGy3 button:text-is("Huỷ hẹn để sửa")'); await pg.wait_for_timeout(300)
        kt(await pg.input_value('#hdnGyL3') == 'Bản soạn lại nha tụi em.' and HG()[-1][0] == 'hdGYHuy', 'góp ý: huỷ hẹn mở lại ô sửa')
        await pg.click('#hdnGyN3'); await pg.wait_for_timeout(300); kt(HG()[-1][1]['hen'] == 0 and 'Đã trả lời' in await pg.inner_text('#hdnGy3'), 'góp ý: duyệt và đăng ngay')
        await pg.click('#nav >> text=Tổng quan'); await pg.wait_for_timeout(700)
        await pg.click('#viecGap .vgThem'); await pg.wait_for_timeout(200)
        kt('Marquee' in await pg.inner_text('#viecGap'), 'Việc gấp: bấm Xem thêm thì hiện việc còn lại')
        await pg.click('#viecGap .vgDong:has-text("Marquee") button[aria-label="Ẩn hôm nay"]'); await pg.wait_for_timeout(400)
        t = await pg.inner_text('#viecGap')
        kt('Marquee' not in t and '1 đã ẩn' in t, 'Việc gấp: tick Đã xử lý → ẩn tới hết ngày, đếm việc đã xử lý')
        await pg.click('#viecGap .vgDong:has-text("GitHub") button:text-is("Mở")'); await pg.wait_for_timeout(700)
        t = await pg.inner_text('#dv')
        kt(not await pg.is_visible('#viecGap') and 'GitHub Actions 92,6%, chạm trần 20/12' in t and 'đang hỏng | thêm 1 việc' in t and await pg.is_visible('#dvNut') and not await pg.is_visible('#dvApp'), 'Việc gấp GitHub → Mở tab Hệ thống: 5 dòng tóm tắt, mở sẵn Hạn mức sử dụng')
        kt('API Apps Script cũ' in t and 'dkCaToi 41' in t and 'btQL 2' in t and 'chưa khoá được' in t, 'Hệ thống: lượt gọi API Apps Script cũ ngoài máy chủ mới')
        await pg.click('#htD-nen'); await pg.wait_for_timeout(150); t = await pg.inner_text('#htT-nen')
        kt('Hỏng' in t and 'Lark 99991400' in t and '4 việc đang chạy tốt' in t and 'POS365 tự xuất' not in t and not await pg.is_visible('#dvNut'), 'Hệ thống › Việc nền: việc lỗi hiện đủ, việc ổn gói lại, mục cũ đóng')
        await pg.click('#htT-nen summary'); await pg.wait_for_timeout(150)
        kt('POS365 tự xuất' in await pg.inner_text('#htT-nen'), 'Hệ thống › Việc nền: bấm mở danh sách việc ổn')
        await pg.locator('#htT-nen').screenshot(path='/tmp/kiem-thu/booth-viec-nen.png') if LUU_ANH else None
        await pg.click('#htD-app'); await pg.wait_for_timeout(150); t = await pg.inner_text('#dvApp')
        kt('chưa chụp thử' in t and 'còn máy chưa chụp thử' in await pg.inner_text('#htD-app'), 'Hệ thống › Bản app: máy thử chưa chụp, in thử thì ghi rõ (25/12)')
        kt('Mở cho tất cả máy' in t and 'bản cũ 14/12' in t and 'bản thử' in t and 'im 6 giờ' in t and await pg.locator('#dvApp input:checked').count() == 1, 'Hệ thống › Bản app: máy bản cũ, máy thử, máy im')
        await pg.locator('#dvApp').screenshot(path='/tmp/kiem-thu/booth-ban-app.png') if LUU_ANH else None
        await pg.click('#dvApp button:text-is("Mở cho tất cả máy")'); await pg.wait_for_timeout(500)
        kt('Mở cho tất cả máy' not in await pg.inner_text('#dvApp') and PHIEN_GIA['app']['od'] == '20261216-a1b2c3d', 'Bản app: Mở cho tất cả máy')
        kt('Bản 16/12' in await pg.inner_text('#htD-app'), 'Bản app: dòng tóm tắt đổi theo sau khi mở')
        await pg.check('#appT3'); await pg.click('#dvApp button:text-is("Lưu máy thử")'); await pg.wait_for_timeout(300)
        kt(PHIEN_GIA['app']['thu'] == ['DESKTOP-MI6I3FM', 'DESKTOP-2DMKH39'] and '2 máy thử' in await pg.inner_text('#htD-app'), 'Bản app: lưu máy thử đúng máy đã tick')
        pg.once('dialog', lambda d: asyncio.ensure_future(d.accept())); await pg.click('#dvApp button:text-is("Quay về bản trước")'); await pg.wait_for_timeout(500)
        kt(PHIEN_GIA['app']['od'] == '20261215-9f8e7d6' and 'Bản 15/12' in await pg.inner_text('#htD-app') and not await pg.locator('#dvApp button:text-is("Quay về bản trước")').count(), 'Bản app: Quay về bản trước')
        await pg.click('#nav >> text=Nhân viên'); await pg.click('#gopThanh .gopCuon button:text-is("Thông báo NV")'); await pg.wait_for_timeout(600)   # 23/12 hẹn giờ đăng thông báo NV
        await moMuc(pg, 'tb', 'hen')
        t = await pg.inner_text('#tb')
        kt('Đang hẹn' in t and '09:00 T2 04/01' in t and 'nhờ Claude' in t and 'Chưa đăng được' in t and 'Máy chủ lỡ giờ hẹn' in t, 'Thông báo NV: danh sách đang hẹn, bài lỡ giờ kèm lý do')
        await moMuc(pg, 'tb', 'soan')
        kt(not await pg.is_visible('#tbGio') and await pg.inner_text('#tbNut') == 'Đăng', 'Thông báo NV: mặc định đăng ngay')
        await pg.fill('#tbTieu', 'Tắt máy booth'); await pg.fill('#tbNd', 'Bấm "Tắt máy".\n\nChờ đèn tắt.'); await pg.click('#tbHenN')
        kt((await pg.input_value('#tbGio')).endswith('T20:30') and re.match(r'Hẹn 20:30 (hôm nay|ngày mai)$', await pg.inner_text('#tbNut')), 'Thông báo NV: Hẹn giờ gợi sẵn 20:30, nút ghi rõ giờ đăng')
        await pg.fill('#tbGio', '2020-01-01T08:00'); await pg.click('#tbNut'); await pg.wait_for_timeout(200)
        kt('tbHenGui' not in PHIEN_GIA, 'Thông báo NV: giờ đã qua thì không gửi')
        mai = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7, days=1)).strftime('%Y-%m-%d')
        await pg.fill('#tbGio', mai + 'T21:15'); await pg.click('#tbNut'); await pg.wait_for_timeout(500); g = PHIEN_GIA.get('tbHenGui') or {}
        await moMuc(pg, 'tb', 'hen')
        kt(g.get('gio') == mai + 'T21:15' and g.get('nd') == 'Bấm "Tắt máy".\n\nChờ đèn tắt.' and g.get('day') is True and not g.get('id') and '21:15 ngày mai' in await pg.inner_text('#tb') and await pg.input_value('#tbTieu') == '', 'Thông báo NV: hẹn 1 lần bấm, hiện trong Đang hẹn, xoá ô soạn')
        await pg.click('#tb .tbThe:has-text("Tắt máy booth") button:text-is("Sửa")'); await pg.fill('#tbTieu', 'Tắt máy booth cuối ca')
        kt(await pg.is_disabled('#tbNgay') and await pg.inner_text('#tbNut') == 'Lưu, đăng 21:15 ngày mai', 'Thông báo NV: Sửa đưa bài lên ô soạn')
        await pg.click('#tbNut'); await pg.wait_for_timeout(500)
        await moMuc(pg, 'tb', 'hen')
        kt(PHIEN_GIA['tbHenGui'].get('id') == 9 and 'Tắt máy booth cuối ca' in await pg.inner_text('#tb'), 'Thông báo NV: lưu bài sửa đúng id')
        h9 = pg.locator('#tb .tbThe:has-text("cuối ca") button.do'); await h9.click(); kt(await h9.inner_text() == 'Bấm lần nữa để huỷ', 'Thông báo NV: huỷ hẹn phải bấm 2 lần')
        await h9.click(); await pg.wait_for_timeout(500); kt('cuối ca' not in await pg.inner_text('#tb'), 'Thông báo NV: huỷ hẹn')
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Tổng quan")'); await pg.wait_for_timeout(400)
        kt(await pg.is_visible('#viecGap'), 'Việc gấp hiện lại khi về Tổng quan')
        await pg.click('#nav >> text=Máy & giá'); await pg.wait_for_timeout(500); await pg.click('#gopThanh .gopCuon button:text-is("Giá & khung")'); await pg.wait_for_timeout(500)
        await pg.click('#gopThanh .gopCuon button:text-is("Máy chụp")'); await pg.wait_for_timeout(500)
        kt(await pg.locator('#may button:text-is("Duyệt")').count() > 0 and 'Chờ duyệt: The Spotlight' in await pg.inner_text('#mgD-may-may'), 'quản trị booth: máy chờ duyệt có nút Duyệt')
        await pg.click('#nav >> text=Máy & giá'); await pg.click('#gopThanh .gopCuon button:text-is("Máy chụp")'); await pg.wait_for_timeout(700)
        await moMuc(pg, 'may', 'mau')
        t = await pg.inner_text('#mayFilter')
        kt('Chỉnh tay trên máy' in t and 'Ghi đè bằng bản Drive' in t and 'Chờ máy rảnh' in t and 'ghim' in t and 'Dùng bản mới' in t and 'Máy chưa nhận' in t and 'droplet kiểu mới' in t, 'quản trị booth: màu filter từng phòng (đang dùng / chờ máy rảnh / chỉnh tay / ghim)')
        kt(await pg.locator('#mayFilter button:has-text("Bản trước")').count() == 2, 'quản trị booth: nút Bản trước chỉ khi máy có bản cũ hơn')
        kt('Đã đẩy lên Drive' in t and 'từ máy, 14/12 23:51' in t and 'Chỉ có trên máy' in t and 'Chờ máy đẩy lên' in t and await pg.locator('#mayFilter button:has-text("Đẩy bản máy lên Drive")').count() == 3 and await pg.locator('#mayFilter button:has-text("Huỷ đẩy lên")').count() == 1, '15/12 màu filter: đã đẩy lên Drive / chỉ có trên máy / nút Đẩy bản máy lên Drive')
        await pg.locator('#mayFilter').screenshot(path='/tmp/kiem-thu/booth-filter-day-drive.png') if LUU_ANH else None
        await moMuc(pg, 'may', 'cd')
        t = await pg.inner_text('#mayCaiDat')
        kt('Đã nhận' in t and 'Chờ màn chờ' in t and 'Chờ máy mở' in t and 'App chưa hỗ trợ' in t and 'Đặt cho tất cả' in t and 'Chưa đặt · máy tự giữ' in t and 'The Velvet Noir' in await pg.inner_text('#mayCaiDat .cdHang:has-text("Chọn tông + khung") .cdDangDs .khac') and 'The Drama' not in await pg.inner_text('#mayCaiDat .cdMayTT') and 'Cả 3 máy' not in t, '15/12 cài đặt máy: Tất cả photobooth – tình trạng nhận, nguồn, giá trị máy đang chạy')
        await pg.locator('#mayCaiDat').screenshot(path='/tmp/kiem-thu/booth-cai-dat-tat-ca.png') if LUU_ANH else None
        await pg.click('#mayCaiDat .cdPham button:text-is("CN3")'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#mayCaiDat')
        tm = await pg.inner_text('#mayCaiDat .cdMayTT')
        kt('Theo Tất cả photobooth' in t and 'The Elevator' not in tm and 'The Cabin' in tm, '15/12 cài đặt máy: CN3 kế thừa Tất cả máy, chỉ hiện máy CN3')
        await pg.locator('#mayCaiDat .cdHang:has-text("Chọn tông + khung") button[aria-label="Giảm"]').click(); await pg.wait_for_timeout(1200)
        t = await pg.inner_text('#mayCaiDat .cdHang:has-text("Chọn tông + khung")')
        kt('Riêng CN3' in t and await pg.input_value('#mayCaiDat input[data-cdk="giay_chon_khung"]') == '105' and 'Bỏ đặt' in t, '15/12 cài đặt máy: bấm − ở CN3 → đặt riêng CN3 105 giây')
        kt('105 giây' in await pg.text_content('#mayCaiDat .cdLs'), '15/12 cài đặt máy: lịch sử ghi thay đổi')
        await pg.select_option('#mayCaiDat .cdPham select', 'may:DESKTOP-2DMKH39'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#mayCaiDat')
        kt('Riêng máy này' in t and 'Theo CN3' in t and 'Máy đang: 3 giây' in t, '15/12 cài đặt máy: riêng The Spotlight – riêng máy + theo CN3 + giá trị máy đang chạy')
        await pg.locator('#mayCaiDat').screenshot(path='/tmp/kiem-thu/booth-cai-dat-rieng-may.png') if LUU_ANH else None
        await pg.click('#mayCaiDat .cdPham button:text-is("CN3")'); await pg.wait_for_timeout(300)
        await pg.locator('#mayCaiDat .cdHang:has-text("Chọn tông + khung") >> text=Bỏ đặt').click(); await pg.wait_for_timeout(500)
        kt('Theo Tất cả photobooth' in await pg.inner_text('#mayCaiDat .cdHang:has-text("Chọn tông + khung")'), '15/12 cài đặt máy: Bỏ đặt → quay về theo Tất cả máy')
        # 22/12 (Hào): gõ số thẳng vào ô, nhóm selfbooth riêng
        await pg.click('#mayCaiDat .cdPham button:text-is("Tất cả photobooth")'); await pg.wait_for_timeout(300)
        CDO = lambda k: '#mayCaiDat input[data-cdk="%s"]' % k
        cdCo = lambda pv, k: next((x['v'] for x in PHIEN_GIA['cd'] if x['pv'] == pv and x['k'] == k), None)
        await pg.fill(CDO('dem_dau'), '8'); await pg.press(CDO('dem_dau'), 'Enter'); await pg.wait_for_timeout(500)
        kt(cdCo('*', 'dem_dau') == 8 and await pg.input_value(CDO('dem_dau')) == '8', '22/12 cài đặt máy: gõ 8 + Enter → lưu 8 giây')
        await pg.fill(CDO('dem_dau'), '99'); await pg.press(CDO('dem_dau'), 'Enter'); await pg.wait_for_timeout(400)
        kt(cdCo('*', 'dem_dau') == 8 and await pg.input_value(CDO('dem_dau')) == '8' and 'từ 1 đến 30' in await pg.inner_text('#mfToast'), '22/12 cài đặt máy: gõ ngoài khoảng → báo khoảng cho phép, giữ số cũ')
        await pg.fill(CDO('dem_dau'), '12'); await pg.press(CDO('dem_dau'), 'Tab'); await pg.focus(CDO('giay_chon_khung')); await pg.keyboard.type('75', delay=5); await pg.wait_for_timeout(500)
        kt(cdCo('*', 'dem_dau') == 12 and await pg.input_value(CDO('giay_chon_khung')) == '75' and cdCo('*', 'giay_chon_khung') == 120, '22/12 cài đặt máy: lưu ô trước không xoá ô đang gõ')
        await pg.click('#mayCaiDat .cdHang:has-text("Chọn tông + khung") button[aria-label="Tăng"]'); await pg.wait_for_timeout(1200)
        kt(cdCo('*', 'giay_chon_khung') == 90, '22/12 cài đặt máy: gõ 75 rồi bấm + → 90 (tính từ số vừa gõ)')
        await pg.click('#mayCaiDat .cdPham button:text-is("CN1")'); await pg.click('#mayCaiDat .cdHang:has-text("Giữ dữ liệu") button[aria-label="Tăng"]'); await pg.wait_for_timeout(1200)
        kt(cdCo('CN1', 'giu_luot_ngay') == 7, '22/12 cài đặt máy: ô trống, máy chưa báo → + bắt đầu từ mức thấp nhất')
        n0 = len(PHIEN_GIA['cdLs'])
        for _ in range(3): await pg.click('#mayCaiDat .cdHang:has-text("Đếm ngược tấm đầu") button[aria-label="Tăng"]')
        await pg.wait_for_timeout(1200)
        kt(cdCo('CN1', 'dem_dau') == 15 and len(PHIEN_GIA['cdLs']) == n0 + 1, '22/12 cài đặt máy: bấm + 3 lần liền → chỉ gửi 1 số cuối (15)')
        await pg.click('#mayCaiDat .cdPham button:text-is("Cả 2 máy")'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#mayCaiDat .cdMayTT'); tm = await pg.inner_text('#mayCaiDat')
        kt('The Drama' in t and 'The Prologue' in t and 'Elevator' not in t and await pg.locator('#mayCaiDat .cdHang').count() == 1 and 'Theo Tất cả' not in tm, '22/12 cài đặt máy: selfbooth nhóm riêng, chỉ mục selfbooth dùng, không kế thừa photobooth')
        await pg.fill(CDO('giu_luot_ngay'), '21'); await pg.press(CDO('giu_luot_ngay'), 'Enter'); await pg.wait_for_timeout(500)
        kt(cdCo('SB', 'giu_luot_ngay') == 21, '22/12 cài đặt máy: đặt cho nhóm selfbooth')
        await pg.click('#mayCaiDat .cdPham button:text-is("The Drama")'); await pg.wait_for_timeout(300)
        kt('Theo Selfbooth' in await pg.inner_text('#mayCaiDat'), '22/12 cài đặt máy: The Drama theo nhóm Selfbooth')
        await pg.click('#mayCaiDat .cdPham button:text-is("Tất cả photobooth")'); await pg.wait_for_timeout(300)
        await pg.click('#nav >> text=Vận hành'); await pg.click('#gopThanh .gopCuon button:text-is("Mã ưu đãi")'); await pg.wait_for_timeout(500)
        t = await pg.text_content('#ma'); kt('Kho mã theo mệnh giá' in t and 'sắp hết' in t and '296804' in t and 'chọn CN1, dùng ở CN3' in t, 'quản trị booth: Mã ưu đãi › Theo dõi – kho, mã lọt, chi nhánh tính theo máy')
        await chup(pg, 'booth-ma-sai-ly', True); await pg.click('#ma .maSai button:has-text("Đổi thành Marketing/Reviewer")'); await pg.wait_for_timeout(600)
        kt(PHIEN_GIA.get('suaLy') == {'ma': '410001', 'lyId': 3, 'ghi': 'reviewer'} and 'lý do không khớp' not in await pg.text_content('#ma'), 'quản trị booth: sửa lý do ghi nhầm, mục Cần xem hết (30/12) %s' % PHIEN_GIA.get('suaLy'))
        await pg.click('#ma .maPhan >> text=Danh sách mã'); await pg.wait_for_timeout(500)
        kt(await pg.locator('text=482913').count() > 0, 'quản trị booth: danh sách mã')
        await pg.click('#nav >> text=Vận hành'); await pg.click('#gopThanh .gopCuon button:text-is("Ca làm")'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#vc'); kt('CN1 · Ca 3 17:30' in t and 'chưa vào ca' in t and 'Đúng giờ 4 tuần' in t, 'quản trị booth: tab Vào ca – trong ca 3 CN + đúng giờ 4 tuần')
        await chup(pg, 'booth-vao-ca')
        t = await pg.inner_text('#ltKhoi'); kt('T2 14/12' in t and 'Ca 3' in t and 'CN3' in t and await pg.locator('#ltKhoi table.ltLuoi').count() >= 1, 'quản trị booth: Vào ca › Lịch tuần – lưới như Bảng ca')
        await chup(pg, 'booth-lich-tuan')
        t = await pg.inner_text('#ltKhoi .vcDon'); kt('Quản lý A' in t and '7' in t and '3 ca trong ngày' in t and 'Thu <b>Tâm</b>' in t and 'có thể thay: Vân Uyên (Ca 3 CN3)' in t and 'Không có bạn nào khác' in t, 'Ca làm › Xếp ca dồn: đếm theo quản lý, bạn có thể thay %r' % t[:200])
        await pg.click('#ltKhoi >> text=Tuần sau'); await pg.wait_for_timeout(400)
        kt('T2 21/12' in await pg.inner_text('#ltKhoi') and await pg.locator('.vcDon').count() == 0, 'quản trị booth: Lịch tuần › Tuần sau (máy chủ chưa có số xếp ca dồn → ẩn thẻ)')
        await pg.click('#ltKhoi >> text=Tuần này'); await pg.click('#ltKhoi >> text=Theo người'); await pg.wait_for_timeout(400)
        kt(await pg.locator('table.ltNguoi tr').count() > 10, 'quản trị booth: Lịch tuần › Theo người'); await chup(pg, 'booth-lich-tuan-nguoi')
        await pg.click('#nav >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Hoá đơn chi")'); await pg.wait_for_timeout(500)
        t = await pg.inner_text('#hd'); kt('504' in t and 'Thiếu ảnh' in t and 'CN1' in t and 'chưa ảnh' in t and await pg.locator('#hd img').count() == 1, 'quản trị booth: Hoá đơn chi theo tháng/tuần/chi nhánh, ảnh hoá đơn')
        await chup(pg, 'booth-hd-dt')
        PHIEN_GIA['chiKet'] = []; await pg.click('#hd >> text=+ Khoản chi'); await pg.wait_for_timeout(400); await chup(pg, 'booth-chi-ket', False)
        kt(await pg.locator('.ck-the #ckLuc option').count() == 6 and await pg.locator('.ck-seg button').count() == 2, 'quản trị booth: + Khoản chi mở form chọn chi nhánh + lúc chi (trong / ngoài ca)')
        await pg.select_option('#ckLuc', '1'); await pg.fill('#ckSo', '45000'); await pg.click('#ckLuu'); await pg.wait_for_timeout(500)
        C = PHIEN_GIA['chiKet']; kt(C and C[0][1]['loai'] == 'trong' and C[0][1]['ca'] == 'Ca 3' and C[0][1]['so'] == 45000, 'quản trị booth: admin ghi khoản chi trong ca (%s)' % C)
        await pg.evaluate("tab('tk')"); await pg.wait_for_timeout(500)
        kt(await pg.locator('.nvCn').count() == 3, 'quản trị booth: form thêm tài khoản nhân viên')
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Phiên chụp")'); await pg.wait_for_timeout(600)
        kt(await pg.locator('table.ph img.tn').count() >= 1 and 'The Marquee' in await pg.inner_text('#ph'), 'quản trị booth: phiên chụp có ảnh nhỏ + doanh thu theo phòng')
        await pg.click('table.ph tr.dong:has-text("Basic 4")'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#phCt img.ghep').count() == 1 and 'Xem ảnh' in await pg.inner_text('#phCt') and 'Sao chép link' in await pg.inner_text('#phCt'), 'quản trị booth: chi tiết phiên có bản in + Xem ảnh trong /booth + chép link album')
        await pg.evaluate("PH_PHONG='';PH_KY='thang';PH_CANH=false;PH_TEST=false;PH_TIM='';vePh()"); await pg.wait_for_timeout(500)   # 11/12 (Hào): lọc phiên theo chi nhánh → phòng trong 1 ô
        kt(await pg.locator('#ph select.phongSel option').all_inner_texts() == ['Tất cả', 'Cả CN1', 'The Pop Art - Grunge', 'The Velvet Noir', 'The Elevator', 'Cả CN2', 'The Prologue', 'The Drama', 'The Reverie', 'The Classic', 'Cả CN3', 'The Marquee', 'The Cabin', 'The Spotlight'] and await pg.locator('#ph select.phongSel optgroup').count() == 3, 'Phiên chụp: ô phòng gom theo chi nhánh (Cả CNx + mọi phòng theo thứ tự cấu hình, phòng selfbooth hiện cả khi chưa có phiên)')
        await pg.select_option('#ph select.phongSel', 'cn:CN3'); await pg.wait_for_timeout(500)
        kt(await pg.input_value('#ph select.phongSel') == 'cn:CN3' and await pg.evaluate("PH_DS.length>0 && PH_DS.every(p=>p.cn==='CN3')") and 'Velvet' not in await pg.inner_text('#ph table.ph tbody'), 'Phiên chụp: chọn "Cả CN3" → chỉ phiên CN3')
        await pg.select_option('#ph select.phongSel', 'The Marquee'); await pg.wait_for_timeout(500)
        kt(await pg.evaluate("PH_DS.length>0 && PH_DS.every(p=>p.phong==='The Marquee')"), 'Phiên chụp: chọn phòng trong chi nhánh → chỉ phiên phòng đó')
        kq = await pg.evaluate("""(async()=>{   // 24/12 Phiên chụp nhiều phiên: vẽ từng lô, lọc tại chỗ, mở lại tab hiện ngay rồi mới lấy số mới
          var cu = goi, dem = 0, them = 0, cho = function (t) { return new Promise(function (r) { setTimeout(r, t) }) }, r = {}, tre = 0;
          var tao = function () { var h = ngay(new Date()), ds = []; for (var i = 0; i < 200 + them; i++) ds.push({ id: 'X|' + (them ? i - them : i), luc: cong(h, -Math.floor(i / 90)) + ' 12:' + ('0' + (59 - i % 60)).slice(-2) + ':00', may: 'M', phong: i % 2 ? 'The Marquee' : 'The Cabin', cn: 'CN3', kho: 'nho', sl: 2, to: 1, khung: 'K' + i, kieu: 'Canon', tam: 1000, giam: 0, ma: '', tm: 1000, ck: 0, tt: 'TM', ghi: '', nv: '', nvTen: '', al: 'thunhieu' + i, af: [], mo: 0, loai: 'pb', khach: '', soAnh: 0, phut: 0, sau: '' }); return ds; };
          window.goi = function (l, a) { if (l !== 'phien') return cu(l, a); dem++; return cho(tre).then(tao); };
          var het = async function (o) { for (var i = 0; i < 40 && document.querySelector('#phMoc'); i++) { scrollTo(0, document.documentElement.scrollHeight); await cho(60); } scrollTo(0, 0); return document.querySelectorAll('#ph ' + o).length; };
          PH_KHO = null; PH_KY = '7'; PH_PHONG = ''; PH_LUOI = false; PH_CHON = ''; vePh(); await cho(150);
          r.dau = document.querySelectorAll('#ph tr.dong').length; r.ds = await het('tr.dong'); r.ngayDs = document.querySelectorAll('#ph tr.ngayTr').length;
          chonPh(150); r.sang = [].map.call(document.querySelectorAll('#ph tr.dong'), function (x, i) { return x.classList.contains('on') ? i : -1 }).filter(function (i) { return i >= 0 }).join();
          r.dung = [].every.call(document.querySelectorAll('#ph tr.dong'), function (x, i) { return x.querySelector('.c3').firstChild.textContent === 'K' + i });
          PH_PHONG = 'The Marquee'; vePh(); await cho(100); r.loc = await het('tr.dong'); r.goiLoc = dem;
          PH_PHONG = ''; PH_LUOI = true; vePh(); await cho(100); r.luoi = await het('.luoiPh .o'); r.nhom = [].map.call(document.querySelectorAll('#ph .luoiPh'), function (x) { return x.children.length }).join();
          PH_LUOI = false; tab('at'); await cho(200); dem = 0; tre = 300; them = 1; tab('ph'); await cho(100); r.ngay1 = PH_DS.length; r.mo = $('ph').classList.contains('dangLamMoi'); await cho(500); r.sau = PH_DS.length; r.goi = dem;
          var p = phTai({ tu: 'x', den: 'y' }); phQuen(); await p; r.quen = PH_KHO === null && !PH_DS.length && !$('ph').innerHTML;
          window.goi = cu; PH_CHON = ''; return r; })()""")
        kt(60 <= kq['dau'] < 200 and kq['ds'] == 200 and kq['ngayDs'] == 3 and kq['dung'], '24/12 Phiên chụp: vẽ từng lô, cuộn hết vẫn đủ 200 phiên đúng thứ tự, 3 dòng ngày %s' % kq)
        kt(kq['sang'] == '150', 'Phiên chụp: bấm phiên ở lô sau → sáng đúng 1 dòng')
        kt(kq['loc'] == 100 and kq['goiLoc'] == 1, 'Phiên chụp: đổi phòng lọc tại chỗ, không hỏi lại máy chủ')
        kt(kq['luoi'] == 200 and kq['nhom'] == '90,90,20', 'Phiên chụp: lưới ảnh vẽ từng lô, mỗi ngày vẫn 1 nhóm')
        kt(kq['quen'], 'Phiên chụp: đăng xuất → bỏ danh sách đang giữ, kể cả lượt tải đang dở')
        kt(kq['ngay1'] == 200 and not kq['mo'] and kq['sau'] == 201 and kq['goi'] == 1, 'Phiên chụp: mở lại tab hiện ngay, phiên mới tự vào sau khi tải xong')
        await pg.evaluate("PH_PHONG='';PH_KY='nay';vePh()"); await pg.wait_for_timeout(400)
        await pg.click('#nav >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Analytics")'); await pg.wait_for_timeout(600)
        kt(await pg.locator('#at #goiY').count() == 1 and await pg.evaluate("$('goiY').textContent.length > 0"), '17/12 Analytics: ô Gợi ý tuần này ở đầu tab')
        kt(await pg.evaluate("pxO('gy', {id:'x\"><b>1'}).indexOf('<b>1') < 0") and await pg.locator('#goiY .vgDong').count() == await pg.locator('#goiY .pxO').count(), '23/12 Gợi ý tuần: mỗi gợi ý có chỗ phương án')
        gy = await pg.evaluate("""(()=>{ var h = ngay(new Date()), ds = [], i = 0, ph = function (d, n) { for (var k = 0; k < n; k++) ds.push({ luc: cong(h, -d) + ' 19:0' + (k % 10) + ':00', phong: 'P1', cn: 'CN1', to: 1, kieu: 'Canon R100', tm: 1, ck: 0, tt: 'TM', al: 'a' + (i++), mo: 0 }); };
          for (var d = 7; d < 28; d++) ph(d, 3); for (d = 0; d < 7; d++) ph(d, 1); ds[0].kieu = 'Olympus';
          var r = gyTinh(ds, { chi_nhanh: [{ ma_noi_bo: 'CN1', go_live_booth: '2020-01-01 00:00', phong: [{ ten: 'P1', loai: 'pb' }] }] }, null);
          var a = r.ds.map(function (x) { return x.id }); GY_AN[gyTuan() + '|album|CN1'] = 1; var an = gyDaAn('album|CN1'); delete GY_AN[gyTuan() + '|album|CN1']; return [a, an]; })()""")
        kt('album|CN1' in gy[0] and gy[1], '17/12 Gợi ý tuần: khách ít mở album; tick ẩn tới hết tuần')
        kt(not [x for x in gy[0] if x.startswith(('phong|', 'mau|'))], '26/12 Gợi ý tuần: không khuyến nghị phòng tăng/giảm, màu ảnh')
        hg = await pg.evaluate("""(async()=>{ var g = goi, h = ngay(new Date()), d = function (n) { return cong(h, -n) + ' 19:00:00' }, x = function (n, ph, cn, tm, o) { return Object.assign({ luc: d(n), phong: ph, cn: cn, may: 'M', tm: tm, ck: 0, to: 1, sl: 2, kho: 'nho', tt: 'TM', kieu: 'Canon', giam: 0 }, o) };
          goi = function (l, a) { return l === 'phien' ? Promise.resolve([x(0, 'The Marquee', 'CN3', 100000), x(0, 'The Marquee', 'CN3', 0, { tt: 'In lại' }), x(0, 'The Cabin', 'CN3', 300000), x(0, 'The Cabin', 'CN3', 900000, { tt: 'Test' }), x(0, 'The Prologue', 'CN2', 200000, { loai: 'sb' })]) : g(l, a) };
          AT_KY = '7'; veAtSo(); await new Promise(function (r) { setTimeout(r, 500) }); var o = [...document.querySelectorAll('#atHang .thanh')].map(function (e) { return e.innerText.replace(/\\s+/g, ' ') });
          goi = g; AT_KY = '30'; veAtSo(); await new Promise(function (r) { setTimeout(r, 500) }); return o; })()""")
        kt(len(hg) == 3 and [('The Cabin' in hg[0]), ('The Prologue' in hg[1] and 'self-booth' in hg[1]), ('The Marquee' in hg[2])] == [True] * 3 and '300k' in hg[0] and '1 phiên' in hg[2], '26/12 Xếp hạng phòng: theo doanh thu mỗi ngày, có self-booth, bỏ test, In lại không đếm phiên %s' % hg)
        t = (await pg.inner_text('#at')).lower(); kt('màu ảnh theo phòng' in t and 'giờ cao điểm' in t and 'bedazzled' not in t and 'chỉ tính từ lúc go live' in t and 'cn2 từ' in t, 'quản trị booth: analytics bỏ phiên trước go_live_booth (07/12)')
        kt('Khác' not in await pg.inner_text('#at .chuMau') and '1 lần in lại, in thêm chỉ tính vào doanh thu' in t, '26/12 Analytics: In lại, In thêm không thành màu Khác')
        await pg.select_option('#at select[aria-label="Chi nhánh"]', 'CN1'); await pg.wait_for_timeout(600)
        kp = await pg.locator('#at .kpi > div').all_inner_texts(); kt(kp[0].split()[1] == '1' and 'TM 27%' in kp[1], '26/12 Analytics: In thêm không tính phiên, tiền vẫn vào doanh thu')
        kt(await pg.evaluate("""(()=>{ var h = ngay(new Date()), ds = [], k; for (k = 0; k < 50; k++) ds.push({ luc: h + ' 19:00:00', phong: 'P1', cn: 'CN1', to: 1, kieu: 'Canon R100', tm: 1, ck: 0, tt: 'TM' });
          ds.push({ luc: h + ' 19:00:00', phong: 'P1', cn: 'CN1', to: 1, kieu: '', tm: 0, ck: 0, tt: 'In lại' }, { luc: h + ' 19:00:00', phong: 'P1', cn: 'CN1', to: 1, kieu: '', tm: 0, ck: 1, tt: 'In thêm · CK' });
          var r = gyTinh(ds, { chi_nhanh: [{ ma_noi_bo: 'CN1', go_live_booth: '2020-01-01 00:00', phong: [{ ten: 'P1', loai: 'pb' }] }] }, null); return r.n === 50 && !r.ds.some(function (x) { return /^mau/.test(x.id) }); })()"""), '26/12 Gợi ý tuần: In lại, In thêm không thành màu Khác, không đếm phiên')
        await pg.select_option('#at select[aria-label="Chi nhánh"]', ''); await pg.wait_for_timeout(600)
        await pg.click('#at >> text=Xem cả dữ liệu thử'); await pg.wait_for_timeout(600)
        t = (await pg.inner_text('#at')).lower(); kt('bedazzled' in t and 'đang xem cả dữ liệu thử' in t, 'quản trị booth: analytics màu ảnh, khung, giờ cao điểm (xem cả dữ liệu thử)')
        await pg.select_option('#at select[aria-label="Chi nhánh"]', 'CN3'); await pg.wait_for_timeout(600)
        kt(await pg.locator('#at select[aria-label="Phòng"] option').all_inner_texts() == ['Mọi phòng CN3', 'The Marquee', 'The Cabin', 'The Spotlight'], 'quản trị booth: analytics lọc chi nhánh → phòng của CN đó theo thứ tự cấu hình')
        kt(await pg.locator('#gopThanh .gopCuon button:text-is("Hành vi")').count() == 0 and await pg.evaluate("GY && GY.hv > 0 && GY.ds.some(x => x.nhom === 'Hành vi')"), '18/12 Hành vi gộp vào Analytics: Gợi ý tuần có cả luật từ hành vi chạm')
        await pg.click('#atXem button:text-is("Web và app NV")'); await pg.wait_for_timeout(500); t = await pg.inner_text('#demTt')   # 23/12
        kt('Khách đi tới bước nào' in t and '37 (88%)' in t and await pg.is_hidden('#hv') and await pg.is_hidden('#atSo'), 'Analytics › Web và app NV: phễu trang chọn ảnh'); await chup(pg, 'booth-dem-ca')
        await pg.click('#demTt button:text-is("App nhân viên")'); await pg.wait_for_timeout(200); t = await pg.inner_text('#demTt')
        kt('Tab hay mở' in t and 'Gửi chốt ca' in t and 'dưới 5' in t and '-1' not in t, 'Analytics › Web và app NV: app nhân viên, số nhỏ không hiện'); await chup(pg, 'booth-dem-nv')
        await pg.click('#atXem button:text-is("Hành vi khách")'); await pg.wait_for_timeout(700)
        await pg.click('#hv >> text=Xem cả dữ liệu thử'); await pg.wait_for_timeout(700)   # 18/12 bộ lọc dùng chung với Số liệu phiên (đang bật dữ liệu thử) → tắt
        t = await pg.inner_text('#hv'); kt('Khách chạm vào đâu' in t and 'Khách đi tới bước nào' in t and 'Đã trả tiền' in t and 'DỮ LIỆU MẪU' not in t and 'The Cabin' in t, 'Hành vi: số thật từ máy chủ (phễu, bỏ ngang, theo phòng)')
        kt(PHIEN_GIA.get('hv_hoi', {}).get('live', {}).get('CN3', '').startswith('2026-12-07'), 'Hành vi: chỉ tính từ go live (gửi chi_nhanh[].go_live_booth)')
        kt(await pg.evaluate("(function(){var c=document.getElementById('hvCv');var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;for(var i=3;i<d.length;i+=4)if(d[i]>0)n++;return n>1000})()"), 'Hành vi: vẽ bản đồ nhiệt')
        await chup(pg, 'booth-hanh-vi')
        await pg.click('#hv >> text=Chỉ chạm chết'); await pg.wait_for_timeout(300); kt(await pg.locator('#hv .hvVung').count() >= 1, 'Hành vi: khung vùng chạm chết nhiều nhất'); await chup(pg, 'booth-hanh-vi-chet')
        await pg.click('#hv .chip button:text-is("Chọn máy ảnh")'); await pg.wait_for_timeout(300); await pg.click('#hv >> text=Máy màn dọc'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#hv .hvKhung.doc').count() == 1, 'Hành vi: máy màn dọc (The Cabin) vẽ khung dọc')
        # 23/12 Google Tìm kiếm (Search Console)
        await pg.click('#atXem button:text-is("Google Tìm kiếm")'); await pg.wait_for_timeout(500)
        kt(await pg.locator('#tk1 button:text-is("Kết nối Google")').count() == 1 and 'chỉ đọc' in await pg.inner_text('#tk1'), '23/12 Google Tìm kiếm: chưa nối thì hiện cách nối'); await chup(pg, 'booth-tim-kiem-noi')
        PHIEN_GIA['tkNoi'] = True; await pg.evaluate("TK_KQ='ok';veGsc()"); await pg.wait_for_timeout(800)
        t = await pg.inner_text('#tk1'); kt(PHIEN_GIA.get('tkKeo') and 'photobooth quận 1' in t and 'The Elevator' in t and 'Chi nhánh Quận 5' in t and await pg.locator('#tk1 .tkCot button').count() == 28, '23/12 Google Tìm kiếm: nối xong tự kéo, đủ cụm tìm, trang, 28 cột')
        await pg.click('#tk1 .vgThem'); kt('<img src=x' in await pg.inner_text('#tk1') and not await pg.evaluate("!!window.HONG || !!document.querySelector('#tk1 img')"), '23/12 Google Tìm kiếm: cụm tìm lạ chỉ hiện dạng chữ'); await pg.click('#tk1 .vgThem')
        await pg.locator('#tk1 .tkCot button').last.click(); kt('phần AI' in await pg.inner_text('#tkDoc'), '23/12 Google Tìm kiếm: chạm cột đọc số ngày'); await chup(pg, 'booth-tim-kiem')
        await pg.select_option('#tk1 select', '7'); kt(await pg.locator('#tk1 .tkCot button').count() == 7, '23/12 Google Tìm kiếm: đổi 7 ngày')
        gt = await pg.evaluate("(()=>{var d=JSON.parse(JSON.stringify(TK)),n=d.ngay.length;d.ngay.forEach(function(x,i){x[1]=i>=n-7?2:9});return JSON.stringify(gyTk(d))})()")
        kt('tk|giam' in gt and 'tk|gan' in gt and 'photobooth' not in gt and 'img' not in gt and await pg.evaluate('gyTk(null).length') == 0, '23/12 Gợi ý tuần từ Google: chỉ đưa con số, không đưa cụm tìm')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#at *')].every(e => !e.offsetParent || e.getBoundingClientRect().right <= innerWidth + 1)"), '23/12 Google Tìm kiếm: điện thoại không vuốt ngang'); await pg.evaluate("tkDoiKy(28)"); await chup(pg, 'booth-tim-kiem-dt')
        kt(await pg.evaluate("i=>{scrollTo(0,1e6);const n=document.getElementById(i),r=n.getBoundingClientRect(),c=getComputedStyle(n);return r.left>=10&&innerWidth-r.right>=10&&innerHeight-r.bottom>=8&&r.height<=64&&parseFloat(c.borderRadius)>=r.height/2&&[...n.querySelectorAll('button')].filter(b=>b.offsetParent).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)&&[...document.querySelectorAll('main section:not([hidden])')].filter(e=>e.offsetParent&&e.offsetHeight).every(e=>e.getBoundingClientRect().bottom<=r.top)}", 'navDuoi'), '24/12 thanh tab nổi /booth: bo tròn, nhấc khỏi đáy, cuộn hết không che nội dung')
        kt(await pg.is_visible('#navDuoi') and not await pg.is_visible('#nav'), 'quản trị booth: điện thoại – thanh dưới thay menu trên')
        kt(not await pg.is_visible('header') and 'Đăng xuất' in await pg.inner_text('#themDs'), 'quản trị booth: điện thoại – bỏ đầu trang (logo, Đăng xuất), Đăng xuất trong Thêm (10/12)')
        rong = []
        for ma in await pg.evaluate("TABS.map(t=>t[0]).filter(t=>['gy','dt'].indexOf(t)<0)"):   # tab Đánh giá NV chưa có dữ liệu giả lập
            await pg.evaluate("t=>tab(t)", ma); await pg.wait_for_timeout(500)
            if await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('main section:not([hidden]) *')].some(e => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX))))"): rong.append(ma)
        kt(not rong, 'quản trị booth: điện thoại – không tab nào phải vuốt ngang (10/12) %s' % rong)
        # 24/12 mục thu gọn (muc-gon.js): 6 tab việc vừa 1 màn hình khi chưa mở, mở mục nào cũng không tràn ngang; tab báo cáo giữ số chính ở trên
        hong = []
        await pg.evaluate(open(os.path.join(GOC, 'booth', 'tai-chinh-mau.js')).read())   # bấm mở: dòng đứng yên (trang đã chạm đầu, cuối thì chỉ cần còn thấy)
        await pg.evaluate("AT_XEM = 'so'; for (var k in MG_MO) MG_MO[k] = ''")
        for ma in ('may', 'dg', 'hdn', 'tk', 'tb', 'dp', 'kq', 'at', 'hvc', 'dtn'):
            await pg.evaluate("t=>tab(t)", ma); await pg.wait_for_timeout(500)
            if ma in ('may', 'dg', 'hdn', 'tk', 'tb', 'dp') and await pg.evaluate("document.documentElement.scrollHeight > innerHeight + 1"): hong.append(ma + ' dài')
            muc = await pg.evaluate("t=>(MG[t]||[]).map(m=>m.k)", ma)
            if not muc: hong.append(ma + ' chưa gom')
            for k in muc:
                y = await pg.evaluate("([t,k])=>{var d=()=>document.getElementById('mgD-'+t+'-'+k);d().scrollIntoView({block:'center'});var y=d().getBoundingClientRect().top;mgMo(t,k);var z=d().getBoundingClientRect();return z.top<0||z.bottom>innerHeight?99:scrollY<1||scrollY>=document.documentElement.scrollHeight-innerHeight-1?0:Math.abs(z.top-y)}", [ma, k])
                if y > 2 or not await pg.evaluate("([t,k])=>!document.getElementById('mgT-'+t+'-'+k).hidden && document.querySelectorAll('#mg-'+t+' .htThan:not([hidden])').length === 1 && document.documentElement.scrollWidth <= innerWidth + 1", [ma, k]): hong.append(ma + ' ' + k)
        await pg.evaluate("for (var k in MG_MO) MG_MO[k] = ''")
        kt(not hong, '24/12 mục thu gọn: 10 tab trên điện thoại %s' % hong)
        await pg.evaluate("kemDat('may', { phong: 'The Spotlight' })"); await pg.wait_for_timeout(700)
        kt(await pg.evaluate("!$('mgT-may-may').hidden && $('mgT-may-cd').hidden && (r => r.top >= 0 && r.top < innerHeight)($('may').querySelector('.lkToi').getBoundingClientRect())"), '24/12 mục thu gọn: bấm máy từ tab khác → mở đúng mục Máy theo phòng, thấy dòng máy đó')
        await pg.evaluate("vgMo('may', 'cd')"); await pg.wait_for_timeout(700)
        kt(await pg.evaluate("$('mgT-may-may').hidden && !$('mgT-may-cd').hidden"), '24/12 mục thu gọn: gợi ý tăng giây mở đúng mục Cài đặt máy'); await pg.evaluate("mgMo('may', 'may')")
        await pg.evaluate("mgMo('may', 'may')"); await pg.set_viewport_size({'width': 1280, 'height': 844}); await pg.wait_for_timeout(300)
        kt(await pg.locator('#mg-may .htThan:not([hidden])').count() == 1, '24/12 mục thu gọn: kéo màn rộng ra thì luôn có 1 mục mở')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300); await pg.evaluate("MG_MO.may = ''; kemBoVe()")
        await pg.evaluate("tab('gy')"); await pg.wait_for_timeout(600)
        kt(await pg.locator('#gy .gyO').count() == 2 and await pg.locator('#gy .gyO.m1').count() == 1 and 'Ảnh bị mờ' in await pg.inner_text('#gy-zzzzzzzzzzz1') and await pg.evaluate("$('gy-zzzzzzzzzzz1').offsetTop < $('gy-cuqua1234567').offsetTop && $('gy-zzzzzzzzzzz1').offsetHeight < 110"), '23/12 góp ý khách: thẻ nhỏ, Ổn + Chưa tốt đứng trước Rất tốt, thấy ngay lời khách ghi')
        kt(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth') and not await pg.evaluate("$('gyCt').classList.contains('mo')"), '23/12 góp ý khách: điện thoại không vuốt ngang, chi tiết chưa mở')
        await pg.click('#gy .gyLoc button.m3'); kt(await pg.locator('#gy .gyO').count() == 1 and await pg.locator('#gy .gyO.m1').count() == 0, '23/12 góp ý khách: bấm ô Rất tốt → chỉ còn Rất tốt')
        await pg.click('#gy .gyO'); await pg.wait_for_timeout(200)
        kt('Album đã hết hạn' in await pg.inner_text('#gyCt') and await pg.locator('#gyCt .gyAnh').count() == 0 and await pg.evaluate("getComputedStyle($('gyCt')).position") == 'fixed', 'góp ý khách: album quá hạn ghi rõ, điện thoại mở chi tiết toàn màn hình')
        await pg.click('#gyCt .dongCt'); await pg.click('#gy .gyLoc button.m3'); kt(await pg.locator('#gy .gyO').count() == 2, '23/12 góp ý khách: bấm lại ô đang chọn → bỏ lọc')
        await pg.click('#gy-zzzzzzzzzzz1'); await pg.wait_for_timeout(200)
        kt(await pg.locator('#gyCt .gyAnh button').count() == 1 and 'Lý do khác' in await pg.inner_text('#gyCt .gyKhac') and 'Ảnh bị mờ' in await pg.inner_text('#gyCt .gyKhac'), 'góp ý khách: chi tiết có Lý do khác kèm ghi chú, nút xem ảnh + phiên (12/12, 18/12)')
        if os.environ.get('ANH_GY'):
            await pg.evaluate("$('navDuoi').style.visibility='hidden'"); await pg.locator('#gyCt').screenshot(path=os.environ['ANH_GY']); await pg.evaluate("$('navDuoi').style.visibility=''")
        await pg.click('#gy .gyAnh button'); await pg.wait_for_timeout(800)
        kt(await pg.is_visible('#ph') and await pg.evaluate("PH_TIM === 'zzzzzzzzzzz1' && PH_CHON === 'A|1'"), 'góp ý khách: bấm "Xem ảnh và phiên chụp" mở thẳng phiên của album đó (12/12)')
        await pg.evaluate("(()=>{const el=$('phCt'),T=(t,x)=>{const o=new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[o],changedTouches:[o],bubbles:true}))};T('touchstart',40);T('touchmove',120);T('touchmove',260);T('touchend',260)})()"); await pg.wait_for_timeout(900)
        kt(await pg.is_visible('#gy') and await pg.evaluate("location.hash") == '#gy' and await pg.evaluate("(r=>r.top>=0&&r.bottom<=innerHeight)($('gy-zzzzzzzzzzz1').getBoundingClientRect())") and not await pg.evaluate("$('gyCt').classList.contains('mo')"), '18/12 góp ý khách: vuốt phải ở ảnh → về đúng thẻ góp ý đó')
        await pg.click('#gy-zzzzzzzzzzz1'); await pg.click('#gy .gyAnh button'); await pg.wait_for_timeout(800); await pg.go_back(); await pg.wait_for_timeout(900)
        kt(await pg.is_visible('#gy'), '18/12 góp ý khách: nút Back của máy cũng về Góp ý')
        await pg.evaluate("PH_TIM=''; PH_CHON=''")
        await pg.evaluate("tab('tq')"); await pg.wait_for_timeout(400)
        await pg.click('#navDuoi >> text=Tổng quan'); await pg.wait_for_timeout(600); await chup(pg, 'booth-tq-dt')
        await pg.click('#navDuoi >> text=Thêm'); await pg.wait_for_timeout(200); await chup(pg, 'booth-them-dt'); kt(await pg.is_visible('#themSheet') and 'Máy & giá' in await pg.inner_text('#themDs') and 'Tài khoản' in await pg.inner_text('#themDs') and 'Chốt ca' not in await pg.inner_text('#themDs'), 'quản trị booth: điện thoại – Thêm chỉ còn cấu hình (17/12)'); await chup(pg, 'booth-them-dt'); await pg.click('#themDs >> text=Máy & giá'); await pg.wait_for_timeout(300)
        kt(await pg.locator('#navDuoi button').all_inner_texts() == ['Tổng quan', 'Ảnh & khách', 'Vận hành', 'Nhân viên', 'Thêm'], '17/12 điện thoại: 5 nút dưới Tổng quan | Ảnh & khách | Vận hành | Nhân viên | Thêm')
        await pg.click('#navDuoi >> text=Tổng quan'); await pg.click('#gopThanh .gopCuon button:text-is("Chốt ca")'); await pg.wait_for_timeout(400)
        kt(await pg.is_visible('#cc') and await pg.evaluate("document.querySelector('#navDuoi button.on').textContent") == 'Tổng quan', '17/12 điện thoại: Chốt ca nằm trong Tổng quan (nút dưới sáng Tổng quan)')
        await pg.click('#navDuoi >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Phiên chụp")'); await pg.wait_for_timeout(600)
        await pg.click('table.ph tr.dong >> nth=0'); await pg.wait_for_timeout(300)
        kt(await pg.evaluate("getComputedStyle(document.getElementById('phCt')).position") == 'fixed', 'quản trị booth: điện thoại – chi tiết phiên mở toàn màn hình')
        await pg.evaluate("(()=>{const el=$('phCt'),T=(t,x)=>{const o=new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[o],changedTouches:[o],bubbles:true}))};T('touchstart',40);T('touchmove',120);T('touchmove',260);T('touchend',260)})()"); await pg.wait_for_timeout(400)
        kt(not await pg.evaluate("$('phCt').classList.contains('mo')"), 'quản trị booth: điện thoại – vuốt phải ở chi tiết phiên → về Danh sách (10/12)')
        await pg.click('table.ph tr.dong >> nth=0'); await pg.wait_for_timeout(300)
        await chup(pg, 'booth-phien-dt'); await pg.click('#phCt .dongCt'); await chup(pg, 'booth-ds-dt')
        await pg.click('#navDuoi >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Analytics")'); await pg.wait_for_timeout(600); await chup(pg, 'booth-at-dt')
        await pg.click('#navDuoi >> text=Ảnh & khách'); await pg.click('#gopThanh .gopCuon button:text-is("Ảnh story")'); await pg.wait_for_timeout(600); await chup(pg, 'booth-story-dt')
        kt(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Ảnh story: điện thoại không vuốt ngang')
        # 29/12: tên phòng dài nhất vẫn đọc hết trong ô chọn ở 390px
        await pg.evaluate("cauHinh().then(c=>{window.CH_KT=[].concat(...c.chi_nhanh.map(x=>x.phong.map(p=>p.ten)))})")
        kt(await pg.evaluate("(()=>{var s=document.querySelector('#st select'),c=getComputedStyle(s),x=document.createElement('canvas').getContext('2d');x.font=c.fontWeight+' '+c.fontSize+' '+c.fontFamily;return Math.max(...CH_KT.map(p=>x.measureText(stTenGon(p)).width))+parseFloat(c.paddingLeft)+22<=s.clientWidth})()"), 'Ảnh story: điện thoại đọc đủ tên phòng trong ô chọn')
        await pg.click('#st .o >> nth=2'); await pg.wait_for_timeout(300); await chup(pg, 'booth-story-ct-dt', False)
        kt(await pg.evaluate("getComputedStyle($('stCt')).position") == 'fixed' and await pg.evaluate("$('stCt').scrollWidth <= $('stCt').clientWidth"), 'Ảnh story: điện thoại – chi tiết mở toàn màn hình, không tràn ngang')
        await pg.click('#stCt button:text-is("Sau")'); await pg.wait_for_timeout(150); kt('4 / 5' in await pg.inner_text('#stCt .stDieu'), 'Ảnh story: nút Sau sang album kế')
        await pg.click('#stCt .dongCt'); await pg.wait_for_timeout(150); kt(not await pg.is_visible('#stCt'), 'Ảnh story: điện thoại – ‹ Danh sách đóng chi tiết')
        moi = await pg.evaluate("BAN"); await pg.evaluate("BAN='cu00000';kiemBan(1)"); await pg.wait_for_timeout(1500)
        kt(moi and await pg.evaluate("BAN") == moi and await pg.evaluate("sessionStorage.getItem('mfbooth_tai_' + BAN)") == '1' and '?v=' not in pg.url, 'quản trị booth: đang chạy bản cũ → tự tải lại bản mới (10/12)')
        kt(not pg._loi, 'quản trị booth không lỗi JS %s' % pg._loi); await chup(pg, 'booth'); await pg.close()

        print('Trang tải ảnh khách')
        PHIEN_GIA['sb_ghep'] = False   # 23/12 (Hào): album selfbooth chưa có ảnh ghép khung thì báo rõ, vẫn lưu được ảnh lẻ, có ảnh ghép thì tự hiện
        try:
            pg = await trang(b, '/a/?abcdefgh2345'); await pg.wait_for_timeout(5500)
            kt('Ảnh ghép khung chưa có' in await pg.inner_text('#cho') and await pg.locator('#luuNhieu').is_visible() and await pg.get_attribute('#luuGhep', 'aria-disabled') == 'true', 'album selfbooth chưa có ảnh ghép: báo rõ + có nút LƯU TẤT CẢ cho ảnh lẻ')
            await pg.click('[data-l="en"]')
            kt('not ready yet' in await pg.inner_text('#cho'), 'album selfbooth chưa có ảnh ghép: đổi EN đổi luôn câu báo')
            PHIEN_GIA['sb_ghep'] = True; await pg.wait_for_function("document.getElementById('luuGhep').getAttribute('aria-disabled')==='false'", timeout=20000)
            kt(await pg.inner_text('#cho') == '' and not pg._loi, 'album selfbooth: ảnh ghép tới thì câu báo tự mất, mở nút LƯU ẢNH %s' % pg._loi)
            await pg.close(); PHIEN_GIA['sb_ghep'] = False
            pg = await trang(b, '/a/?abcdefgh2345'); await pg.emulate_media(reduced_motion='reduce'); await pg.reload(); await pg.wait_for_timeout(1500)
            kt(await pg.locator('#luuNhieu').is_visible() and not pg._loi, 'album selfbooth chưa có ảnh ghép, máy bật Giảm chuyển động: vẫn có LƯU TẤT CẢ %s' % pg._loi); await pg.close()
        finally: PHIEN_GIA.pop('sb_ghep')
        # 31/12: Chrome 53 trên máy Oppo cũ không đọc được mã album, trang chỉ còn khung đen
        pg = await b.new_page(viewport={'width': 390, 'height': 844}); L = []; pg.on('pageerror', lambda e: L.append(str(e)))
        async def maCu(route): await route.fulfill(content_type='text/html; charset=utf-8', body=open(os.path.join(GOC, 'a', 'index.html'), encoding='utf8').read().replace('window.MF_A = 1;', 'window.MF_A = 1; @'))
        await pg.route('**/a/*', maCu); await pg.goto('http://127.0.0.1:%d/a/?abcdefgh2345' % CONG); await pg.wait_for_timeout(500); t = await pg.inner_text('#status')
        kt(L and 'QUÁ CŨ' in t.upper() and 'TOO OLD' in t.upper(), 'album: trình duyệt quá cũ thì báo khách cách mở, không để trang trống (%s, %s)' % (L, t)); await chup(pg, 'album-may-cu'); await pg.close()
        pg = await trang(b, '/a/#abcdefgh2345')
        await pg.wait_for_timeout(2500)
        kt(await pg.evaluate("document.getElementById('photo').naturalWidth") > 0 and await pg.get_attribute('#luuGhep', 'aria-disabled') == 'true', 'tải ảnh: rèm + ảnh in thật đang chạy hiệu ứng')
        await pg.wait_for_timeout(9500)
        kt(await pg.get_attribute('#luuGhep', 'aria-disabled') == 'false' and 'LƯU' in await pg.inner_text('#luuGhep') and await pg.evaluate("document.getElementById('photo').style.transform") in ('translateY(0%)', 'translateY(0)'), 'tải ảnh: hiệu ứng xong – ảnh ra hết khe, nút LƯU ẢNH bật')
        kt(await pg.get_attribute('#luuVideo', 'aria-disabled') == 'false', 'tải ảnh: nút LƯU VIDEO HIỆU ỨNG bật sau hiệu ứng')
        kt(await pg.locator('.anh').count() == 2 and await pg.locator('video').count() == 2, 'tải ảnh: 2 ảnh gốc + 2 video')
        await pg.click('[data-tim="anh2.jpg"]'); kt('1 ẢNH' in await pg.inner_text('#luuNhieu'), 'tải ảnh: thả tim → nút lưu đếm ảnh')
        await pg.click('.anh[data-f="anh1.jpg"] img')
        async with pg.expect_download() as tai: await pg.click('#luuXem')
        kt('anh1.jpg' in (await tai.value).suggested_filename, 'tải ảnh: máy tính bấm LƯU → tải thẳng file, không mở bảng chia sẻ')
        # 14/12: trình xem vuốt/chuyển ảnh, chỉ ảnh gốc mới cho nhấn giữ lưu, ảnh lưới chặn menu nhấn giữ
        await pg.wait_for_timeout(600)
        kt(await pg.inner_text('#xemSo') == '1 / 2' and await pg.evaluate("document.querySelector('#xRay .xo:nth-child(1) img').classList.contains('full')"), 'trình xem: đếm 1 / 2, ảnh đang xem là ảnh gốc (cho nhấn giữ lưu)')
        await pg.click('#xSau'); await pg.wait_for_timeout(900)
        kt(await pg.inner_text('#xemSo') == '2 / 2' and await pg.evaluate("document.querySelector('#xRay .xo:nth-child(2) img').classList.contains('full') && !document.querySelector('#xRay .xo:nth-child(1) img').classList.contains('full')"), 'trình xem: nút › sang ảnh 2, ảnh 1 trả về bản nhỏ')
        async with pg.expect_download() as tai: await pg.click('#luuXem')
        kt('anh2.jpg' in (await tai.value).suggested_filename, 'trình xem: LƯU lưu đúng ảnh đang xem sau khi chuyển')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(500)
        kt(await pg.inner_text('#xemSo') == '1 / 2', 'trình xem: phím ← về ảnh trước')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(450)  # 14/12: đóng có hiệu ứng thu về ô 0,22s
        kt(not await pg.evaluate("document.getElementById('xem').classList.contains('on')") and await pg.evaluate("document.querySelectorAll('#xRay img').length") == 0, 'trình xem: Esc đóng, bỏ ảnh khỏi bộ nhớ')
        kt(not await pg.evaluate("var e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.querySelector('#anhs .anh img').dispatchEvent(e)"), 'lưới ảnh: chặn menu nhấn giữ lưu bản nhỏ')
        kt(await pg.locator('#rieng').count() == 0, 'tải ảnh: không còn câu báo riêng (đã nằm trong chính sách bảo mật)')
        # 17/12: chụm 2 ngón trên ảnh lưới → mở trình xem (phóng trong khung), không phóng cả trang
        CHUM = ("(s)=>{var el=document.querySelector(s),r=el.getBoundingClientRect(),t=function(i){return new Touch({identifier:i,target:el,clientX:r.left+20+i*30,clientY:r.top+40})};"
                "var e=new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[t(0),t(1)],targetTouches:[t(0),t(1)],changedTouches:[t(1)]});el.dispatchEvent(e);return e.defaultPrevented}")
        chan = await pg.evaluate(CHUM, '#anhs .anh[data-f="anh2.jpg"] img'); await pg.wait_for_timeout(500)
        kt(chan and await pg.inner_text('#xemSo') == '2 / 2' and await pg.evaluate("getComputedStyle(document.documentElement).touchAction") == 'pan-x pan-y', 'album: chụm 2 ngón trên ảnh lưới mở đúng ảnh trong trình xem, trang không phóng')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(450)
        await pg.evaluate("document.getElementById('photo').click()"); await pg.wait_for_timeout(500)
        kt(await pg.evaluate("document.getElementById('xem').classList.contains('on') && document.querySelectorAll('#xRay img').length === 1"), 'album: chạm tấm ghép mở trình xem để phóng trong khung')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(450)
        kt(not pg._loi, 'tải ảnh không lỗi JS %s' % pg._loi); await chup(pg, 'anh'); await pg.close()

        print('Trang tải ảnh – ảnh ghép tải chậm (13/12)')
        PHIEN_GIA['tre_ghep'] = 6   # đo mốc trong trang (đồng hồ trang), không đo bằng chờ của Playwright
        DO = ("window.__t={};(function c(){var g=function(i){return document.getElementById(i)},tu=g('tua'),r=g('remT'),ph=g('photo'),n=performance.now();"
              "if(tu&&!__t.chu&&+tu.style.opacity>.3)__t.chu=n;if(r&&!__t.rem&&r.style.transform==='translateX(-101%)')__t.rem=n;"
              "if(ph&&!__t.anh&&ph.style.visibility==='visible')__t.anh=n;requestAnimationFrame(c)})();"
              "new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(/ghep\\.jpg/.test(e.name))__t.ghep=e.responseEnd})}).observe({type:'resource',buffered:true});")
        pg = await trang(b, '/a/#abcdefgh2345', init=DO)
        await pg.wait_for_function("window.__t && __t.anh && __t.ghep", timeout=30000)
        t = await pg.evaluate("__t")
        kt(t.get('chu', 1e9) < 1500, 'tải ảnh: chữ MIRAFILM hiện ngay, không chờ ảnh ghép %s' % t)
        kt(t.get('rem', 1e9) < t['ghep'] - 500 and t['anh'] >= t['ghep'], 'tải ảnh: ảnh ghép chưa về → rèm mở sẵn, chờ ảnh về mới nhả')
        await pg.wait_for_timeout(9000)
        kt(await pg.evaluate("document.getElementById('photo').style.transform") in ('translateY(0%)', 'translateY(0)') and await pg.get_attribute('#luuGhep', 'aria-disabled') == 'false', 'tải ảnh: ảnh ghép về → nhả ảnh tiếp, xong bật LƯU ẢNH')
        kt(not pg._loi, 'tải ảnh chậm không lỗi JS %s' % pg._loi); await pg.close(); PHIEN_GIA.pop('tre_ghep', None)

        print('Trang tải ảnh – 2 dải khác nhau, iPhone không ghép được (29/12)')
        PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'ghep.jpg', 'ghep-2.jpg']}
        try:
            for hong in (False, True):   # Safari thiếu bộ nhớ: toBlob gọi lại với null, không báo lỗi
                pg = await trang(b, '/a/#abcdefgh2345', init="var _tb=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(f,k,q){if(k==='image/png'){window.__hong=1;return setTimeout(f,0,null)}return _tb.call(this,f,k,q)};" if hong else None)
                try: await pg.wait_for_function("document.getElementById('luuGhep').getAttribute('aria-disabled')==='false'", timeout=25000); mo = True
                except Exception: mo = False
                hien = await pg.evaluate("(function(){var i=document.getElementById('photo');return {co:i.naturalWidth>0,hai:i.classList.contains('hai'),hong:!!window.__hong}})()")
                kt(mo and hien == {'co': True, 'hai': not hong, 'hong': hong} and not pg._loi, 'album 2 dải, %s, nút LƯU ẢNH bật %s %s' % ('máy không ghép được: hiện dải đầu' if hong else 'máy ghép được: hiện cả 2 dải', hien, pg._loi))
                if mo:
                    tai = []; pg.on('download', lambda d: tai.append(d.suggested_filename)); await pg.click('#luuGhep'); await pg.wait_for_timeout(3000)
                    kt(len(tai) == 2 and any('ghep-2.jpg' in t for t in tai), 'album 2 dải%s: LƯU ẢNH lưu đủ 2 dải %s' % (' (không ghép được)' if hong else '', tai))
                    await pg.evaluate("document.getElementById('photo').click()"); await pg.wait_for_timeout(500)
                    kt(await pg.evaluate("document.getElementById('xem').classList.contains('on')") == hong, 'album 2 dải: chạm tấm in %s' % ('mở được trình xem dải đầu' if hong else 'đang ghép đôi thì đứng yên như cũ'))
                await pg.close()
            # dải thứ 2 có tên trong album lúc dải đầu còn đang tải (mạng chậm)
            for hong in (False, True):
                PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'ghep.jpg']}; PHIEN_GIA['tre_ghep'] = 5
                pg = await trang(b, '/a/#abcdefgh2345', init="HTMLCanvasElement.prototype.toBlob=(function(tb){return function(f,k,q){return k==='image/png'?setTimeout(f,0,null):tb.call(this,f,k,q)}})(HTMLCanvasElement.prototype.toBlob);" if hong else None)
                som = await pg.evaluate("document.getElementById('photo').naturalWidth"); PHIEN_GIA['album']['tep'].append('ghep-2.jpg')
                try: await pg.wait_for_function("(h)=>{var i=document.getElementById('photo');return document.getElementById('luuGhep').getAttribute('aria-disabled')==='false'&&i.naturalWidth>0&&i.classList.contains('hai')===h}", arg=not hong, timeout=25000); mo = True
                except Exception: mo = False
                kt(som == 0 and mo and not pg._loi, 'album: dải 2 tới lúc dải đầu đang tải%s, ảnh vẫn hiện và nút LƯU ẢNH bật %s' % (' (máy không ghép được)' if hong else '', pg._loi)); await pg.close()
        finally: PHIEN_GIA.pop('album', None); PHIEN_GIA.pop('tre_ghep', None)

        print('Trang tải ảnh – thẻ góp ý, khách thân thiết hiện ngay (27/12)')
        PHIEN_GIA['tre_ghep'] = 5; PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'anh2.jpg']}   # máy booth chưa gửi xong ảnh ghép
        THE = ("window.__t={};(function c(){['kq','st','gy','gn','day'].forEach(function(i){var e=document.getElementById(i);if(e&&!__t[i]&&e.offsetHeight>40)__t[i]=Math.round(performance.now())});requestAnimationFrame(c)})();")
        pg = await trang(b, '/a/#abcdefgh2345', init=THE); await pg.wait_for_timeout(1200); t = await pg.evaluate('__t')
        kt(all(t.get(i, 1e9) < 2500 for i in ('kq', 'st', 'gy', 'gn', 'day')), 'album: 4 thẻ hiện ngay khi có album, không chờ ảnh ghép và màn mở đầu %s' % t)
        await pg.evaluate("window.__tep=document.getElementById('gnTepnen');window.__st=document.querySelector('#st [data-st]');window.__kq=document.getElementById('kqSdt')")
        kt(await pg.get_attribute('#luuNhieu', 'aria-disabled') == 'true', 'album: LƯU TẤT CẢ giữ chỗ, chưa bấm được khi ảnh chưa đủ')
        await pg.click('#gy [data-muc="2"]'); await pg.click('#gy [data-ly="cho"]'); await pg.click('#gy [data-muc="2"]')
        kt(await pg.evaluate("document.querySelector('#gy [data-ly=cho]').getAttribute('aria-pressed')") == 'true', 'album: bấm lại đúng mức đánh giá thì lý do đã chọn còn nguyên')
        n = len([u for u in pg._req if 'anh1.jpg' in u]); await pg.evaluate("document.getElementById('luuNhieu').focus()"); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
        kt(not await pg.is_visible('#bao') and len([u for u in pg._req if 'anh1.jpg' in u]) == n, 'album: LƯU TẤT CẢ đang mờ thì bấm Enter cũng không lưu')
        await pg.fill('#gyGhi', 'Đang gõ dở'); await pg.evaluate("window.__o=document.getElementById('gyGhi')")
        await pg.evaluate("document.documentElement.style.overflowAnchor='none'")
        PHIEN_GIA['album']['tep'] = ['anh1.jpg', 'anh2.jpg', 'anh3.jpg', 'anh4.jpg', 'ghep.jpg']; await pg.wait_for_function("document.querySelectorAll('.anh').length===4", timeout=15000)
        kt(await pg.evaluate("window.__o===document.getElementById('gyGhi')&&document.activeElement===window.__o&&window.__o.value") == 'Đang gõ dở', 'album: ảnh mới tới lúc khách đang gõ góp ý thì không mất chữ, không mất con trỏ')
        kt(await pg.evaluate('__tep.isConnected&&__st.isConnected&&__kq.isConnected'), 'album: ảnh mới tới thì ô chọn ảnh, nút story, ô số điện thoại không bị vẽ lại')
        await pg.wait_for_function("document.getElementById('luuGhep').getAttribute('aria-disabled')==='false'", timeout=30000)
        kt(await pg.get_attribute('#luuNhieu', 'aria-disabled') == 'false' and await pg.input_value('#gyGhi') == 'Đang gõ dở' and not pg._loi, 'album: ảnh ghép tới, hiệu ứng xong thì LƯU TẤT CẢ bấm được, góp ý còn nguyên %s' % pg._loi)
        await pg.evaluate("document.getElementById('replay').click()"); await pg.wait_for_timeout(150)
        kt(await pg.get_attribute('#luuNhieu', 'aria-disabled') == 'true', 'album: xem lại màn mở đầu thì LƯU TẤT CẢ mờ đúng lúc nó không bấm được')
        await pg.close()
        # Safari cũ không tự giữ chỗ cuộn: ảnh chen vào phía trên thì thẻ đang xem phải đứng yên
        PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'anh2.jpg']}
        pg = await trang(b, '/a/#abcdefgh2345', init="CSS.supports=function(){return false};document.addEventListener('DOMContentLoaded',function(){document.documentElement.style.overflowAnchor='none'})")
        await pg.evaluate("document.getElementById('gy').scrollIntoView({block:'center'})"); y0 = await pg.evaluate("document.getElementById('gy').getBoundingClientRect().top")
        PHIEN_GIA['album']['tep'] = ['anh1.jpg', 'anh2.jpg', 'anh3.jpg', 'anh4.jpg']; await pg.wait_for_function("document.querySelectorAll('.anh').length===4", timeout=15000)
        y1 = await pg.evaluate("document.getElementById('gy').getBoundingClientRect().top")
        kt(abs(y1 - y0) < 3, 'album: ảnh chen vào phía trên, thẻ khách đang xem đứng yên (lệch %.1fpx)' % (y1 - y0)); await pg.close()
        PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'anh2.jpg']}
        pg = await trang(b, '/a/#abcdefgh2345', kich=(390, 1400), init="CSS.supports=function(){return false}"); await pg.wait_for_timeout(600)
        kt(await pg.evaluate('scrollY') == 0, 'album: vừa mở trang ở màn cao, không tự cuộn khỏi màn mở đầu')
        # giữ 1 lượt hỏi album (dữ liệu cũ: chưa chọn) cho tới khi khách bấm đồng ý xong rồi mới cho về
        toi, di = asyncio.Event(), asyncio.Event(); PHIEN_GIA['album_giu'] = (toi, di); await asyncio.wait_for(toi.wait(), 15)
        await pg.evaluate("document.getElementById('stNhom').click();document.querySelector('#st [data-st=chinh_sau]').click()"); await pg.wait_for_selector('#st .up', timeout=5000)
        await pg.evaluate("window.__u=document.querySelector('#st .up')"); PHIEN_GIA.pop('album_giu')
        async with pg.expect_response(lambda r: '/album/' in r.url): di.set()
        await pg.wait_for_timeout(300)
        kt(await pg.evaluate('__u.isConnected'), 'album: lượt hỏi cũ về muộn không đè lựa chọn story vừa bấm')
        # người khác cùng album vừa gửi gợi ý nền trong lúc khách này đang nhập
        await pg.fill('#gn [data-mo=nen]', 'Rèm nhung xanh'); PHIEN_GIA['album']['gn'] = 1
        for _ in range(2):
            async with pg.expect_response(lambda r: '/album/' in r.url, timeout=15000): pass
        await pg.wait_for_timeout(300)
        kt(await pg.evaluate("(document.querySelector('#gn [data-mo=nen]')||{}).value") == 'Rèm nhung xanh', 'album: người khác gửi gợi ý nền, phần khách đang nhập còn nguyên'); await pg.close()
        pg = await trang(b, '/a/#abcdefgh2345'); await pg.wait_for_timeout(600)
        kt('xong' in await pg.get_attribute('#gn', 'class'), 'album: đã có gợi ý nền, khách chưa nhập gì thì hiện lời cảm ơn'); await pg.close()
        # Safari: thẻ khách thân thiết (khuất nửa trên) đổi chiều cao, thẻ khách đang chạm bên dưới đứng yên
        PHIEN_GIA['tre'] = 4; PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'anh2.jpg']}
        pg = await trang(b, '/a/#abcdefgh2345', init="CSS.supports=function(){return false};document.addEventListener('DOMContentLoaded',function(){document.documentElement.style.overflowAnchor='none';try{localStorage.setItem('mf_kq_sdt','0901234567')}catch(e){}})")
        await pg.evaluate("var r=document.getElementById('kq').getBoundingClientRect();scrollBy(0,r.bottom-40);document.getElementById('st').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        DO_THE = "(function(){var k=document.getElementById('kq').getBoundingClientRect();return [k.height,k.top,document.getElementById('st').getBoundingClientRect().top]})()"
        t0 = await pg.evaluate(DO_THE); await pg.wait_for_function("!document.querySelector('#kq .dangT')", timeout=15000); t1 = await pg.evaluate(DO_THE)
        kt(t0[1] < 0 and abs(t1[0] - t0[0]) > 20 and abs(t1[2] - t0[2]) < 3, 'album: thẻ phía trên đổi chiều cao, thẻ khách đang chạm đứng yên %s %s' % (t0, t1)); await pg.close(); PHIEN_GIA.pop('tre')
        # máy từng tích: tự tích, trong lúc chờ có thẻ báo
        PHIEN_GIA['tre'] = 2
        pg = await trang(b, '/a/#abcdefgh2345', init="try{localStorage.setItem('mf_kq_sdt','0901234567')}catch(e){}" + "addEventListener('DOMContentLoaded',function(){try{localStorage.setItem('mf_kq_sdt','0901234567')}catch(e){}});"); await pg.wait_for_timeout(300)
        kt('Đang tích lượt' in await pg.inner_text('#kq'), 'album: máy từng tích thì hiện ngay thẻ Đang tích lượt'); await pg.close()
        PHIEN_GIA.pop('tre')
        # 30/12: lượt chụp test hiện thẻ để thử, có ghi chú, không tự tích và không gửi số lên máy chủ
        PHIEN_GIA['album'] = {'tep': ['anh1.jpg', 'anh2.jpg'], 'phong': 'The Drama', 'kq': {'loai': 'sb', 'da': '', 'thu': True}}
        for ngon, cau_kq, cau_gy in (('vi', 'không tích lượt', 'không tính vào đánh giá'), ('en', 'no visit is collected', 'nothing is counted')):
            pg = await trang(b, '/a/#abcdefgh2345', lang=ngon, kich=(320, 900), init="addEventListener('DOMContentLoaded',function(){try{localStorage.setItem('mf_kq_sdt','0901234567')}catch(e){}});window.__gui=[];(function(f){window.fetch=function(u,o){if(o&&o.method==='POST')window.__gui.push(String(o.body||''));return f.apply(this,arguments)}})(window.fetch);")
            await pg.wait_for_selector('#kq .thuN', timeout=8000)
            await pg.fill('#kqSdt', '0901234567'); await pg.click('#kq [data-kq=gui]'); await pg.wait_for_timeout(400); gui = await pg.evaluate('window.__gui')   # ghi từ lúc trang mở, gồm cả lượt tự tích
            kt(cau_kq in await pg.inner_text('#kq .thuN') and cau_gy in await pg.inner_text('#gy .thuN') and not any('btKq' in x for x in gui) and await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'album lượt test (%s): thẻ có ghi chú, bấm Tích lượt không gửi gì' % ngon)
            await pg.click('#gy [data-muc="3"]'); await pg.click('#gyGui'); await pg.wait_for_selector('#gy.xong', timeout=5000); gui = await pg.evaluate('window.__gui')
            kt(not any('btGopY' in x for x in gui) and not await pg.evaluate("localStorage.getItem('mf_gy_abcdefgh2345')"), 'album lượt test (%s): gửi góp ý thử không gửi lên máy chủ' % ngon)
            await pg.close()
        # Codex 30/12: lần tải sau mới biết là lượt test → thẻ vẽ lại có ghi chú; lần sau nữa thiếu cờ thì vẫn giữ là test, đúng loại self-booth
        PHIEN_GIA['album'] = {'tep': ['anh1.jpg'], 'phong': 'The Drama', 'kq': {'loai': 'sb', 'da': ''}}
        pg = await trang(b, '/a/#abcdefgh2345'); await pg.wait_for_selector('#kqSdt', timeout=8000); truoc = await pg.locator('.thuN').count()
        PHIEN_GIA['album']['kq'] = {'loai': 'sb', 'da': '', 'thu': True}
        await pg.wait_for_selector('#kq .thuN', timeout=20000); giua = await pg.locator('.thuN').count(); chu1 = await pg.inner_text('#kq'); PHIEN_GIA['album'].pop('kq')
        async with pg.expect_response(lambda r: '/album/' in r.url, timeout=20000): pass
        await pg.wait_for_timeout(400)
        kt(truoc == 0 and giua == 2 and await pg.locator('.thuN').count() == 2 and await pg.inner_text('#kq') == chu1, 'album: biết là lượt test ở lần tải sau thì thẻ đổi theo và giữ nguyên %s %s' % (truoc, giua)); await pg.close()
        # 30/12: vừa đạt mốc 3 thì thanh tiến độ tính từ đầu vòng (3/5 = 60%), không về 0; đủ lượt trong ngày thì nói rõ tối đa mấy lượt
        PHIEN_GIA['album']['kq'] = {'loai': 'pb', 'da': ''}
        for ngon, tra, js, dung in (('vi', {'sdt3': '567', 'ten': 'Như', 'n': 3, 'qua_moi': {'moc': 3, 'het': '2027-02-28'}}, "document.querySelector('#kq .bar i').style.width", '60%'),
                                    ('vi', {'sdt3': '567', 'ten': '', 'n': 3, 'het_ngay': True}, "document.getElementById('kq').innerText.replace(/\\s+/g,' ')", 'tối đa 3 lượt một ngày'),
                                    ('en', {'sdt3': '567', 'ten': '', 'n': 3, 'het_ngay': True}, "document.getElementById('kq').innerText.replace(/\\s+/g,' ')", 'Up to 3 visits a day')):
            pg = await trang(b, '/a/#abcdefgh2345', lang=ngon, kich=(320, 900))
            async def tra_kq(r):   # đợi xong mới sang vòng sau nên `tra` luôn đúng
                await (r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'd': tra})) if 'btKq' in (r.request.post_data or '') else r.fallback())
            await pg.route('**/*', tra_kq); await pg.wait_for_selector('#kqSdt', timeout=8000)
            await pg.fill('#kqSdt', '0901234567'); await pg.click('#kq [data-kq=gui]'); await pg.wait_for_selector('#kqSdt', state='detached', timeout=8000)
            t = await pg.evaluate(js); kt(dung in t and await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'album thân thiết (%s): %s | %s' % (ngon, dung, t)); await pg.close()
        PHIEN_GIA.pop('album'); PHIEN_GIA.pop('tre_ghep')

        print('Trang tải ảnh – iPhone (bảng Lưu ảnh)')
        GIA_SHARE = "window.__share=[];Object.defineProperty(navigator,'canShare',{value:function(d){return !!(d&&d.files&&d.files.length)}});Object.defineProperty(navigator,'share',{value:function(d){if(!navigator.userActivation||!navigator.userActivation.isActive)return Promise.reject(new DOMException('x','NotAllowedError'));window.__share.push(d.files.map(function(f){return f.name+'|'+f.type}));return Promise.resolve()}});"
        pg = await trang(b, '/a/#abcdefgh2345', ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1', init=GIA_SHARE)
        await pg.wait_for_timeout(12500)
        await pg.click('.anh[data-f="anh2.jpg"] img'); await pg.wait_for_timeout(800)
        await pg.click('#luuXem'); await pg.wait_for_timeout(500)
        sh = await pg.evaluate('window.__share')
        kt(len(sh) == 1 and sh[0][0].endswith('anh2.jpg|image/jpeg'), 'tải ảnh iPhone: ảnh tải sẵn → bấm LƯU mở ngay bảng Lưu ảnh (%s)' % sh)
        await pg.click('#dongXem'); await pg.click('[data-tim="anh1.jpg"]'); await pg.wait_for_timeout(300); await pg.click('#luuNhieu'); await pg.wait_for_timeout(800)
        sh = await pg.evaluate('window.__share')
        kt(len(sh) == 2 and len(sh[1]) == 1 and sh[1][0].endswith('anh1.jpg|image/jpeg'), 'tải ảnh iPhone: lưu ảnh đã thả tim qua bảng chia sẻ (%s)' % sh)
        kt(not pg._loi, 'tải ảnh iPhone không lỗi JS %s' % pg._loi); await pg.close()

        print('Trang tải ảnh – iPhone Lưu tất cả + lưu từng video (19/12)')
        PHIEN_GIA['tnho'] = True   # album thật có cả bản nhỏ t-anhN (lưới) + nho.jpg + hieu-ung.mp4; anh3 chỉ mới có bản nhỏ
        pg = await trang(b, '/a/#abcdefgh2345', ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', init=GIA_SHARE)
        await pg.wait_for_timeout(12500)
        kt(await pg.locator('.luuV').count() == 2 and 'LƯU VIDEO' in await pg.inner_text('.luuV >> nth=0'), 'album: mỗi video có nút LƯU VIDEO riêng')
        await pg.click('#luuNhieu'); await pg.wait_for_timeout(1500)
        sh = await pg.evaluate('window.__share')
        if not sh: await pg.click('#luuNhieu'); await pg.wait_for_timeout(800); sh = await pg.evaluate('window.__share')   # tải chưa xong → bấm lại
        ten = [x.split('|')[0].replace('mirafilm-abcdefgh2345-', '') for x in (sh[-1] if sh else [])]
        kt(len(sh) == 1 and ten == ['ghep.jpg', 'anh1.jpg', 'anh2.jpg', 't-anh3.jpg', 'hau-truong.mp4', 'video-anh.mp4', 'hieu-ung.mp4'], 'Lưu tất cả: mỗi ảnh/video đúng 1 lần, không kèm bản nhỏ trùng (%s)' % ten)
        await pg.click('.luuV[data-luu="video-anh.mp4"]'); await pg.wait_for_timeout(1500)
        sh = await pg.evaluate('window.__share')
        if len(sh) < 2: await pg.click('.luuV[data-luu="video-anh.mp4"]'); await pg.wait_for_timeout(800); sh = await pg.evaluate('window.__share')
        kt(len(sh) == 2 and len(sh[1]) == 1 and sh[1][0].startswith('mirafilm-abcdefgh2345-video-anh.mp4'), 'LƯU VIDEO: chỉ lưu đúng video đó (%s)' % sh[1:])
        await pg.click('#lang button[data-l="en"]'); await pg.wait_for_timeout(200)
        kt('SAVE VIDEO' in await pg.inner_text('.luuV >> nth=0'), 'LƯU VIDEO: đổi tiếng Anh theo')
        kt(not pg._loi, 'iPhone lưu tất cả/video không lỗi JS %s' % pg._loi); await chup(pg, 'anh-luu-video'); await pg.close()
        pg = await trang(b, '/a/#abcdefgh2345')
        await pg.wait_for_timeout(12500)
        async with pg.expect_download() as tai: await pg.click('.luuV[data-luu="hau-truong.mp4"]')
        kt('hau-truong.mp4' in (await tai.value).suggested_filename, 'LƯU VIDEO máy tính: tải thẳng đúng video')
        await pg.close(); PHIEN_GIA.pop('tnho', None)

        print('Trang tải ảnh – viền ảnh lẻ (12/12)')
        ST_GIA.clear(); ST_GIA['st'] = {'toi_da': 3}; ST_GIA['vien'] = {'mau': '#0b0b0b', 'le': 0.025}
        pg = await trang(b, '/a/#abcdefgh2345')
        await pg.wait_for_timeout(12500)
        kt(await pg.locator('.anh.vien').count() == 2 and await pg.evaluate("[].every.call(document.querySelectorAll('#anhs .anh img'), function (i) { return i.src.indexOf('blob:') === 0 })"), 'viền ảnh lẻ: lưới ảnh đã vẽ viền')
        await pg.click('.anh[data-f="anh1.jpg"] img'); await pg.wait_for_timeout(1500)
        kt(await pg.evaluate("(function(i){return i.src.indexOf('blob:')===0&&i.classList.contains('full')})(document.querySelector('#xRay .xo:nth-child(1) img'))"), 'viền ảnh lẻ: ảnh xem có viền (bản gốc)')
        async with pg.expect_download() as tai: await pg.click('#luuXem')
        dl = await tai.value; tep = await dl.path(); goc = sorted(f for f in os.listdir(os.path.join(GOC, 'anh')) if f.endswith('.jpg'))[0]
        try:
            from PIL import Image
            w0, w1 = Image.open(os.path.join(GOC, 'anh', goc)).size[0], Image.open(tep).size[0]
        except ImportError:
            w0, w1 = 0, 1
        kt('anh1.jpg' in dl.suggested_filename and w1 > w0, 'viền ảnh lẻ: máy tính lưu ảnh có viền (rộng %s → %s)' % (w0, w1))
        ST_GIA['vien'] = None
        kt(not pg._loi, 'viền ảnh lẻ không lỗi JS %s' % pg._loi); await chup(pg, 'anh-vien'); await pg.close()

        print('Trang tải ảnh – thẻ Ảnh story (10/12)')
        ST_GIA.clear(); ST_GIA['st'] = {'toi_da': 3}
        pg = await trang(b, '/a/#abcdefgh2345', ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        await pg.wait_for_timeout(12500)
        kt(await pg.is_visible('#st') and await pg.locator('#st [data-st]').count() == 3 and 'Nếu bạn đồng ý, Mirafilm xin đăng ảnh, video này lên mạng xã hội và dùng để quảng bá tiệm nhé.' in ' '.join((await pg.inner_text('#st')).split()), 'album: thẻ story 3 lựa chọn, đúng câu')
        # 28/12 (Hào): tiêu đề vừa một dòng, chữ mô tả chạy hết bề ngang thẻ (không ngắt sớm)
        DONG = "(function(q){var h=document.querySelector(q),c=getComputedStyle(h);return Math.round(h.getBoundingClientRect().height/parseFloat(c.lineHeight))})"   # số dòng
        DU = "(function(q){var h=document.querySelector(q),r=document.createRange();r.selectNodeContents(h);return h.clientWidth-r.getBoundingClientRect().width})"   # chỗ thừa: phông mỗi máy rộng hẹp khác nhau chút
        cu = pg.viewport_size
        for w in (360, 375, 390, 430):
            await pg.set_viewport_size({'width': w, 'height': 844}); await pg.wait_for_timeout(150)
            dau = await pg.evaluate("(function(){var n=document.querySelector('#st p').firstChild,r=document.createRange(),y,i=0;for(;i<n.length;i++){r.setStart(n,i);r.setEnd(n,i+1);var b=r.getBoundingClientRect();if(!b.width)continue;if(y==null)y=b.top;else if(b.top>y+8)break}return n.data.slice(0,i).trim().replace(/\\u00a0/g,' ')})()")
            du = await pg.evaluate(DU + "('#st h2')")
            kt(await pg.evaluate(DONG + "('#st h2')") == 1 and du >= 6 and (w < 375 or dau == 'Nếu bạn đồng ý, Mirafilm xin đăng ảnh,'), 'album: thẻ story %dpx tiêu đề một dòng, mô tả chạy hết dòng (thừa %.0fpx, %s)' % (w, du, dau))
        await pg.set_viewport_size(cu)
        kt('Rút lại' not in await pg.inner_text('#st') and 'tối đa' not in await pg.inner_text('#st'), 'album: không có dòng rút lại / giữ tối đa (Hào bỏ 10/12)')
        if LUU_ANH: await (await pg.query_selector('#st')).screenshot(path='/tmp/kiem-thu/story-album-hoi.png')
        await pg.click('#st [data-st="dong_y"]'); await pg.wait_for_timeout(300)
        kt('Tick ô' in await pg.inner_text('#bao') and not ST_GIA.get('gui'), 'album: chưa tick "mọi người trong ảnh" → nhắc, chưa gửi')
        kt(await pg.locator('#stTag').count() == 0, 'album: không còn ô tag (16/12 Hào bỏ)')
        await pg.click('#stNhom'); await pg.click('#st [data-st="dong_y"]'); await pg.wait_for_timeout(600)
        kt(ST_GIA.get('gui', {}).get('chon') == 'dong_y' and ST_GIA['gui'].get('ca_nhom') is True and 'tag' not in ST_GIA['gui'] and 'Đã đồng ý' in await pg.inner_text('#st') and ' tag ' not in await pg.inner_text('#st'), 'album: Đồng ý → gửi máy chủ (không kèm tag), hiện cảm ơn')
        await pg.click('#st [data-st="doi"]'); await pg.wait_for_timeout(200); await pg.click('#stNhom'); await pg.click('#st [data-st="chinh_sau"]'); await pg.wait_for_timeout(600)
        kt(ST_GIA['gui'].get('chon') == 'chinh_sau' and await pg.locator('#st .up').count() == 1, 'album: Đổi lựa chọn → Đồng ý nhưng chỉnh ảnh rồi gửi sau → hiện ô gửi ảnh')
        await pg.set_input_files('#stTep', [{'name': 'chinh1.JPG', 'mimeType': 'image/jpeg', 'buffer': b'x' * 50}, {'name': 'clip.mov', 'mimeType': 'video/quicktime', 'buffer': b'y' * 50}]); await pg.wait_for_timeout(1200)
        kt(ST_GIA.get('len') == ['jpg', 'mov'] and 'Đã gửi 2/3 tệp' in await pg.inner_text('#st'), 'album: khách gửi 2 tệp đã chỉnh (%s)' % ST_GIA.get('len'))
        if LUU_ANH: await (await pg.query_selector('#st')).screenshot(path='/tmp/kiem-thu/story-album-gui.png')
        await pg.click('#st [data-st="doi"]'); await pg.click('#st [data-st="khong"]'); await pg.wait_for_timeout(500)
        kt(ST_GIA['gui'].get('chon') == 'khong' and 'không đồng ý' in await pg.inner_text('#st'), 'album: đổi sang Không đồng ý (không cần tick)')
        kt(not pg._loi, 'album story không lỗi JS %s' % pg._loi); await pg.close()

        print('Trang tải ảnh – tấm hỏi đăng ảnh trượt lên ở ảnh cuối (25/12)')
        IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
        TAM_MO = "document.getElementById('stTam').classList.contains('on')"
        CUON = "document.querySelector('#anhs').lastElementChild.scrollIntoView({block:'end'})"
        ST_GIA.clear(); ST_GIA['st'] = {'toi_da': 3}
        pg = await trang(b, '/a/#abcdefgh2345', ua=IP); await pg.wait_for_timeout(12500)
        kt(not await pg.evaluate(TAM_MO), 'tấm hỏi: chưa cuộn tới ảnh cuối thì chưa hiện')
        await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        kt(await pg.evaluate(TAM_MO) and await pg.locator('#stTam [data-st="khong"]').count() == 0 and await pg.evaluate("document.documentElement.style.overflow") == '', 'tấm hỏi: tới ảnh cuối thì trượt lên, trang vẫn cuộn được')
        if LUU_ANH: await pg.screenshot(path='/tmp/kiem-thu/story-tam-hoi.png')
        await pg.click('#stTam [data-st="dong_y"]'); await pg.wait_for_timeout(200)
        kt('Tick ô' in await pg.inner_text('#bao') and not ST_GIA.get('gui') and await pg.evaluate("document.getElementById('bao').getBoundingClientRect().bottom <= document.getElementById('stTam').getBoundingClientRect().top"), 'tấm hỏi: chưa tick thì nhắc (câu nhắc nằm trên tấm), chưa gửi')
        await pg.click('#stNhom2'); await pg.click('#stTam .tat'); await pg.wait_for_timeout(400)
        kt(not await pg.is_checked('#stNhom'), 'tấm hỏi: đóng thì bỏ luôn dấu tick ở thẻ dưới')
        kt(not await pg.evaluate(TAM_MO) and not ST_GIA.get('gui') and await pg.locator('#st [data-st]').count() == 3, 'tấm hỏi: đóng = chưa trả lời, không gửi gì, thẻ dưới album còn nguyên')
        await pg.reload(); await pg.wait_for_timeout(12500); await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        kt(not await pg.evaluate(TAM_MO), 'tấm hỏi: mở lại album không hỏi lần 2')
        await pg.evaluate("localStorage.clear(); scrollTo(0, 0)"); await pg.wait_for_timeout(300); await pg.reload(); await pg.wait_for_timeout(12500)
        await pg.evaluate("document.getElementById('vids').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelector('.anh[data-f=\"anh2.jpg\"] img').click()"); await pg.wait_for_timeout(900)
        kt(not await pg.evaluate(TAM_MO), 'tấm hỏi: không chen vào lúc đang xem ảnh lớn')
        await pg.click('#dongXem'); await pg.wait_for_timeout(1500)
        kt(await pg.evaluate(TAM_MO), 'tấm hỏi: xem tới ảnh cuối trong trình xem, đóng ra thì hỏi')
        await pg.set_viewport_size({'width': 740, 'height': 390}); await pg.wait_for_timeout(300); await pg.click('#stTam [data-st="dong_y"]'); await pg.wait_for_timeout(200)
        kt(await pg.evaluate("(function(r){return r.top>=0&&r.bottom<=innerHeight})(document.getElementById('bao').getBoundingClientRect())"), 'tấm hỏi: xoay ngang máy vẫn thấy câu nhắc (%s)' % await pg.evaluate("JSON.stringify([document.getElementById('bao').getBoundingClientRect(),innerHeight,document.getElementById('stTam').offsetHeight])")); await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#lang [data-l=en]').click()"); await pg.wait_for_timeout(200)
        kt('show them off' in await pg.inner_text('#stTam') and 'promote our studio' in ' '.join((await pg.inner_text('#stTam')).split()), 'tấm hỏi: đổi tiếng Anh theo')
        await pg.click('#stNhom2'); PHIEN_GIA['tre'] = 1; await pg.click('#stTam [data-st="dong_y"]')
        await pg.evaluate("document.querySelector('#lang [data-l=en]').click()"); await pg.wait_for_timeout(200)
        kt(await pg.is_disabled('#stTam [data-st="dong_y"]') and await pg.is_enabled('#stTam .tat'), 'tấm hỏi: đang gửi thì nút đồng ý vẫn khoá dù trang vẽ lại, nút đóng vẫn bấm được')
        await pg.wait_for_timeout(1300); PHIEN_GIA.pop('tre')
        kt(ST_GIA.get('gui', {}).get('chon') == 'dong_y' and ST_GIA['gui'].get('ca_nhom') is True and ST_GIA['gui'].get('cau') == 2 and 'said yes' in await pg.inner_text('#stTam') and 'said yes' in await pg.inner_text('#st'), 'tấm hỏi: Đồng ý thì gửi máy chủ, cả tấm và thẻ đều cảm ơn')
        await pg.wait_for_timeout(2900); kt(not await pg.evaluate(TAM_MO), 'tấm hỏi: cảm ơn xong tự cất')
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(12500); await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        kt(not await pg.evaluate(TAM_MO), 'tấm hỏi: khách đã trả lời rồi thì không hỏi nữa')
        kt(not pg._loi, 'tấm hỏi không lỗi JS %s' % pg._loi); await pg.close()
        ST_GIA.clear(); ST_GIA['st'] = {'toi_da': 3}
        pg = await trang(b, '/a/#abcdefgh2345', ua=IP); await pg.wait_for_timeout(12500); await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        co = await pg.evaluate(TAM_MO); await pg.evaluate("document.getElementById('st').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(600)
        kt('Ảnh đẹp quá, cho tiệm khoe với nhé?' in ' '.join((await pg.inner_text('#stT')).split()) and co and not await pg.evaluate(TAM_MO), 'tấm hỏi: cuộn tới thẻ bên dưới thì tự cất, không hỏi 2 chỗ'); await pg.close()
        pg = await trang(b, '/a/#abcdefgh2345', ua=IP); await pg.wait_for_timeout(12500); await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        co = await pg.evaluate(TAM_MO); await pg.click('#stNhom2'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        kt(co and not await pg.evaluate(TAM_MO) and not await pg.is_checked('#stNhom'), 'tấm hỏi: Esc đóng cũng bỏ dấu tick'); await pg.close()
        pg = await trang(b, '/a/#abcdefgh2345', ua=IP); await pg.wait_for_timeout(12500); await pg.evaluate(CUON); await pg.wait_for_timeout(1300)
        co = await pg.evaluate(TAM_MO); ST_GIA['st'] = {'toi_da': 3, 'chon': 'khong'}; await pg.wait_for_timeout(5500)
        kt(co and not await pg.evaluate(TAM_MO) and 'không đồng ý' in await pg.inner_text('#st'), 'tấm hỏi: người khác cùng album vừa trả lời thì tự cất'); await pg.close()

        await ban_do.thu(b, globals())

        await b.close()
    srv.shutdown()
    print('\nKẾT QUẢ:', 'ĐẠT' if not LOI else 'LỖI %d mục:\n- %s' % (len(LOI), '\n- '.join(LOI)))
    sys.exit(1 if LOI else 0)


asyncio.run(main())
