// 16/12 (Hào: "mục cảnh báo trên /booth cho tôi xem những việc gấp cần làm ngay để không ảnh hưởng hệ thống"). Chỉ admin.
//  • Tổng quan: khung "Việc gấp" trên cùng – gom cảnh báo đang mở (máy booth, việc nền máy chủ, giới hạn dịch vụ, hạn gói, bản app), đỏ → cam → vàng.
//    Không có việc → 1 dòng xanh. Nút "Mở" đi tới tab xử lý, "✓ Ẩn hôm nay" (trước 30/12 là "Đã xử lý") ẩn tới hết ngày, hôm sau còn lỗi thì hiện lại (16/12 Hào). Chấm đỏ trên menu Tổng quan khi có việc đỏ.
//  • Hệ thống (trước 23/12 tên Dịch vụ): thêm mục "Việc nền máy chủ" (nhịp tim từng việc cron) + "Bản app máy booth" (máy thử, mở cho tất cả, quay về bản trước).
// Máy chủ: btQL viecGap → { luc, ds[{id,muc,nhom,tieu,nd,lam,tab}], an, dem{do,cam,vang} } · viecGapAn {id,muc} · dv (+ nen[]) · appXem / appMo / appVe / appMayThu {ds}
/* global ngGon, TRONG_KEM, kemChia, moKem, $, esc, goi, bao, tab, TOI, pxO, pxTai, DT_HEP, dvMucTu, htVeDau, KHUNG_BD, mgDat, coTab */
/* exported veVg, vgAn, vgMo, vgThem, dvNenHtml, dvNenTom, dvApp, dvAppTom, appMo, appVe, appLuuThu, vgMoDuoc */
var VG = null, VG_MO = false, APP = null;
var VG_MUC = { do: ['Làm ngay', 'do'], cam: ['Trong tuần', 'cam'], vang: ['Nên xem', 'vang'] };
function vgLoai(x) { return String(x.id || '').split('|')[0].replace(/[^a-z]/gi, ''); }
function vgMoDuoc(t) { return !!t && (t === 'vp' ? !(TOI && TOI.dh) : coTab(t)); }   // việc ở tab mình không có thì không hiện nút Mở
function vgDong(x) {
  if (x.tab && !vgMoDuoc(x.tab)) x = Object.assign({}, x, { tab: '' });
  return '<div class="vgDong vg-' + x.muc + (x.tab ? ' coMo' : '') + '"><div class="vgNd"' + (x.tab ? ' onclick="if(DT_HEP.matches)vgMo(\'' + x.tab + '\',\'' + vgLoai(x) + '\')"' : '') + '><div class="vgTieu"><i class="vgCham"></i>' + esc(ngGon(x.tieu)) + '<span class="vgNhom">' + esc(x.nhom) + '</span></div>' +
    (x.nd ? '<div class="nho">' + esc(ngGon(x.nd)) + '</div>' : '') + (x.lam ? '<div class="vgLam">' + esc(ngGon(x.lam).replace('tab Dịch vụ', 'tab Hệ thống')) + '</div>' : '') + '</div>' +
    '<div class="vgNut">' + (x.tab ? '<button class="n" onclick="vgMo(\'' + x.tab + '\',\'' + vgLoai(x) + '\')">Mở</button>' : '') +
    '<button class="n nhat" onclick="vgAn(\'' + esc(x.id).replace(/'/g, '\\\'') + '\',\'' + x.muc + '\')" title="Ẩn hôm nay: không báo lại tới hết ngày, mai còn lỗi thì báo tiếp" aria-label="Ẩn hôm nay">' + MFIC('tick') + '<span class="vgChu">Ẩn hôm nay</span></button></div></div>' + pxO('vg', x);   // 23/12 phương án agent soạn (phuong-an.js)
}
function vgVe(d) {
  VG = d = d || { ds: [], dem: {} }; d.dem = d.dem || {};
  var el = $('viecGap'); if (!el) return;
  var nut = document.querySelector('#nav button[data-gop="tq"]'); if (nut) nut.classList.toggle('coDo', !!d.dem.do);
  var luc = d.luc ? new Date(d.luc + 7 * 3600e3).toISOString().slice(11, 16) : '';
  if (!d.ds.length) { el.innerHTML = '<div class="vgOn" title="Kiểm lúc ' + luc + '"><i></i><b>Không có việc gấp' + (d.an ? ' | ' + d.an + ' đã ẩn hôm nay' : '') + '</b><span>' + luc + '</span></div>'; return; }   // 17/12 (Hào): luôn 1 dòng
  // 28/12 (Hào duyệt): hiện sẵn 2 việc gấp nhất (việc đỏ thì luôn hiện hết), phần còn lại sau "Xem thêm"
  var xep = ['do', 'cam', 'vang'].reduce(function (r, m) { return r.concat(d.ds.filter(function (x) { return x.muc === m; })); }, []), soDo = xep.filter(function (x) { return x.muc === 'do'; }).length;
  var dau = xep.slice(0, Math.max(2, soDo)), con = xep.slice(dau.length);
  var conChu = [['cam', 'trong tuần'], ['vang', 'nên xem']].map(function (m) { var n = con.filter(function (x) { return x.muc === m[0]; }).length; return n ? n + ' việc ' + m[1] : ''; }).filter(Boolean).join(', ');
  var dem = ['do', 'cam', 'vang'].filter(function (m) { return d.dem[m] }).map(function (m) { return '<span class="nhan ' + VG_MUC[m][1] + '">' + d.dem[m] + ' ' + VG_MUC[m][0].toLowerCase() + '</span>' }).join(' ');
  el.innerHTML = '<div class="the vgHop' + (d.dem.do ? ' coDo' : '') + '"><h3>Việc gấp <span class="vgDem">' + dem + '</span><span class="nho vgLuc">' + (d.an ? d.an + ' đã ẩn | ' : '') + luc + '</span></h3>' +
    (VG_MO ? xep : dau).map(vgDong).join('') + (con.length ? '<button class="vgThem" aria-expanded="' + VG_MO + '" onclick="vgThem()">' + (VG_MO ? 'Thu gọn' : 'Xem thêm ' + conChu) + '</button>' : '') + '</div>';
  pxTai('vg', d.ds, function (x) { return x.muc !== 'vang'; });
}
function veVg() {
  var el = $('viecGap'); if (!el) return;
  if (!TOI || TOI.vai !== 'admin') { el.hidden = true; return; }
  el.hidden = false; if (!VG) el.innerHTML = '<p class="nho">Đang kiểm việc gấp…</p>';
  goi('viecGap', {}).then(vgVe, function (e) { el.innerHTML = '<div class="vgOn vgLoi"><i></i>Không kiểm được việc gấp: ' + esc(e.message) + '</div>'; });
}
function vgThem() { VG_MO = !VG_MO; vgVe(VG); }
function vgMo(t, loai) { if (t === 'vp') { if (KHUNG_BD && KHUNG_BD.mo('le', 'anh', '/van-phong/')) return; if (TRONG_KEM) { window.open('/van-phong/', '_blank'); return; } location.href = '/van-phong/'; return; } if (kemChia()) { moKem(t, { phan: loai }); return; } if (t === 'dv') dvMucTu(loai); if (t === 'may') mgDat('may', loai === 'cd' ? 'cd' : 'may'); tab(t); }   // 19/12 việc văn phòng mở trang riêng /van-phong/
function vgAn(id, muc) { bao('Đang lưu…'); goi('viecGapAn', { id: id, muc: muc }).then(function (d) { bao(''); vgVe(d); }, function (e) { bao(e.message) }); }

