// 16/12 (Hào: "mục cảnh báo trên /booth cho tôi xem những việc gấp cần làm ngay để không ảnh hưởng hệ thống"). Chỉ admin.
//  • Tổng quan: khung "Việc gấp" trên cùng – gom cảnh báo đang mở (máy booth, việc nền máy chủ, giới hạn dịch vụ, hạn gói, bản app), đỏ → cam → vàng.
//    Không có việc → 1 dòng xanh. Nút "Mở" đi tới tab xử lý, "✓ Đã xử lý" ẩn tới hết ngày, hôm sau còn lỗi thì hiện lại (16/12 Hào). Chấm đỏ trên menu Tổng quan khi có việc đỏ.
//  • Dịch vụ: thêm "4. Việc nền máy chủ" (nhịp tim từng việc cron) + "5. Bản app máy booth" (máy thử, mở cho tất cả, quay về bản trước).
// Máy chủ: btQL viecGap → { luc, ds[{id,muc,nhom,tieu,nd,lam,tab}], an, dem{do,cam,vang} } · viecGapAn {id,muc} · dv (+ nen[]) · appXem / appMo / appVe / appMayThu {ds}
/* global $, esc, goi, bao, tab, TOI, pxO, pxTai */
/* exported veVg, vgAn, vgMo, vgVang, dvNenHtml, dvApp, appMo, appVe, appLuuThu */
var VG = null, VG_VANG = false, APP = null;
var VG_MUC = { do: ['Làm ngay', 'do'], cam: ['Trong tuần', 'cam'], vang: ['Nên xem', 'vang'] };
function vgDong(x) {
  return '<div class="vgDong vg-' + x.muc + (x.tab ? ' coMo' : '') + '"><div class="vgNd"' + (x.tab ? ' onclick="if(DT_HEP.matches)vgMo(\'' + x.tab + '\')"' : '') + '><div class="vgTieu">' + esc(x.tieu) + '<span class="vgNhom">' + esc(x.nhom) + '</span></div>' +
    (x.nd ? '<div class="nho">' + esc(x.nd) + '</div>' : '') + (x.lam ? '<div class="vgLam">' + esc(x.lam) + '</div>' : '') + '</div>' +
    '<div class="vgNut">' + (x.tab ? '<button class="n" onclick="vgMo(\'' + x.tab + '\')">Mở</button>' : '') +
    '<button class="n nhat" onclick="vgAn(\'' + esc(x.id).replace(/'/g, '\\\'') + '\',\'' + x.muc + '\')" title="Đã xử lý hôm nay: không báo lại tới hết ngày, mai còn lỗi thì báo tiếp" aria-label="Đã xử lý">✓<span class="vgChu"> Đã xử lý</span></button></div></div>' + pxO('vg', x);   // 23/12 phương án agent soạn (phuong-an.js)
}
function vgVe(d) {
  VG = d = d || { ds: [], dem: {} }; d.dem = d.dem || {};
  var el = $('viecGap'); if (!el) return;
  var nut = document.querySelector('#nav button[data-gop="tq"]'); if (nut) nut.classList.toggle('coDo', !!d.dem.do);
  var luc = d.luc ? new Date(d.luc + 7 * 3600e3).toISOString().slice(11, 16) : '';
  if (!d.ds.length) { el.innerHTML = '<div class="vgOn" title="Kiểm lúc ' + luc + '"><i></i><b>Không có việc gấp' + (d.an ? ' | ' + d.an + ' đã xử lý hôm nay' : '') + '</b><span>' + luc + '</span></div>'; return; }   // 17/12 (Hào): luôn 1 dòng
  var gap = d.ds.filter(function (x) { return x.muc !== 'vang' }), vang = d.ds.filter(function (x) { return x.muc === 'vang' });
  var dem = ['do', 'cam', 'vang'].filter(function (m) { return d.dem[m] }).map(function (m) { return '<span class="nhan ' + VG_MUC[m][1] + '">' + d.dem[m] + ' ' + VG_MUC[m][0].toLowerCase() + '</span>' }).join(' ');
  el.innerHTML = '<div class="the vgHop' + (d.dem.do ? ' coDo' : '') + '"><h3>Việc gấp <span class="vgDem">' + dem + '</span><span class="nho vgLuc">' + (d.an ? d.an + ' đã xử lý | ' : '') + luc + '</span></h3>' +
    gap.map(vgDong).join('') +
    (vang.length ? (gap.length ? '<button class="vgThem" onclick="vgVang()">' + (VG_VANG ? 'Ẩn' : 'Xem') + ' ' + vang.length + ' việc nên xem</button>' : '') + (VG_VANG || !gap.length ? vang.map(vgDong).join('') : '') : '') + '</div>';
  pxTai('vg', d.ds, function (x) { return x.muc !== 'vang'; });
}
function veVg() {
  var el = $('viecGap'); if (!el) return;
  if (!TOI || TOI.vai !== 'admin') { el.hidden = true; return; }
  el.hidden = false; if (!VG) el.innerHTML = '<p class="nho">Đang kiểm việc gấp…</p>';
  goi('viecGap', {}).then(vgVe, function (e) { el.innerHTML = '<div class="vgOn vgLoi"><i></i>Không kiểm được việc gấp: ' + esc(e.message) + '</div>'; });
}
function vgVang() { VG_VANG = !VG_VANG; vgVe(VG); }
function vgMo(t) { if (t === 'vp') { location.href = '/van-phong/'; return; } tab(t); }   // 19/12 việc văn phòng mở trang riêng /van-phong/
function vgAn(id, muc) { bao('Đang lưu…'); goi('viecGapAn', { id: id, muc: muc }).then(function (d) { bao(''); vgVe(d); }, function (e) { bao(e.message) }); }

