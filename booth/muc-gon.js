// 24/12 (Hào: áp dụng cách sửa tab Hệ thống cho các tab còn lại): tab dài gồm nhiều việc rời nhau → mỗi việc 1 dòng, dòng ghi sẵn chỗ cần xem, bấm mới mở.
// Dùng chung khung .ht của Hệ thống (dich-vu.js). Hai kiểu:
//   việc (mặc định): điện thoại mở ngay dưới dòng, máy tính danh sách bên trái + nội dung bên phải.
//   báo cáo (chiHep): số chính và biểu đồ đầu giữ nguyên, phần chi tiết thành dòng, chỉ trên điện thoại (máy tính đã xếp cạnh nhau).
// Tab vẽ như cũ rồi gọi mucGon() gom các khối đã vẽ vào từng mục: mã, ô nhập, nút bên trong không đổi.
//   mucGon('hdn', [{ k, ten, el: [khối], tom: hàm → { tt: do|vang|la|'', chu } }], { chiHep, truoc: đặt trước khối nào (không ghi = chỗ khối đầu), bo: [khối bỏ] })
//   mgMo(tab, k) mở/đóng 1 mục · mgDat(tab, k) đặt mục sẽ mở ở lần vẽ tới · mgTom(tab) tính lại dòng tóm tắt
/* global $, esc, DT_HEP */
/* exported mucGon, mgMo, mgDat, mgTom, mgTen */
var MG = {}, MG_MO = {}, MG_CUON = {};
function mgDau(id, m) {
  var t = m.tom() || {}, mo = MG_MO[id] === m.k, k = id + '-' + m.k;
  return '<button class="htDau' + (mo ? ' mo' : '') + '" data-nut="tu-do" data-k="' + m.k + '" data-tt="' + (t.tt || '') + '" id="mgD-' + k + '" aria-expanded="' + mo + '" aria-controls="mgT-' + k + '" onclick="mgMo(\'' + id + '\',\'' + m.k + '\')"><i class="htCham ' + (t.tt || '') + '" aria-hidden="true"></i>' +
    '<span class="htTen"><b>' + esc(m.ten) + '</b><small class="' + (t.tt || '') + '">' + esc(t.chu || '') + '</small></span>' +
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
}
function mucGon(id, ds, o) {
  o = o || {}; delete MG[id]; if (o.chiHep && !DT_HEP.matches) return;
  ds = ds.filter(function (m) { m.el = (m.el || []).filter(Boolean); return m.el.length }); if (!ds.length) return;
  MG[id] = ds;
  if (!ds.some(function (m) { return m.k === MG_MO[id] })) MG_MO[id] = '';
  if (!MG_MO[id] && !DT_HEP.matches) {   // máy tính luôn có 1 mục mở: mục đỏ, rồi vàng, rồi mục đầu
    var tt = ds.map(function (m) { return [m.k, (m.tom() || {}).tt] }), tim = function (x) { return tt.filter(function (y) { return y[1] === x })[0] };
    MG_MO[id] = (tim('do') || tim('vang') || tt[0])[0];
  }
  var khung = document.createElement('div'); khung.className = 'ht mg' + (o.chiHep ? ' bc' : ''); khung.id = 'mg-' + id; khung.style.setProperty('--n', ds.length);
  var moc = o.truoc || ds[0].el[0]; moc.parentNode.insertBefore(khung, moc);
  ds.forEach(function (m) {
    khung.insertAdjacentHTML('beforeend', mgDau(id, m));
    var th = document.createElement('div'); th.className = 'htThan'; th.id = 'mgT-' + id + '-' + m.k; th.setAttribute('role', 'region'); th.setAttribute('aria-labelledby', 'mgD-' + id + '-' + m.k); th.hidden = MG_MO[id] !== m.k;
    m.el.forEach(function (e) { th.appendChild(e) }); khung.appendChild(th);
  });
  (o.bo || []).forEach(function (e) { if (e) e.remove() });
  if (MG_CUON[id]) { MG_CUON[id] = 0; if (DT_HEP.matches && MG_MO[id]) $('mgD-' + id + '-' + MG_MO[id]).scrollIntoView({ block: 'start' }); }
}
function mgTom(id) {   // số mới về: chỉ vẽ lại các dòng, không đụng nội dung đang mở
  (MG[id] || []).forEach(function (m) { var e = $('mgD-' + id + '-' + m.k); if (!e) return; var f = document.activeElement === e; e.outerHTML = mgDau(id, m); if (f) $('mgD-' + id + '-' + m.k).focus({ preventScroll: true }); });
}
function mgMo(id, k) {
  mgTom(id); var e = $('mgD-' + id + '-' + k); if (!e) return; var y = e.getBoundingClientRect().top;
  if (MG_MO[id] === k) { if (!DT_HEP.matches) return; MG_MO[id] = ''; } else MG_MO[id] = k;
  MG[id].forEach(function (m) { var mo = m.k === MG_MO[id], d = $('mgD-' + id + '-' + m.k); d.classList.toggle('mo', mo); d.setAttribute('aria-expanded', String(mo)); $('mgT-' + id + '-' + m.k).hidden = !mo; });
  scrollBy(0, e.getBoundingClientRect().top - y);   // mục phía trên vừa đóng: giữ dòng vừa bấm đứng yên
}
function mgDat(id, k) { MG_MO[id] = k; MG_CUON[id] = 1; }
function mgTen(ds, n) { n = n || 2; return ds.slice(0, n).join(', ') + (ds.length > n ? ' và ' + (ds.length - n) + ' nữa' : ''); }   // "A, B và 3 nữa"
// Màn đang hẹp được kéo rộng ra (đóng ngăn mở kèm, xoay máy): máy tính luôn phải có 1 mục mở
function mgRong() { if (!DT_HEP.matches) Object.keys(MG).forEach(function (id) { if (!MG_MO[id] && $('mg-' + id)) mgMo(id, MG[id][0].k); }); }
if (DT_HEP.addEventListener) DT_HEP.addEventListener('change', mgRong); else DT_HEP.addListener(mgRong);
