// ================= MỞ KÈM (24/12, Hào: "màn hình chỉ chia ra thêm thôi chứ ko ẩn luôn mục phản hồi của khách, đỡ phải mở lại tab") =================
// Bấm một chỗ có gạch chân chấm (.lk) hoặc nút có dấu › → mở đúng phiên / ca / máy đó ở tab khác, MỤC ĐANG XEM VẪN GIỮ NGUYÊN:
//   • trong Bản đồ Mirafilm (KHUNG_BD.moKem): màn làm việc chia đôi, nửa phải là một khung /booth thứ hai;
//   • /booth mở riêng, màn rộng ≥1100: ngăn bên phải chứa khung đó;
//   • điện thoại, màn hẹp, hoặc đang ở trong khung kèm: chuyển tab tại chỗ, có nút quay lại.
// Khung kèm nhận diện bằng window.name = 'mfkem' (giữ được khi nạp lại), nạp 1 lần rồi dùng lại cho các lần bấm sau.
// Thêm điểm nối mới: lkKem(tab, dữ liệu, chữ) trong hàm vẽ của tab nguồn; tab đích đọc dữ liệu ở KEM_DAT bên dưới.
/* global $, esc, tab, tabCo, TOI, TABS, KHUNG_BD, TRONG_KEM, goi, bao, cong, thuNgay, ngay, veDs, dvMucTu, mgDat, nd, KY_PH,
   PH_KY:writable, PH_TIM:writable, PH_PHONG:writable, PH_GIO:writable, PH_CANH:writable, PH_TEST:writable, PH_LOAI:writable, PH_MO1:writable, PH_LUC:writable, PH_TU_GY:writable, PH_CHON:writable,
   DS_KY:writable, DS_CN:writable, DS_NV:writable, DS_CA:writable, HD_KY:writable, HD_CN:writable, MA_KY:writable, MA_CN:writable, MA_PHAN:writable, GY_KY:writable, GY_CN:writable, GY_NV:writable, GY_LOC:writable,
   DG_CUON:writable, DT_MO:writable, LT_CN:writable, LT_TUAN:writable, LT_CUON:writable, LOI_NGAY:writable, LOI_BCM:writable, LOI_PHONG:writable, MAY_PHONG:writable */
/* exported lkKem, lkBam, moKem, kemDat, kemDuoc, kemChia, tenKy, kyThem, locThem, kemDong, kemVe, kemBo, moiNhat */
function coTab(t) { return !!TOI && tabCo(TOI).some(function (x) { return x[0] === t }); }
function kemDuoc() { return !TRONG_KEM && (KHUNG_BD ? !!KHUNG_BD.kemDuoc() : self === top && innerWidth >= 1100); }
function kemChia() { return !TRONG_KEM && !!KHUNG_BD && !!KHUNG_BD.kemDuoc(); }   // đang ở Bản đồ: bấm thẻ là chia màn luôn