// ---------- Dịch vụ › 4. Việc nền ----------
var NEN_KIEU = { phut: 'mỗi phút', '5phut': '5 phút/lần', ngay: 'hằng ngày', tuan: 'thứ Hai', gio: 'mỗi giờ', ngoai: 'GitHub, thứ Hai' };
function nenLuc(g) { if (!g) return '–'; var t = new Date(g * 1000 + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
function dvNenHtml(ds) {
  if (!ds || !ds.length) return '';
  var tt = function (x) { return '<span class="nhan ' + (x.tt === 'xanh' ? 'la' : x.tt === 'vang' ? 'vang' : 'do') + '">' + (x.tt === 'xanh' ? 'Ổn' : x.tt === 'vang' ? 'Lỗi lần gần nhất' : 'Hỏng') + '</span>' };
  var hong = ds.filter(function (x) { return x.tt !== 'xanh' }).length;
  return '<div class="the"><h3>4. Việc nền máy chủ</h3><p class="nho" style="margin-top:-4px">Máy chủ tự chạy các việc này. Việc hằng ngày lỡ giờ sẽ tự chạy bù trong ngày. ' +
    (hong ? '<b style="color:var(--do)">' + hong + ' việc cần xem.</b> ' : 'Tất cả đang chạy bình thường. ') + 'Việc hỏng: email + chuông cho admin (việc liên quan tiền báo lại mỗi 2 giờ).</p>' +
    '<table class="gyBang dvBang">' + ds.map(function (x) {
      return '<tr><td><b style="font-weight:500">' + esc(x.ten) + '</b>' + (x.tien ? ' <span class="nho">| tiền/khách</span>' : '') +
        '<div class="nho">' + esc(NEN_KIEU[x.kieu] || '') + (x.hen && x.hen[0] !== ':' ? ' ' + esc(x.hen) : '') + ' | chạy tốt ' + nenLuc(x.tot) + (x.tt !== 'xanh' && x.loi ? ' | ' + esc(x.loi.slice(0, 120)) : '') + '</div></td><td class="r">' + tt(x) + '</td></tr>';
    }).join('') + '</table></div>';
}

// ---------- Dịch vụ › 5. Bản app máy booth ----------
function appBan(b, ten) { return b ? '<b style="font-weight:500">' + esc(ten) + '</b> <span class="mono">' + esc(b.phien) + '</span><div class="nho">' + esc((b.ghi || '').replace(/^[0-9a-f]{7} /, '')) + '</div>' : '<b style="font-weight:500">' + esc(ten) + '</b> <span class="nho">chưa có</span>'; }
function appVe2(d) {
  APP = d; var el = $('dvApp'); if (!el) return;
  var may = d.may || [], h = '<div class="the"><h3>5. Bản app máy booth</h3><p class="nho" style="margin-top:-4px">Bản mới chỉ về <b>máy thử</b> trước. Máy thử chạy ổn ' + d.tu_mo_gio + ' giờ thì máy chủ tự mở cho tất cả, hoặc anh bấm Mở ngay. ' +
    (d.may_thu.length ? '' : '<b style="color:var(--vang)">Chưa chọn máy thử: bản mới về tất cả máy ngay như trước.</b>') + '</p>' +
    '<div class="appBan">' + '<div>' + appBan(d.on_dinh, 'Tất cả máy') + '</div><div>' + appBan(d.cho_mo ? d.thu : null, 'Đang thử') + '</div><div>' + appBan(d.truoc, 'Bản trước') + '</div></div>' +
    '<div class="hang" style="margin-top:10px">' + (d.cho_mo ? '<button class="n chinh" onclick="appMo()">Mở cho tất cả máy</button>' : '') + (d.truoc ? '<button class="n" onclick="appVe()">Quay về bản trước</button>' : '') + '</div>' +
    '<table class="gyBang dvBang">' + may.map(function (m, i) {
      var cu = d.on_dinh && m.ban && m.ban !== d.on_dinh.phien && !(d.cho_mo && m.ban === d.thu.phien);
      return '<tr><td><label class="appThu"><input type="checkbox" id="appT' + i + '"' + (m.thu ? ' checked' : '') + '> <b style="font-weight:500">' + esc(m.phong || m.may) + '</b> <span class="nho">' + esc(m.cn) + '</span></label>' +
        '<div class="nho">' + (m.ban ? '<span class="mono">' + esc(m.ban) + '</span>' : 'chưa báo bản') + (m.song == null ? '' : m.song > 15 ? ' | im ' + (m.song >= 120 ? Math.round(m.song / 60) + ' giờ' : m.song + ' phút') : ' | đang chạy') + '</div></td>' +
        '<td class="r">' + (cu ? '<span class="nhan vang">bản cũ</span>' : m.thu ? '<span class="nhan test">máy thử</span>' : '') + '</td></tr>';
    }).join('') + '</table><div class="hang" style="margin-top:10px"><button class="n" onclick="appLuuThu()">Lưu máy thử</button><span class="nho">Nên chọn 1–2 máy, mỗi chi nhánh lớn 1 máy.</span></div></div>';
  el.innerHTML = h;
}
function dvApp() { var el = $('dvApp'); if (!el) return; goi('appXem', {}).then(appVe2, function (e) { el.innerHTML = '<p class="nho">Bản app: ' + esc(e.message) + '</p>'; }); }
function appMo() { bao('Đang mở bản ' + APP.thu.phien + ' cho tất cả máy…'); goi('appMo', {}).then(function (d) { bao('Đã mở. Máy tự thay bản khi rảnh ở màn chờ.'); appVe2(d); }, function (e) { bao(e.message) }); }
function appVe() { if (!confirm('Quay mọi máy về bản ' + APP.truoc.phien + '?')) return; bao('Đang quay về…'); goi('appVe', {}).then(function (d) { bao('Đã quay về. Máy tự thay bản khi rảnh ở màn chờ.'); appVe2(d); }, function (e) { bao(e.message) }); }
function appLuuThu() {
  var ds = (APP.may || []).filter(function (m, i) { return $('appT' + i).checked }).map(function (m) { return m.may });
  bao('Đang lưu…'); goi('appMayThu', { ds: ds }).then(function (d) { bao('Đã lưu ' + ds.length + ' máy thử'); appVe2(d); }, function (e) { bao(e.message) });
}