// ---------- Hệ thống › Việc nền ----------
var NEN_NHOM = [['phut', 'Mỗi phút'], ['5phut', '5 phút/lần'], ['gio', 'Mỗi giờ'], ['ngay', 'Hằng ngày'], ['tuan', 'Thứ Hai'], ['ngoai', 'GitHub, thứ Hai']], NEN_MO = false;
function nenLuc(g) {   // hôm nay chỉ ghi giờ, ngày khác ghi thêm ngày
  if (!g) return 'chưa chạy'; var vn = function (ms) { return new Date(ms + 7 * 3600e3).toISOString() }, t = vn(g * 1000);
  return t.slice(11, 16) + (t.slice(0, 10) === vn(Date.now()).slice(0, 10) ? '' : ' ' + t.slice(8, 10) + '/' + t.slice(5, 7));
}
function nenXau(ds) { return (ds || []).filter(function (x) { return x.tt !== 'xanh' }).sort(function (a, b) { return (b.tt !== 'vang') - (a.tt !== 'vang') || (b.tien ? 1 : 0) - (a.tien ? 1 : 0) }); }
function dvNenTom(ds) {
  if (!ds || !ds.length) return { tt: '', chu: 'Chưa có số' };
  var xau = nenXau(ds); if (!xau.length) return { tt: 'la', chu: 'Cả ' + ds.length + ' việc đang chạy tốt' };
  return { tt: xau[0].tt === 'vang' ? 'vang' : 'do', chu: xau[0].ten + (xau[0].tt === 'vang' ? ' lỗi lần gần nhất' : ' đang hỏng') + (xau.length > 1 ? ' | thêm ' + (xau.length - 1) + ' việc' : '') };
}
// 23/12: việc lỗi hiện đủ, việc đang ổn gói lại theo nhịp chạy (tên + lần chạy tốt gần nhất)
function dvNenHtml(ds) {
  if (!ds || !ds.length) return '<p class="nho">Chưa có số.</p>';
  var xau = nenXau(ds), on = ds.filter(function (x) { return x.tt === 'xanh' }), kieu = {}; NEN_NHOM.forEach(function (n) { kieu[n[0]] = n[1] });
  return '<p class="nho htGhi">Việc hằng ngày lỡ giờ sẽ tự chạy bù. Việc hỏng báo email + chuông (việc liên quan tiền báo lại mỗi 2 giờ).</p>' +
    (xau.length ? '<div class="htDs">' + xau.map(function (x) {
      return '<div class="htDong"><span><b>' + esc(x.ten) + '</b><small>' + esc(kieu[x.kieu] || '') + (x.hen && x.hen[0] !== ':' ? ' ' + esc(x.hen) : '') + (x.tien ? ' | tiền/khách' : '') + ' | chạy tốt ' + nenLuc(x.tot) + (x.loi ? '<br>' + esc(x.loi.slice(0, 120)) : '') + '</small></span>' +
        '<span class="nhan ' + (x.tt === 'vang' ? 'vang' : 'do') + '">' + (x.tt === 'vang' ? 'Lỗi lần gần nhất' : 'Hỏng') + '</span></div>';
    }).join('') + '</div>' : '') +
    '<details class="nenOn"' + (NEN_MO || !xau.length ? ' open' : '') + ' ontoggle="NEN_MO=this.open"><summary>' + on.length + ' việc đang chạy tốt</summary><p class="nho">Giờ bên phải là lần chạy tốt gần nhất. Dấu * là việc ảnh hưởng tiền hoặc khách.</p><div class="nenLuoi">' +
    NEN_NHOM.map(function (n) {
      var o = on.filter(function (x) { return x.kieu === n[0] }); if (!o.length) return '';
      return '<section><h4>' + n[1] + '</h4>' + o.map(function (x) { return '<div class="nenD"><span>' + esc(x.ten.replace(/ \((GitHub, )?thứ Hai\)$/, '')) + (x.tien ? ' <em title="Ảnh hưởng tiền/khách">*</em>' : '') + '</span><time>' + nenLuc(x.tot) + '</time></div>' }).join('') + '</section>';
    }).join('') + '</div></details>';
}

