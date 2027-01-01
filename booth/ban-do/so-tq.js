/* 30/12 (Hào: "trang tổng quan hiện tại còn thiếu gì thì gom hết vào"): khối Doanh thu trên màn Hôm nay = mọi số của Tổng quan, cùng cách tính (tinh-tq.js).
   Kỳ + chi nhánh | tổng và so sánh | từng chi nhánh, mở ra từng máy | phiên, trung bình, mã ưu đãi | tiền mặt, chuyển khoản | 7 ngày | theo giờ | self-booth.
   o = { e, goi, H (dữ liệu tải ở ban-do.js), khoi, IC, ve, mo(tab, lọc), an() đang ẩn tiền } */
/* global gom, soDo, ghepTq, luiNgay, taiCungThu, chuCungThu, gomTB, kyCua, kyThieu, gioSo, sbGom, hvnCo, hvnVe, hvnBam */
/* exported MFBD_TQ */
function MFBD_TQ(o) {
  const e = o.e, H = o.H, MAU = { CN1: '#E8A93A', CN2: '#38B2A0', CN3: '#A284F0' }, THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], KY = [['nay', 'Hôm nay'], ['qua', 'Hôm qua'], ['7', '7 ngày'], ['thang', 'Tháng này']];
  const T = { k: 'nay', cn: '', mo: {}, cu: null, cuTu: '', cuNgay: '', cho: '', hong: false, ss: {}, ssHong: {}, sb: null, lucSb: 0, hv: null, hvLan: 0, hvDang: 0, hvLuc: 0, hvHong: false, hvChon: 0 };
  const hn = () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, bay = () => gioSo(H.luc);
  const dong = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('vi-VN') + 'đ', tr = n => (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }), tien = (n, the) => e(the || 'b', { cls: 'tien' }, dong(n)), chuTien = n => o.an() ? '' : ' ' + dong(n);
  const ngayChu = n => THU[new Date(n + 'T12:00').getDay()] + ' ' + n.slice(8) + '/' + n.slice(5, 7), thuocCn = p => !T.cn || p.cn === T.cn, cuaKy = (tu, den, gio) => H.ds.filter(p => { const n = p.luc.slice(0, 10); return n >= tu && n <= den && thuocCn(p) && (!gio || n < den || p.luc.slice(11, 19) <= gio); });
  // ngày cũ tải một lần mỗi ngày (14 ngày, "Tháng này" thì từ đầu tháng trước), 3 ngày gần nhất ban-do.js tự làm mới 2 phút một lần
  // máy chủ trả thêm ca của ngày liền trước kỳ, nên gộp thì mỗi ca chỉ giữ một lần
  function gop() { if (!H.moi || !H.cfg) return; const ranh = luiNgay(hn(), 2), ma = x => x.cn + '|' + x.ngay + '|' + x.ca, moi = new Set(H.moi[1].map(ma)), c = T.cu ? [T.cu[0].filter(p => p.luc.slice(0, 10) < ranh), T.cu[1].filter(x => !moi.has(ma(x)))] : [[], []]; H.ds = ghepTq(c[0].concat(H.moi[0]), soDo(H.cfg), c[1].concat(H.moi[1])); }
  function tuCan() { const n = hn(), t = luiNgay(n, 13); if (T.k !== 'thang') return t; const d = luiNgay(n.slice(0, 8) + '01', 1).slice(0, 8) + '01'; return d < t ? d : t; }
  function tai() {
    const n = hn(), tu = tuCan(), khoa = n + tu; if (!H.moi) return; if (T.cuNgay !== n) { T.cu = null; T.cuTu = ''; gop(); }
    if (T.cho !== khoa && !(T.cuTu && T.cuTu <= tu)) { T.cho = khoa; const k = { tu, den: luiNgay(n, 3) };
      Promise.all([o.goi('phien', { ...k, gon: 1 }), o.goi('caChot', k)]).then(c => { if (T.cho !== khoa) return; T.cu = c; T.cuTu = tu; T.cuNgay = n; T.cho = ''; T.hong = false; gop(); o.ve(); }, () => { if (T.cho === khoa) T.cho = ''; T.hong = true; o.ve(); }); }
    if (T.k === 'qua') { const q = luiNgay(n, 1); if (!T.ss[q]) { T.ss[q] = 'cho'; taiCungThu(o.goi, H.cfg, q).then(s => { T.ss[q] = s; T.ssHong[q] = false; o.ve(); }, () => { delete T.ss[q]; T.ssHong[q] = true; o.ve(); }); } }
    if (Date.now() - T.lucSb > 295e3) { T.lucSb = Date.now(); o.goi('sbBC').then(d => { const g = sbGom(d); T.sb = { n: g.nay.length + g.xong.length, xong: g.xong.length, dang: g.nay.length, ton: g.ton.length }; o.ve(); }, () => { T.lucSb = 0; }); }   // chỉ giữ số đếm, không giữ tên hay SĐT khách
  }
  // hoà vốn tháng: cùng lệnh, cùng số với thẻ ở Tổng quan (booth/hoa-von.js). Tải riêng, doanh thu hỏng thì vẫn tải; 10 phút một lần, hỏng hoặc treo thì 1 phút sau gọi lại, câu trả lời về muộn bị bỏ
  const ngayVN = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), so0 = Number.isFinite;
  const laNgay = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x), dsChu = x => x == null || (Array.isArray(x) && x.every(y => typeof y === 'string'));
  const dungHv = d => d && /^\d{4}-\d\d$/.test(d.th) && laNgay(d.hom) && d.cn && (d.thieu || so0(d.hv)) && so0(d.da) && dsChu(d.thieu) && dsChu(d.canh) && (!d.ngayDat || laNgay(d.ngayDat)) && (d.duBao == null || so0(d.duBao)) ? d : Promise.reject(new Error('Số hoà vốn không đúng dạng'));
  function taiHv() {
    const nay = Date.now(); if (nay - T.hvDang < 6e4 || (T.hv && !T.hvHong && T.hv.hom === ngayVN() && nay - T.hvLuc < 595e3)) return;
    const doi = x => { const cu = T.hvHong; T.hvHong = x; o.ve(); if (cu !== x) o.giu(); }, lan = ++T.hvLan; T.hvDang = nay; o.goi('tcHvThang').then(dungHv).then(d => { if (lan !== T.hvLan) return; if (T.hv && T.hv.th !== d.th) T.hvChon = 0; T.hv = d; T.hvLuc = Date.now(); T.hvDang = 0; doi(false); }, () => { if (lan !== T.hvLan) return; doi(true); });
  }
  function hoaVon() {
    const th = ngayVN().slice(0, 7), d = T.hv && T.hv.th === th ? T.hv : null, c = T.cn, hd = (...x) => e('div', { cls: 'dt-hv' }, h3('Hoà vốn tháng ' + +th.slice(5) + (c ? ' | ' + c : ''), d && !(d.thieu || []).length ? 'Ước tính, chưa gồm ca đang chạy' : ''), ...x), nho = x => e('p', { cls: 'nho' }, x);
    if (!d) return hd(nho(T.hvHong ? 'Chưa đọc được số hoà vốn. Trang tự thử lại.' : 'Đang tính…'));
    const x = (c ? d.cn[c] : d) || {}, thieu = d.thieu || [], cu = T.hvHong || d.hom !== ngayVN() || Date.now() - T.hvLuc > 15 * 6e4 ? e('p', { cls: 'nho cam' }, 'Số hoà vốn cũ, lấy lúc ' + new Date(T.hvLuc).toTimeString().slice(0, 5) + (d.hom !== ngayVN() ? ' ngày ' + d.hom.slice(8) + '/' + d.hom.slice(5, 7) : '') + '.') : null;
    if (thieu.length || !(d.hv > 0) || !so0(x.da) || (c ? [c] : Object.keys(MAU)).some(k => { const y = d.cn[k] || {}; return !(y.hv > 0) || !so0(y.da); })) return hd(nho('Chưa đủ số để tính' + (thieu.length ? '. Thiếu: ' + thieu.join(', ') : '') + '.'), so0(x.da) ? e('p', { cls: 'nho' }, 'Đã thu ', tien(x.da), '.') : null, cu);
    const con = Math.max(0, x.hv - x.da), pt = Math.floor(x.da * 100 / x.hv), canh = (d.canh || []).filter(t => !c || t.includes(c) || !/CN\d/.test(t)), sp = n => tien(n, 'span');
    return hd(e('div', { cls: 'hv-hang' }, e('span', {}, 'Đã thu ', tien(x.da), ' / ', sp(x.hv)), e('b', {}, pt + '%')), e('div', { cls: 'hv-thanh' }, e('i', { style: 'width:' + Math.min(100, Math.max(0, pt)) + '%;background:' + (c ? MAU[c] : 'var(--vang)') })),
      e('p', { cls: 'nho' }, con ? ['Còn thiếu ', tien(con), ...(d.con && x.moiNgay ? [', cần ', tien(x.moiNgay), ' mỗi ngày trong ' + d.con + ' ngày còn lại'] : []), '.'] : !c && d.ngayDat ? 'Đã hoà vốn từ ' + ngayChu(d.ngayDat) + '.' : 'Đã hoà vốn.'),
      !c && d.duBao != null ? e('p', { cls: 'nho' }, 'Dự báo cả tháng ', tien(d.duBao), ...(!con ? [] : d.ngayDat ? [', hoà vốn khoảng ', e('b', {}, ngayChu(d.ngayDat))] : d.hv - d.duBao < 1e5 ? [', vừa sát mức hoà vốn'] : [', ', e('em', {}, 'còn thiếu ', sp(d.hv - d.duBao))]), '.') : null,
      canh.length ? e('p', { cls: 'nho cam' }, 'Chưa có số: ' + canh.join(', ') + '. Kết quả có thể lệch.') : null, cu);
  }
  function hvNgay() {   // hoà vốn từng ngày, cùng cách vẽ với Tổng quan (booth/hoa-von-ngay.js)
    const d = T.hv; if (!hvnCo(d) || d.th !== ngayVN().slice(0, 7)) return null; const song = {}; if (H.ds) Object.keys(MAU).forEach(c => { song[c] = gom(H.ds.filter(p => p.cn === c && p.luc.slice(0, 10) === d.hom)).dt; });
    const x = e('div', {}); x.innerHTML = hvnVe({ d, cns: T.cn ? [T.cn] : Object.keys(MAU), mau: MAU, song, chon: T.hvChon }); x.addEventListener('click', v => { const i = hvnBam(v, d, T.hvChon); if (!i) return; const b = v.target.closest('[data-hvn-buoc]'), n = b && b.dataset.hvnBuoc; T.hvChon = i; o.ve(); const m = n && document.querySelector('.dt-hvn [data-hvn-buoc="' + n + '"]'); if (m) m.focus(); });
    return e('div', { cls: 'dt-hv dt-hvn' }, h3('Hoà vốn theo ngày', 'Ước tính'), x);
  }
  const chon = (nhan, ds, v, doi) => { const s = e('select', { 'aria-label': nhan }, ds.map(x => e('option', { value: x[0], ...(x[0] === v ? { selected: '' } : {}) }, x[1]))); s.addEventListener('change', () => { doi(s.value); s.blur(); tai(); o.ve(); }); return s; };
  const pt = (a, b, du) => { if (!du || !(b > 0)) return e('small', { cls: 'pt' }); const p = Math.round((a - b) / b * 100); return e('small', { cls: 'pt ' + (p < 0 ? 'xuong' : 'len') }, (p < 0 ? '−' : p ? '+' : '') + Math.abs(p) + '%'); };
  const ptTo = (a, b, du) => { const x = pt(a, b, du); if (x.textContent) x.prepend(e('i', { cls: 'tam' })); return x; };
  function mayTt(m) {   // [mức, chữ] như thẻ máy ở Tổng quan
    if (!H.may) return ['xam', 'chưa đọc được máy'];
    if (!m || m.phut < 0) return ['xam', 'chưa báo về']; if (m.phut > 10) return ['xam', 'mất kết nối ' + (m.phut >= 120 ? Math.round(m.phut / 60) + ' giờ' : m.phut + ' phút')]; if (m.loi) return ['do', m.loi];
    if (m.giay >= 0 && m.giay <= Math.max(30, 2 * (m.toiThieu || 0))) return ['cam', 'còn ' + m.giay + ' tờ']; return ['on', m.giay >= 0 ? m.giay + ' tờ' : ''];
  }
  function cacMay(c, ds, sd) {
    const m = {}; (H.may || []).forEach(x => { if (x.cn === c && x.phong in sd.phongCn) m[x.phong] = { n: 0, tm: 0, ck: 0, s: x }; });
    ds.forEach(p => { if (p.them || p.cn !== c) return; const t = p.phong || p.may, x = m[t] = m[t] || { n: 0, tm: 0, ck: 0, s: null }; x.tm += p.tm || 0; x.ck += p.ck || 0; x.n++; });
    const tt = t => sd.tt[t] ?? 99; return Object.keys(m).sort((a, b) => tt(a) - tt(b) || (a < b ? -1 : 1)).map(t => ({ t, ...m[t], tt: mayTt(m[t].s) }));
  }
  function cotNgay(ngay, cns, nho) {   // cột chồng theo chi nhánh; ngày chưa hết thì mờ
    const n = hn(), v = ngay.map(d => { const x = {}; cns.forEach(c => { x[c] = gom(H.ds.filter(p => p.cn === c && p.luc.slice(0, 10) === d)).dt; }); return { d, x, tong: cns.reduce((s, c) => s + x[c], 0) }; }), max = Math.max(1, ...v.map(x => x.tong));
    return e('div', { cls: 'dt-cot' + (nho ? ' nho-cot' : ''), style: '--so:' + v.length }, v.map((x, i) => e('div', { cls: x.d === n ? 'dang' : '', title: ngayChu(x.d) + (x.d === n ? ', chưa hết ngày' : '') + (o.an() ? '' : ': ' + dong(x.tong) + cns.slice().reverse().map(c => '\n' + c + chuTien(x.x[c])).join('')) }, nho ? null : e('b', { cls: 'tien' }, x.tong ? tr(x.tong) : ''),
      e('span', { cls: 'cot-tq', style: 'height:' + (Math.max(0, x.tong) / max * 6.5).toFixed(2) + 'rem' }, cns.slice().reverse().filter(c => x.x[c] > 0).map(c => e('i', { style: 'flex:' + x.x[c] + ';background:' + MAU[c] }))), nho ? e('small', {}, i % 5 === 0 ? x.d.slice(8) : '') : e('small', {}, x.d === n ? 'Nay' : THU[new Date(x.d + 'T12:00').getDay()], e('br'), x.d.slice(8)))));
  }
  function theoGio(k, ss) {   // đường đặc = ngày đang xem, đường đứt = hôm qua, hoặc trung bình các ngày cùng thứ khi xem Hôm qua
    const G = Array.from({ length: 16 }, (_, i) => 8 + i), theo = (ds, chia) => { const v = G.map(() => 0); ds.forEach(p => { const i = +p.luc.slice(11, 13) - 8; if (!p.them && i >= 0) v[i] += ((p.tm || 0) + (p.ck || 0)) / chia; }); return v; };
    const a = theo(cuaKy(k.tu, k.den), 1), b = ss ? theo(ss.ds.filter(thuocCn), ss.ngay.length) : G.map(() => 0), cat = T.k === 'nay' ? new Date().getHours() - 8 : 15, max = Math.max(1, ...a, ...b);
    if (!a.concat(b).some(x => x > 0)) return e('p', { cls: 'nho' }, 'Chưa có phiên nào trên máy.');
    const d = (v, het) => v.map((x, i) => i > het ? '' : (i ? 'L' : 'M') + (i / 15 * 300).toFixed(1) + ' ' + (98 - x / max * 94).toFixed(1)).join(''), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), ve = (cls, dd) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); p.setAttribute('d', dd); svg.append(p); }, dinh = a.indexOf(Math.max(...a));
    svg.setAttribute('viewBox', '0 0 300 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); if (cat >= 0) ve('nen', d(a, cat) + 'L' + (cat / 15 * 300).toFixed(1) + ' 100L0 100Z'); if (ss) ve('truoc', d(b, 15)); if (cat >= 0) ve('nay', d(a, cat));
    const tenTruoc = T.k === 'nay' ? 'Hôm qua' : ss ? (ss.ngay.length > 1 ? 'TB ' : '') + chuCungThu(ss.ngay) : '';
    return e('div', { cls: 'dt-gio co-chu' }, e('div', {}, e('div', { cls: 'khung-gio' }, svg, a[dinh] ? e('i', { cls: 'dinh', style: 'left:' + (dinh / 15 * 100).toFixed(2) + '%;top:' + (98 - a[dinh] / max * 94).toFixed(1) + '%' }) : null, G.map((g, i) => e('i', { cls: 'o-gio', style: 'left:' + ((i - .5) / 15 * 100).toFixed(2) + '%', title: g + 'h' + (o.an() ? '' : ': ' + dong(a[i]) + (ss ? '\n' + tenTruoc + ': ' + dong(b[i]) : '')) }))),
      e('div', { cls: 'truc-gio' }, [8, 10, 12, 14, 16, 18, 20, 22].map(x => e('small', { style: 'left:' + ((x - 8) / 15 * 100).toFixed(2) + '%' }, x + 'h')))),
      e('div', { cls: 'chu-giai' }, e('span', {}, e('i', { cls: 'net' }), T.k === 'nay' ? 'Hôm nay' : 'Hôm qua'), ss ? e('span', {}, e('i', { cls: 'net dut' }), tenTruoc) : null));
  }
  const dinhGio = k => { const v = {}; cuaKy(k.tu, k.den).forEach(p => { if (!p.them) { const g = +p.luc.slice(11, 13); v[g] = (v[g] || 0) + (p.tm || 0) + (p.ck || 0); } }); const g = Object.keys(v).filter(x => x >= 8).sort((x, y) => v[y] - v[x] || x - y)[0]; return g && v[g] > 0 ? ['Đỉnh ' + g + 'h: ', tien(v[g])] : null; };
  const h3 = (ten, ...phai) => e('div', { cls: 'dt-h3' }, e('h3', {}, ten), phai.some(Boolean) ? e('span', {}, phai) : null);
  function khoi() {
    if (!H.ds || !H.cfg) return o.khoi('Doanh thu', null, e('p', {}, H.phHong ? 'Chưa đọc được doanh thu. Trang tự thử lại sau một phút.' : 'Đang lấy số từ máy chủ…'), hoaVon(), hvNgay());
    const n = hn(), k = kyCua(T.k, n, bay()), sd = soDo(H.cfg), live = sd.cn.filter(c => c.live).map(c => c.ma), chua = sd.cn.filter(c => !c.live).map(c => c.ma), cns = T.cn ? [T.cn] : live, motNgay = T.k === 'nay' || T.k === 'qua', ss0 = T.k === 'nay' ? { ngay: [k.stu], ds: H.ds.filter(p => p.luc.slice(0, 10) === k.stu) } : k.thu ? T.ss[k.tu] : null, ss = ss0 && ss0.ngay && ss0.ngay.length ? ss0 : null, du = !!T.cuTu && T.cuTu <= tuCan();
    const nay = cuaKy(k.tu, k.den), so = k.thu ? (ss ? ss.ds.filter(p => thuocCn(p) && (!k.sgio || p.luc.slice(11, 19) <= k.sgio)) : []) : du || k.stu >= luiNgay(n, 2) ? cuaKy(k.stu, k.sden, k.sgio) : [], chia = c => gomTB(c ? so.filter(p => p.cn === c) : so, k.thu && ss ? ss.ngay.length : 1), a = gom(nay), b = chia(), cu = Date.now() - H.luc > 15 * 6e4, hien = k.tu >= luiNgay(n, 2) || du;
    const loc = (t, them) => () => o.mo(t, { ky: T.k, cn: T.cn, ...them }), dauDe = e('div', { cls: 'dt-loc' }, chon('Thời gian', KY, T.k, v => { T.k = v; }), chon('Chi nhánh', [['', 'Cả ' + live.length + ' chi nhánh']].concat(live.map(c => [c, c])), T.cn, v => { T.cn = v; })), h = [], sub = e('span', { cls: cu || H.caHong ? 'cam' : '' }, (cu ? ' Số cũ, lấy lúc ' : ' Cập nhật ') + new Date(H.luc).toTimeString().slice(0, 5) + '.' + (H.caHong ? ' Chưa đọc được Chốt ca, số có thể thiếu.' : ''));
    if (!hien) { h.push(e('p', {}, T.hong ? 'Chưa đọc được các ngày trước. Trang tự thử lại sau một phút.' : 'Đang lấy các ngày trước…'), hoaVon(), hvNgay()); return o.khoi('Doanh thu', { phai: dauDe }, ...h); }
    // kỳ dài so theo Chốt ca nên không cần đủ số phiên; so một ngày thì ít lượt quá là số nhiễu
    const thieu = kyThieu(k, sd.cn.filter(c => !T.cn || c.ma === T.cn).map(c => c.live)), chuaSo = thieu.tien, hongSo = k.thu && !ss0 && T.ssHong[k.tu];
    const du1 = x => !H.caHong && !(cu && !k.thu) && !chuaSo && x.dt > 0 && (x.n >= 5 || !motNgay), duSo = du1(b), duPh = duSo && !thieu.phien, chuSo = k.thu ? ss ? (ss.ngay.length > 1 ? 'trung bình ' : '') + chuCungThu(ss.ngay) + (k.sgio ? ', cùng giờ' : '') : '' : k.chu;
    h.push(e('div', { cls: 'dt-tong' }, tien(a.dt), ptTo(a.dt, b.dt, duSo)), e('p', { cls: 'nho' }, duSo ? 'So với ' + chuSo + '.' : H.caHong || (cu && !k.thu) ? 'Chưa so sánh.' : hongSo ? 'Chưa đọc được số các ngày trước để so sánh.' : chuaSo ? 'Kỳ trước chi nhánh chưa chạy app đủ ngày nên chưa so được.' : T.k === 'nay' ? 'Hôm qua tới giờ này chưa đủ số để so sánh.' : 'Chưa đủ lượt ở các ngày trước để so sánh.', sub, T.k === 'nay' && !a.dt && !a.n ? [' Hôm qua cả ngày ', e('span', { cls: 'tien' }, dong(gom(cuaKy(luiNgay(n, 1), luiNgay(n, 1))).dt)), '.'] : ''));
    h.push(e('div', { cls: 'dt-cn' + (duSo ? '' : ' ko-pt') }, cns.map(c => { const g = gom(nay.filter(p => p.cn === c)), gs = chia(c), ph = cacMay(c, nay, sd), loi = H.may ? ph.filter(x => x.tt[0] !== 'on').length : 0, chay = ph.filter(x => x.s && x.s.phut >= 0 && x.s.phut <= 10).length, d = e('details', T.mo[c] ? { open: '' } : {}, e('summary', {}, e('i', { style: 'background:' + MAU[c] }), e('span', {}, c, e('small', {}, g.n + ' phiên' + (!H.may ? '' : ph.length ? ' | ' + chay + ' máy chạy' : ''), loi ? e('em', {}, ' | ' + loi + ' máy cần xem') : null)), tien(g.dt), pt(g.dt, gs.dt, du1(gs)), o.IC('phai', 'mui')),
      ph.map(x => e('button', { title: 'Mở Phiên chụp của máy này', on: loc('ph', { phong: x.t, cn: c }) }, e('i', { cls: 'm-' + x.tt[0] }), e('span', {}, x.t, e('small', {}, [x.tt[1], x.n + ' phiên'].filter(Boolean).join(' | '), e('span', { cls: 'tien' }, x.n ? ' | TM ' + tr(x.tm) + ' | CK ' + tr(x.ck) : '')), x.s && x.s.cauHinh ? e('small', { cls: 'ch' }, 'Cấu hình máy: ' + x.s.cauHinh) : null), tien(x.tm + x.ck, 'span'))),
      g.ca || g.them ? e('button', { on: loc('cc') }, e('i', {}), e('span', {}, 'Thêm theo chốt ca', e('small', {}, (g.ca ? g.ca + ' ca đã chốt | ' : '') + 'phụ kiện, in thêm quầy, chênh lệch')), tien(g.them, 'span')) : null); d.firstChild.addEventListener('click', () => { T.mo[c] = !d.open; }); return d; })));
    const tb = x => x.n ? Math.round((x.dt - x.them) / x.n / 1000) * 1000 : 0, tm = a.dt > 0 ? Math.round(a.tm / a.dt * 100) : 0;
    const bay7 = [6, 5, 4, 3, 2, 1, 0].map(i => luiNgay(n, i)), k7 = kyCua('7', n, bay()), a7 = gom(cuaKy(k7.tu, k7.den)), b7 = gom(cuaKy(k7.stu, k7.sden, k7.sgio)), so7 = b7.dt > 0 && !H.caHong && !cu && !kyThieu(k7, sd.cn.filter(c => !T.cn || c.ma === T.cn).map(c => c.live)).tien;
    h.push(hoaVon(), hvNgay());
    h.push(h3('Doanh thu 7 ngày gần nhất', ...(T.cuTu ? ['Tổng: ', tien(a7.dt), ' ', ptTo(a7.dt, b7.dt, so7), so7 ? ' so với 7 ngày trước' : ''] : [])), T.cuTu ? e('div', { cls: 'co-chu' }, cotNgay(bay7, cns), cns.length > 1 ? e('div', { cls: 'chu-giai' }, cns.slice().reverse().map(c => e('span', {}, e('i', { style: 'background:' + MAU[c] }), c))) : null) : e('p', { cls: 'nho' }, T.hong ? 'Chưa đọc được các ngày trước. Trang tự thử lại sau một phút.' : 'Đang lấy các ngày trước…'));
    if (motNgay) h.push(h3('Theo giờ ' + (T.k === 'nay' ? 'hôm nay' : 'hôm qua'), ...(dinhGio(k) || [])), theoGio(k, ss)); else if (T.k === 'thang') { const l = []; for (let i = 0, d = n; d >= k.tu; d = luiNgay(n, ++i)) l.unshift(d); h.push(h3('Từng ngày trong tháng'), cotNgay(l, cns, true)); }
    // phần còn lại của Tổng quan gập trong một dòng, bấm mới mở
    const ct = [e('div', { cls: 'dt-ba' }, e('button', { title: 'Mở Phiên chụp', on: loc('ph') }, e('small', {}, 'Phiên'), e('b', {}, String(a.n)), pt(a.n, b.n, duPh)), e('div', {}, e('small', {}, 'TB mỗi phiên'), tien(tb(a)), pt(tb(a), tb(b), duPh)), e('button', { title: 'Mở Mã ưu đãi', on: loc('ma') }, e('small', {}, 'Mã ưu đãi'), tien(-a.giam), a.giam ? e('small', { cls: 'tien' }, 'trước giảm ' + dong(a.tam)) : e('small', {}, 'không dùng')))];
    if (a.dt > 0) ct.push(e('div', { cls: 'dt-tt' }, e('div', { cls: 'thanh-tt' }, e('i', { style: 'flex:' + Math.max(0, a.tm) + ';background:var(--vang)' }), e('i', { style: 'flex:' + Math.max(0, a.ck) + ';background:#8C6A3A' })), e('span', {}, 'Tiền mặt ' + tm + '% ', tien(a.tm, 'span')), e('span', {}, 'Chuyển khoản ' + (100 - tm) + '% ', tien(a.ck, 'span'))));
    if (T.sb && (T.sb.n || T.sb.ton) && (!T.cn || T.cn === 'CN2')) ct.push(e('button', { cls: 'dt-sb', on: loc('sb') }, e('span', {}, 'Self-booth hôm nay', e('small', {}, T.sb.n + ' khách | ' + T.sb.xong + ' xong | ' + T.sb.dang + ' đang làm')), e('em', { cls: T.sb.ton ? 'do' : '' }, T.sb.ton ? T.sb.ton + ' cần nhắc' : 'Không sót khách')));
    ct.push(e('p', { cls: 'nho' }, 'Ca đã chốt lấy số Chốt ca, ca đang chạy lấy số máy. Theo giờ chỉ tính máy booth.' + (chua.length ? ' ' + chua.join(', ') + ' chưa chạy app, chưa tính.' : '')), e('div', { cls: 'dt-link' }, [['cc', 'Chốt ca'], ['ds', 'Đối soát ca'], ['hd', 'Hoá đơn chi']].map(x => e('button', { on: loc(x[0]) }, x[1]))));
    const tom = [a.n + ' phiên', a.dt > 0 ? 'tiền mặt ' + tm + '%' : '', T.sb && T.sb.ton && (!T.cn || T.cn === 'CN2') ? T.sb.ton + ' khách self-booth cần nhắc' : 'mã ưu đãi, self-booth, chốt ca'].filter(Boolean).join(' | '), them = e('details', { cls: 'dt-them', ...(T.mo.ct ? { open: '' } : {}) }, e('summary', {}, e('b', {}, 'Chi tiết'), e('small', {}, tom), o.IC('phai', 'mui')), ct);
    them.firstChild.addEventListener('click', () => { T.mo.ct = !them.open; }); h.push(them);
    return o.khoi('Doanh thu', { phai: dauDe }, ...h);
  }
  return { khoi, tai, taiHv, gop, T };
}
