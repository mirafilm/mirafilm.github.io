#!/usr/bin/env python3
"""Kiểm nội dung cau-hinh/mirafilm.json trước khi đưa web lên (11/12/2026).

Máy chủ đặt lịch, app NV, app booth, web… đều đọc file này. JSON đúng cú pháp chưa đủ: giá gõ thành chữ,
giờ sai dạng, chèn phòng vào giữa (đơn cũ lưu SỐ THỨ TỰ phòng → lệch phòng) đều làm hỏng hệ thống.
Sai → in lỗi tiếng Việt, thoát mã 1 → GitHub Action "Tự động" dừng, web giữ bản cũ.

Chạy tay:  python3 tools/kiem-cau-hinh.py                      (so thứ tự phòng với bản đang chạy trên mirafilm.vn)
           python3 tools/kiem-cau-hinh.py <file.json> [--goc <file-cu.json>]
Chỉ dùng thư viện chuẩn Python.
"""
import json, os, re, sys, urllib.request
from datetime import datetime

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOI, CANH = [], []
GH = bool(os.environ.get('GITHUB_ACTIONS'))


def loi(o, s):
    LOI.append(f'{o}: {s}')


def canh(o, s):
    CANH.append(f'{o}: {s}')


def so_nguyen(v, toi_thieu=0):
    return isinstance(v, int) and not isinstance(v, bool) and v >= toi_thieu


def can_so(d, khoa, o, toi_thieu=1):
    if not isinstance(d, dict) or khoa not in d:
        loi(o, f'thiếu "{khoa}"')
    elif not so_nguyen(d[khoa], toi_thieu):
        loi(f'{o}.{khoa}', f'phải là số nguyên ≥ {toi_thieu} (đang là {json.dumps(d[khoa], ensure_ascii=False)})')


def can_kieu(d, khoa, kieu, o):
    if not isinstance(d, dict) or khoa not in d:
        loi(o, f'thiếu "{khoa}"'); return None
    if not isinstance(d[khoa], kieu):
        loi(f'{o}.{khoa}', f'sai kiểu (cần {kieu.__name__ if isinstance(kieu, type) else "/".join(k.__name__ for k in kieu)})'); return None
    return d[khoa]


def kiem_ngay_gio(v, o):
    """Chuỗi trông như ngày giờ phải đúng 1 trong các dạng hệ thống đang dùng."""
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?', v):
        loi(o, f'"{v}" thiếu múi giờ – viết "{v}+07:00" (máy chủ chạy giờ UTC)'); return
    mau = [(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?[+-]\d{2}:\d{2}', None), (r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}', '%Y-%m-%d %H:%M'),
           (r'\d{4}-\d{2}-\d{2}', '%Y-%m-%d'), (r'\d{2}/\d{2}/\d{4}', '%d/%m/%Y')]
    for m, f in mau:
        if re.fullmatch(m, v):
            try:
                datetime.fromisoformat(v) if f is None else datetime.strptime(v, f)
            except ValueError:
                loi(o, f'"{v}" không phải ngày giờ có thật')
            return


def duyet(v, o):
    """Kiểm chung mọi giá trị: ngày giờ, link, màu."""
    if isinstance(v, dict):
        for k, x in v.items():
            if not k.startswith('_'):
                duyet(x, f'{o}.{k}' if o else k)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            duyet(x, f'{o}[{i}]')
    elif isinstance(v, str):
        if re.match(r'\d{2,4}[-/]\d{2}[-/]\d{2,4}', v):
            kiem_ngay_gio(v, o)
        if v.startswith('http://'):
            loi(o, 'link phải là https://')
        if re.fullmatch(r'#[0-9A-Fa-f]*', v) and len(v) not in (4, 7):
            loi(o, f'mã màu "{v}" sai (dạng #RRGGBB)')


def kiem_phut(v, o):
    if not (so_nguyen(v) and v <= 1440):
        loi(o, f'phải là số phút trong ngày 0–1440 (vd 600 = 10:00), đang là {json.dumps(v, ensure_ascii=False)}')


def kiem_thu(v, o):
    if not (isinstance(v, list) and v and all(so_nguyen(t) and t <= 6 for t in v)):
        loi(o, 'phải là danh sách thứ 0–6 (0 = Chủ nhật)'); return []
    return v