// ---------- Hệ thống › Bản app máy booth ----------
function appNgay(p) { return /^\d{8}/.test(p || '') ? p.slice(6, 8) + '/' + p.slice(4, 6) : p || ''; }
function appBan(b, ten) { return '<div><span>' + esc(ten) + '</span><span>' + (b ? '<span class="mono">' + esc(b.phien) + '</span><small>' + esc((b.ghi || '').replace(/^[0-9a-f]{7} /, '')) + '</small>' : '<small>chưa có</small>') + '</span></div>'; }
function appCu(d, m) { return !!(d.on_dinh && m.ban && m.ban !== d.on_dinh.phien && !(d.cho_mo && m.ban === d.thu.phien)); }
function dvAppTom() {
  var d = APP; if (!d) return { tt: '', chu: 'Đang tải…' }; if (d.hong) return { tt: 'vang', chu: 'Không đọc được bản app' };
  var may = d.may || [], cu = may.filter(function (m) { return appCu(d, m) }).length, thu = d.may_thu.length;
  if (d.cho_mo) return { tt: 'vang', chu: 'Đang thử bản ' + appNgay(d.thu.phien) + (thu ? ' trên ' + thu + ' máy' : '') + (may.some(function (m) { return m.thu && m.da_chup === false }) ? ', còn máy chưa chụp thử' : ', chờ mở cho tất cả') };
  return { tt: thu ? cu ? 'vang' : 'la' : 'vang', chu: ['Bản ' + appNgay((d.on_dinh || {}).phien), thu ? thu + ' máy thử' : 'chưa chọn máy thử', cu ? cu + ' máy bản cũ' : ''].filter(Boolean).join(' | ') };
}
function appVe2(d) {
  APP = d; if (typeof htVeDau === 'function') htVeDau(); var el = $('dvApp'); if (!el) return;
  var may = d.may || [], cns = []; may.forEach(function (m) { if (cns.indexOf(m.cn) < 0) cns.push(m.cn) });
  el.innerHTML = '<p class="nho htGhi">Bản mới về máy thử trước. Chạy ổn ' + d.tu_mo_gio + ' giờ và đã chụp, in thật ít nhất 1 lượt trên mỗi máy thử thì máy chủ tự mở cho tất cả, hoặc anh bấm mở ngay.' +
    (d.may_thu.length ? '' : ' <b style="color:var(--vang)">Chưa chọn máy thử: bản mới về tất cả máy ngay.</b>') + '</p>' +
    '<div class="appBan">' + appBan(d.on_dinh, 'Tất cả máy') + appBan(d.cho_mo ? d.thu : null, 'Đang thử') + appBan(d.truoc, 'Bản trước') + '</div>' +
    (d.cho_mo || d.truoc ? '<div class="hang htNut">' + (d.cho_mo ? '<button class="n chinh" onclick="appMo()">Mở cho tất cả máy</button>' : '') + (d.truoc ? '<button class="n" onclick="appVe()">Quay về bản trước</button>' : '') + '</div>' : '') +
    '<h4 class="appH">Tick chọn máy thử <span class="nho">nên 1–2 máy</span></h4><div class="appLuoi">' + cns.map(function (cn) {
      return '<section><h4>' + esc(cn || 'Chưa rõ chi nhánh') + '</h4>' + may.map(function (m, i) {
        if (m.cn !== cn) return '';
        var im = m.song != null && m.song > 15, tt = [appCu(d, m) ? '<span class="nhan vang">bản cũ ' + esc(appNgay(m.ban)) + '</span>' : d.cho_mo && m.ban === d.thu.phien ? '<span class="nhan test">bản thử</span>' + (m.da_chup ? ' đã chụp, in' : '') : !m.ban ? 'chưa báo bản' : '',
          d.cho_mo && m.da_chup === false ? '<span class="nhan vang">chưa chụp thử</span>' : '',
          im ? 'im ' + (m.song >= 120 ? Math.round(m.song / 60) + ' giờ' : m.song + ' phút') : ''].filter(Boolean).join(' ') || (m.song == null ? '' : 'đang chạy');
        return '<label class="appThu"><input type="checkbox" id="appT' + i + '"' + (m.thu ? ' checked' : '') + '><span>' + esc(m.phong || m.may) + '</span><small>' + tt + '</small></label>';
      }).join('') + '</section>';
    }).join('') + '</div><div class="hang htNut"><button class="n" onclick="appLuuThu()">Lưu máy thử</button></div>';
}
function dvApp() { var el = $('dvApp'); if (!el) return; goi('appXem', {}).then(appVe2, function (e) { APP = { hong: 1, may_thu: [] }; htVeDau(); el.innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
function appMo() { bao('Đang mở bản ' + APP.thu.phien + ' cho tất cả máy…'); goi('appMo', {}).then(function (d) { bao('Đã mở. Máy tự thay bản khi rảnh ở màn chờ.'); appVe2(d); }, function (e) { bao(e.message) }); }
function appVe() { if (!confirm('Quay mọi máy về bản ' + APP.truoc.phien + '?')) return; bao('Đang quay về…'); goi('appVe', {}).then(function (d) { bao('Đã quay về. Máy tự thay bản khi rảnh ở màn chờ.'); appVe2(d); }, function (e) { bao(e.message) }); }
function appLuuThu() {
  var ds = (APP.may || []).filter(function (m, i) { return $('appT' + i).checked }).map(function (m) { return m.may });
  bao('Đang lưu…'); goi('appMayThu', { ds: ds }).then(function (d) { bao('Đã lưu ' + ds.length + ' máy thử'); appVe2(d); }, function (e) { bao(e.message) });
}
