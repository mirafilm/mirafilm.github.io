/* global gom, soDo, ghepTq, gioSo, luiNgay, kyCua, kyThieu, MFBD_TQ, MFBD_IC, MFBD_NH, pxO, pxTai */
/* 24/12 (Hào): BẢN ĐỒ MIRAFILM trong /booth, chỉ admin xem. Bấm một mục: bản đồ thu sang trái, màn thật của mục đó mở bên phải.
   Kho web công khai nên ở đây CHỈ có mã vẽ. Tên mục, mô tả, cách xử lý sự cố, việc đang làm: máy chủ trả sau đăng nhập (btQL bdXem, bdViec, bdSo, bdNay, bdGhim, bdTick, bdGiao; may-chu src/ban-do.js).
   Màn "Của anh" = /booth thật trong khung (booth.js thấy KHUNG_BD thì ẩn menu, báo tab đang mở qua window.__bd). Màn quản lý, nhân viên = app NV chạy dữ liệu mẫu trong khung cách ly, không gọi được máy chủ. */
(function () {
const $ = i => document.getElementById(i);
// tạo phần tử: chữ luôn đi qua textContent, không ghép HTML
const e = (the, p = {}, ...con) => { const x = document.createElement(the); for (const k in p) { if (k === 'on') x.addEventListener('click', p[k]); else if (k === 'cls') x.className = p[k]; else x.setAttribute(k, p[k]); } con.flat().forEach(c => { if (c != null && c !== false) x.append(c); }); return x; };
const luu = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (x) { /* trình duyệt chặn lưu */ } };

/* ---------- máy chủ: chung phiên đăng nhập với /booth (cookie httpOnly) ---------- */
let MC = null;
const mayChu = () => MC || (MC = fetch('/cau-hinh/mirafilm.json').then(r => r.json()).then(c => { if (!c.may_chu_booth) throw new Error('Thiếu địa chỉ máy chủ'); return c.may_chu_booth + '?api=1'; }).catch(x => { MC = null; throw x; }));
async function goi(lenh, a) {
  const r = await fetch(await mayChu(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'btQL', args: ['', lenh, a || {}], kieu: 'cookie' }), credentials: 'include' }), j = await r.json();
  if (!j.ok) throw new Error(j.err || 'Lỗi'); return j.d;
}
const HET = /Phiên đăng nhập đã hết/, CAM = /không có quyền/;
function cho(cau, nut) { let c = $('cho'); if (!c) { c = e('div', { id: 'cho', cls: 'cho', role: 'status' }); $('app').append(c); } c.replaceChildren(e('p', {}, cau), ...(nut ? [nut] : [])); }
function hetPhien() { luu('mfbooth_vao'); luu('mfbd_xem'); cho('Phiên đăng nhập đã hết.', e('a', { cls: 'chinh', href: '/booth/' }, 'Đăng nhập lại')); }
async function batDau() {
  cho('Đang mở…');
  try { const d = await goi('bdXem'); luu('mfbooth_bd', '1'); $('cho').remove(); dung(d); }
  catch (x) {
    if (HET.test(x.message)) return hetPhien();
    if (CAM.test(x.message)) { luu('mfbooth_bd'); return cho('Bản đồ này chỉ dành cho tài khoản quản trị.', e('a', { cls: 'chinh', href: '/booth/' }, 'Về /booth')); }
    cho('Chưa mở được: ' + x.message, e('span', { cls: 'hangNut' }, e('button', { cls: 'chinh', on: batDau }, 'Thử lại'), e('a', { cls: 'nutp', href: '/booth/#tq' }, 'Mở /booth')));
  }
}