def kiem(d, goc=None):
    if not isinstance(d, dict):
        loi('mirafilm.json', 'phải là một đối tượng {…}'); return
    duyet(d, '')
    loai = set(can_kieu(d, 'loai_phong', dict, 'gốc') or {})

    # --- Chi nhánh + phòng ---
    cns = can_kieu(d, 'chi_nhanh', list, 'gốc') or []
    ma_cn, id_cn = [], []
    for i, cn in enumerate(cns):
        o = f'chi_nhanh[{i}]'
        if not isinstance(cn, dict):
            loi(o, 'phải là đối tượng'); continue
        ma = can_kieu(cn, 'ma_noi_bo', str, o); can_kieu(cn, 'id', str, o)
        o = f'chi_nhanh {ma or i}'
        if ma in ma_cn: loi(o, f'trùng mã chi nhánh "{ma}"')
        if cn.get('id') in id_cn: loi(o, f'trùng id "{cn.get("id")}"')
        ma_cn.append(ma); id_cn.append(cn.get('id'))
        if 'dat_online' in cn and not isinstance(cn['dat_online'], bool): loi(f'{o}.dat_online', 'phải là true/false')
        ten_p = []
        for j, p in enumerate(can_kieu(cn, 'phong', list, o) or []):
            op = f'{o} phòng {j + 1}'
            if not isinstance(p, dict) or not str(p.get('ten', '')).strip():
                loi(op, 'thiếu tên phòng'); continue
            if p['ten'] in ten_p: loi(op, f'trùng tên phòng "{p["ten"]}"')
            ten_p.append(p['ten'])
            if p.get('loai') not in loai: loi(op, f'loại "{p.get("loai")}" không có trong loai_phong ({", ".join(sorted(loai))})')

    # Thứ tự phòng: đơn đặt lịch lưu SỐ THỨ TỰ phòng → chỉ được thêm vào cuối
    if isinstance(goc, dict):
        moi = {c.get('ma_noi_bo'): [p.get('ten') for p in c.get('phong', []) if isinstance(p, dict)] for c in cns if isinstance(c, dict)}
        for c in goc.get('chi_nhanh', []):
            ma, cu = c.get('ma_noi_bo'), [p.get('ten') for p in c.get('phong', [])]
            if ma not in moi:
                loi(f'chi_nhanh {ma}', 'đã bị xoá – đơn và ca cũ còn dùng mã này, không được xoá'); continue
            m = moi[ma]
            if len(m) < len(cu):
                loi(f'chi_nhanh {ma}', f'bớt phòng ({len(cu)} → {len(m)}) – đơn cũ lưu số thứ tự phòng, không được xoá/bớt phòng')
            for j, t in enumerate(cu):
                if j < len(m) and m[j] != t:
                    if t in m:
                        loi(f'chi_nhanh {ma} phòng {j + 1}', f'"{t}" bị dời sang vị trí {m.index(t) + 1} – không được chèn/đổi thứ tự, phòng mới thêm vào CUỐI')
                    else:
                        canh(f'chi_nhanh {ma} phòng {j + 1}', f'đổi tên "{t}" → "{m[j]}" (được phép, chỉ cần đúng là cùng phòng)')

    # --- Giá ---
    gia = can_kieu(d, 'gia', dict, 'gốc') or {}
    for l in sorted(loai - {'sb'}):
        for k in ('nho', 'lon'):
            can_so(gia.get(l), k, f'gia.{l}', 1000) if l in gia else loi('gia', f'thiếu giá loại "{l}"')
    for k, v in (gia.get('in_them_pb') or {}).items():
        if not so_nguyen(v, 1000): loi(f'gia.in_them_pb.{k}', 'phải là số tiền (số nguyên ≥ 1000)')
    goi = gia.get('sb_goi')
    if 'sb' in loai:
        if not isinstance(goi, list) or not goi:
            loi('gia.sb_goi', 'thiếu gói self-booth')
        else:
            for i, g in enumerate(goi):
                for k, mn in (('phut', 1), ('gia', 1000), ('combo', 1)): can_so(g, k, f'gia.sb_goi[{i}]', mn)
            ph = [g.get('phut') for g in goi if isinstance(g, dict)]
            if ph != sorted(ph) or len(set(ph)) != len(ph): loi('gia.sb_goi', 'các gói phải xếp theo số phút tăng dần, không trùng')
        can_so(gia, 'in_them_sb_moi_combo', 'gia', 1000)

    # --- Giờ mở cửa: mỗi thứ trong tuần đúng 1 dòng ---
    thu_da = []
    for i, g in enumerate(can_kieu(d, 'gio_mo_cua', list, 'gốc') or []):
        o = f'gio_mo_cua[{i}]'
        thu_da += kiem_thu(g.get('thu'), f'{o}.thu') if isinstance(g, dict) else []
        if isinstance(g, dict):
            kiem_phut(g.get('mo'), f'{o}.mo'); kiem_phut(g.get('dong'), f'{o}.dong')
            if so_nguyen(g.get('mo')) and so_nguyen(g.get('dong')) and g['mo'] >= g['dong']: loi(o, 'giờ mở phải trước giờ đóng')
    if sorted(thu_da) != list(range(7)): loi('gio_mo_cua', f'mỗi thứ 0–6 phải có đúng 1 dòng (đang có: {sorted(thu_da)})')

    # --- Đặt lịch ---
    dl = can_kieu(d, 'dat_lich', dict, 'gốc') or {}
    for k in ('coc', 'o_phut'):
        for l in loai:
            can_so(dl.get(k), l, f'dat_lich.{k}', 0 if k == 'coc' else 1) if isinstance(dl.get(k), dict) else None
    for k in ('dat_truoc_toi_thieu_phut', 'giu_cho_phut', 'doi_lich_toi_da', 'doi_lich_truoc_phut', 'doi_lich_toi_da_ngay'):
        if k in dl: can_so(dl, k, 'dat_lich', 0)
    if 'ngoai_gio_tu_phut' in dl: kiem_phut(dl['ngoai_gio_tu_phut'], 'dat_lich.ngoai_gio_tu_phut')
    for i, b in enumerate(dl.get('bat_dau_muon_nhat') or []):
        kiem_thu(b.get('thu'), f'dat_lich.bat_dau_muon_nhat[{i}].thu'); kiem_phut(b.get('phut'), f'dat_lich.bat_dau_muon_nhat[{i}].phut')

    # --- Các số khác phải là số ---
    for k, v in (d.get('luu_anh') or {}).items():
        if not k.startswith('_') and not so_nguyen(v, 1): loi(f'luu_anh.{k}', 'phải là số nguyên ≥ 1')
    gn = (d.get('app_nv') or {}).get('gio_nam')   # 29/12 giờ cả năm trong app NV
    if gn is not None:
        hg = gn.get('hang') or []
        if not hg or not all(isinstance(h, dict) and so_nguyen(h.get('tu')) and isinstance(h.get('ten'), str) and h['ten'].strip() for h in hg): loi('app_nv.gio_nam.hang', 'mỗi hạng cần "tu" (số giờ) và "ten"')
        elif hg[0]['tu'] != 0 or any(a['tu'] >= b['tu'] for a, b in zip(hg, hg[1:])): loi('app_nv.gio_nam.hang', 'hạng đầu phải từ 0 giờ, các hạng sau tăng dần')
        for k in ('tong_ket_tu', 'tong_ket_den'):
            if gn.get(k) and not re.fullmatch(r'(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])', str(gn[k])): loi(f'app_nv.gio_nam.{k}', 'viết dạng tháng-ngày, ví dụ "01-31"')
    cc = d.get('chot_ca') or {}
    if 'ket_giu_lai' in cc: can_so(cc, 'ket_giu_lai', 'chot_ca', 0)

    # --- Mã chi nhánh nhắc ở nơi khác phải tồn tại ---
    def ds_cn(v, o):
        for x in (v if isinstance(v, list) else v.keys() if isinstance(v, dict) else []):
            if x not in ma_cn: loi(o, f'mã chi nhánh "{x}" không có trong chi_nhanh ({", ".join(m for m in ma_cn if m)})')
    ds_cn(cc.get('ck_tu_dong_cn'), 'chot_ca.ck_tu_dong_cn'); ds_cn(cc.get('doi_soat_cn'), 'chot_ca.doi_soat_cn')
    p3 = d.get('pos365') or {}
    for k in ('gian_hang', 'tu_tao_cn', 'tai_khoan_ck'): ds_cn(p3.get(k), f'pos365.{k}')

    for k in ('may_chu_booth', 'may_chu_dat_lich', 'may_chu_dang_ky_ca', 'may_chu_bot'):
        if k in d and not (isinstance(d[k], str) and d[k].startswith('https://')): loi(k, 'phải là link https://')


