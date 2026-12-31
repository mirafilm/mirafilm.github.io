// 23/12 (Hào duyệt): Analytics › Web và app NV – tổng ẩn danh theo tuần (btQL demTT, chỉ admin). Trang gửi: chung/dem.js, máy chủ: may-chu src/dem.js.
// Không có số theo người, chi nhánh hay lượt; app NV không đếm quản lý, dưới 5 lần / tuần không hiện số. Không dùng để đánh giá nhân viên.
/* global $, goi, esc, dangTai, bao, thuNgay */
var DEM_KQ = null, DEM_TUAN = '', DEM_XEM = 'ca';
var DEM_KHOANG = ['Dưới 1 phút', '1 đến 3 phút', '3 đến 5 phút', '5 đến 10 phút', 'Trên 10 phút'];
var DEM_TAB = { tab_tabCa: 'Ca', tab_tabChot: 'Chốt ca', tab_tabLich: 'Lịch', tab_tabSoTay: 'Sổ tay', tab_tabHoiDap: 'Hỏi đáp', tab_tabUuDai: 'Ưu đãi', tab_tabThem: 'Thêm', tab_tabTB: 'Thông báo' };
var DEM_VIEC = { vaoCa: 'Vào ca', raCa: 'Ra ca', ccGui: 'Gửi chốt ca', chiThem: 'Thêm khoản chi', hoanThem: 'Ghi hoàn tiền khách', ghiChu: 'Gửi ghi chú', baoSuCo: 'Báo sự cố', dk: 'Đăng ký ca', xinDoi: 'Xin đổi ca', xinCheo: 'Xin đổi chéo', cheoTraLoi: 'Trả lời đổi chéo', layMa: 'Lấy mã ưu đãi', traMa: 'Tra mã', kmLay: 'Lấy mã khuyến mãi chờ', kmDung: 'Dùng khuyến mãi', hdHoi: 'Hỏi trợ lý', sbLenh: 'Điều khiển phòng self-booth' };
function veDem() {
  dangTai('demTt');
  goi('demTT', { so: 12 }).then(function (d) { DEM_KQ = d; if (d.tuan.indexOf(DEM_TUAN) < 0) DEM_TUAN = d.tuan[0] || ''; veDemMoi(); }).catch(function (e) { $('demTt').innerHTML = ''; bao(e.message); });
}
function demThanh(ds, mau) {   // ds = [[tên, số, chú thích]]; thanh dài theo mau
  return ds.map(function (x) { var n = x[1]; return '<div class="thanh"><span>' + esc(x[0]) + '</span><i><em style="width:' + (n > 0 && mau ? Math.min(100, Math.round(n / mau * 100)) : 0) + '%"></em></i><small>' + (n === -1 ? 'dưới ' + DEM_KQ.it_nhat : n) + (x[2] ? ' ' + x[2] : '') + '</small></div>'; }).join('');
}
function demPt(a, b) { return b > 0 && a >= 0 ? '(' + Math.round(a / b * 100) + '%)' : ''; }
function demGio(o, t) { var ds = DEM_KHOANG.map(function (x, i) { return [x, o[t + i] || 0]; }), c = ds.reduce(function (s, x) { return s + Math.max(0, x[1]); }, 0); return c || ds.some(function (x) { return x[1]; }) ? demThanh(ds, c) : '<p class="nho">Chưa có số.</p>'; }
function veDemMoi() {
  var d = DEM_KQ, o = (d[DEM_XEM] || {})[DEM_TUAN] || {}, v = function (k) { return o[k] || 0; };
  var h = '<div class="chip">' + [['ca', 'Trang chọn ảnh'], ['nv', 'App nhân viên']].map(function (x) { return '<button class="' + (DEM_XEM === x[0] ? 'on' : '') + '" onclick="DEM_XEM=\'' + x[0] + '\';veDemMoi()">' + x[1] + '</button>'; }).join('') +
    (d.tuan.length ? '<select aria-label="Tuần" onchange="DEM_TUAN=this.value;veDemMoi()">' + d.tuan.map(function (t) { return '<option value="' + esc(t) + '"' + (t === DEM_TUAN ? ' selected' : '') + '>Tuần từ ' + thuNgay(t) + '</option>'; }).join('') + '</select>' : '') + '</div>';
  h += '<p class="nho ghiChu" style="margin:-6px 0 12px">' + (DEM_XEM === 'ca' ? 'Đếm theo lượt mở trang, không biết là khách nào. Một khách mở lại trang thì tính thêm 1 lượt.' : 'Tổng cả 3 chi nhánh, không biết là ai. Không đếm quản lý. Việc dưới ' + d.it_nhat + ' lần trong tuần không hiện số.') + '</p>';
  if (!Object.keys(o).length) { $('demTt').innerHTML = h + '<div class="the"><p class="nho">Chưa có số trong tuần này.</p></div>'; return; }
  if (DEM_XEM === 'ca') {
    var mo = v('mo');
    h += '<div class="the"><h3>Khách đi tới bước nào</h3>' + demThanh([['Mở trang', mo], ['Thả tim', v('tim'), demPt(v('tim'), mo)], ['Sang ghép khung', v('ghep'), demPt(v('ghep'), mo)], ['Xem lại', v('xem'), demPt(v('xem'), mo)], ['Gửi in', v('gui'), demPt(v('gui'), mo)]], mo) + '</div>' +
      '<div class="the"><h3>Thời gian chọn ảnh</h3><p class="nho">Từ lúc mở trang tới lúc sang ghép khung.</p>' + demGio(o, 't1_') + '</div>' +
      '<div class="the"><h3>Thời gian ghép khung</h3><p class="nho">Từ lúc sang ghép khung tới lần Gửi in đầu tiên.</p>' + demGio(o, 't2_') + '</div>' +
      '<div class="the"><h3>Bao nhiêu lượt có dùng</h3>' + demThanh([['Quay lại chọn ảnh', v('lai'), demPt(v('lai'), mo)], ['Đổi khung', v('doikhung'), demPt(v('doikhung'), mo)], ['Xoay hoặc lật ảnh', v('xoay'), demPt(v('xoay'), mo)], ['Căn vị trí ảnh', v('canh'), demPt(v('canh'), mo)], ['Chọn trắng đen', v('td'), demPt(v('td'), mo)], ['Tải ảnh lên', v('tailen'), demPt(v('tailen'), mo)]], mo) + '</div>' +
      '<div class="the"><h3>Khác</h3>' + demThanh([['Gửi in bị lỗi', v('guiloi'), 'lần'], ['Bạn cùng nhóm mở xem', v('ban')], ['Mở lại sau khi đã gửi đủ', v('xemlai')]], Math.max(mo, 1)) + '</div>';
  } else {
    var tabs = Object.keys(DEM_TAB).map(function (k) { return [DEM_TAB[k], v(k)]; }).sort(function (a, b) { return b[1] - a[1]; });
    var viec = Object.keys(DEM_VIEC).map(function (k) { return { ten: DEM_VIEC[k], ok: v('ok_' + k), loi: v('loi_' + k) }; }).filter(function (x) { return x.ok || x.loi; });
    var so = function (n) { return n === -1 ? 'dưới ' + d.it_nhat : n; };
    h += '<div class="the"><h3>Tab hay mở</h3><p class="nho">App mở ' + so(v('mo')) + ' lần trong tuần. Tab Ca hiện sẵn khi mở app nên chỉ tính lúc bấm quay lại.</p>' + demThanh(tabs, tabs[0][1]) + '</div>' +
      '<div class="the"><h3>Chốt ca</h3><p class="nho">' + so(v('tab_tabChot')) + ' lần mở tab, ' + so(v('ok_ccGui')) + ' lần gửi được. Thời gian ở tab Chốt ca cho tới lúc gửi:</p>' + demGio(o, 'tcc_') + '</div>' +
      '<div class="the"><h3>Việc làm được và bị báo lỗi</h3>' + (viec.length ? '<div class="cuon"><table><tr><th>Việc</th><th style="text-align:right">Được</th><th style="text-align:right">Báo lỗi</th></tr>' + viec.map(function (x) { return '<tr><td>' + esc(x.ten) + '</td><td style="text-align:right;font-variant-numeric:tabular-nums">' + so(x.ok) + '</td><td style="text-align:right;font-variant-numeric:tabular-nums">' + so(x.loi) + '</td></tr>'; }).join('') + '</table></div>' : '<p class="nho">Chưa có số.</p>') + '</div>';
  }
  $('demTt').innerHTML = h;
}