function dung(goc) {
const { TANG, NUT, DUONG, TRIEU, GOI, BANG } = goc.dl, B = 'https://mirafilm.vn/booth/#', V = 'https://mirafilm.vn/van-phong/#';
const MANG = {}, TEN_TANG = {};
TANG.forEach(t => { (t.mang || []).forEach(m => m.nut.forEach(n => { MANG[n] = m; TEN_TANG[n] = t; })); (t.nut || []).forEach(n => { TEN_TANG[n] = t; }); });
const DUNG_BOI = {}; Object.keys(NUT).forEach(k => ['can', 'dung'].forEach(l => (NUT[k][l] || []).forEach(d => (DUNG_BOI[d] = DUNG_BOI[d] || []).push([k, l]))));
const MUC = { do: 0, cam: 1, vang: 2 };
const S = { nay: true, ds: false, han: null, che: 'toan', nut: null, viec: null, cv: null, lan: false, gv: false, congviec: [], cvNoi: 'cho', duong: 0, trieu: null, xem: 'nhanh', so: {}, luc: 0, noi: 'cho', ghim: [] };
const O = {};   // id → nút trên bản đồ
// 30/12 (Hào: điện thoại rất khó xem bản đồ): màn hẹp chỉ còn trang Việc, tức ô giao việc và danh sách. Không vẽ bản đồ, không mở màn làm việc trong khung.
const HEP = matchMedia('(max-width:1000px)');

/* ---------- vẽ khung bản đồ, 1 lần ---------- */
function nutBD(id) { const n = NUT[id]; const b = e('button', { cls: 'nut', on: () => chon(id) }, n.ten, n.phu ? e('small', {}, n.phu) : null, !MANG[id] && !n.phong ? e('small', { cls: 'mota' }, n.ngan || n.d.split('. ')[0].replace(/\.$/, '')) : null); if (n.phong) b.append(e('div', { cls: 'pts' }, n.phong.map(p => e('i', { 'data-p': p }, p.replace('The Pop Art - Grunge', 'The Pop Art').replace('PC admin (quầy)', 'PC quầy'))))); O[id] = b; return b; }
TANG.forEach(t => $('bd').append(e('section', { cls: 'tang', id: 't-' + t.id }, e('h2', {}, t.ten),
  t.mang ? e('div', { cls: 'mangs' }, t.mang.map(m => e('div', { cls: 'mang' }, e('button', { on: () => chonMang(m) }, m.ten), e('div', { cls: 'cot' }, m.nut.map(nutBD))))) : e('div', { cls: 'hang' }, t.nut.map(nutBD)))));
Object.keys(NUT).forEach(k => $('dsten').append(e('option', { value: NUT[k].ten })));

/* ---------- ảnh hưởng khi hỏng ---------- */
function anhHuong(goc) {   // dừng: lan theo "can"; chậm: các phần "dung" thứ đã dừng
  const dung = new Set([goc]), cham = new Set(), cho = [goc];
  while (cho.length) for (const [k, l] of DUNG_BOI[cho.pop()] || []) { if (l === 'can' && !dung.has(k)) { dung.add(k); cho.push(k); } else if (l === 'dung') cham.add(k); }
  dung.forEach(k => cham.delete(k)); dung.delete(goc); return { dung: [...dung], cham: [...cham] };
}

/* ---------- công việc đang xử lý: kho `congviec` của trang, các luồng Claude ghi vào ---------- */
// {ten, tt: cho|yc|lam|len|theo, nut: [đang sửa], ah: [{n, vi}], can: việc anh cần làm, ke: bước tiếp, ma: 1 nếu là sửa mã, link: [{t,u}], luc, han, mo: lời anh giao, giao: 1 nếu anh giao ở đây, vp: 1 nếu là việc của Văn phòng}
// 30/12 (Hào: gom Văn phòng vào Bản đồ): chỉ còn danh sách này. Chứng từ, câu hỏi nhân viên, chỉ đạo chờ duyệt cũng vào mục Chờ anh; việc Văn phòng do máy chủ trả chung.
const TT = { cho: 'Chờ anh', yc: 'Mới giao', lam: 'Đang làm', len: 'Sắp lên', theo: 'Theo dõi' }, THU = Object.keys(TT);
const choAnh = x => (x.nhom === 'Văn phòng' && /chứng từ/.test(x.tieu || '')) || x.nhom === 'Hỏi đáp NV';   // báo của máy chủ mà chỉ anh xử lý được
const conLai = h => { const d = new Date(); return Math.round((Date.parse(h) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
const chuHan = x => { if (!x.han || !(conLai(x.han) < 1e5)) return ''; const c = conLai(x.han); return c < 0 ? 'Trễ ' + -c + ' ngày' : c ? 'Hạn ' + x.han.slice(8) + '/' + x.han.slice(5, 7) : 'Hạn hôm nay'; };
const oHan = x => { const t = chuHan(x); return t ? e('b', { cls: 'han' + (conLai(x.han) < 0 ? ' do' : conLai(x.han) <= 3 ? ' cam' : '') }, t) : null; };
// Claude đọc việc mới giao hai lần mỗi ngày, dùng gói Claude sẵn có nên không tốn tiền API
const luotToi = () => { const g = new Date(Date.now() + 7 * 36e5), p = g.getUTCHours() * 60 + g.getUTCMinutes(); return p < 527 ? '8:47 sáng nay' : p < 1007 ? '16:47 chiều nay' : '8:47 sáng mai'; };
const choNhan = x => x.tt === 'yc' ? 'Claude nhận khoảng ' + luotToi() + '.' : '';
function congViec() {
  const co = l => (Array.isArray(l) ? l : []).filter(k => NUT[k]);
  const v = S.congviec.map(x => ({ ...x, tt: TT[x.tt] ? x.tt : 'lam', nut: co(x.nut), ah: (Array.isArray(x.ah) ? x.ah : []).filter(a => a && NUT[a.n]) })).filter(x => x.nut.length && x.ten);
  const l = ((S.so.so_loi || {}).ds || []), nhom = (dx, tt, ten, ke) => { const d = l.filter(x => x.tt === 'dang' && x.dx_tt === dx); if (d.length) v.push({ id: 'sl-' + dx, ten: d.length + ' ' + ten, tt, nut: [...new Set(d.map(nutLoi))], ah: [], ke, ma: 1, link: [{ t: 'Mở Sổ lỗi', u: B + 'loi' }], luc: S.luc }); };
  nhom('duyet', 'lam', 'lỗi anh đã duyệt sửa', 'Trợ lý viết bản nháp vào lượt 8:37 sáng.'); nhom('nhap', 'len', 'lỗi đã có bản nháp', 'Xem bản nháp trong Sổ lỗi, rồi nhắn OK triển khai.');
  ((S.so.viec_gap || {}).ds || []).filter(choAnh).forEach(x => v.push({ id: 'ca-' + x.tieu, ten: x.tieu, tt: 'cho', nut: [x.mo_tab === 'hdn' ? 'hdn' : 'le'].filter(k => NUT[k]).concat('bo').slice(0, 1), ah: [], can: x.viec_can_lam || x.noi_dung, ke: '', link: [], thang: x.mo_tab === 'hdn' ? B + 'hdn' : V + 'so', luc: S.luc }));
  const cd = ((S.so.viec_van_phong || {}).chi_dao_cho_duyet || []).length; if (cd) v.push({ id: 'ca-cd', ten: cd + ' chỉ đạo chờ anh duyệt', tt: 'cho', nut: [NUT.gd ? 'gd' : 'vpa'], ah: [], can: 'Xem cách chia việc rồi duyệt.', ke: '', link: [], thang: V + 'viec', luc: S.luc });
  const gap = x => x.han && conLai(x.han) <= 3 ? conLai(x.han) : 99;
  return v.sort((a, b) => THU.indexOf(a.tt) - THU.indexOf(b.tt) || gap(a) - gap(b) || (b.luc || 0) - (a.luc || 0));
}
const cach = t => { const ph = Math.floor((Date.now() - t) / 6e4); return ph < 1 ? 'vừa xong' : ph < 60 ? ph + ' phút' : ph < 1440 ? Math.floor(ph / 60) + ' giờ' : Math.floor(ph / 1440) + ' ngày'; };
function lanRa(x) { const s = new Set(); x.nut.forEach(k => { const a = anhHuong(k); a.dung.concat(a.cham).forEach(n => s.add(n)); }); x.nut.forEach(k => s.delete(k)); return [...s]; }

/* ---------- việc thật từ máy chủ ---------- */
const nutLoi = x => { const cn = CN_THEO(Object.keys(x.may || {}).join(' ')); return x.nguon === 'maychu' ? 'worker' : x.nguon === 'web' ? 'trang' : x.nguon === 'quay' ? 'app_quay' : cn ? 'cn' + cn : 'app_booth'; };
const CN_THEO = s => (/CN([123])/.exec(s) || [])[1];
const MAU = BANG.map(b => [new RegExp(b[0]), b[1]]);
function nutCuaViec(nhom, tieu) {
  const s = (nhom + ' ' + tieu).toLowerCase();
  for (const c of ['cn1', 'cn2', 'cn3']) if (NUT[c].phong.some(p => s.includes(p.toLowerCase()))) return c;
  const kq = MAU.find(b => b[0].test(s)); if (kq) return kq[1];
  const cn = CN_THEO(nhom + ' ' + tieu); return cn ? 'cn' + cn : 'bo';
}
const LOI_MA = /^(Uncaught|TypeError|ReferenceError)/, tenLoi = (nut, t) => !LOI_MA.test(t || '') ? t : nut === 'trang' ? 'Lỗi mã trên trang web' : 'Lỗi mã trên màn hình khách';
function viecThat() {
  const v = [], s = S.so;
  ((s.viec_gap || {}).ds || []).filter(x => !choAnh(x)).forEach(x => { const n = nutCuaViec(x.nhom || '', x.tieu || ''); v.push({ k: 'v|' + x.tieu, ma: x.ma, tieu: x.tieu, nhom: x.nhom, muc: x.muc, nut: n, t: x.tieu, nd: x.noi_dung, lam: x.viec_can_lam, link: x.mo_tab ? (x.mo_tab === 'vp' ? V + 'hn' : B + x.mo_tab) : /văn phòng/i.test((x.nhom || '') + (x.viec_can_lam || '')) ? V + 'hn' : '' }); });
  ((s.so_loi || {}).ds || []).filter(x => x.tt === 'moi' || x.dx_tt === 'cho').forEach(x => { const m = Object.keys(x.may || {}).join(' ');
    v.push({ k: 'l|' + x.k, muc: x.muc === 'do' ? 'do' : x.muc === 'cam' ? 'cam' : 'vang', nut: nutLoi(x), t: x.tieu, nd: [m, 'lần cuối ' + gio(x.cuoi), x.n > 1 ? x.n + ' lần' : ''].filter(Boolean).join(' | '), lam: x.dx_tt === 'cho' ? 'Trợ lý đã đề xuất cách sửa, chờ anh duyệt.' : x.dx_tt === 'tay' ? 'Cần người xem tại máy, mở Sổ lỗi để biết xem gì.' : 'Trợ lý đọc vào sáng mai.', link: B + 'loi' }); });
  ((s.han_sap_toi || {}).ds || []).filter(x => x.con <= 7).forEach(x => v.push({ k: 'h|' + x.ten + x.ngay, muc: x.con < 0 ? 'do' : 'cam', nut: nutCuaViec('', x.ten), t: x.ten, nd: x.con < 0 ? 'Quá hạn ' + -x.con + ' ngày' : x.con ? 'Còn ' + x.con + ' ngày' : 'Hạn hôm nay', lam: x.nghia_vu, link: V + (/Tài chính/.test(x.nghia_vu || '') ? 'tc' : 'hn') }));
  const lt = s.lech_tien; if (lt && lt.so_ca_lech) v.push({ k: 't|' + lt.den, muc: 'vang', nut: 'ds', t: lt.so_ca_lech + ' ca lệch tiền mặt trong 7 ngày', nd: [...new Set((lt.ca || []).map(c => c.cn))].join(', '), lam: 'Đọc giải trình của từng ca.', link: B + 'ds' });
  // lỗi mã tiếng Anh → câu dễ hiểu; việc giống hệt ở cùng chỗ thì gộp
  const gop = {}; v.forEach(x => { if (LOI_MA.test(x.t)) { x.nd = [x.nd, x.t].filter(Boolean).join(' | '); x.t = tenLoi(x.nut, x.t); }
    const g = x.nut + '|' + x.t + '|' + x.muc; if (gop[g]) { gop[g].lan++; if (x.ma) gop[g].cacMa.push(x.ma); } else { x.lan = 1; x.cacMa = x.ma ? [x.ma] : []; gop[g] = x; } });
  return Object.values(gop).map(x => { if (x.lan > 1) x.t += ' (' + x.lan + ' dòng)'; return x; }).sort((a, b) => (MUC[a.muc] ?? 3) - (MUC[b.muc] ?? 3));
}
const gio = s => { const m = /(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(s || ''); return m ? m[4] + ' ' + m[3] + '/' + m[2] : ''; };
const tien = n => (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';

/* ---------- vẽ trạng thái lên bản đồ ---------- */
// 01/01/2027 (Hào): Toàn cảnh mở ra dạng nhánh, lưới ô cũ nằm ở nút "Các phần". Hai cách xem dùng chung cột việc bên phải.
const oNhanh = () => S.xem === 'nhanh' && S.che === 'toan' && !L.id && !oNay() && !HEP.matches && !(S.lan && congViec().some(x => x.id === S.cv));   // "Hiện trên bản đồ" phần lan ra thì cần lưới ô
const dangChon = () => S.viec ? 'm|' + S.viec : S.nut || S.mang ? null : S.cv;   // nhánh sáng đúng thứ cột phải đang nói tới
const soThieu = () => S.noi === 'cho' ? 'Đang lấy số từ máy chủ…' : S.noi !== 'co' ? 'Chưa lấy được số từ máy chủ, cảnh báo có thể thiếu.' : S.thieu && S.thieu.size ? 'Chưa đọc được: ' + [...S.thieu].join(', ') + '.' : '';
let NH = null;
function veNhanh() {
  const nh = oNhanh(); $('app').classList.toggle('xem-nhanh', nh); if (!nh) return;
  NH = NH || MFBD_NH($('nh'), { e, NUT, TT, che: t => cheChu(t), nhom: TANG.flatMap(t => t.mang || [{ id: t.id, ten: t.ten, nut: t.nut }]), mo: { viec: x => x.id === dangChon() ? ve0() : x.may ? moViec(x.may) : moV(x), o: k => chon(k), nhom: m => chonMang(m) } });
  NH.ve(viecThat().map(x => ({ id: 'm|' + x.k, ten: x.t, tt: 'may', muc: x.muc, nut: [x.nut], ah: [], may: x })).concat(congViec()), dangChon(), soThieu());
}
function veBD() {
  veNhanh(); if (HEP.matches || oNay() || oNhanh()) return;
  const cls = {}, them = (k, c) => { cls[k] = c; }, noi = [], cv = congViec(), x1 = S.cv && cv.find(x => x.id === S.cv); let mo = false;
  if (S.che === 'duong') { mo = true; DUONG[S.duong].b.forEach((b, i, a) => { them(b[0], 'lien'); if (i) noi.push([a[i - 1][0], b[0], '']); }); if (S.nut) them(S.nut, 'chon'); }
  else if (S.nut) { mo = true; const n = NUT[S.nut];
    if (S.che === 'hong') { const h = anhHuong(S.nut); h.cham.forEach(k => them(k, 'cham')); h.dung.forEach(k => them(k, 'dung')); (DUNG_BOI[S.nut] || []).forEach(([k, l]) => noi.push([S.nut, k, 'hong ' + (l === 'dung' ? 'dung' : '')])); }
    else { ['dung', 'can'].forEach(l => (n[l] || []).forEach(k => { them(k, 'lien'); noi.push([k, S.nut, l === 'dung' ? 'dung' : '']); })); (DUNG_BOI[S.nut] || []).forEach(([k, l]) => { them(k, 'lien'); noi.push([S.nut, k, l === 'dung' ? 'dung' : '']); }); }
    them(S.nut, 'chon'); }
  else if (x1) { mo = true; if (S.lan) lanRa(x1).forEach(k => them(k, 'cham')); x1.ah.forEach(a => { them(a.n, 'cham'); noi.push([x1.nut[0], a.n, 'dung']); }); x1.nut.forEach(k => them(k, 'sua tt-' + x1.tt)); }
  else if (S.che === 'hong' && S.trieu != null) { mo = true; TRIEU[S.trieu].n.forEach(k => them(k, 'dung')); }
  else if (S.che === 'lam') { mo = true; GOI.forEach(g => them(g[0], 'cham')); cv.forEach(x => x.nut.forEach(k => them(k, 'lien'))); }
  $('bd').classList.toggle('mo', mo);
  const v = viecThat(), bao = {}; ((S.so.bao_cao_may || {}).ds || []).forEach(x => { bao[x.phong] = x.bc || {}; });
  Object.keys(O).forEach(k => { const b = O[k]; b.className = 'nut ' + (cls[k] || ''); b.querySelectorAll('.dau,.buoc,.cv').forEach(x => x.remove());
    const c = S.che === 'toan' || S.che === 'lam' ? cv.filter(x => x.nut.includes(k) && (x1 ? x === x1 : x.tt !== 'theo' || S.che === 'lam')) : [];
    if (c.length) { b.classList.add('co-viec', 'tt-' + c[0].tt); b.append(e('span', { cls: 'cv', title: cheChu(c.map(x => x.ten).join('\n')) }, TT[c[0].tt] + (c.length > 1 ? ' (' + c.length + ')' : ''))); }
    if (S.che === 'duong') { const i = DUONG[S.duong].b.findIndex(x => x[0] === k); if (i >= 0) b.append(e('span', { cls: 'buoc' }, i + 1)); }
    else if (S.che === 'toan' && !x1) { const c = v.filter(x => x.nut === k); if (c.length) b.append(e('span', { cls: 'dau ' + c[0].muc, title: c.length + ' việc' }, c.length)); }
    else if (S.che === 'hong' && S.trieu != null && !S.nut) { const i = TRIEU[S.trieu].n.indexOf(k); if (i >= 0) b.append(e('span', { cls: 'buoc' }, i + 1)); }
    b.querySelectorAll('[data-p]').forEach(p => { const x = bao[p.dataset.p]; p.className = !x ? '' : x.vang || x.treo || x.mat_dien ? 'loi' : 'co'; p.title = !x ? 'Hôm nay chưa có báo cáo' : (p.className === 'loi' ? 'Hôm nay có lần văng, treo hoặc mất điện' : 'Đã báo hôm nay') + (x.luot ? ', ' + x.luot + ' lượt' : ''); }); });
  veDay(noi);
}
function veDay(noi) {
  const g = $('day'), r = $('bd'), o = r.getBoundingClientRect(); g.replaceChildren(); g.style.height = 0; g.style.height = r.scrollHeight + 'px';
  const vt = k => { const b = O[k].getBoundingClientRect(); return { x: b.left - o.left + r.scrollLeft, y: b.top - o.top + r.scrollTop, w: b.width, h: b.height }; };
  noi.forEach(([a, b, c]) => { if (a === b) return; const p = vt(a), q = vt(b), px = p.x + p.w / 2, qx = q.x + q.w / 2; let d;
    if (Math.abs(p.y - q.y) < p.h) { const s = p.x < q.x, x1 = s ? p.x + p.w : p.x, x2 = s ? q.x : q.x + q.w, y1 = p.y + p.h / 2, y2 = q.y + q.h / 2; d = Math.abs(x1 - x2) < 60 ? `M${x1} ${y1}L${x2} ${y2}` : `M${px} ${p.y + p.h}C${px} ${p.y + p.h + 34} ${qx} ${q.y + q.h + 34} ${qx} ${q.y + q.h}`; }
    else { const xuong = p.y < q.y, y1 = xuong ? p.y + p.h : p.y, y2 = xuong ? q.y : q.y + q.h, m = (y1 + y2) / 2; d = `M${px} ${y1}C${px} ${m} ${qx} ${m} ${qx} ${y2}`; }
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('d', d); s.setAttribute('class', c); g.append(s); });
}

/* ---------- cột bên phải ---------- */
const dsNut = (ks, c) => e('div', { cls: 'chip' }, ks.map(k => e('button', { cls: c || '', on: () => chon(k) }, NUT[k].ten)));
// link tới /booth, Văn phòng mở ngay trong màn làm việc bên phải; link ngoài mở tab mới
const links = (l, id) => l && l.length ? e('div', { cls: 'link' }, l.map(([t, u]) => id && trongNha(u) ? e('button', { on: () => moMan(id, 'anh', noi(u)) }, t) : e('a', { href: u, target: '_blank', rel: 'noopener' }, t))) : null;
const muc = (t, ...c) => [e('h3', {}, t), ...c];
// 25/12 (Hào): tự tick việc Chờ anh. Claude đọc dấu này, kiểm lại rồi đóng việc; không thay cho câu OK triển khai
const ANH = { xong: 'Anh báo đã làm xong. Claude sẽ kiểm lại.', bo: 'Anh bỏ việc này. Claude sẽ dọn khỏi bản đồ.' };
const nutTick = (x, kq, chu, cls) => e('button', { cls, on: () => tick(x, kq) }, chu);
const oTick = x => { const b = e('button', { cls: 'tick', title: 'Tôi làm xong', 'aria-label': 'Tôi làm xong: ' + x.ten, on: () => tick(x, 'xong') }); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 7.5 10 16l-4-4"/></svg>'; return b; };
const cauCV = x => x.anh ? ANH[x.anh.kq] || '' : x.tt === 'cho' ? x.can || x.ke || x.mo || '' : x.ke || choNhan(x);
const dsCV = (l, nhom) => l.length ? e('ul', { cls: 'ds' }, l.map(x => e('li', {}, e('button', { on: () => moV(x) }, x.ten, e('small', { cls: 'mot' }, nhom ? null : e('b', { cls: 'tt tt-' + x.tt }, TT[x.tt] + ' '), oHan(x), oHan(x) ? ' ' : '', cauCV(x))), x.tt === 'cho' && !x.thang ? oTick(x) : null))) : null;
// các nhóm việc: Theo dõi gập sẵn vì chỉ để tra lại; Chờ anh dài thì màn rộng hiện 5 việc đầu
const nhomCV = cv => [S.vpHong ? e('p', { cls: 'nho', role: 'status' }, 'Chưa đọc được việc của Văn phòng, danh sách đang thiếu. Tự thử lại sau ít phút.') : null].concat(['yc', 'cho', 'lam', 'len', 'theo'].map(t => { const l = cv.filter(x => x.tt === t), g = 'v-' + t, gon = !HEP.matches && !MO['n-' + t] && l.length > 6; return l.length ? khoi(g, TT[t], l.length, MO[g] == null ? t !== 'theo' : MO[g], 'tt-' + t, dsCV(gon ? l.slice(0, 5) : l, true), gon ? e('button', { cls: 'di them', on: () => { MO['n-' + t] = 1; ve(); } }, 'Xem thêm ' + (l.length - 5) + ' việc') : null) : null; }));
const khoi = (g, ten, so, mo, cls, ...con) => e('details', { cls: 'nhomV ' + cls, 'data-g': g, ...(mo ? { open: '' } : {}) }, e('summary', {}, e('span', {}, ten), e('i', { cls: 'so-luong' }, so)), con);
const moV = x => { if (!x.thang) return moCV(x.id); if (HEP.matches) { location.href = noi(x.thang); return; } S.cv = null; moMan(x.nut[0], 'anh', noi(x.thang)); };
function moCV(id) { if (GV.id) xoaGiao(); if (HEP.matches && !S.cv) history.pushState({ viec: 1 }, ''); S.gv = false; S.cv = id; S.lan = false; S.nut = S.viec = S.mang = S.trieu = null; if (S.che !== 'lam') S.che = 'toan'; ve(); cuonDau(); }
const cuonDau = () => { $('ben').scrollTop = 0; if (HEP.matches) scrollTo(0, 0); };
function benCV(x) { const hep = HEP.matches, lan = x.ma && !hep && !S.nay ? lanRa(x).filter(k => !x.ah.some(a => a.n === k)) : [], cu = x.luc && Date.now() - x.luc > 3 * 864e5, vpMoi = x.vp && x.tt === 'yc', sua = chuaNhan(x), lk = (Array.isArray(x.link) ? x.link : []).filter(l => l && /^https:\/\//.test(l.u));
  const lam = x.anh ? [] : [x.tt === 'cho' || vpMoi ? nutTick(x, 'xong', 'Tôi làm xong', 'chinh') : null, sua ? e('button', { cls: 'nutp', on: () => suaGiao(x) }, 'Sửa') : null, x.tt === 'yc' && sua ? e('button', { cls: 'nutp', on: () => rutViec(x) }, 'Rút lại') : x.tt === 'cho' || vpMoi ? nutTick(x, 'bo', 'Bỏ việc này', 'nutp') : null].filter(Boolean);
  return [hep ? null : e('div', { cls: 'dan' }, e('button', { on: ve0 }, S.nay ? 'Hôm nay' : 'Toàn cảnh'), '› Việc'), e('h2', {}, x.ten), e('p', { cls: 'nho' }, e('b', { cls: 'tt tt-' + x.tt }, TT[x.tt]), oHan(x) ? [' | ', oHan(x)] : '', x.luc ? ' | ' + (cu ? 'Chưa cập nhật ' + cach(x.luc) : 'Cập nhật ' + cach(x.luc) + (Date.now() - x.luc < 6e4 ? '' : ' trước')) : ''),
    x.mo ? e('p', { cls: 'loi-giao' }, x.mo) : null, x.tt === 'yc' ? e('p', {}, choNhan(x) + ' Cần ngay thì chép cho Claude, dán vào khung chat chung.') : null,
    x.anh ? e('div', { cls: 'da-tick' }, e('p', {}, ANH[x.anh.kq] || ''), nutTick(x, '', 'Hoàn tác', 'nutp')) : null,
    x.can ? e('p', {}, x.can) : null, lam.length ? e('div', { cls: 'hangNut hang-tick' }, lam) : null, ...(x.ke ? muc('Bước tiếp', e('p', {}, x.ke)) : []),
    lk.length ? e('div', { cls: 'lk' }, lk.map(l => !hep && trongNha(l.u) ? e('button', { on: () => moMan(x.nut[0], 'anh', noi(l.u)) }, l.t) : e('a', { href: l.u, ...(trongNha(l.u) ? {} : { target: '_blank', rel: 'noopener' }) }, l.t))) : null,
    ...muc(x.tt === 'yc' || !x.ma ? 'Nằm ở' : 'Đang sửa ở', hep ? e('p', {}, x.nut.map(k => NUT[k].ten).join(', ')) : dsNut(x.nut)),
    ...(x.ah.length ? muc('Ảnh hưởng tới', e('ul', { cls: 'ds' + (hep ? ' tinh' : '') }, x.ah.map(a => e('li', {}, e(hep ? 'div' : 'button', hep ? {} : { on: () => chon(a.n) }, NUT[a.n].ten, a.vi ? e('small', {}, a.vi) : null))))) : []),
    ...(lan.length ? muc('Nếu bản sửa này hỏng', e('p', {}, 'Có thể lan thêm tới ' + lan.length + ' phần. ', e('button', { cls: 'chuNut', 'aria-pressed': S.lan, on: () => { S.lan = !S.lan; ve(); } }, S.lan ? 'Ẩn trên bản đồ' : 'Hiện trên bản đồ'))) : []),
    e('div', { cls: 'hangNut cuoi' }, hep ? null : nutGhim('c|' + x.id, x.ten, x.nut[0], ''), nutChep())]; }
const dsViec = v => e('ul', { cls: 'ds' }, v.map(x => e('li', {}, e('button', { on: () => moViec(x) }, e('span', { cls: 'muc ' + x.muc }, x.t), e('small', { cls: 'mot' }, [NUT[x.nut].ten, x.nd].filter(Boolean).join(' | '))))));
function duongDan(id) { const cv = S.cv && congViec().find(x => x.id === S.cv), d = e('div', { cls: 'dan' }, e('button', { on: ve0 }, 'Toàn cảnh'), '›'); if (cv) { d.append(e('button', { on: () => moCV(cv.id) }, 'Việc: ' + cv.ten)); return d; } d.append(e('span', {}, TEN_TANG[id].ten)); if (MANG[id]) d.append('›', e('button', { on: () => chonMang(MANG[id]) }, MANG[id].ten)); return d; }
const hangNut = (k, t, nut, link) => e('div', { cls: 'hangNut' }, nutGhim(k, t, nut, link), nutChep());
function nutGhim(k, t, nut, link) { const co = S.ghim.some(g => g.k === k); return e('button', { cls: 'nutp', on: () => co ? boGhim(k) : ghim({ k, t, nut, link: link || '', luc: Date.now() }) }, co ? 'Bỏ ghim' : 'Ghim'); }

function veBen() {
  if (L.id && !S.cv) { veRay(); theoNut(); return; }
  const h = [S.gv ? GIAO : null], v = viecThat(), cv = congViec(), x1 = S.cv && cv.find(x => x.id === S.cv);
  if (L.id) h.push(e('button', { cls: 'nutp', id: 'ray-ve', on: () => { S.cv = null; S.nut = L.id; ve(); } }, '‹ Về ' + NUT[tieu()].ten));
  if (S.nut) { const id = S.nut, n = NUT[id], a = anhHuong(id), viec = S.viec && v.find(x => x.k === S.viec);
    h.push(duongDan(id));
    if (viec) h.push(e('h2', {}, viec.t), viec.nd ? e('p', { cls: 'nho' }, viec.nd) : null, viec.lam ? e('p', {}, viec.lam) : null, links([['Mở nơi xử lý', viec.link]], id), hangNut(viec.k, viec.t, id, viec.link), e('h3', {}, 'Nằm ở: ' + n.ten), e('p', {}, n.d));
    else h.push(e('h2', {}, n.ten), e('p', {}, n.d), links(n.link, id), hangNut('n|' + id, n.ten, id, (n.link || [[]])[0][1]), S.gv ? null : nutGiao(id));
    if (S.che === 'duong') { const i = DUONG[S.duong].b.findIndex(b => b[0] === id); if (i >= 0) h.push(...muc('Trong đường đi: ' + DUONG[S.duong].ten, e('p', {}, 'Bước ' + (i + 1) + '. ' + DUONG[S.duong].b[i][1]))); }
    const lv = cv.filter(x => x.nut.includes(id)), la = cv.filter(x => !x.nut.includes(id) && x.ah.some(a => a.n === id));
    if (lv.length) h.push(...muc('Việc đang xử lý ở đây', dsCV(lv)));
    if (la.length) h.push(...muc('Bị ảnh hưởng bởi', e('ul', { cls: 'ds' }, la.map(x => e('li', {}, e('button', { on: () => moCV(x.id) }, x.ten, e('small', {}, x.ah.find(a => a.n === id).vi || TT[x.tt])))))));
    const vn = v.filter(x => x.nut === id && x.k !== S.viec); if (vn.length) h.push(...muc('Đang cần xử lý', dsViec(vn)));
    const hong = [n.kiem && e('p', {}, e('b', {}, 'Kiểm tra: '), n.kiem), n.hong && e('p', {}, e('b', {}, 'Chuyện gì xảy ra: '), n.hong), n.lam && e('p', {}, e('b', {}, 'Làm ngay: '), n.lam)].filter(Boolean);
    const lan = [a.dung.length ? [e('p', { cls: 'nho' }, 'Dừng theo'), dsNut(a.dung, 'dung')] : null, a.cham.length ? [e('p', { cls: 'nho' }, 'Vẫn chạy nhưng chậm hoặc thiếu số'), dsNut(a.cham)] : null].flat().filter(Boolean);
    if (hong.length || lan.length) h.push(...muc('Nếu phần này hỏng', ...hong, ...lan));
    if (n.can || n.dung) h.push(...muc('Dựa vào', dsNut([...(n.can || []), ...(n.dung || [])])));
    const g = GOI.filter(x => x[0] === id); if (g.length) h.push(...muc('Có thể phát triển', dsGoi(g))); }
  else if (x1) h.push(...benCV(x1));
  else if (S.mang) { const m = S.mang, vm = v.filter(x => m.nut.includes(x.nut)); h.push(e('div', { cls: 'dan' }, e('button', { on: ve0 }, 'Toàn cảnh'), '› Việc của tiệm'), e('h2', {}, m.ten));
    if (vm.length) h.push(...muc('Đang cần xử lý', dsViec(vm)));
    h.push(...muc('Các phần', e('ul', { cls: 'ds' }, m.nut.map(k => e('li', {}, e('button', { on: () => chon(k) }, NUT[k].ten, e('small', {}, NUT[k].d)))))));
    const l = cv.filter(x => x.nut.some(k => m.nut.includes(k))), g = GOI.filter(x => m.nut.includes(x[0])); if (l.length) h.push(...muc('Việc đang xử lý', dsCV(l))); if (g.length) h.push(...muc('Có thể phát triển', dsGoi(g))); }
  else if (S.che === 'duong') { h.push(e('h2', {}, 'Một việc đi qua những đâu'), e('ul', { cls: 'ds' }, DUONG.map((d, i) => e('li', {}, e('button', { cls: i === S.duong ? 'on' : '', on: () => { S.duong = i; ve(); } }, d.ten)))),
    ...muc(DUONG[S.duong].ten, e('ol', {}, DUONG[S.duong].b.map(b => e('li', {}, e('b', {}, NUT[b[0]].ten + '. '), b[1]))))); }
  else if (S.che === 'hong') { if (S.trieu != null) { const t = TRIEU[S.trieu]; h.push(e('div', { cls: 'dan' }, e('button', { on: () => { S.trieu = null; ve(); } }, 'Các dấu hiệu')), e('h2', {}, t.t), ...muc('Xem theo thứ tự này', dsNut(t.n, 'dung')), ...muc('Cách kiểm tra', e('ol', {}, t.k.map(x => e('li', {}, x)))), ...muc('Làm ngay cho khách', e('p', {}, t.l)), links(t.link, t.n[0]), hangNut('d|' + t.t, t.t, t.n[0], (t.link || [[]])[0][1])); }
    else h.push(e('h2', {}, 'Anh đang thấy gì?'), e('p', { cls: 'nho' }, 'Chọn dấu hiệu, hoặc bấm một phần trên bản đồ để xem nó hỏng thì lan tới đâu.'), e('ul', { cls: 'ds' }, TRIEU.map((t, i) => e('li', {}, e('button', { on: () => { S.trieu = i; ve(); } }, t.t))))); }
  else if (S.che === 'lam') h.push(e('h2', {}, 'Phát triển'), e('p', { cls: 'nho' }, 'Trên bản đồ: viền liền là đang có việc, viền đứt là Claude gợi ý.'), ...muc('Claude gợi ý, chờ anh chọn', dsGoi(GOI)), ...muc('Đang làm', dsCV(cv)));
  else if (oNay() && !S.ds) h.push(S.gv ? null : GIAO, ...benNay());
  else { h.push(S.nay && !HEP.matches ? e('div', { cls: 'dan' }, e('button', { on: ve0 }, 'Hôm nay'), '› Mọi việc') : null, S.gv ? null : GIAO);
    if (cv.length || S.vpHong) h.push(...nhomCV(cv)); else h.push(e('p', {}, S.cvNoi === 'cho' ? 'Đang lấy danh sách việc…' : S.cvNoi === 'co' ? 'Chưa có việc nào.' : 'Chưa đọc được danh sách việc. Trang tự thử lại sau một phút.'));
    if (!HEP.matches) {   // điện thoại đã có mục Việc gấp ở Tổng quan
      if (S.noi !== 'co') h.push(e('p', { cls: 'nho' }, S.noi === 'cho' ? 'Đang lấy số từ máy chủ…' : 'Chưa lấy được số từ máy chủ. Trang tự thử lại sau một phút.'));
      else if (v.length) { const k = khoi('v-may', 'Máy chủ báo', v.length, MO['v-may'] == null ? true : MO['v-may'], v[0].muc, dsViec(v)), theo = h.findIndex(x => x && x.dataset && x.dataset.g === 'v-theo'); if (theo < 0) h.push(k); else h.splice(theo, 0, k); }
      h.push(e('a', { cls: 'viVe', href: '/booth/#tq' }, 'Mở /booth không có bản đồ')); }
    if (S.thieu && S.thieu.size) h.push(e('p', { cls: 'nho' }, 'Chưa đọc được: ' + [...S.thieu].join(', ') + '.')); }
  $('cot').classList.toggle('the-roi', oNay() && !S.ds && !S.cv && !S.nut && !S.viec && !S.mang);
  $('ben').replaceChildren(...h.filter(Boolean)); $('ten').textContent = HEP.matches ? 'Việc' : 'Mirafilm';
  theoNut();
}
const dsGoi = g => g.length ? e('ul', { cls: 'ds', style: 'margin-top:.4rem' }, g.map(x => e('li', {}, e('button', { on: () => S.nut === x[0] ? 0 : chon(x[0]) }, x[1], e('small', {}, 'Gợi ý | ' + x[2]))))) : null;

/* ---------- màn Hôm nay (30/12, Hào "làm nháp"): mở /booth là thấy việc cần anh, hạn, chuyện khác thường, thứ chưa có dữ liệu. Bản đồ nằm sau nút ---------- */
const IC = MFBD_IC, oNay = () => S.nay && !HEP.matches && !L.id, TOI_DA_NAY = 5; try { S.xep = localStorage.getItem('mfbd_xep') || 'muc'; } catch (x) { S.xep = 'muc'; } try { if (localStorage.getItem('mfbd_kieu') === 'phan') S.xem = 'phan'; } catch (x) { /* trình duyệt chặn đọc */ }
const dmy = s => s.slice(8) + '/' + s.slice(5, 7);
// ngày ghi trong câu "việc anh phải làm" ("Tối 31/12 đổi thuế suất"): việc không đặt hạn thì lấy ngày này, chỉ tính 14 ngày tới
function ngayTrong(s) { const n = lui(0), r = []; for (const m of String(s || '').matchAll(/(?:^|[^\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?![\d/])/g)) { if (+m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) continue;
  const o = y => y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); let d = o(m[3] || n.slice(0, 4)); if (!m[3] && d < n && n.slice(5, 7) === '12' && +m[2] === 1) d = o(+n.slice(0, 4) + 1); if (conLai(d) >= 0 && conLai(d) <= 14) r.push(d); } return r.sort()[0] || ''; }
const linkHan = x => x.tc ? V + 'tc' : x.thu || x.co_dinh ? V + 'han' : V + 'so';
// cùng một khoản của nhiều tháng (bảo hiểm T10, T11) gộp một dòng, lấy hạn sớm nhất. Chỉ khoản của quản lý (tc): "hợp đồng số 01/2026" và "số 02/2026" là hai giấy khác nhau
function gopHan(l) { const g = new Map(); l.forEach(x => { const m = x.tc && /^(.*?)(T?\d{1,2})\/(\d{4})$/.exec(x.ten), k = m ? m[1] + m[3] : x.id; if (!g.has(k)) g.set(k, { ...x, m, ky: m ? [m[2]] : null }); else g.get(k).ky.push(m[2]); }); return [...g.values()].map(x => x.ky && x.ky.length > 1 ? { ...x, ten: x.m[1] + x.ky.join(', ') + '/' + x.m[3] } : x); }
const ctCua = id => /^ct\d+$/.test(id) ? +id.slice(2) : 0;   // số chứng từ: có thì sửa ngày được ngay tại chỗ
const hanGiay = gap => gopHan(((S.han || {}).han || []).filter(x => (x.con <= 3) === gap));
function viecAnh() {   // mọi thứ đang chờ chính anh, kể cả câu nằm trong nhóm Theo dõi vẫn gập
  const v = congViec().filter(x => !x.anh && (x.tt === 'cho' || x.can)).map(x => ({ ...x, han: x.han || ngayTrong(x.can) })), n = ((S.so.so_loi || {}).ds || []).filter(x => x.dx_tt === 'cho').length;
  if (n) v.push({ id: 'sl-cho', ten: n + ' lỗi có cách sửa, chờ anh duyệt', tt: 'cho', nut: [NUT.app_booth ? 'app_booth' : 'bo'], ah: [], can: 'Đọc đề xuất trong Sổ lỗi, đồng ý thì bấm Duyệt.', thang: B + 'loi', ma: 1 });
  hanGiay(true).forEach(x => v.push({ id: 'h-' + x.id, ten: x.ten, tt: 'cho', nut: ['bo'], ah: [], can: x.viec, han: x.ngay, thang: linkHan(x), ma: 0, goc: maGoc(x.id), ct: ctCua(x.id) }));
  baoTiem().v.filter(bacBao).forEach(x => v.push({ id: 'b-' + x.k, goc: maGoc(x.ma || (x.k.startsWith('l|') ? x.k : '')), ten: x.t, tt: 'cho', nut: [x.nut], ah: [], can: [x.nd, x.lam].filter(Boolean).join('. '), bao: x, ma: 0 }));
  // xếp theo hậu quả: đang chặn khách hoặc tiền, tới hạn trong 3 ngày, người đang chờ, rồi mới tới việc phát triển và theo dõi
  v.forEach(x => { x.bac = x.bao ? 0 : x.han && conLai(x.han) < -30 && x.ct ? 3.5 : x.han && conLai(x.han) <= 3 ? 1 : /^ca-|^sl-/.test(x.id) ? 2 : x.han && conLai(x.han) <= 14 ? 3 : x.tt === 'cho' ? 4 : 5; });
  return v.sort((a, b) => a.bac - b.bac || (a.bac === 1 || a.bac === 3 || a.bac === 3.5 ? (a.han || '9').localeCompare(b.han || '9') : 0) || (b.luc || 0) - (a.luc || 0));
}
const HAN_BAO = /^(Quá hạn|Hôm nay hết hạn|Còn \d+ ngày)/;
const HONG_DOC = /^Không đọc được phần /, CU = 15 * 6e4;   // số quá 15 phút không mới lại thì nói là số cũ
const bacBao = x => x.muc === 'do' && !x.k.startsWith('l|');   // chuyện đỏ ở tiệm: đứng đầu Cần anh, không nằm riêng một cột
function baoTiem() {   // hạn đã có chỗ riêng; phần máy chủ không đọc được thì vào "Chưa có dữ liệu"
  const v = viecThat().filter(x => !x.k.startsWith('h|') && !(x.nhom === 'Văn phòng' && HAN_BAO.test(x.t) && (!hanHong() || ((S.han || {}).han || []).some(h => x.t.includes(h.ten)))));   // sổ hạn đọc hỏng thì giữ lại việc quá hạn mà Việc gấp đã biết
  return { doc: v.filter(x => HONG_DOC.test(x.t)).map(x => x.t.replace(HONG_DOC, '')), v: (soNay().thieu || []).map(x => ({ k: 'n|' + x[0], nut: 'ca', t: x[0], muc: x[1], tab: 'vc', nd: 'Ca đã bắt đầu quá 15 phút' })).concat(v.filter(x => !HONG_DOC.test(x.t))) };
}
const daAn = () => { const co = new Set(); return ((S.so.viec_gap || {}).an || []).map(x => { const nut = nutCuaViec(x.nhom || '', x.tieu || ''); return { ...x, nut, tieu: tenLoi(nut, x.tieu) }; }).filter(x => { const k = [x.nut, x.tieu, x.muc].join('|'); return !co.has(k) && co.add(k); }); };   // anh bấm ẩn hôm nay nhưng máy chủ vẫn thấy lỗi. Dòng giống nhau gộp làm một, như viecThat
function khacThuong() { const v = baoTiem().v.filter(x => !bacBao(x)), chinh = v.filter(x => x.muc === 'do' || (x.muc === 'cam' && !x.k.startsWith('l|'))); return { ds: chinh, nho: v.length - chinh.length }; }
// Phạm vi kiểm soát: 7 lĩnh vực gộp từ các mảng của bản đồ. Không có cảnh báo chưa chắc là ổn, nên lĩnh vực chưa ai canh hoặc đọc hỏng phải nói ra. kiem = máy chủ đang tự kiểm gì (ban-do-du-lieu.js)
// [mã, tên, icon, mảng, mục lấy riêng ra khỏi mảng khác, 1 = có hạn trong sổ chứng từ]. Mục không thuộc lĩnh vực nào thì vào Công nghệ
const LINH_VUC = [['vh', 'Vận hành', 'rang', ['KH', 'ANH', 'VH', 'may'], []], ['tc', 'Tài chính', 'xu', ['TC'], ['kt', 'dn'], 1], ['pl', 'Pháp lý', 'can', ['VP'], [], 1], ['ns', 'Nhân sự', 'nguoi', ['NV'], ['ns'], 1], ['hd', 'Hợp đồng', 'giay', [], ['hdg'], 1], ['mk', 'Marketing', 'loa', ['MK'], []], ['cn', 'Công nghệ', 'maytinh', [], []]];
const LV = (() => { const m = TANG.flatMap(t => t.mang ? t.mang : [t]), rieng = new Set(LINH_VUC.flatMap(l => l[4])), da = new Set(LINH_VUC.flatMap(l => l[3]));
  return LINH_VUC.map(([id, ten, ic, ma, them, han]) => { const cua = m.filter(x => ma.includes(x.id) || (id === 'cn' && !da.has(x.id))), nut = cua.flatMap(x => x.nut || []).filter(k => !rieng.has(k)).concat(them.filter(k => NUT[k]));
    return { id, ten, ic, han, nut, kiem: [...new Set(m.filter(x => (x.nut || []).some(k => nut.includes(k))).map(x => x.kiem).filter(Boolean))].join(', ') }; }).filter(x => x.nut.length); })();
// phần đọc hỏng làm xám đúng lĩnh vực của nó. Mọi phần của sổ hạn (bdNay) dính tới các lĩnh vực có hạn
const HONG_LV = { 'Sổ lỗi': ['cn', 'vh'], 'Báo cáo máy': ['vh'], 'Lệch tiền': ['tc'] };
// tên phần trong viec-gap.js của máy chủ → lĩnh vực mất phép kiểm khi phần đó đọc hỏng. Tên lạ (phần mới thêm) thì coi như mọi lĩnh vực chưa chắc
const DOC_LV = { 'máy booth': ['vh'], 'việc nền': ['vh', 'tc', 'cn'], 'dịch vụ': ['tc', 'cn'], 'dự phòng': ['tc'], 'lược đồ D1': ['cn'], 'bản app': ['cn'], 'chép chốt ca': ['tc', 'vh', 'ns'], 'hỏi đáp NV': ['ns'], 'sổ lỗi': ['vh', 'cn'], 'văn phòng': ['tc', 'pl', 'ns', 'hd'] };
const hanHong = () => S.hanHong || ((S.han || {}).hong || []).length > 0;
const lvCua = k => (LV.find(l => l.nut.includes(k)) || {}).id, lvHan = ten => { const k = nutCuaViec('', ten); return k === 'bo' || k === 'vpa' ? 'pl' : lvCua(k); };   // giấy tờ không rõ của ai thì là Pháp lý
function cacMang() {
  const b = baoTiem(), cu = S.noi === 'co' && Date.now() - S.luc > CU, gapHong = S.noi !== 'co' || !S.so.viec_gap || (S.thieu || new Set()).has('Việc gấp'), hongLV = new Set([...(S.thieu || [])].flatMap(x => HONG_LV[x] || []).concat([...b.doc, ...daAn().map(x => x.tieu).filter(x => HONG_DOC.test(x)).map(x => x.replace(HONG_DOC, ''))].flatMap(x => DOC_LV[x] || LINH_VUC.map(l => l[0])), H.caHong || H.phHong ? ['tc', 'vh'] : [], H.mayHong ? ['vh'] : [])), han = hanGiay(true), hanCho = !S.han && !S.hanHong;
  return LV.map(m => { const co = x => m.nut.includes(x), ds = b.v.filter(x => co(x.nut)), h = han.filter(x => lvHan(x.ten) === m.id), nhe = ds.filter(x => x.muc === 'vang').length + daAn().filter(x => !HONG_DOC.test(x.tieu || '') && x.muc === 'vang' && co(x.nut)).length, an = daAn().filter(x => !HONG_DOC.test(x.tieu || '') && x.muc !== 'vang' && co(x.nut));
    const gap = ds.filter(x => x.muc === 'do').length + h.filter(x => x.con < 0).length, xem = ds.filter(x => x.muc === 'cam').length + h.filter(x => x.con >= 0).length, thieu = ((S.han || {}).thieu || []).filter(x => lvHan(x.ten) === m.id).length;
    const [chu, muc] = gap ? [gap + ' việc gấp', 'do'] : xem && !an.some(x => x.muc === 'do') ? [xem + ' cần xem', 'cam'] : an.length ? ['đã ẩn ' + an.length + ', còn lỗi', 'cam'] : !m.kiem ? ['chưa theo dõi', 'xam'] : gapHong || hongLV.has(m.id) || (H.vcHong && (m.id === 'vh' || m.id === 'ns')) || (m.han && (!S.han || hanHong())) ? [S.noi === 'cho' || (m.han && hanCho && !hongLV.has(m.id)) ? 'đang kiểm' : 'chưa đọc được', 'xam'] : cu ? ['số cũ', 'xam'] : thieu ? ['thiếu ' + thieu + ' hạn', 'xam'] : nhe ? [nhe + ' việc nhỏ', 'vang'] : ['ổn', 'on'];
    return { m, chu, muc, tip: (m.kiem ? 'Máy chủ tự kiểm: ' + m.kiem + '.' : 'Chưa có phép kiểm tự động nào cho lĩnh vực này.') + (an.length ? ' Anh đã ẩn hôm nay: ' + an.map(x => x.tieu).join(', ') + '.' : '') }; });
}
// so với lần anh xem trước: nhớ trong trình duyệt này, mã việc + trạng thái
const docXem = () => { try { const x = JSON.parse(localStorage.getItem('mfbd_xem')); return x && x.v && x.luc ? x : null; } catch (x) { return null; } }, XEM = { truoc: docXem() };
function ghiXem() { if (document.hidden || HEP.matches || S.vpHong) return; luu('mfbd_xem', JSON.stringify({ luc: Date.now(), v: Object.fromEntries(S.congviec.map(x => [x.id, [x.tt, x.ten]])) })); }
function tuLanTruoc() {
  const t = XEM.truoc, r = []; if (!t) return r; const nay = new Map(S.congviec.map(x => [x.id, x]));
  nay.forEach((x, id) => { const cu = (t.v[id] || [])[0], chu = cu === x.tt ? '' : x.tt === 'theo' ? 'Đã lên' : x.tt === 'cho' ? 'Mới chờ anh' : x.tt === 'len' ? 'Sắp lên' : x.anh ? '' : !cu ? 'Việc mới' : cu === 'yc' ? 'Claude đã nhận' : ''; if (chu) r.push([chu, x.ten, x]); });
  if (!S.vpHong) Object.keys(t.v).forEach(id => { if (!nay.has(id)) r.push(['Đã xong', t.v[id][1], null]); });
  const TT2 = ['Mới chờ anh', 'Đã lên', 'Đã xong', 'Sắp lên', 'Claude đã nhận', 'Việc mới']; return r.sort((a, b) => TT2.indexOf(a[0]) - TT2.indexOf(b[0]));
}
// thẻ của màn Hôm nay (30/12, theo mẫu Hào gửi 18:30): dau = { ic, so: huy hiệu, phai: phần nằm bên phải tên }
const khoiNay = (ten, dau, ...con) => { const d = dau || {}; return e('section', { cls: 'nay-khoi' }, e('div', { cls: 'the-dau' }, d.ic ? IC(d.ic) : null, e('h2', {}, ten), d.so ? e('i', { cls: 'huy' }, String(d.so)) : null, d.phai ? e('div', { cls: 'phai' }, d.phai) : null), ...con); };
// giao thẳng cho Claude từ một dòng: chữ điền sẵn, anh sửa rồi bấm Giao. Đã giao chưa phải là đã xong, dòng vẫn ở đây tới khi máy chủ hết thấy lỗi
// Theo mã dòng (goc): tên đổi mỗi ngày ("còn 5 ngày") hoặc hai giấy trùng tên vẫn nhận đúng. Việc đã lên (Theo dõi) mà lỗi lại thì giao được lần nữa
// mã dài hoặc có số dài thì máy chủ che bớt, hai sự cố khác nhau thành một. Nên chỉ gửi vân tay (cyrb53) của mã đầy đủ
function maGoc(s) { if (!s) return ''; let a = 0xdeadbeef, b = 0x41c6ce57; for (const k of String(s)) { const c = k.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return 'm' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const daGiao = x => S.congviec.find(c => c.giao && !c.anh && c.cua !== 'anh' && c.tt !== 'theo' && (c.goc && x.goc ? c.goc === x.goc : ((c.mo || '') + c.ten).includes(x.ten)));
const oGiao = (x, id) => { const c = daGiao(x); return c ? e('button', { cls: 'vao', title: 'Mở việc đã giao', on: () => moCV(c.id) }, IC('tick'), 'Đã giao') : e('button', { cls: 'vao', title: 'Giao việc này cho Claude', on: () => {
  if (gvMo.value.trim() && gvMo.value !== GV.dien) { S.cv = null; S.ds = false; moGiao(); window.MF_NUT.bao('Ô giao việc đang có chữ anh gõ. Giao xong hoặc bấm Thôi rồi bấm lại.', false); return; }
  xoaGiao(); S.cv = null; S.ds = false; GV.goc = x.goc || ''; GV.gocTen = x.ten; GV.dien = gvMo.value = cheGiao('Xử lý: ' + x.ten + (x.can ? '. ' + x.can : '')); gvNut.value = id; GV.tay = true; moGiao(); } }, IC('mot'), 'Giao Claude'); };
const oLuong = x => { const l = (Array.isArray(x.link) ? x.link : []).find(k => k.t === 'Mở luồng'); return l ? e('a', { cls: 'vao', href: l.u, target: '_blank', rel: 'noopener' }, IC('ds'), 'Mở luồng') : null; };
const oXong = x => e('button', { cls: 'vao', on: () => tick(x, 'xong') }, IC('tick'), 'Tôi làm xong');
const icViec = x => { const t = x.ten; return /mất kết nối|mạng/i.test(t) ? 'matsong' : /xác nhận/i.test(t) ? 'xacnhan' : /máy in|giấy in/i.test(t) ? 'mayin' : /thuê nhà|mặt bằng/i.test(t) ? 'nha' : /hoá đơn|thuế|POS365/i.test(t) ? 'hoadon' : /hợp đồng|bảo hiểm|giấy phép|báo cáo/i.test(t) ? 'giay' : (LV.find(l => l.id === lvCua((x.nut || [])[0])) || {}).ic || 'giay'; };
const nhanViecAnh = x => x.bao ? ['Kiểm tra ngay', 'do'] : chuHan(x) ? [chuHan(x), conLai(x.han) < 0 ? 'do' : conLai(x.han) <= 3 ? 'cam' : 'xam'] : /xác nhận/i.test(x.ten) ? ['Cần xác nhận', 'cam'] : x.tt === 'cho' ? ['Chờ anh', 'cam'] : ['Cần xem', 'xam'];
// phương án từng bước (phuong-an.js, dùng chung với /booth): agent soạn sẵn, anh duyệt thì máy mới làm. Ẩn hôm nay chỉ là ẩn, chưa phải đã xong
const pxViec = x => ({ id: x.ma, muc: x.muc, nhom: x.nhom, tieu: x.tieu, nd: x.nd, lam: x.lam });
const oPhuongAn = x => { if (!x.ma) return null; const d = e('div', { cls: 'o-px' }); d.innerHTML = pxO('vg', pxViec(x)); return d; };
let LUC_AN = 0;   // số hỏi trước lúc bấm Ẩn mà về sau thì là số cũ, bỏ
function boAn(x, xong) {   // chỉ bỏ những dòng máy chủ đã ẩn thật
  LUC_AN = Date.now(); const g = S.so.viec_gap, bo = g.ds.filter(v => xong.includes(v.ma)); S.so.viec_gap = { ...g, ds: g.ds.filter(v => !xong.includes(v.ma)), an: (g.an || []).concat(bo.map(v => ({ muc: v.muc, nhom: v.nhom, tieu: v.tieu, noi_dung: v.noi_dung }))) }; veGiu();
}
const oAn = x => x.ma ? e('button', { cls: 'vao mo', title: 'Không báo lại tới hết ngày, mai còn lỗi thì báo tiếp', on: async b => { const n = b.currentTarget; n.disabled = true; const ma = x.cacMa || [x.ma], xong = []; try { for (const id of ma) { await goi('viecGapAn', { id, muc: x.muc }); xong.push(id); } boAn(x, xong); window.MF_NUT.toast('Đã ẩn tới hết hôm nay', { loai: 'ok' }); } catch (l) { n.disabled = false; if (HET.test(l.message)) return hetPhien(); if (xong.length) boAn(x, xong); window.MF_NUT.bao((xong.length ? 'Mới ẩn được ' + xong.length + '/' + ma.length + ' dòng, bấm lại để ẩn nốt: ' : 'Chưa ẩn được: ') + l.message, false); } } }, IC('matdong'), 'Ẩn hôm nay') : null;
const hangVao = (...n) => { const l = n.filter(Boolean); return l.length ? e('div', { cls: 'hang-vao' }, l) : null; };
const dongAnh = x => { const [nh, muc] = nhanViecAnh(x), mo = x.can || x.ke || x.mo; return e('li', { cls: x.bao ? 'gap' : '' }, e('button', { cls: 'than', on: () => x.ct ? bamSua('ct' + x.ct)() : x.bao ? (x.bao.tab ? moTab(x.bao.tab) : moViec(x.bao)) : moV(x) }, IC(icViec(x), 'dau-dong'), e('span', { cls: 'chu' }, e('b', {}, x.ten), mo ? e('span', { cls: 'mo-ta' }, mo) : null, x.tre ? e('span', { cls: 'nho' }, 'Nếu trễ: ' + x.tre) : null), e('em', { cls: 'nhan-v ' + muc }, nh), IC('phai', 'mui')), x.ct && S.sua === 'ct' + x.ct ? suaHan(x.ct, x.han) : null,
  hangVao(oLuong(x) || ((x.bao && !x.bao.tab) || x.id.startsWith('h-') ? oGiao(x, x.nut[0]) : null), x.bao ? oAn(x.bao) : null, x.ct ? e('button', { cls: 'vao mo', on: () => moV(x) }, IC('giay'), 'Mở sổ') : null, x.tt === 'cho' && !x.thang && !x.bao ? oXong(x) : null, x.bao ? oPhuongAn(x.bao) : null, x.ma ? e('small', { cls: 'loai' }, 'Phát triển') : null)); };
const XEP = [['muc', 'Ưu tiên theo mức độ'], ['han', 'Ưu tiên theo hạn']];
// xếp theo hạn: chuyện đỏ ở tiệm coi như hạn hôm nay, việc không có hạn nằm cuối
const xepViec = l => { if (S.xep !== 'han') return l; const h = x => x.bao ? lui(0) : x.han || '9'; return l.map((x, i) => [x, i]).sort((a, b) => h(a[0]).localeCompare(h(b[0])) || a[1] - b[1]).map(x => x[0]); };
function oXep() { const s = e('select', { cls: 'xep', 'aria-label': 'Xếp việc theo' }, XEP.map(x => e('option', { value: x[0], ...(x[0] === (S.xep || 'muc') ? { selected: '' } : {}) }, x[1]))); s.addEventListener('change', () => { S.xep = s.value; luu('mfbd_xep', s.value); s.blur(); veNay(); }); return s; }
function veNay() {
  if (!oNay()) return; const dangGo = document.activeElement; if (dangGo && $('nay').contains(dangGo) && dangGo.matches('select,textarea,.sua-han input')) return;   // đang chọn kỳ hoặc sửa tin trong phương án thì chưa vẽ lại
  const y = $('nay').scrollTop, l = xepViec(viecAnh()), lau = x => x.bac === 3.5, gap = l.filter(x => x.bac <= 1), them = new Set(l.filter(x => x.bac > 1 && !lau(x)).slice(0, Math.max(0, TOI_DA_NAY - gap.length))), dau = l.filter(x => x.bac <= 1 || lau(x) || them.has(x)), con = l.length - dau.length;   // việc gấp, việc tới hạn và giấy hết hạn lâu luôn hiện đủ dù xếp kiểu nào, 5 chỉ là mức cho việc thường
  const viec = [], phu = [TQ.khoi()], moDs = g => { S.cv = null; S.ds = true; g.forEach(k => { MO[k] = 1; }); ve(); cuonDau(); };
  viec.push(khoiNay('Cần anh', { so: l.length, phai: l.length > 1 ? oXep() : null }, ...(l.length ? [e('ul', { cls: 'nay-ds the-ds' }, dau.map(dongAnh))] : [e('p', {}, S.cvNoi === 'co' ? 'Không có việc nào chờ anh.' : 'Đang lấy danh sách việc…')]),
    con > 0 ? e('button', { cls: 'chuNut', on: () => moDs(['v-cho', 'n-cho']) }, 'Xem ' + con + ' việc còn lại', IC('phai')) : null));
  const k = khacThuong(), nx = new Date(S.luc || 0).toTimeString().slice(0, 5), cu = Date.now() - S.luc > CU;
  const dong = k.ds.map(x => e('li', {}, e('button', { cls: 'than', on: () => x.tab ? moTab(x.tab) : moViec(x) }, e('i', { cls: 'cham-m ' + x.muc }), e('span', { cls: 'chu' }, e('b', {}, x.t), x.nd || x.lam ? e('span', { cls: 'mo-ta' }, [x.nd, x.lam].filter(Boolean).join('. ')) : null), IC('phai', 'mui')), hangVao(x.tab ? null : oGiao({ goc: maGoc(x.ma || (x.k.startsWith('l|') ? x.k : '')), ten: x.t, can: [x.nd, x.lam].filter(Boolean).join('. ') }, x.nut), oAn(x), oPhuongAn(x))));
  if (S.noi === 'co' && k.nho) dong.push(e('li', {}, e('button', { cls: 'than', on: () => moDs(['v-may']) }, e('i', { cls: 'cham-m vang' }), e('span', { cls: 'chu' }, e('b', {}, k.nho + ' việc nhỏ máy chủ báo'), e('span', { cls: 'mo-ta' }, 'Cảnh báo nhẹ, xem khi rảnh')), IC('phai', 'mui'))));
  const trongK = S.noi !== 'co' ? (S.noi === 'cho' ? 'Đang lấy số từ máy chủ…' : 'Chưa lấy được số từ máy chủ. Trang tự thử lại sau một phút.') : k.ds.length ? '' : (S.thieu || new Set()).has('Việc gấp') ? 'Chưa đọc được Việc gấp, chưa biết có gì khác thường không.' : l.some(x => x.bao) ? 'Ngoài việc gấp ở trên, không có gì khác.' : 'Không có gì khác thường.';
  viec.push(khoiNay('Khác thường ở tiệm', { so: S.noi === 'co' ? dong.length : 0, phai: S.noi === 'co' ? e('span', { cls: cu ? 'cam' : '' }, cu ? 'số cũ, ' + nx : nx) : null }, trongK ? e('p', {}, trongK) : null, S.noi === 'co' && dong.length ? e('ul', { cls: 'nay-ds' }, dong) : null,
    daAn().length ? e('p', { cls: 'nho an' }, 'Anh đã ẩn tới hết hôm nay, máy chủ vẫn thấy lỗi: ' + daAn().map(x => x.tieu).join(', ')) : null));
  const d = tuLanTruoc(); if (XEM.truoc) { const t = new Date(XEM.truoc.luc), g = t.toTimeString().slice(0, 5) + (NG(t) === lui(0) ? '' : ' ' + dmy(NG(t)));
    viec.push(khoiNay('Từ lần xem trước', { ic: 'dongho', phai: g }, d.length ? e('ul', { cls: 'nay-doi' }, d.slice(0, 6).map(([c, ten, x]) => e('li', { cls: /^Đã (lên|xong)/.test(c) ? 'roi' : '' }, IC(/^Đã (lên|xong)/.test(c) ? 'tick' : 'dongho'), x ? e('button', { on: () => moCV(x.id) }, ten) : e('span', {}, ten), e('small', {}, c)))) : e('p', {}, 'Chưa có gì đổi.'), d.length > 6 ? e('p', { cls: 'nho' }, 'Và ' + (d.length - 6) + ' việc khác.') : null)); }
  const mang = cacMang(), giai = 'Màu xanh: máy chủ có phép kiểm và không thấy lỗi. Màu vàng: chỉ có nhắc nhẹ. Màu xám: chưa có phép kiểm, thiếu ngày hạn hoặc chưa đọc được, nên chưa dám nói là ổn. Rê chuột vào từng ô để xem đang kiểm gì.';
  phu.push(khoiNay('Phạm vi kiểm soát', { phai: [e('span', {}, mang.length + ' lĩnh vực'), e('button', { cls: 'nut-i', title: giai, 'aria-label': 'Giải thích màu', 'aria-expanded': !!MO.giai, on: () => { MO.giai = !MO.giai; veNay(); } }, IC('i'))] }, MO.giai ? e('p', { cls: 'nho' }, giai) : null,
    e('div', { cls: 'nay-mang', role: 'group', 'aria-label': 'Tình trạng từng lĩnh vực' }, mang.map(x => e('button', { cls: 'mg-' + x.muc, title: cheChu(x.tip), on: () => { S.nay = false; S.che = 'toan'; chonMang(x.m); } }, IC(x.m.ic), e('b', {}, x.m.ten), e('span', {}, x.chu[0].toUpperCase() + x.chu.slice(1)))))));
  $('nay').replaceChildren(e('div', { cls: 'nay-viec' }, viec), e('div', { cls: 'nay-phu' }, phu)); $('nay').scrollTop = y;
  pxTai('vg', baoTiem().v.filter(x => x.ma).map(pxViec), x => x.muc !== 'vang');
}
// cột phải của màn Hôm nay: hạn và thứ chưa có dữ liệu. Ngày hết hạn sửa được ngay tại đây, ghi vào đúng sổ chứng từ của Văn phòng
const bamSua = id => () => { S.sua = S.sua === id ? null : id; S.suaNgay = S.suaCu = null; document.activeElement && document.activeElement.blur(); ve(); };
function suaHan(id, ngay, khongHan) {
  const o = e('input', { type: 'date', 'aria-label': 'Ngày hết hạn', value: S.suaNgay == null ? ngay || '' : S.suaNgay }), cuHan = S.suaCu == null ? ngay || '' : S.suaCu, gui = async (b, a) => { b.disabled = true; try { await goi('vpSua', { id, cu_han: cuHan, ...a }); S.sua = null; b.blur(); window.MF_NUT.toast('Đã lưu', { loai: 'ok' }); await taiHan(1); ve(); } catch (x) { b.disabled = false; if (HET.test(x.message)) return hetPhien(); window.MF_NUT.bao('Chưa lưu được: ' + x.message, false); if (/sửa ở chỗ khác/.test(x.message)) { S.sua = null; await taiHan(1); ve(); } } };
  o.addEventListener('input', () => { if (S.suaNgay == null) S.suaCu = ngay || ''; S.suaNgay = o.value; });   // tự làm mới vẽ lại cột này: ngày đã chọn mà chưa lưu vẫn còn
  return e('div', { cls: 'sua-han' }, o, e('div', { cls: 'hangNut' }, e('button', { cls: 'chinh', on: x => o.value ? gui(x.currentTarget, { het_han: o.value }) : window.MF_NUT.bao('Chọn ngày trước đã', false) }, 'Lưu ngày'), khongHan ? e('button', { cls: 'nutp', on: x => gui(x.currentTarget, { nghia_vu: 'Không có hạn' }) }, 'Không có hạn') : null, e('button', { cls: 'nutp', on: () => { S.sua = null; ve(); } }, 'Thôi')));
}
function benNay() {
  const cu = S.han, anh = new Set(viecAnh().map(x => x.id)), xa = MO.han90 ? 90 : 30, h = [], bam = bamSua;
  const giay = hanGiay(false).map(x => ({ ...x, ct: ctCua(x.id), on: () => moMan('bo', 'anh', noi(linkHan(x))) }));
  const viec = congViec().filter(x => x.han && x.tt !== 'theo' && !x.anh && !anh.has(x.id)).map(x => ({ id: x.id, ten: x.ten, ngay: x.han, con: conLai(x.han), viec: x.ke, on: () => moCV(x.id) }));
  const ds = giay.concat(viec).sort((a, b) => a.con - b.con), hien = ds.filter(x => x.con <= xa || x.thue), them = ds.length - hien.length;
  const thu = n => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(n + 'T12:00').getDay()];
  h.push(khoiNay('Hạn ' + xa + ' ngày tới', { ic: 'lich', so: hien.length }, !cu && !hien.length ? e('p', {}, S.hanHong ? 'Chưa đọc được sổ hạn. Trang tự thử lại sau một phút.' : 'Đang đọc sổ…') : hien.length ? e('ul', { cls: 'nay-ds nay-han' }, hien.map(x => e('li', {}, e('button', { cls: 'than', on: x.ct ? bam(x.id) : x.on }, e('span', { cls: 'ngay' }, e('b', {}, dmy(x.ngay)), x.con < 0 ? 'trễ' : thu(x.ngay)), e('span', { cls: 'chu' }, x.ten, x.viec ? e('small', {}, x.viec) : null), IC('phai', 'mui')), x.ct && S.sua === x.id ? suaHan(x.ct, x.ngay) : null))) : e('p', {}, hanHong() ? 'Chưa đọc được đủ sổ hạn, chưa biết còn hạn nào không.' : 'Không có hạn nào.'),
    MO.han90 || them ? e('button', { cls: 'chuNut', on: () => { MO.han90 = !MO.han90; ve(); } }, MO.han90 ? 'Chỉ xem 30 ngày' : 'Xem tới 90 ngày, thêm ' + them, IC('phai')) : null));
  const o = (ten, phu, on, them2) => e('li', {}, e(on ? 'button' : 'div', { cls: 'than', ...(on ? { on } : {}) }, IC(on ? icViec({ ten }) : 'canh', 'dau-dong'), e('span', { cls: 'chu' }, ten, e('small', {}, phu)), on ? IC('phai', 'mui') : null), them2);
  const thieu = ((cu || {}).thieu || []).map(x => o(x.ten, /giấy phép|chứng nhận/i.test(x.ten) ? 'Chưa rõ có thời hạn hay không' : 'Thiếu ngày hết hạn', x.tc ? () => moMan('bo', 'anh', '/van-phong/#tc') : bam('t' + x.id), !x.tc && S.sua === 't' + x.id ? suaHan(x.id, '', !x.co_viec) : null));
  const hong = [...new Set([...((cu || {}).hong || []), ...(S.hanHong ? ['Hạn và sổ chứng từ'] : []), ...(H.phHong ? ['Doanh thu'] : []), ...(H.caHong ? ['Chốt ca'] : []), ...(H.mayHong ? ['Máy booth'] : []), ...(TQ.T.hvHong ? ['Hoà vốn tháng'] : []), ...(H.vcHong ? ['Người trong ca'] : []), ...(S.vpHong ? ['Việc của Văn phòng'] : []), ...(S.thieu || []), ...baoTiem().doc, ...(S.noi === 'khong' ? ['Số từ máy chủ'] : [])])];
  if (hong.length) thieu.unshift(o('Chưa đọc được: ' + hong.join(', '), 'Tự thử lại, chưa đọc được thì đừng coi là ổn.'));
  const cv = congViec(), dem = t => cv.filter(x => x.tt === t).length;
  h.push(khoiNay('Chưa có dữ liệu', { ic: 'xu', so: thieu.length }, thieu.length ? e('ul', { cls: 'nay-ds' }, thieu) : e('p', {}, cu ? 'Không thiếu gì.' : 'Đang kiểm…'),
    e('button', { cls: 'chuNut moi-viec', on: () => { S.ds = true; ve(); cuonDau(); } }, IC('ds'), 'Mọi việc: ' + dem('lam') + ' đang làm, ' + dem('len') + ' sắp lên, ' + dem('theo') + ' theo dõi', IC('phai'))));
  return h;
}
// Ẩn tiền: số tiền nằm trong câu ("lệch tiền mặt −60.000đ", "khoảng 5,2 triệu") cũng bọc lại để mờ theo, dù câu đó vẽ từ đâu
// Nhận cả VND, USD, "10.20 / 10 USD", "1tr2", "$5" và số có dấu chấm hàng nghìn không kèm đơn vị
const NHOM3 = '\\d{1,3}(?:[ \\u00a0]\\d{3})+(?!\\d)(?:[.,]\\d+)?', SO_T = '\\d[\\d.,]*';   // 1 234 567 và 1.234.567. Chữ dính liền trước số (2x500 000) che luôn cả cụm, trừ CN3 500 000
const TIEN = new RegExp(`[−+-]?(?:\\$|usd|vnd)\\s?(?:${NHOM3}|${SO_T})|(?:[−+-]?\\b(?!cn\\d)(?:\\w*[a-z_])?${NHOM3}|[−+-]?${SO_T})(?:\\s?\\$|(?:\\s?\\/\\s?(?:${NHOM3}|${SO_T}))?\\s?(?:đồng(?!\\s+hồ)|triệu|nghìn|ngàn|tỷ|đ|₫|vnđ|vnd|usd|k(?!m)|tr\\d*)(?![\\p{L}\\d]))|[−+-]?\\d{1,3}(?:\\.\\d{3})+(?![\\d.]*\\d)`, 'giu'), cheChu = t => $('app').classList.contains('an') ? t.replace(TIEN, '•••') : t;
// chữ trong ô giao việc lúc đang ẩn tiền: số thay bằng ••• kèm 18 ký tự không thấy được, gồm mã riêng của lần mở trang này và số thứ tự. Anh xoá hay đảo câu thì số nào vẫn về đúng chỗ số đó
// Chép sang tab khác, dán sau khi tải lại, xoá dở một chỗ che: không tra ra số thì ở lại là •••, guiGiao không cho gửi. Không bao giờ đổi thành số khác
const KHUAT = '\u200b\u200c\u200d\u2060', SO_CHE = [], MA_TRANG = crypto.getRandomValues(new Uint32Array(1))[0] % 2 ** 24;
const maChe = n => (MA_TRANG * 4096 + n).toString(4).padStart(18, '0').replace(/\d/g, x => KHUAT[x]);
const cheGiao = t => $('app').classList.contains('an') ? t.replace(TIEN, m => SO_CHE.length > 4094 ? '•••' : '•••' + maChe(SO_CHE.push(m))) : t;
const traTien = t => t.replace(/•••([\u200b\u200c\u200d\u2060]{18})/g, (m, n) => { const k = parseInt([...n].map(x => KHUAT.indexOf(x)).join(''), 4); return Math.floor(k / 4096) === MA_TRANG && SO_CHE[k % 4096 - 1] || '•••'; }).replace(/•*[\u200b\u200c\u200d\u2060]{2,}/g, '•••');
const cheDo = t => /••/.test(t) || ($('app').classList.contains('an') && SO_CHE.length > 0 && t.replace(/^[ \t]*•(?=\s)/gm, '').includes('•'));   // còn chỗ che chưa trả lại được số. Một dấu • ở đầu dòng là gạch đầu dòng bình thường
function bocTien(goc) {   // dùng search, không dùng test: test nhớ vị trí cũ, matchAll bỏ sót số tiền và vẽ lại mãi không dừng
  const w = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) { const n = w.currentNode; if (n.data.search(TIEN) >= 0 && !n.parentElement.closest('.tien,select,textarea,svg')) l.push(n); }
  l.forEach(n => { const s = document.createElement('span'); let i = 0; for (const m of n.data.matchAll(TIEN)) { s.append(n.data.slice(i, m.index), e('span', { cls: 'tien' }, m[0])); i = m.index + m[0].length; } s.append(n.data.slice(i)); n.replaceWith(s); });
}
['nay', 'ben', 'tay', 'nh'].forEach(id => new MutationObserver(() => bocTien($(id))).observe($(id), { childList: true, subtree: true }));
let LUC_HAN = 0;
async function taiHan(ep) { if (HEP.matches || (!ep && Date.now() - LUC_HAN < 18e5)) return; LUC_HAN = Date.now(); try { S.han = await goi('bdNay'); S.hanHong = false; } catch (x) { LUC_HAN = 0; if (HET.test(x.message)) return hetPhien(); S.hanHong = true; } veGiu(); }

/* ---------- thanh trên, thanh dưới ---------- */
// 25/12 (Hào): số cũ (chốt ca hôm qua, máy đã báo) đứng yên cả ngày nên không ai nhìn. Giờ là số của hôm nay, tự làm mới 2 phút một lần, bấm số nào mở đúng tab đó.
// Doanh thu tính y hệt thẻ Doanh thu ở Tổng quan (tinh-tq.js).
const NG = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), lui = n => { const d = new Date(); d.setDate(d.getDate() - n); return NG(d); };
const H = { ds: null, may: null, vc: null, cfg: null, luc: 0, thu: 0, lucVc: 0, caHong: false, vcHong: false, phHong: false, mayHong: false, lucMay: 0, luot: 0, soVe: 0, mayVe: 0 };   // luc = giờ của số đang hiện, thu = lần gọi gần nhất
const TQ = MFBD_TQ({ e, goi, H, khoi: (...a) => khoiNay(...a), IC, ve: () => { veSo(); veNay(); }, giu: () => veGiu(), an: () => $('app').classList.contains('an'), mo: (t, d) => { moTab(t); locTab(t, d); } });
function trongGioMo() { const d = new Date(), p = d.getHours() * 60 + d.getMinutes(), g = ((H.cfg || {}).gio_mo_cua || []).find(x => x.thu.includes(d.getDay())); return !!g && p >= g.mo + 15 && p < g.dong; }
function soNay() {   // tính từ dữ liệu đã tải; không gọi máy chủ
  const r = {}, nay = lui(0), qua = lui(1), bay = gioSo(H.luc);
  if (H.ds) { const cua = (n, gio) => gom(H.ds.filter(p => p.luc.slice(0, 10) === n && (!gio || p.luc.slice(11, 19) <= gio))), a = cua(nay), b = cua(qua, bay);
    r.dt = a.dt; r.n = a.n; r.pt = b.n >= 5 && b.dt > 0 && !H.caHong && Date.now() - H.luc <= CU && !kyThieu(kyCua('nay', nay, bay), soDo(H.cfg).cn.map(c => c.live)).tien ? Math.round((a.dt - b.dt) / b.dt * 100) : null; r.luc = H.luc; if (!a.dt && !a.n) { const q = cua(qua); r.qua = q.dt; r.nQua = q.n; } }
  if (H.may && H.cfg) { const sd = soDo(H.cfg), ds = H.may.filter(m => sd.cn.some(c => c.live && c.phong.includes(m.phong))), mo = trongGioMo();
    r.tong = ds.length; r.chay = ds.filter(m => m.phut >= 0 && m.phut <= 10).length; r.hong = mo ? ds.filter(m => m.phut < 0 || m.phut > 10 || m.loi).map(m => m.phong.replace(/^The /, '').replace(' - Grunge', '')) : []; r.mo = mo; }
  if (H.vc) { r.nguoi = 0; r.thieu = []; H.vc.forEach(c => { const l = c.dang ? c.dang.ds : [], vao = l.filter(x => x.dangCa).length + c.ngoai.length; r.nguoi += vao; if (!c.dang || Date.now() < c.dang.bd + 9e5) return;
    const chua = l.filter(x => x.st === 'chua' && x.tt !== 'ĐK').length; if (!vao) r.thieu.push([c.cn + ' chưa ai vào ca', 'do']); else if (chua) r.thieu.push([c.cn + ' thiếu ' + chua + ' người', 'cam']); }); r.thieu.sort((a, b) => (a[1] === 'do' ? 0 : 1) - (b[1] === 'do' ? 0 : 1)); }
  return r;
}
function veSo() {
  const r = soNay(), h = [], o = (tab, so, chu, tip, c, ic) => h.push(e('button', { cls: 'o-so ' + (c || ''), 'data-tab': tab, title: tip, on: () => moTab(tab) }, IC(ic || { tq: 'xu', ph: 've', may: 'man', vc: 'nguoi' }[tab]), e('b', {}, ...[so].flat()), e('span', {}, chu)));
  if (r.dt != null) { const cho = r.qua != null, l = new Date(r.luc).toTimeString().slice(0, 5), cu = Date.now() - r.luc > CU || H.caHong;
    o('tq', [e('i', { cls: 'tien' }, tien(cho ? r.qua : r.dt)), !cho && r.pt != null ? e('small', { cls: r.pt < 0 ? 'xuong' : 'len' }, (r.pt < 0 ? '−' : '+') + Math.abs(r.pt) + '%') : null], cho ? 'Doanh thu hôm qua' : cu ? 'Doanh thu, số lúc ' + l : r.pt != null ? 'Doanh thu, so hôm qua' : 'Doanh thu hôm nay', (cho ? 'Hôm nay chưa có phiên nào.' : r.pt != null ? 'Hôm nay tới giờ này, so với hôm qua cùng giờ.' : H.caHong || cu ? 'Chưa so sánh.' : 'Hôm qua tới giờ này chưa đủ số để so sánh.') + (H.caHong ? ' Chưa đọc được Chốt ca, số có thể thiếu.' : '') + ' Cập nhật ' + l + '. Bấm để mở Tổng quan.', cu ? 'cam' : '');
    o('ph', String(cho ? r.nQua : r.n), cho ? 'phiên hôm qua' : 'phiên hôm nay', 'Cập nhật ' + l + '. Bấm để mở Phiên chụp.'); }
  if (r.tong) o('may', r.chay + '/' + r.tong, r.hong.length ? (r.hong.length > 1 ? r.hong.length + ' máy cần xem' : r.hong[0] + ' cần xem') : r.mo ? 'máy booth đang chạy' : 'máy booth đang bật', (r.hong.length ? 'Mất kết nối hoặc báo lỗi: ' + r.hong.join(', ') : r.mo ? 'Mọi máy đang báo về' : 'Ngoài giờ mở cửa, máy tắt là bình thường') + '. Bấm để mở Máy chụp.', r.hong.length ? 'do' : '');
  if (r.nguoi != null) { o('vc', String(r.nguoi), 'người trong ca', (r.thieu.length ? r.thieu.map(x => x[0]).join(', ') : 'Các chi nhánh đang có ca đều đủ người') + '. Bấm để mở Ca làm.', r.thieu.length ? r.thieu[0][1] : ''); if (r.thieu.length) h.push(e('button', { cls: 'o-so canh-ca ' + r.thieu[0][1], title: r.thieu.map(x => x[0]).join(', ') + '. Bấm để mở Ca làm.', on: () => moTab('vc') }, IC('canh'), e('span', {}, r.thieu[0][0] + (r.thieu.length > 1 ? ', thêm ' + (r.thieu.length - 1) : '')))); }
  $('so').replaceChildren(...h); const bao = viecThat(), do_ = bao.filter(x => x.muc === 'do').length; $('chuong').classList.toggle('co', !!do_); $('chuong').title = bao.length ? bao.length + ' cảnh báo từ máy chủ' + (do_ ? ', ' + do_ + ' việc gấp' : '') : 'Không có cảnh báo nào từ máy chủ';
}
// mở một tab của /booth với đúng kỳ, chi nhánh, máy đang xem ở màn Hôm nay (bộ lọc của mo-kem.js)
let LOC = 0;
async function locTab(t, d) { const n = ++LOC; for (let i = 0; i < 200 && n === LOC; i++) { const w = khungBooth(); if (w && w.kemDat && !CHO && tabDang() === t) { w.kemDat(t, d); return; } await new Promise(r => setTimeout(r, 100)); } }
Object.assign(window, { goi, esc: s => { const x = document.createElement('i'); x.textContent = s == null ? '' : s; return x.innerHTML.replace(/"/g, '&quot;'); }, bao: (t, ok) => { if (t) { if (ok === false || ok == null) window.MF_NUT.bao(t, false); else window.MF_NUT.toast(t, { loai: 'ok' }); } }, TOI: { vai: 'admin' }, vgMo: t => moTab(t), vgMoDuoc: t => !!t, cong: (s, n) => luiNgay(s, -n) });   // phuong-an.js, self-booth.js gọi các hàm này
const moTab = t => { S.cv = null; if (!L.id) S.che = 'toan'; if (t === 'tq') { if (!oTQ()) $('tq').click(); return; } moMan(THEO[t] || 'bo', 'anh', '/booth/#' + t); };
// đọc hỏng phần nào thì bật cờ hong phần đó (Phạm vi kiểm soát xám, cột phải nói ra), lượt sau thử lại. Máy booth hỏng quá 15 phút thì bỏ luôn số máy cũ
async function taiNay() {
  if (HEP.matches) return; const bay = Date.now(), thoi = () => null;
  if (bay - H.thu > 115e3) { H.thu = bay; const luot = ++H.luot;   // bỏ lượt cũ chỉ khi lượt mới hơn ĐÃ về. Lượt mới còn đang chờ thì cứ nhận, mạng chậm vẫn có số
    // trạng thái máy tính riêng: doanh thu hỏng thì máy vẫn có số mới, và ngược lại
    const may = goi('maySong').catch(thoi).then(m => { if (luot < H.mayVe) return; const cu = H.mayHong; H.mayHong = !m; if (m) { H.mayVe = luot; H.may = m; H.lucMay = Date.now(); } else if (Date.now() - H.lucMay > CU) H.may = null; if (cu !== H.mayHong) setTimeout(veGiu); });
    try { if (!H.cfg) H.cfg = await (await fetch('/cau-hinh/mirafilm.json', { cache: 'no-cache' })).json();
      const [ph, ca] = await Promise.all([goi('phien', { tu: lui(2), den: lui(0), gon: 1 }), goi('caChot', { tu: lui(2), den: lui(0) }).catch(thoi), may]); if (luot < H.soVe) return; H.soVe = luot; if (H.phHong) { H.phHong = false; setTimeout(veGiu); }
      if (H.caHong !== !ca) { H.caHong = !ca; setTimeout(veGiu); } if (H.caHong) H.thu = 0; H.moi = [ph, ca || (H.moi || [])[1] || []]; TQ.gop(); H.luc = Date.now(); veSo(); veNay(); TQ.tai(); }
    catch (x) { if (HET.test(x.message)) return hetPhien(); if (luot < H.soVe) return; H.thu = 0; if (!H.phHong) { H.phHong = true; veGiu(); } may.then(() => { veSo(); veNay(); }); } }
  TQ.taiHv();
  if (bay - H.lucVc > 595e3) { H.lucVc = bay; goi('vaoCaTQ', {}).then(d => { H.vc = d.nay || []; if (H.vcHong) { H.vcHong = false; veGiu(); } veSo(); veNay(); }, () => { H.lucVc = 0; H.vcHong = true; veGiu(); }); }
}
function veTay() {
  const p = Math.floor; $('tay').classList.toggle('trong', !S.ghim.length); $('tay').replaceChildren(e('b', {}, 'Anh ghim'), ...(S.ghim.length ? S.ghim.map(g => { const ph = p((Date.now() - g.luc) / 6e4); return e('div', { cls: 'viec' }, e('button', { on: () => { if (g.k.startsWith('c|')) { if (L.id) dong(); return moCV(g.k.slice(2)); } const id = NUT[g.nut] ? g.nut : 'bo'; if (g.k.startsWith('n|')) { S.cv = null; S.che = 'toan'; return chon(id, trongNha(g.link || '') ? noi(g.link) : undefined); } moViec({ k: g.k, nut: id, link: g.link }); } }, g.t, e('span', { cls: 'nho' }, '  ' + (NUT[g.nut] || NUT.bo).ten + ', ' + (ph < 60 ? ph + ' phút' : ph < 1440 ? p(ph / 60) + ' giờ' : p(ph / 1440) + ' ngày'))), e('button', { on: () => boGhim(g.k) }, 'Xong')); }) : []));
}
function ve() { $('app').classList.toggle('nay', S.nay); veTQ(); [...$('che').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.c === (S.che === 'toan' && S.xem === 'phan' ? 'phan' : S.che))); if (S.che !== 'toan') $('che').classList.add('mo-them'); veSo(); veNay(); veBen(); veTay(); veBD(); }
// 24/12 (Hào): bấm mục nào là mở luôn màn làm việc của mục đó, bản đồ thu sang trái. Ở "Đường đi" và "Hỏng ở đâu" thì bấm để xem đường nối, có nút mở màn làm việc.
const moLuon = () => !!L.id || S.che === 'toan' || S.che === 'lam';
function chon(id, u) {
  if (!u && L.id === id && S.nut === id && !S.viec) return; if (!u && !L.id && S.nut === id && !S.viec && !(moLuon() && man(id).anh)) return ve0();
  S.nut = id; S.viec = S.mang = null; if (!(moLuon() && moMan(id, L.vai, u))) ve(); $('ben').scrollTop = 0;
}
function moViec(x) { S.viec = x.k; S.nut = x.nut; S.cv = S.mang = null; S.che = 'toan'; if (!moMan(x.nut, 'anh', x.link && trongNha(x.link) ? noi(x.link) : undefined)) ve(); $('ben').scrollTop = 0; }
function chonMang(m) {  S.cv = null; S.mang = m; S.nut = null; S.viec = null; ve(); }
function ve0() {  S.ds = false; S.cv = null; S.nut = S.viec = S.mang = S.trieu = null; ve(); }
$('che').addEventListener('click', x => { let c = x.target.dataset.c; if (!c) return; if (c === 'them') { if (S.che === 'toan') return $('che').classList.toggle('mo-them'); c = 'toan'; } else if (c === 'toan' || c === 'phan') { S.xem = c === 'phan' ? 'phan' : 'nhanh'; luu('mfbd_kieu', c === 'phan' ? 'phan' : null); c = 'toan'; } $('che').classList.toggle('mo-them', c !== 'toan'); S.nut = c === 'hong' || c === 'toan' ? S.nut : null; S.viec = null; S.mang = null; S.cv = null; S.trieu = null; S.che = c; ve(); });
// ô tìm: tên mục, hoặc tên tab nằm trong mục đó
const trongNha = u => /^https:\/\/mirafilm\.vn\/(booth|van-phong)\/(#|$)/.test(u), noi = u => u.replace('https://mirafilm.vn', '');
const TAB_TEN = []; Object.keys(NUT).forEach(k => (NUT[k].link || []).filter(l => trongNha(l[1])).forEach(l => { const t = l[0].toLowerCase(); if (!Object.values(NUT).some(n => n.ten.toLowerCase() === t) && !TAB_TEN.some(x => x[0] === t)) TAB_TEN.push([t, k, noi(l[1]), l[0]]); }));
$('dsten').append(...TAB_TEN.map(x => e('option', { value: x[3] })));
const timMo = (k, u) => { S.nut = S.cv = null; if (!L.id) S.che = 'toan'; chon(k, u); $('tim').value = ''; };
$('tim').addEventListener('input', x => { const q = x.target.value.trim().toLowerCase(), k = q && Object.keys(NUT).find(i => NUT[i].ten.toLowerCase() === q), t = q && TAB_TEN.find(y => y[0] === q); if (k) timMo(k); else if (t) timMo(t[1], t[2]); });
$('tim').addEventListener('keydown', x => { if (x.key !== 'Enter') return; const q = x.target.value.trim().toLowerCase(), K = Object.keys(NUT), t = q && TAB_TEN.find(y => y[0].includes(q)), k = q && (K.find(i => NUT[i].ten.toLowerCase().includes(q)) || (t ? '' : K.find(i => (NUT[i].d + ' ' + (NUT[i].phong || '')).toLowerCase().includes(q)))); if (k) timMo(k); else if (t) timMo(t[1], t[2]); });
$('an').addEventListener('click', () => { const a = $('app').classList.toggle('an'); $('an').setAttribute('aria-pressed', a); $('an').title = a ? 'Hiện tiền' : 'Ẩn tiền'; $('an').setAttribute('aria-label', $('an').title); $('an').replaceChildren(IC(a ? 'matdong' : 'mat')); luu('mfbd_an', a ? '1' : ''); const dien = gvMo.value === GV.dien; gvMo.value = a ? cheGiao(gvMo.value) : traTien(gvMo.value); if (dien) GV.dien = gvMo.value; ve(); veNay(); });
$('to').addEventListener('click', () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => window.MF_NUT.bao(matchMedia('(pointer:coarse)').matches ? 'Máy này không cho mở toàn màn hình' : 'Bấm phím F11 để mở toàn màn hình', false)); });
document.addEventListener('keydown', x => { if (x.key !== 'Escape' || document.fullscreenElement) return; if (dau.querySelector('.them[open]')) return dongThem(); if (L.id) dong(); else ve0(); });
const quan = new ResizeObserver(() => veBD()); quan.observe($('bd'));

/* ---------- ghim: lưu trên máy chủ, máy khác mở cũng thấy ---------- */
const nhanGhim = d => { S.ghim = d.ghim; ve(); }, hongGhim = cu => x => { S.ghim = cu; ve(); if (HET.test(x.message)) hetPhien(); else window.MF_NUT.bao('Chưa lưu được ghim: ' + x.message); };
function ghim(g) { const cu = S.ghim; S.ghim = [...cu.filter(x => x.k !== g.k), g]; ve(); goi('bdGhim', { k: g.k, t: g.t, nut: g.nut, link: g.link }).then(nhanGhim, hongGhim(cu)); }
function boGhim(k) { const cu = S.ghim; S.ghim = cu.filter(x => x.k !== k); ve(); goi('bdGhim', { k, bo: true }).then(nhanGhim, hongGhim(cu)); }

/* ---------- anh tự tick việc Chờ anh ---------- */
function tick(x, kq) { const cu = S.congviec; S.congviec = cu.map(v => v.id === x.id ? { ...v, tt: kq ? 'lam' : 'cho', anh: kq ? { kq } : null } : v); veGiu();
goi('bdTick', { id: x.id, kq }).then(d => { nhanViec(d); veGiu();
  window.MF_NUT.toast(kq === 'xong' ? 'Đã ghi là anh làm xong' : kq ? 'Đã bỏ việc này' : 'Đã trả về Chờ anh', { loai: 'ok', hoanTac: kq ? () => tick(x, '') : null }); },
l => { S.congviec = cu; veGiu(); if (HET.test(l.message)) return hetPhien(); window.MF_NUT.bao('Chưa đổi được: ' + l.message, false); taiViec(); }); }

/* ---------- giao việc (30/12): một ô ở đầu danh sách việc, hoặc nút "Giao việc ở đây" trong từng mục ---------- */
const GV = { id: '', khoa: '', ai: 'claude', tay: false, dien: '', goc: '' };
const gvMo = e('textarea', { rows: '1', maxlength: '1000', placeholder: 'Giao một việc', 'aria-label': 'Giao một việc' }), gvHan = e('input', { type: 'date', 'aria-label': 'Hạn' }), gvMoHan = e('button', { type: 'button', cls: 'nutp', on: () => { GIAO.classList.add('co-han'); gvHan.focus(); try { gvHan.showPicker(); } catch (x) { /* máy cũ: gõ ngày */ } } }, 'Thêm hạn'),
  gvNut = e('select', { 'aria-label': 'Việc nằm ở phần nào' }, TANG.flatMap(t => t.mang ? t.mang.map(m => [m.ten, m.nut]) : [[t.ten, t.nut || []]]).map(([t, ks]) => e('optgroup', { label: t }, ks.map(k => e('option', { value: k }, NUT[k].ten))))),
  gvAi = e('div', { cls: 'che', role: 'group', 'aria-label': 'Ai làm' }, [['claude', 'Claude làm'], ['anh', 'Tôi tự làm']].map(([k, t]) => e('button', { type: 'button', 'data-ai': k, on: () => { GV.ai = k; veGiao(); } }, t))),
  gvGhi = e('p', { cls: 'nho' }), gvGui = e('button', { type: 'button', cls: 'chinh', on: () => guiGiao() }, 'Giao việc'),
  GIAO = e('div', { cls: 'giao' }, IC('goi', 'giao-ic'), gvMo, e('button', { type: 'button', cls: 'giao-vao', title: 'Giao việc', 'aria-label': 'Viết việc cần giao', on: () => gvMo.focus() }, IC('vao')), e('div', { cls: 'giao-them' }, gvAi, e('div', { cls: 'giao-o' }, gvNut, gvMoHan, gvHan), e('div', { cls: 'hangNut' }, gvGui, e('button', { type: 'button', cls: 'nutp', on: () => { xoaGiao(); ve(); } }, 'Thôi')), gvGhi));
// đoán phần của việc theo chữ anh gõ: tên phần trước, rồi mới tới bảng từ khoá
const doanNut = t => { const s = t.toLowerCase(), k = Object.keys(NUT).filter(i => s.includes(NUT[i].ten.toLowerCase())).sort((a, b) => NUT[b].ten.length - NUT[a].ten.length)[0]; return k || nutCuaViec('', t); };
function veGiao() {
  GIAO.classList.toggle('mo', S.gv || !!GV.id || !!gvMo.value.trim()); if (gvHan.value) GIAO.classList.add('co-han'); else if (!gvMo.value.trim()) GIAO.classList.remove('co-han'); [...gvAi.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.ai === GV.ai)); gvGui.textContent = GV.id ? 'Lưu' : GV.ai === 'anh' ? 'Thêm vào Chờ anh' : 'Giao việc';
  gvGhi.textContent = GV.id ? 'Đang sửa việc đã giao.' : GV.ai === 'anh' ? 'Việc nằm ở Chờ anh tới khi anh tick xong.' : 'Claude nhận khoảng ' + luotToi() + ', làm bản nháp rồi báo anh.'; gvMo.style.height = 'auto'; if (gvMo.scrollHeight) gvMo.style.height = gvMo.scrollHeight + 2 + 'px';
}
function xoaGiao() { S.gv = false; Object.assign(GV, { id: '', khoa: '', ai: 'claude', tay: false, dien: '', goc: '' }); gvMo.value = gvHan.value = ''; gvNut.value = 'bo'; veGiao(); }
gvMo.addEventListener('input', () => { if (!GV.tay) gvNut.value = doanNut(gvMo.value); veGiao(); }); gvNut.addEventListener('change', () => { GV.tay = true; });
gvMo.addEventListener('keydown', x => { if (x.key === 'Enter' && (x.ctrlKey || x.metaKey)) { x.preventDefault(); guiGiao(); } });
const moGiao = () => { S.gv = true; ve(); veGiao(); cuonDau(); gvMo.focus(); };
const nutGiao = id => e('button', { cls: 'nutp nut-giao', on: () => { if (GV.id || !gvMo.value.trim()) xoaGiao(); gvNut.value = id; GV.tay = true; moGiao(); } }, 'Giao việc ở đây');
const chuaNhan = x => !!x.giao && !x.anh && x.tt === (x.cua === 'anh' ? 'cho' : 'yc');
function suaGiao(x) { S.cv = null; if ((history.state || {}).viec) history.replaceState(null, ''); Object.assign(GV, { id: x.id, ai: x.cua === 'anh' ? 'anh' : 'claude', tay: true }); gvMo.value = cheGiao(x.mo || x.ten); gvHan.value = x.han || ''; gvNut.value = x.nut[0]; moGiao(); }
const nhanViec = (d, hoi) => { if (!d || !Array.isArray(d.viec)) throw new Error('máy chủ trả lời lạ, thử lại sau'); if (!hoi) LUOT_VIEC++; S.congviec = d.viec; S.ghim = d.ghim; S.vpHong = !!d.vpHong; ghiXem(); }, hongViec = t => l => { if (HET.test(l.message)) hetPhien(); else window.MF_NUT.bao(t + l.message, false); };
function rutViec(x) { goi('bdGiao', { id: x.id, rut: true }).then(d => { nhanViec(d); S.cv = null; ve(); window.MF_NUT.toast('Đã rút lại việc này', { loai: 'ok' }); }, hongViec('Chưa rút được: ')); }
async function guiGiao() {
  const mo = gvMo.value.trim(); if (mo.length < 4) { window.MF_NUT.bao('Gõ việc cần làm trước đã', false); gvMo.focus(); return; } if (gvGui.disabled) return; if (cheDo(traTien(mo))) { window.MF_NUT.bao('Có số tiền đang che bị sửa dở. Bấm Hiện tiền, gõ lại số đó rồi giao.', false); return; }
  const a = { mo: traTien(mo), nut: [gvNut.value], han: gvHan.value, ai: GV.ai, ...(GV.id ? { id: GV.id } : { ...(GV.goc && traTien(mo).includes(GV.gocTen) ? { goc: GV.goc } : {}), khoa: GV.khoa = GV.khoa || [...crypto.getRandomValues(new Uint8Array(16))].map(n => (n % 36).toString(36)).join('') }) }; gvGui.disabled = gvMo.readOnly = true; gvGui.textContent = 'Đang gửi…';   // khoá ô trong lúc gửi: chữ gõ thêm lúc này sẽ không tới máy chủ
  try { const d = await goi('bdGiao', a); nhanViec(d); const sua = !!GV.id; xoaGiao(); if (L.id || HEP.matches) ve(); else moCV(d.moi);
    window.MF_NUT.toast(sua ? 'Đã lưu' : a.ai === 'anh' ? 'Đã thêm vào Chờ anh' : 'Đã giao cho Claude', { loai: 'ok', hoanTac: sua ? null : () => rutViec({ id: d.moi }) }); }
  catch (l) { hongViec('Chưa giao được: ')(l); }   // chữ anh gõ còn nguyên trong ô
  finally { gvGui.disabled = gvMo.readOnly = false; veGiao(); }
}

/* ---------- chép mục đang xem để dán vào app Claude (thay ô chat, 24/12) ---------- */
function chuChoClaude() {
  const cv = congViec(), v = viecThat(), x1 = S.cv && cv.find(x => x.id === S.cv), d = [], id = S.nut || (x1 && x1.nut[0]);
  const dv = x => '- ' + x.t + (x.nd ? ' | ' + x.nd : '') + (x.lam ? ' | ' + x.lam : '') + (x.k.startsWith('l|') ? ' | mã lỗi ' + x.k.slice(2) : '');
  const dc = x => '- ' + x.ten + ' | ' + TT[x.tt] + (x.anh ? ' | ' + ANH[x.anh.kq] : '') + (x.han ? ' | ' + chuHan(x) : '') + (x.mo ? ' | Anh giao: ' + x.mo : '') + (x.can ? ' | Cần anh: ' + x.can : '') + (x.ke ? ' | Bước tiếp: ' + x.ke : '') + (Array.isArray(x.link) ? x.link.map(l => ' | ' + l.u).join('') : '');
  if (S.trieu != null && !S.nut) { const t = TRIEU[S.trieu]; d.push('Dấu hiệu anh đang thấy: ' + t.t, 'Các phần có thể hỏng: ' + t.n.map(k => NUT[k].ten).join(', ')); }
  else if (id) { const n = NUT[id]; d.push('Mục trên Bản đồ Mirafilm: ' + [TEN_TANG[id].ten, MANG[id] && MANG[id].ten, n.ten].filter(Boolean).join(' › ') + ' (mã ô ' + id + ')', n.d);
    if (n.can || n.dung) d.push('Dựa vào: ' + [...(n.can || []), ...(n.dung || [])].map(k => NUT[k].ten).join(', '));
    const viec = x1 ? [x1] : cv.filter(x => x.nut.includes(id) || x.ah.some(a => a.n === id)); if (viec.length) d.push('', 'Việc đang xử lý:', ...viec.map(dc));
    const bao = v.filter(x => x.nut === id); if (bao.length) d.push('', 'Máy chủ đang báo:', ...bao.map(dv)); }
  else d.push('Bản đồ Mirafilm', '', 'Việc đang xử lý:', ...cv.map(dc), '', 'Máy chủ đang báo:', ...v.map(dv));
  return d.concat('', 'Anh muốn: ').join('\n');
}
function nutChep() { return e('button', { cls: 'nutp', 'data-nut': 'tu-do', on: async x => { const b = x.currentTarget, t = chuChoClaude(); let ok = true;
  try { await navigator.clipboard.writeText(t); } catch (l) { const o = e('textarea', { style: 'position:fixed;top:0;opacity:0' }); o.value = t; document.body.append(o); o.select(); ok = document.execCommand('copy'); o.remove(); }
  b.textContent = ok ? 'Đã chép, dán vào Claude' : 'Máy không cho chép'; setTimeout(() => { b.textContent = 'Chép cho Claude'; }, 2500); } }, 'Chép cho Claude'); }

/* ---------- màn làm việc: bản đồ thu sang trái, màn thật mở bên phải ---------- */
const NV = (tab, seg) => ({ dt: 1, mau: 1, tab, seg });
const VAI = { anh: 'Của anh', ql: 'Quản lý', nv: 'Nhân viên', kh: 'Khách' };
// màn của quản lý, nhân viên, khách cho từng mục. Màn "Của anh" lấy từ link sẵn có của mục
const MAN = {
  lg: { ql: NV('tabDuyet', 'lgNoi'), nv: NV('tabLich') }, ca: { ql: NV('tabDuyet', 'dyNoi'), nv: NV('tabCa') }, cc: { nv: NV('tabChot') }, hdn: { nv: NV('tabHoiDap') }, tb: { nv: NV('tabTB') },
  ma: { nv: NV('tabUuDai') }, vql: { ql: NV('tabDuyet', 'vqlNoi') }, dn: { ql: NV('tabDuyet', 'vqlNoi') }, app_nv: { ql: NV('tabDuyet', 'vqlNoi'), nv: NV('tabCa') },
  dat: { kh: { dt: 1, that: 1, u: '/dat-lich/' } }, boc: { kh: { dt: 1, that: 1, u: '/lay-so/' } }, trang: { kh: { u: '/' } }
};
function man(id) { const m = {}, l = ((NUT[id] || {}).link || []).map(x => x[1]).filter(trongNha).map(noi), a = l.find(u => u.startsWith('/booth/')) || l[0]; if (a) m.anh = { u: a }; return Object.assign(m, MAN[id] || {}); }
// mọi màn của anh trong một mục (vd App máy booth: Máy chụp | Sổ lỗi | Bản app). "Trang /booth" và "Văn phòng ảo" liệt kê đủ tab đang có, nên tab mới thêm sau này vẫn mở được dù chưa có ô riêng
const khungBooth = () => { try { const w = F.booth && F.booth.contentWindow; return w && w.TOI && w.tabCo && w.gopCua ? w : null; } catch (x) { return null; } };
function cacMan(id) {
  const l = ((NUT[id] || {}).link || []).filter(x => trongNha(x[1])).map(x => [x[0], noi(x[1])]), k = id === 'bo' ? 'booth' : id === 'vpa' ? '/van-phong/' : '';
  try { const w = k && F[k] && F[k].contentWindow; if (w && w.TABS && (k !== 'booth' || w.TOI)) return (w.TOI && w.tabCo ? w.tabCo(w.TOI) : w.TABS).map(t => [t[1], (k === 'booth' ? '/booth/' : k) + '#' + t[0], (k === 'booth' && w.GOP && w.GOP[t[4]]) || t[3] || '']); } catch (x) { /* khung chưa nạp xong */ }
  return l;
}
const cacVai = id => { const m = man(id); return Object.keys(VAI).filter(k => m[k]); };
const THEO = {}; Object.keys(NUT).forEach(k => { const a = man(k).anh, h = a && /^\/booth\/#(\w+)/.exec(a.u); if (h && !THEO[h[1]]) THEO[h[1]] = k; }); Object.keys(NUT).forEach(k => (NUT[k].link || []).forEach(l => { const h = /\/booth\/#(\w+)/.exec(l[1]); if (h && !THEO[h[1]]) THEO[h[1]] = k; }));
Object.entries({ tq: 'bo', ph: 'pb', ds: 'ds', dv: 'worker', may: 'may', loi: 'app_booth' }).forEach(([t, k]) => { if (NUT[k]) THEO[t] = k; });   // tab /booth → mục trên bản đồ

const L = { id: null, vai: null, u: '' }, F = {}; let DICH = '', CHO = false, luot = 0;
const dau = e('div', { cls: 'lv-dau' }), mans = e('div', { cls: 'lv-man', role: 'group', 'aria-label': 'Các màn của mục này' }), ghi = e('div', { cls: 'lv-ghi' }), khung = e('div', { id: 'khung' });
// mở kèm: khung /booth thứ hai bên cạnh, mục đang làm giữ nguyên (booth/mo-kem.js gọi qua __bd.moKem)
const kemTen = e('b', {}), kemGhi = e('p', { cls: 'kem-ghi' }), kemRong = e('button', { cls: 'nutp', on: () => { const r = $('app').classList.toggle('kem-rong'); kemRong.textContent = r ? 'Chia đôi' : 'Mở rộng'; } }, 'Mở rộng');
const kem = e('section', { id: 'kem', 'aria-label': 'Màn mở kèm' }, e('div', { cls: 'kem-dau' }, kemTen, e('div', { cls: 'phai' }, kemRong, e('button', { cls: 'nutp', on: () => dongKem() }, 'Đóng'))), kemGhi);
$('app').append(e('section', { id: 'lam', 'aria-label': 'Màn làm việc' }, dau, ghi, e('div', { id: 'doi' }, khung, kem)));
Object.keys(O).forEach(k => { O[k].dataset.id = k; O[k].title = NUT[k].ten; });

// 25/12 (Hào): bản đồ thu nhỏ còn lại toàn thẻ không chữ, không hình dung được đang nối với cái gì. Lúc làm việc cột trái chỉ vẽ mục đang mở và các phần nối trực tiếp với nó, có tên; bên dưới là danh sách để sang mục khác.
const tabDang = () => (/^\/booth\/#(\w+)/.exec(L.u || '') || [])[1] || '';
const tieu = () => L.id === 'bo' && NUT[THEO[tabDang()]] ? THEO[tabDang()] : L.id;   // đang ở "Trang /booth": theo tab đang mở
const NHOM = TANG.flatMap(t => t.mang ? t.mang.map(m => ({ id: 'm-' + m.id, ten: m.ten, nut: m.nut })) : [{ id: 't-' + t.id, ten: t.ten, nut: t.nut || [] }]), MO = {}; let HETN = '';
function veRay() {
  const id = tieu(), n = NUT[id], v = viecThat(), cv = congViec(), tq = oTQ(), h = [], ben = $('ben'), y = ben.scrollTop;
  const bao = k => { const c = v.filter(x => x.nut === k), l = cv.find(x => x.nut.includes(k)); return c.length ? e('i', { cls: 'dem ' + c[0].muc, title: c.length + ' việc cần xử lý' }, c.length) : l ? e('i', { cls: 'cham-cv tt-' + l.tt, title: cheChu(TT[l.tt] + ': ' + l.ten) }) : null; };
  const nut = k => e('button', { cls: 'di' + (k === L.id ? ' on' : ''), 'data-id': k, on: () => { S.nut = S.cv = null; chon(k); } }, e('span', {}, NUT[k].ten), bao(k));
  const day = (ten, ks, c) => { if (!ks.length) return null; const het = HETN === id + c, l = het || ks.length <= 6 ? ks : ks.slice(0, 5); return e('div', { cls: 'nhanh ' + c }, e('h3', {}, ten), e('div', { cls: 'cacNut' }, l.map(nut), l.length < ks.length ? e('button', { cls: 'di them', on: () => { HETN = id + c; veRay(); } }, 'Còn ' + (ks.length - l.length) + ' phần nữa') : null)); };
  const viec = S.viec && v.find(x => x.k === S.viec);
  if (viec) h.push(e('div', { cls: 'o' }, e('b', { cls: 'muc ' + viec.muc }, viec.t), viec.nd ? e('small', {}, viec.nd) : null, viec.lam ? e('div', {}, viec.lam) : null));
  if (S.gv) h.push(GIAO);
  if (tq) { const cho = cv.filter(x => x.tt === 'cho');   // việc gấp đã nằm đầu trang Tổng quan, ở đây chỉ nhắc việc đang chờ anh
    h.push(e('h2', {}, 'Đang chờ anh'), cho.length ? e('ul', { cls: 'ds' }, cho.slice(0, 4).map(x => e('li', {}, e('button', { on: () => moV(x) }, x.ten, x.can || x.ke || x.mo ? e('small', {}, x.can || x.ke || x.mo) : null)))) : e('p', {}, 'Không có việc nào chờ anh.'), cho.length > 4 ? e('button', { cls: 'di them', on: () => { MO['n-cho'] = 1; S.ds = true; dong(); } }, 'Xem đủ ' + cho.length + ' việc') : null); }
  else { const tren = [...new Set([...(n.can || []), ...(n.dung || [])])], duoi = [...new Set((DUNG_BOI[id] || []).map(x => x[0]))], kemK = KEM.mo && THEO[KEM.tab];
    h.push(e('div', { cls: 'soDo' }, day('Dựa vào', tren, 'tren'), e('div', { cls: 'giua', 'data-giua': id }, e('small', {}, (MANG[id] || TEN_TANG[id]).ten), e('b', {}, n.ten), bao(id)), day('Ảnh hưởng tới', duoi, 'duoi')), kemK && kemK !== id ? e('div', { cls: 'kemO' }, 'Đang mở kèm: ' + NUT[kemK].ten) : null, S.gv ? null : nutGiao(id));
    const lv = cv.filter(x => x.nut.includes(id) || x.ah.some(a => a.n === id)), vn = v.filter(x => x.nut === id && x.k !== S.viec);
    if (vn.length) h.push(...muc('Đang cần xử lý', dsViec(vn))); if (lv.length) h.push(...muc('Việc đang xử lý ở đây', dsCV(lv)));
    const hong = [n.kiem && ['Kiểm tra: ', n.kiem], n.hong && ['Chuyện gì xảy ra: ', n.hong], n.lam && ['Làm ngay: ', n.lam]].filter(Boolean);
    if (hong.length) h.push(e('details', { cls: 'gap', 'data-g': 'hong', ...(MO.hong ? { open: '' } : {}) }, e('summary', {}, 'Nếu phần này hỏng'), hong.map(([a, b]) => e('p', {}, e('b', {}, a), b)))); }
  h.push(e('h3', { cls: 'diToi' }, 'Đi tới'), ...NHOM.map(g => { const co = g.nut.includes(id) && !tq, mo = MO[g.id] == null ? co : MO[g.id], dem = v.filter(x => g.nut.includes(x.nut)); return e('details', { cls: 'gap', 'data-g': g.id, ...(mo ? { open: '' } : {}) }, e('summary', {}, e('span', {}, g.ten), dem.length ? e('i', { cls: 'dem ' + dem[0].muc }, dem.length) : null), e('div', { cls: 'cacNut' }, g.nut.map(nut))); }));
  ben.replaceChildren(...h.filter(Boolean)); ben.scrollTop = y;
}
// nhớ nhóm anh tự mở, đóng: bấm vào dòng tiêu đề mới tính, vẽ lại không tính
$('ben').addEventListener('click', x => { const m = x.target.closest('summary'), d = m && m.parentNode; if (d && d.dataset.g) MO[d.dataset.g] = !d.open; });

// app NV với dữ liệu mẫu: khung cách ly (sandbox, không cùng địa chỉ) nên không đọc được phiên đăng nhập, không ghi được gì lên máy chủ hay vào máy này
const MO_DAU = v => `<base href="${location.origin}/nhan-vien/"><script>(function(){var kho=function(d){return{getItem:function(k){return k in d?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}};
Object.defineProperty(window,'localStorage',{value:kho({mfdemo_vai:'${v}'})});Object.defineProperty(window,'sessionStorage',{value:kho({})});try{Object.defineProperty(navigator,'serviceWorker',{value:{addEventListener:function(){},ready:new Promise(function(){}),register:function(){return Promise.reject(new Error('Màn mẫu'))}}})}catch(e){}
var lay=window.fetch;window.fetch=function(u,o){return/^(https?:\\/\\/api\\.|https:\\/\\/script\\.google)/.test(String(u&&u.url||u))?Promise.reject(new Error('Màn mẫu không gọi máy chủ')):lay(u,o)};
['pushState','replaceState'].forEach(function(k){history[k]=function(){}});
addEventListener('message',function(m){if(m.source!==parent||!m.data||!m.data.mfTab)return;var n=0,t=setInterval(function(){var th=document.getElementById('thanh');if(++n>80)return clearInterval(t);if(!window.chonTabNV||!th||th.classList.contains('an'))return;clearInterval(t);window.chonTabNV(m.data.mfTab);var q=m.data.seg&&document.querySelector('#segQL [data-q="'+m.data.seg+'"]');if(q)q.click()},100)});
})()<\/script><style>body>div:has([data-v=ql]){display:none!important}*{scrollbar-width:thin}html{scrollbar-color:rgba(212,169,94,.35) #140202}</style><script src="luong-mau.js"><\/script><script src="demo-mock.js"><\/script>`;
async function khungMau(v) {
  const h = await (await fetch('/nhan-vien/', { cache: 'no-cache' })).text(), i = h.indexOf('<script'); if (i < 0) throw new Error('Không đọc được app nhân viên');
  const f = e('iframe', { title: 'App nhân viên, dữ liệu mẫu', sandbox: 'allow-scripts allow-forms allow-modals' }); f.srcdoc = h.slice(0, i) + MO_DAU(v) + h.slice(i);
  return new Promise(r => { f.addEventListener('load', () => r(f), { once: true }); khung.append(f); });
}
const hienKhung = f => { [...khung.children].forEach(x => x.classList.toggle('hien', x === f)); };
function khungThat(ten, u) {
  if (F[ten]) return F[ten]; const f = F[ten] = e('iframe', { title: 'Màn làm việc', src: u, allow: 'clipboard-write; fullscreen' });
  f.addEventListener('load', () => { if (ten === 'booth') noiBooth(); else if (L.id) veDau(); }); khung.append(f); return f;
}
// /booth nạp một lần rồi giữ lại: đổi mục là đổi tab bên trong, không phải chờ nạp lại
async function noiBooth() {
  const n = ++luot; CHO = true;
  for (let i = 0; i < 600; i++) {
    if (n !== luot || !F.booth) return; const w = F.booth.contentWindow; let co = false; try { co = !!(w.TOI && w.tab); } catch (x) { co = false; }
    if (co) { if (w.location.hash !== (DICH === 'tq' ? '' : '#' + DICH)) w.tab(DICH); CHO = false; if (L.id) veDau(); return; }
    await new Promise(r => setTimeout(r, 100));
  }
  CHO = false;
}
function theoTab(t) { const k = THEO[t] || 'bo'; if (CHO || !L.id || L.vai !== 'anh' || !(L.u || '').startsWith('/booth/')) return; DICH = t; L.u = '/booth/#' + t; if (k !== L.id && L.id !== 'bo' && !cacMan(L.id).some(x => x[1] === L.u)) { L.id = k; S.nut = k; S.cv = S.viec = S.mang = null; history.replaceState(null, '', '#' + k); ve(); } veDau(); }
async function hien() {
  dongKem();
  const m = L.u ? { u: L.u } : man(L.id)[L.vai], n = L.id + L.vai; khung.className = m.dt ? 'dt' : ''; luot++; CHO = false;
  ghi.replaceChildren(...(m.mau ? ['Màn này chạy bằng dữ liệu mẫu. Bấm thử thoải mái, không đụng tới số thật.'] : m.that ? ['Đây là trang thật của khách. Gửi đơn ở đây là có đơn thật.'] : []));
  if (m.mau) { const ten = 'mau-' + L.vai; hienKhung(null); if (!F[ten]) { ghi.append(' Đang mở…'); F[ten] = khungMau(L.vai); }
    try { const f = await F[ten]; if (L.id + L.vai !== n) return; if (ghi.childNodes.length > 1) ghi.lastChild.remove(); hienKhung(f); f.contentWindow.postMessage({ mfTab: m.tab, seg: m.seg }, '*'); }
    catch (x) { delete F[ten]; if (L.id + L.vai === n) ghi.replaceChildren('Chưa mở được màn mẫu: ' + x.message + '. Bấm lại mục này để thử lần nữa.'); } return; }
  if (m.u.startsWith('/booth/')) { DICH = m.u.split('#')[1] || 'tq'; const moi = !F.booth; hienKhung(khungThat('booth', '/booth/#' + DICH)); CHO = true; if (!moi) noiBooth(); return; }
  const ten = m.u.split('#')[0], f = khungThat(ten, m.u); if (f.dataset.u && ten === '/van-phong/') { const w = f.contentWindow, h = m.u.split('#')[1] || 'hn'; try { if (w.tab) w.tab(h); else w.location.replace(m.u); } catch (x) { f.src = m.u; } } else if (f.dataset.u && f.dataset.u !== m.u) f.contentWindow.location.replace(m.u); f.dataset.u = m.u; hienKhung(f);
}
// ---------- mở kèm ----------
const KEM = { mo: false, tab: '', viec: null, f: null };
const kemDuoc = () => !!L.id && L.vai === 'anh' && innerWidth > 1000;
function kemSang() { if (L.id && !S.cv) veRay(); }
function kemTab(t) { KEM.tab = t; let ten = ''; try { ten = (F.booth.contentWindow.TABS.find(x => x[0] === t) || ['', ''])[1]; } catch (x) { ten = ''; } kemTen.textContent = ten; kemSang(); }
async function kemGui() {   // khung nạp xong (hoặc tự nạp lại) → mở đúng chỗ vừa bấm
  const v = KEM.viec; if (!v) return;
  for (let i = 0; i < 600; i++) { if (v !== KEM.viec || !KEM.f) return; const w = KEM.f.contentWindow; let co = false; try { co = !!w.KEM_SAN; } catch (x) { co = false; } if (co) { w.kemDat(v[0], v[1]); return; } await new Promise(r => setTimeout(r, 100)); }
}
function moKem(t, d) {
  if (!kemDuoc()) return false;
  if (!KEM.f) { KEM.f = e('iframe', { name: 'mfkem', title: 'Màn mở kèm', src: '/booth/', allow: 'clipboard-write; fullscreen' }); KEM.f.addEventListener('load', kemGui); kem.append(KEM.f); }
  KEM.mo = true; KEM.viec = [t, d || {}]; kemGhi.textContent = (d || {}).ghi || ''; $('app').classList.add('co-kem'); kemTab(t); kemGui(); return true;
}
function dongKem() { if (!KEM.mo) return; KEM.mo = false; KEM.viec = null; $('app').classList.remove('co-kem', 'kem-rong'); kemRong.textContent = 'Mở rộng'; kemSang(); }
window.__kem = { tab: kemTab };
// 25/12 (Hào): Tổng quan không phải một ô trên bản đồ nên có nút riêng ở đầu trang. Bấm là mở, bấm lần nữa thì về đúng màn đang làm trước đó
// tải lại trang (hoặc trang tự nạp bản mới) thì về đúng tab đang xem, không chỉ đúng mục. Nhớ trong thẻ trình duyệt này
const nhoCho = () => { try { sessionStorage.setItem('mfbd_cho', JSON.stringify(L.id && L.vai === 'anh' && L.u ? { id: L.id, u: L.u, nay: S.nay } : {})); } catch (x) { /* trình duyệt chặn lưu */ } }, docCho = () => { try { return JSON.parse(sessionStorage.getItem('mfbd_cho')) || {}; } catch (x) { return {}; } };
const oTQ = () => L.vai === 'anh' && !!L.id && L.u === '/booth/#tq'; let TRUOC = null;
const veTQ = () => { const t = oTQ(); nhoCho(); $('tq').setAttribute('aria-pressed', t); $('nn').setAttribute('aria-pressed', S.nay && !t); $('nb').setAttribute('aria-pressed', !S.nay && !t); };
$('tq').addEventListener('click', () => { S.cv = null;
  if (oTQ()) { const t = TRUOC; TRUOC = null; if (!t || !moMan(t.id, t.vai, t.vai === 'anh' ? t.u : undefined)) dong(); return; }
  TRUOC = L.id ? { id: L.id, vai: L.vai, u: L.u } : null; if (!L.id) S.che = 'toan'; moMan('bo', 'anh', '/booth/#tq'); });
// 25/12 (Hào): tên mục, các tab và nút gói trong MỘT hàng để nhường chỗ cho nội dung. Mục nhiều tab ("Trang /booth", Văn phòng) thì tên mục là ô chọn tab
function veDau() {
  veTQ(); if (!S.cv) veRay(); const id = L.id, v = cacVai(id), m = L.u ? { u: L.u } : man(id)[L.vai], cm = L.vai === 'anh' ? cacMan(id) : [], k = 'n|' + id, ghimRoi = S.ghim.some(g => g.k === k);
  // các tab cùng nhóm của /booth (hàng nút trong trang được ẩn khi mở từ bản đồ) lên chung hàng này
  const w = m && (m.u || '').startsWith('/booth/') && khungBooth(), anhEm = w && !m.mau ? w.tabCo(w.TOI).filter(t => t[4] && t[4] === w.gopCua(tabDang())).map(t => [t[1], '/booth/#' + t[0]]) : [], hang = (cm.length > 5 ? [] : cm).filter(x => !anhEm.some(y => y[1] === x[1])); hang.unshift(...anhEm);
  const doi = u => { const t = (/^\/booth\/#(\w+)/.exec(u) || [])[1]; if (t && id !== 'bo' && !cm.some(x => x[1] === u)) { S.cv = null; moMan(THEO[t] || 'bo', 'anh', u); return; } L.u = u; veDau(); hien(); }, o = ([t, u]) => e('option', { value: u, ...(u === L.u ? { selected: '' } : {}) }, t); let ten;
  if (cm.length > 5) { const nh = [...new Set(cm.map(x => x[2] || ''))]; ten = e('select', { 'aria-label': 'Đổi tab' }, cm.some(x => x[1] === L.u) ? '' : e('option', { value: L.u, selected: '' }, NUT[id].ten), nh.map(g => { const l = cm.filter(x => (x[2] || '') === g).map(o); return g ? e('optgroup', { label: g }, l) : l; })); ten.addEventListener('change', () => doi(ten.value)); }
  else ten = hang.length > 1 && hang.some(x => x[0] === NUT[id].ten) ? null : e('b', {}, NUT[id].ten);
  mans.replaceChildren(...(hang.length > 1 ? hang.map(([t, u]) => e('button', { 'aria-pressed': u === L.u, on: () => doi(u) }, t)) : []));
  const them = e('details', { cls: 'them' }, e('summary', { cls: 'nutp' }, 'Thêm'), e('div', {}, e('button', { cls: 'nutp', on: () => { if (ghimRoi) boGhim(k); else ghim({ k, t: NUT[id].ten, nut: id, link: L.u ? 'https://mirafilm.vn' + L.u : '', luc: Date.now() }); veDau(); } }, ghimRoi ? 'Bỏ ghim' : 'Ghim'), nutChep(), m && m.u ? e('a', { cls: 'nutp', href: m.u, target: '_blank', rel: 'noopener' }, 'Mở riêng') : ''));
  dau.replaceChildren(ten ? e('div', { cls: 'noi-o' }, ten) : '', mans,
    v.length > 1 ? e('div', { cls: 'che', role: 'group', 'aria-label': 'Xem màn của ai' }, v.map(k => e('button', { 'aria-pressed': k === L.vai, on: () => { L.vai = k; L.u = (man(id)[k] || {}).u || ''; veDau(); hien(); } }, VAI[k]))) : '',
    e('div', { cls: 'phai' }, them, e('button', { cls: 'chinh', on: dong }, S.nay ? 'Về Hôm nay' : 'Về bản đồ')));
}
const dongThem = () => { const t = dau.querySelector('.them[open]'); if (t) t.open = false; };
document.addEventListener('click', x => { if (!x.target.closest('.them')) dongThem(); }); addEventListener('blur', dongThem);   // blur: bấm vào màn làm việc (khung)
// vai: giữ vai đang xem nếu mục có màn đó. u: mở đúng địa chỉ này thay cho màn mặc định
function moMan(id, vai, u) {
  const v = cacVai(id); if (!v.length && !u) return false; const dangMo = !!L.id;
  L.id = id; L.vai = u ? 'anh' : v.includes(vai) ? vai : v[0]; L.u = u || (man(id)[L.vai] || {}).u || '';
  if (S.nut !== id) { S.nut = id; S.viec = S.mang = null; }
  history[dangMo ? 'replaceState' : 'pushState'](null, '', '#' + id); $('app').classList.add('lam'); ve(); veDau(); hien(); return true;
}
function dong() { dongKem(); L.id = null; L.vai = 'anh'; veTQ(); luot++; $('app').classList.remove('lam'); if (location.hash) history.replaceState(null, '', location.pathname); if (S.nay) { S.nut = S.viec = S.mang = S.cv = null; } ve(); taiSo(); }   // về Hôm nay thì cột phải là hạn, không giữ mục vừa mở
// gọi sau mỗi lần vẽ cột chữ: đang làm việc mà bấm mục khác thì đổi màn; ở toàn cảnh thì có nút "Mở màn làm việc"
function theoNut() {
  if (S.nay && !L.id && S.nut && !cacVai(S.nut).length) { S.nay = false; ve(); return; }   // mục không có màn làm việc: chỉ xem được trên bản đồ
  if (L.id && !S.nut) return S.cv ? undefined : dong();
  if (L.id && S.nut !== L.id) { if (!moMan(S.nut, L.vai)) dong(); return; }
  if (!L.id && S.nut && !S.viec && cacVai(S.nut).length) { const l = $('ben').querySelector('.link'), n = e('button', { cls: 'chinh', id: 'mo-lam', on: () => moMan(S.nut) }, 'Mở màn làm việc'); [...(l ? l.children : [])].forEach(x => { if (x.tagName === 'BUTTON') x.remove(); }); if (l) l.prepend(n); else $('ben').querySelector('.hangNut').before(e('div', { cls: 'link' }, n)); }
}
const hepDoi = () => { if (HEP.matches && L.id) dong(); S.cv = S.nut = S.viec = S.mang = S.trieu = null; if (HEP.matches) S.che = 'toan'; ve(); nhip(); };
HEP.addEventListener('change', hepDoi);   // xoay iPad
$('ve').addEventListener('click', () => { if (S.cv && (history.state || {}).viec) history.back(); else if (S.cv) ve0(); else if (GV.id) { xoaGiao(); ve(); } else location.href = '/booth/'; });
addEventListener('popstate', () => { if (HEP.matches) { ve0(); return; } const k = location.hash.slice(1); if (k && Object.hasOwn(NUT, k)) { if (k !== L.id) moMan(k, L.vai); } else if (L.id) dong(); });

/* ---------- số thật: mỗi phút hỏi việc, từng loại số có nhịp riêng; ẩn trang thì nghỉ ---------- */
const DOC = [['viec_gap', 5, 'Việc gấp'], ['so_loi', 5, 'Sổ lỗi'], ['bao_cao_may', 5, 'Báo cáo máy'], ['ban_tin_sang', 30, 'Bản tin'], ['han_sap_toi', 60, 'Hạn'], ['viec_van_phong', 10, 'Việc văn phòng'], ['lech_tien', 60, 'Lệch tiền']], HOI = {}, CAN_HEP = ['viec_gap', 'so_loi', 'viec_van_phong'];
function veGiu() { if (GIAO.contains(document.activeElement) || document.activeElement && document.activeElement.closest('.sua-han')) { veSo(); veNay(); veTay(); return; }   // anh đang gõ: không vẽ lại cột việc
  const y = $('ben').scrollTop; if (!L.id) ve(); else { veSo(); veTay(); if (!S.cv) veRay(); } $('ben').scrollTop = y; }
async function taiSo(ep) {
  const bay = Date.now(), ten = DOC.filter(d => (!HEP.matches || CAN_HEP.includes(d[0])) && (ep || !(HOI[d[0]] > bay - d[1] * 6e4 + 5e3))).map(d => d[0]); if (!ten.length) return; ten.forEach(t => { HOI[t] = bay; });
  try { const d = await goi('bdSo', { ten }); if (bay < LUC_AN && d.so.viec_gap) { delete d.so.viec_gap; HOI.viec_gap = 0; } S.thieu = S.thieu || new Set(); DOC.forEach(([t, , n]) => { if (d.so[t]) { S.so[t] = d.so[t]; S.thieu.delete(n); } else if (d.hong.includes(t)) { S.thieu.add(n); HOI[t] = 0; } }); S.luc = d.luc; S.noi = 'co'; }
  catch (x) { ten.forEach(t => { HOI[t] = 0; }); if (HET.test(x.message)) return hetPhien(); if (!Object.keys(S.so).length) S.noi = 'khong'; }
  veGiu();
}
let LUOT_VIEC = 0, HOI_GUI = 0, HOI_NHAN = 0;   // hai lần hỏi chồng nhau: câu hỏi gửi sau thắng. nhanViec tăng LUOT_VIEC khi anh giao, tick, rút: câu hỏi gửi trước khi anh giao, tick, rút mà về sau thì là danh sách cũ, bỏ
async function taiViec() { const n = LUOT_VIEC, h = ++HOI_GUI; try { const d = await goi('bdViec'); if (n !== LUOT_VIEC || h < HOI_NHAN) return; HOI_NHAN = h; nhanViec(d, true); veGiu(); } catch (x) { if (HET.test(x.message)) hetPhien(); } }
const nhip = () => { if (document.hidden || $('cho')) return; taiViec(); taiSo(); taiNay(); taiHan(); };
setInterval(nhip, 6e4); let AN = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) AN = Date.now(); else if (AN && Date.now() - AN > 18e5) XEM.truoc = docXem(); nhip(); });

window.__bd = { S, L, F, ve, KEM, kemDuoc, moKem, dongKem, theoTab, mo: moMan, dong, man, THEO, anhHuong, viecThat, congViec, chuChoClaude, tieu, H, soNay, veSo, veGiu, viecAnh, cacMang, tuLanTruoc, XEM, ngayTrong };   // cho /booth trong khung và kiểm thử
const CHO_CU = docCho(), luuCu = k => { try { return localStorage.getItem(k); } catch (x) { return ''; } };   // đọc trước lần vẽ đầu, vì vẽ là ghi đè
nhanViec(goc); S.cvNoi = 'co'; xoaGiao(); ve(); taiSo(1); taiNay(); taiHan();
const sangMan = nay => () => { S.nay = nay; S.che = 'toan'; if (L.id) dong(); ve0(); }; $('nn').addEventListener('click', sangMan(true)); $('nb').addEventListener('click', sangMan(false));
[['nb', 'bando'], ['tq', 'cot'], ['nn', 'lich'], ['kinh', 'tim'], ['an', 'mat'], ['to', 'to'], ['chuong', 'chuong']].forEach(([id, ic]) => $(id).prepend(IC(ic)));
$('kinh').addEventListener('click', () => { const m = $('app').classList.toggle('tim-mo'); $('kinh').setAttribute('aria-expanded', m); if (m) $('tim').focus(); });
$('tim').addEventListener('blur', () => setTimeout(() => { if ($('tim').value.trim() || document.activeElement === $('kinh')) return; $('app').classList.remove('tim-mo'); $('kinh').setAttribute('aria-expanded', false); }, 150));
$('chuong').addEventListener('click', () => { if (L.id) dong(); S.che = 'toan'; S.cv = S.nut = S.viec = S.mang = null; S.ds = true; MO['v-may'] = 1; ve(); const k = $('ben').querySelector('[data-g=v-may]'); if (k) k.scrollIntoView({ block: 'start' }); });
if (luuCu('mfbd_an')) $('an').click();
const dauTien = location.hash.slice(1); if (dauTien && Object.hasOwn(NUT, dauTien)) { history.replaceState(null, '', location.pathname); if (!HEP.matches) { const d = CHO_CU.id === dauTien ? CHO_CU : {}; S.nay = !!d.nay; if (!(d.u && moMan(dauTien, 'anh', d.u))) chon(dauTien); } }
if (dauTien === 'giao') { history.replaceState(null, '', location.pathname); gvMo.focus(); }
}

/* ---------- màn hình lớn mở cả ngày: có bản web mới thì tự nạp lại, chỉ khi đang ở toàn cảnh ---------- */
const BAN = (/ban-do\.js\?v=([0-9a-f]+)/.exec([...document.scripts].map(x => x.src).join(' ')) || [])[1];
setInterval(() => { if (!BAN || document.hidden || (window.__bd && window.__bd.L.id) || document.activeElement === $('tim') || (document.querySelector('.giao textarea') || {}).value) return;
  fetch('./?kb=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /ban-do\.js\?v=([0-9a-f]+)/.exec(t); if (!m || m[1] === BAN) return; const k = 'mfbd_' + m[1]; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (x) { return; } location.reload(); }).catch(() => {}); }, 6e5);
batDau();
})();