def doc_goc(duong):
    if duong:
        return json.load(open(duong, encoding='utf-8'))
    try:   # bản đang chạy trên web = bản mà đơn đặt lịch đang dùng
        with urllib.request.urlopen('https://mirafilm.vn/cau-hinh/mirafilm.json', timeout=15) as r:
            return json.loads(r.read().decode('utf-8'))
    except Exception as e:
        try:   # không tải được web → so với bản trong commit trước
            import subprocess
            r = subprocess.run(['git', '-C', GOC, 'show', 'HEAD~1:cau-hinh/mirafilm.json'], capture_output=True, text=True, encoding='utf-8')
            if r.returncode == 0:
                return json.loads(r.stdout)
        except Exception:
            pass
        canh('thứ tự phòng', f'không tải được bản đang chạy ({e}) – bỏ qua bước so thứ tự'); return None


def main():
    a = sys.argv[1:]
    goc_duong = a[a.index('--goc') + 1] if '--goc' in a else None
    tep = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] != '--goc')]
    tep = tep[0] if tep else os.path.join(GOC, 'cau-hinh', 'mirafilm.json')
    # mọi file cấu hình khác: ít nhất phải đúng cú pháp JSON
    for f in sorted(os.listdir(os.path.join(GOC, 'cau-hinh'))):
        if f.endswith('.json'):
            try: json.load(open(os.path.join(GOC, 'cau-hinh', f), encoding='utf-8'))
            except Exception as e: loi(f'cau-hinh/{f}', f'không phải JSON hợp lệ: {e}')
    try:
        d = json.load(open(tep, encoding='utf-8'))
    except Exception as e:
        loi(tep, f'không phải JSON hợp lệ: {e}'); d = None
    if d is not None:
        kiem(d, doc_goc(goc_duong))
    for c in CANH: print(('::warning::' if GH else '⚠️  ') + c)
    for l in LOI: print(('::error::' if GH else '❌ ') + l)
    if LOI:
        print(f'\nmirafilm.json: {len(LOI)} lỗi – sửa rồi đẩy lại (web giữ bản cũ đang chạy).'); sys.exit(1)
    print('mirafilm.json: ĐẠT')


if __name__ == '__main__':
    main()
