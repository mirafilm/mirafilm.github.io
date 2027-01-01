/* 01/01/2027 (Hào: "branching out để tôi hiểu nó nằm ở đâu"): Toàn cảnh của Bản đồ dạng nhánh. Logo mf. ở giữa, ra từng nhóm, từng ô, tới từng việc; màu là chặng của việc.
   Chỉ có mã vẽ. Việc và tên ô do máy chủ trả sau đăng nhập, ban-do.js đưa vào. Một việc đứng ở ô đầu tiên trong danh sách ô của nó. */
window.MFBD_NH = function (goc, { e, NUT, nhom, TT, mo, che }) {
  const CHANG = ['may', 'yc', 'cho', 'lam', 'len', 'theo'], TEN = { ...TT, may: 'Máy chủ báo' };
  const hien = { may: 1, yc: 1, cho: 1, lam: 1, len: 1, theo: 0 };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true');
  const loc = e('div', { cls: 'nh-loc', role: 'group', 'aria-label': 'Việc hiện trên bản đồ' }), cay = e('div', { cls: 'nh-cay' }), yen = e('p', { cls: 'nho nh-yen' }), than = e('div', { cls: 'nh-than' }, svg, cay);
  goc.append(loc, than, yen); let ds = [], chon = null, ky = '', thieu = '';

  const la = x => e('button', { cls: 'nh-la tt-' + (x.tt === 'may' ? 'may m-' + x.muc : x.tt), 'data-v': x.id, 'aria-pressed': x.id === chon, title: che(x.ten) + ' | ' + (x.phu || TEN[x.tt]), on: () => mo.viec(x) }, x.ten, ' ', e('small', {}, x.phu || TEN[x.tt]));
  function nhanh(g) {
    const l = ds.filter(x => (hien[x.tt] || x.id === chon) && g.nut.includes(x.nut[0])); if (!l.length) return null;
    const o = g.nut.filter(k => l.some(x => x.nut[0] === k));
    return { so: l.length + o.length * .3, x: e('div', { cls: 'nh-cum' }, e('button', { cls: 'nh-goc', on: () => mo.nhom(g) }, g.ten),
      e('div', { cls: 'nh-ds' }, o.map(k => e('div', { cls: 'nh-con' }, e('button', { cls: 'nh-o', 'data-o': k, title: 'Mở ' + NUT[k].ten, on: () => mo.o(k) }, NUT[k].ten), e('div', { cls: 'nh-ds' }, l.filter(x => x.nut[0] === k).map(la)))))) };
  }
  function dung() {
    const giu = goc.contains(document.activeElement) && document.activeElement, tim = giu && ['data-v', 'data-o', 'data-k'].find(t => giu.hasAttribute(t)), ma = tim && giu.getAttribute(tim);   // vẽ lại thì giữ chỗ đang đứng của bàn phím
    loc.replaceChildren(...CHANG.map(k => [k, ds.filter(x => x.tt === k).length]).filter(x => x[1]).map(([k, n]) => e('button', { cls: 'tt-' + k, 'data-k': k, 'aria-pressed': !!hien[k], on: () => { hien[k] = !hien[k]; dung(); } }, TEN[k] + ' ' + n)));
    const c = nhom.map(g => [g, nhanh(g)]), co = c.filter(x => x[1]).map(x => x[1]), lang = c.filter(x => !x[1]).map(x => x[0]), tong = co.reduce((t, x) => t + x.so, 0), hai = goc.clientWidth > 880 && co.length > 1;
    // chia hai bên sao cho cao gần bằng nhau: thử mọi cách chia (nhiều nhất 11 nhóm), giữ thứ tự nhóm trong từng bên
    let trai = 0; if (hai) for (let m = 1, d0 = 1e9; m < 1 << (co.length - 1); m++) { const d = Math.abs(tong - 2 * co.reduce((t, x, i) => t + (m >> i & 1 ? x.so : 0), 0)); if (d < d0) { d0 = d; trai = m; } }
    const ben = (cls, l) => e('div', { cls: 'nh-ben ' + cls }, l.map(x => x.x));
    cay.replaceChildren(...(tong ? [hai ? ben('trai', co.filter((x, i) => trai >> i & 1)) : null, e('div', { cls: 'nh-tam' }, e('img', { src: '/nhan-vien/icon-mf.svg', alt: 'Mirafilm' })), ben('phai', co.filter((x, i) => !(trai >> i & 1)))].filter(Boolean) : [e('p', { cls: 'nho' }, thieu || (ds.length ? 'Không có việc nào ở các chặng đang chọn.' : 'Hiện không có việc nào.'))]));
    // nhóm vắng trên hình: chỉ nói "Không có việc" khi chắc là không có, không tính nhóm đang bị ẩn hay lúc chưa đọc đủ số
    const coViec = g => ds.some(x => g.nut.includes(x.nut[0])), dong = (chu, l) => l.length ? [e('span', {}, chu, l.map((g, i) => [i ? ', ' : '', e('button', { on: () => mo.nhom(g) }, g.ten)]).flat(), '. ')] : [];
    yen.replaceChildren(...(tong ? [thieu ? e('b', { cls: 'nh-thieu' }, thieu + ' ') : '', ...dong('Đang ẩn việc của: ', lang.filter(coViec)), ...dong(thieu ? 'Chưa thấy việc: ' : 'Không có việc: ', lang.filter(g => !coViec(g)))] : []));
    toi(); day(); if (tim) { const m = [...goc.querySelectorAll('[' + tim + ']')].find(x => x.getAttribute(tim) === ma); if (m) m.focus({ preventScroll: true }); }
  }
  function toi() {   // việc đang chọn sáng lên, phần còn lại mờ đi
    const b = [...cay.querySelectorAll('.nh-la')].find(x => x.dataset.v === chon), v = b && ds.find(x => x.id === chon); than.classList.toggle('chon', !!b);
    cay.querySelectorAll('.nh-la').forEach(x => x.setAttribute('aria-pressed', x === b)); cay.querySelectorAll('.sang,.lan').forEach(x => x.classList.remove('sang', 'lan'));
    if (!b) return; b.closest('.nh-con').firstChild.classList.add('sang'); b.closest('.nh-cum').firstChild.classList.add('sang');
    [...v.nut.slice(1), ...v.ah.map(a => a.n)].forEach(k => { const o = cay.querySelector('[data-o="' + k + '"]:not(.sang)'); if (o) o.classList.add('lan'); });
  }
  function day() {
    if (!goc.offsetParent) return;
    const g = than.getBoundingClientRect(), R = x => { const r = x.getBoundingClientRect(); return { l: r.left - g.left, r: r.right - g.left, y: (r.top + r.bottom) / 2 - g.top }; }, d = [];
    const noi = (a, b, cls) => { const p = R(a), q = R(b), phai = q.l >= p.r - 1, x1 = phai ? p.r : p.l, x2 = phai ? q.l : q.r, m = (x1 + x2) / 2, s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('d', `M${x1} ${p.y}C${m} ${p.y} ${m} ${q.y} ${x2} ${q.y}`); s.setAttribute('class', cls); d.push(s); };
    const tam = cay.querySelector('.nh-tam'), sang = x => x.matches('.sang,[aria-pressed=true]') ? ' sang' : '';
    cay.querySelectorAll('.nh-cum').forEach(c => { const a = c.firstChild; noi(tam, a, 'to' + sang(a)); c.querySelectorAll('.nh-con').forEach(n => { const o = n.firstChild; noi(a, o, 'vua' + sang(o)); n.querySelectorAll('.nh-la').forEach(l => noi(o, l, l.className.replace('nh-la', '') + sang(l))); }); });
    svg.replaceChildren(...d);
  }
  let rong = 0; new ResizeObserver(() => { if (goc.clientWidth && goc.clientWidth !== rong) { rong = goc.clientWidth; dung(); } else day(); }).observe(goc);
  const an = id => ds.some(x => x.id === id && !hien[x.tt]);   // việc ở chặng đang ẩn mà được chọn thì vẫn hiện để biết nó nằm đâu
  return { ve(l, c, t) { const k = JSON.stringify([t, l.map(x => [x.id, x.ten, che(x.ten), x.tt, x.muc, x.phu, x.nut, x.ah.map(a => a.n)])]); ds = l; thieu = t; if (k !== ky || (c !== chon && (an(c) || an(chon)))) { ky = k; chon = c; dung(); } else if (c !== chon) { chon = c; toi(); day(); } } };
};