// ---------- chỗ bấm ----------
function lkKem(t, d, chu, lop) {   // chu: HTML đã esc. Không có quyền vào tab đích → chữ thường
  if (!coTab(t)) return lop ? '' : chu;
  return '<a class="' + (lop || 'lk') + '" role="button" tabindex="0" data-kt="' + t + '" data-kd="' + esc(JSON.stringify(d)).replace(/"/g, '&quot;') + '" onclick="lkBam(this,event)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();lkBam(this,event)}">' + chu + '</a>';
}
function lkBam(a, e) { if (e) e.stopPropagation(); moKem(a.getAttribute('data-kt'), JSON.parse(a.getAttribute('data-kd')), a); }
function moKem(t, d, tu) {
  d = d || {};
  if (tu) { [].forEach.call(document.querySelectorAll('.lkDang'), function (x) { x.classList.remove('lkDang') }); tu.classList.add('lkDang'); }
  if (kemDuoc()) {
    if (KHUNG_BD) KHUNG_BD.moKem(t, d); else kemNgan(t, d);
    [].forEach.call(document.querySelectorAll('.phCt.mo'), function (x) { x.classList.remove('mo') });   // chia đôi thì khung này hẹp lại: lớp chi tiết không được đè lên danh sách
    if (tu) setTimeout(function () { if (!tu.isConnected) return; var r = tu.getBoundingClientRect(), g = (r.top + r.bottom) / 2; if (g < 0 || g > innerHeight) tu.scrollIntoView({ block: 'nearest' }) }, 380);
    return;
  }
  if (!TRONG_KEM) { var cu = TABS.filter(function (x) { return !$(x[0]).hidden })[0]; KEM_VE = cu && cu[0] !== t ? [cu[0], cu[1], scrollY] : null; }
  kemDat(t, d);
}

// ---------- tab đích: đặt bộ lọc rồi mở ----------
function kyRieng(d) { return d.ngay ? 'r:' + d.ngay + ':' + (d.den || d.ngay) : d.ky; }
var KEM_LUOT = 0, KEM_VE = null;
var KEM_DAT = {
  ph: function (d) { PH_KY = kyRieng(d) || 'nay'; PH_TIM = d.al || d.ma || ''; PH_PHONG = d.phong || (d.cn ? 'cn:' + d.cn : ''); PH_CANH = !!d.canh; PH_TEST = false; PH_LOAI = ''; PH_CHON = ''; PH_TU_GY = '';
    PH_LUC = d.luc || ''; PH_MO1 = !!(d.al || d.ma || d.luc); PH_GIO = d.gio ? { tu: d.gio[0], den: d.gio[1], ten: d.ten || '', ky: PH_KY } : null; },
  ds: function (d) { DS_KY = kyRieng(d) || '7'; DS_CN = d.cn || ''; DS_NV = d.nv || ''; DS_CA = d.ca || ''; },
  hd: function (d) { HD_KY = kyRieng(d) || 'thang'; HD_CN = d.cn || ''; },
  ma: function (d) { MA_PHAN = 'td'; MA_KY = kyRieng(d) || 'thang'; MA_CN = d.cn || ''; },
  gy: function (d) { GY_KY = kyRieng(d) || '7'; GY_CN = d.cn || ''; GY_NV = d.nv || ''; GY_LOC = d.muc || 0; },
  dg: function (d) { DG_CUON = d.phan || 'soi'; }, dt: function (d) { DT_MO = d.nv || ''; },
  vc: function (d) { LT_CN = d.cn || ''; LT_TUAN = d.ngay ? cong(d.ngay, -((nd(d.ngay).getDay() + 6) % 7)) : ''; LT_CUON = d.ngay || d.cn ? 1 : 0; },
  loi: function (d) { var lui = d.ngay ? Math.round((nd(ngay(new Date())) - nd(d.ngay)) / 864e5) : 0; LOI_NGAY = lui >= 0 && lui < 7 ? lui : 0; LOI_BCM = ''; LOI_PHONG = d.phong || ''; },
  may: function (d) { MAY_PHONG = d.phong || ''; mgDat('may', d.phan === 'cd' ? 'cd' : 'may'); }, dv: function (d) { if (d.phan) dvMucTu(d.phan); }
};
function kemDat(t, d) {
  var luot = ++KEM_LUOT, mo = function () { if (luot !== KEM_LUOT) return; if (KEM_DAT[t]) KEM_DAT[t](d); var ve = KEM_VE; tab(t); KEM_VE = ve; kemNutVe(); };
  if (t === 'ph' && d.ca && !d.gio) {   // mở theo ca: hỏi máy chủ khung giờ thật của ca (Ca 3 kéo qua 0h)
    goi('caChot', { tu: d.ngay, den: d.ngay }).then(function (ds) {
      var c = ds.filter(function (x) { return x.cn === d.cn && x.ngay === d.ngay && x.ca === d.ca })[0];
      if (c) d = Object.assign({}, d, { gio: [c.tu, c.den], den: c.den.slice(0, 10), ten: d.ca + ' ' + thuNgay(d.ngay) }); mo();
    }, mo); return;
  }
  mo();
}

// ---------- kỳ xem riêng (một ngày, một khoảng) trong ô chọn thời gian có sẵn ----------
function tenKy(k) { var m = /^r:(\S{10}):(\S{10})$/.exec(k || ''); return !m ? '' : m[1] === m[2] || m[2] === cong(m[1], 1) ? thuNgay(m[1]) : thuNgay(m[1]).slice(3) + ' đến ' + thuNgay(m[2]).slice(3); }
function kyThem(ds, k) { var t = tenKy(k); return t ? ds.concat([[k, t]]) : ds; }
function locThem(chu, js) { return chu ? '<button class="on locThem" onclick="' + js + '" aria-label="Bỏ lọc ' + esc(chu) + '">' + esc(chu) + ' <i aria-hidden="true">✕</i></button>' : ''; }

// ---------- màn hẹp: nút quay lại đúng chỗ vừa bấm ----------
function kemNutVe() {
  var n = $('kemVe'); if (n) n.remove(); if (!KEM_VE) return;
  n = document.createElement('button'); n.id = 'kemVe'; n.className = 'n'; n.textContent = '‹ ' + KEM_VE[1]; n.onclick = kemVe;
  var m = document.querySelector('main'); m.insertBefore(n, m.firstChild);
}
function kemBoVe() { KEM_VE = null; var n = $('kemVe'); if (n) n.remove(); }   // tự đổi tab thì thôi nút quay lại (tab() gọi)
function kemVe() { var v = KEM_VE; if (!v) return; tab(v[0]); var n = 0, h = setInterval(function () { if (++n > 25 || document.documentElement.scrollHeight - innerHeight >= v[2]) { clearInterval(h); scrollTo(0, v[2]); } }, 100); }

// ---------- /booth mở riêng, màn rộng: ngăn bên phải ----------
var KEM_F = null, KEM_D = null;
function kemGui() { var w = KEM_F && KEM_F.contentWindow, n = 0, cu = KEM_D; (function doi() { if (cu !== KEM_D || !KEM_F) return; var co = false; try { co = w.KEM_SAN; } catch (e) { co = false; } if (co) w.kemDat(cu[0], cu[1]); else if (++n < 600) setTimeout(doi, 100); })(); }
function kemNgan(t, d) {
  var el = $('kemNgan');
  if (!el) {
    el = document.createElement('aside'); el.id = 'kemNgan'; el.setAttribute('aria-label', 'Màn mở kèm');
    el.innerHTML = '<div class="kemDau"><b id="kemTen"></b><button class="n" onclick="kemDong()">Đóng</button></div><p id="kemGhi" class="nho"></p>';
    KEM_F = document.createElement('iframe'); KEM_F.name = 'mfkem'; KEM_F.title = 'Màn mở kèm'; KEM_F.allow = 'clipboard-write; fullscreen'; KEM_F.src = location.pathname; KEM_F.onload = kemGui; el.appendChild(KEM_F);
    window.__kem = { tab: function (x) { $('kemTen').textContent = (TABS.filter(function (y) { return y[0] === x })[0] || ['', ''])[1]; } };
    document.body.appendChild(el); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kemDong(); });
  }
  KEM_D = [t, d]; window.__kem.tab(t); $('kemGhi').textContent = d.ghi || ''; el.classList.add('mo'); kemGui();
}
function kemDong() { var el = $('kemNgan'); if (el) el.classList.remove('mo'); }
function kemBo() { var el = $('kemNgan'); if (el) el.remove(); KEM_F = KEM_D = null; }   // đăng xuất, hết phiên: gỡ hẳn ngăn, không để số của người trước trên màn đăng nhập

// ---------- bấm nhanh nhiều chỗ: chỉ vẽ lần hỏi mới nhất của mỗi tab ----------
var MOI_LUOT = {};
function moiNhat(t, p) { var n = MOI_LUOT[t] = (MOI_LUOT[t] || 0) + 1; return new Promise(function (ok, loi) { p.then(function (x) { if (MOI_LUOT[t] === n) ok(x); }, function (e) { if (MOI_LUOT[t] === n) loi(e); }); }); }
