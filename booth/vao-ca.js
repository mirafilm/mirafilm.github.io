/* global $, esc, goi, dangTai, bao, thuNgay, cong, ngay */
// 17/12 (Hào): tab Vào ca cũ là 1 danh sách dài. Giờ: Vào ca = ai đang trong ca ở 3 CN + đúng giờ 4 tuần (+ nhật ký thu gọn);
// Lịch tuần = tab riêng xem tuần này / tuần sau (đã chốt) ai làm ca nào. Số liệu: lệnh vaoCaTQ (may-chu src/vao-ca.js).
var VC_D = {}, LT_TUAN = '', LT_XEM = 'ngay', LT_CN = '';
function vcTai(tuan) {
  var k = tuan || 'nay', c = VC_D[k];
  if (c && Date.now() - c.luc < 60e3) return Promise.resolve(c.d);
  return goi('vaoCaTQ', tuan ? { tuan: tuan } : {}).then(function (d) { VC_D[k] = { luc: Date.now(), d: d }; if (!tuan) VC_D[d.tuan] = VC_D[k]; return d; });
}
var VC_CN = { CN1: 'var(--cn1)', CN2: 'var(--cn2)', CN3: 'var(--cn3)' };
function vcCham(cn) { return '<i class="vcCham" style="background:' + (VC_CN[cn] || 'var(--xam)') + '"></i>'; }
// trạng thái 1 người trong ca → nhãn
function vcNhan(x, gon) {
  if (x.st === 'dung') return '<span class="nhan la">' + (gon ? '' : 'vào ') + esc(x.vao) + (x.ra ? '–' + esc(x.ra) : '') + '</span>';
  if (x.st === 'muon') return '<span class="nhan cam">muộn ' + x.phut + '′' + (gon ? '' : ' · ' + esc(x.vao)) + '</span>';
  if (x.st === 'chua') return '<span class="nhan do">chưa vào ca</span>';
  if (x.st === 'khong') return '<span class="nhan do">không bấm</span>';
  return '';
}
function vcNguoi(x) { return '<div class="vcNg"><span>' + esc(x.ten) + (x.tt === 'XOAY GẤP' ? ' <small class="nho">xoay gấp</small>' : '') + '</span>' + vcNhan(x) + '</div>'; }
function veVc() {
  dangTai('vc');
  vcTai('').then(function (d) {
    var h = '<h2>Vào ca</h2><p class="nho" style="margin:-8px 0 16px">Cập nhật ' + esc(d.bay.slice(11)) + '. Đúng giờ = bấm Vào ca trước giờ ca + ' + d.dungGio + '′, cùng cách tính với điểm Tin cậy.</p>';
    h += '<div class="vcBa">' + d.nay.map(function (n) {
      var c = n.dang, t = '<div class="the vcCn"><h3>' + vcCham(n.cn) + esc(n.cn) + (c ? ' <span class="nho">· ' + esc(c.ca) + ' ' + esc(c.gio) + '</span>' : '') + '</h3>';
      if (c) t += c.ds.length ? c.ds.map(vcNguoi).join('') : '<p class="nho">Ca này chưa xếp ai.</p>';
      else t += '<p class="nho">Không có ca đang chạy.</p>';
      t += n.ngoai.map(function (x) { return '<div class="vcNg"><span>' + esc(x.ten) + '</span><span class="nhan">ngoài lịch · từ ' + esc(x.vao) + '</span></div>'; }).join('');
      if (n.toi) t += '<p class="nho vcToi">' + (n.toi.ngay === d.bay.slice(0, 10) ? 'Ca tới' : thuNgay(n.toi.ngay)) + ': ' + esc(n.toi.ca) + ' ' + esc(n.toi.gio.slice(0, 5)) + ' · ' + esc(n.toi.ds.map(function (x) { return x.ten }).join(', ') || 'chưa xếp') + '</p>';
      return t + '</div>';
    }).join('') + '</div>';
    // đúng giờ 4 tuần
    h += '<div class="the cuon"><h3>Đúng giờ 4 tuần</h3><table class="bangDg tdtSo"><tr><th>Nhân viên</th><th class="r">Ca</th><th class="r">Đúng giờ</th><th class="r">Muộn</th><th class="r">Không bấm</th><th class="r pc">Ra sớm</th></tr>' +
      (d.dg.length ? d.dg.map(function (p) {
        var pc = p.pDung == null ? '–' : p.pDung + '%', mau = p.pDung == null ? '' : p.pDung >= 90 ? 'la' : p.pDung >= 70 ? '' : 'cam';
        var gan = p.gan.map(function (g) { return thuNgay(g.ngay) + ' ' + esc(g.ca) + ' ' + esc(g.cn) + ': ' + (g.loai === 'khong' ? 'không bấm vào ca' : g.loai === 'muon' ? 'muộn ' + g.phut + '′' : 'ra sớm ' + g.phut + '′'); }).join(' | ');
        return '<tr onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden"' + (gan ? ' class="coGan"' : '') + '><td>' + vcCham(p.cn) + esc(p.ten) + '</td><td class="r">' + p.lich + '</td><td class="r"><span class="nhan ' + mau + '">' + pc + '</span></td><td class="r">' + (p.muon ? p.muon + (p.tbMuon ? ' <small class="nho">~' + p.tbMuon + '′</small>' : '') : '–') + '</td><td class="r">' + (p.khong || '–') + '</td><td class="r pc">' + (p.raSom || '–') + '</td></tr>' +
          '<tr class="vcGan" hidden><td colspan="6" class="nho">' + (gan || 'Không có lần muộn nào.') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="nho">Chưa có ca nào trong 4 tuần.</td></tr>') + '</table>' +
      '<p class="nho ghi">Xếp người cần nhắc lên đầu. Chạm 1 dòng để xem các lần gần nhất. Muộn trên ' + d.duCa + '′ là quá ngưỡng đủ ca; không bấm vào ca làm giảm phần Giữ ca của điểm Tin cậy.</p></div>';
    // nhật ký thu gọn
    var ngTr = '';
    h += '<details class="the vcNk"><summary><h3>Nhật ký vào / ra 7 ngày (' + d.nhat.length + ')</h3></summary><div class="cuon bangVc"><table><tr><th class="pc">Ngày</th><th>CN</th><th>Nhân viên</th><th>Vào</th><th>Ra</th><th class="pc">Giờ</th><th class="pc"></th></tr>' + d.nhat.map(function (r) {
      var raOk = /^\d{4}-/.test(r.ra), gio = raOk ? ((Date.parse(r.ra.replace(' ', 'T')) - Date.parse(r.vao.replace(' ', 'T'))) / 36e5).toFixed(1) : '';
      var td = r.ngay !== ngTr ? '<tr class="ngayVc mb"><td colspan="4">' + esc(thuNgay(r.ngay)) + '</td></tr>' : ''; ngTr = r.ngay;
      return td + '<tr><td class="thu pc">' + esc(thuNgay(r.ngay)) + '</td><td>' + esc(r.cn) + '</td><td>' + esc(r.ten) + (r.ghi ? '<small class="mb nho">' + esc(r.ghi) + '</small>' : '') + '</td><td>' + esc(String(r.vao).slice(11, 16)) + '</td><td>' + (raOk ? esc(r.ra.slice(11, 16)) : '<span class="nhan ' + (r.ra ? 'do' : 'vang') + '">' + (r.ra ? esc(r.ra) : 'đang ca') + '</span>') + '</td><td class="pc">' + gio + '</td><td class="nho pc">' + esc(r.ghi || '') + '</td></tr>';
    }).join('') + '</table></div><p class="nho ghi">Bản sao trong Tổng hợp tháng › tab \'Vào ca (web)\'. Lương vẫn tính theo Chốt ca.</p></details>';
    $('vc').innerHTML = h;
  }, function (e) { $('vc').innerHTML = ''; bao(e.message) });
}
// ── Lịch tuần ──
function ltTuan(n) { var d = VC_D.nay && VC_D.nay.d; LT_TUAN = n === 0 || !d ? '' : cong(d.tuanNay, 7 * n); veLt(); }
function veLt() {
  dangTai('lt');
  vcTai(LT_TUAN).then(function (d) {
    var cns = d.nay.map(function (n) { return n.cn }), hom = d.bay.slice(0, 10), lech = Math.round((Date.parse(d.tuan) - Date.parse(d.tuanNay)) / 6048e5);
    if (LT_CN && cns.indexOf(LT_CN) < 0) LT_CN = '';
    var xem = LT_CN ? [LT_CN] : cns, ngays = []; for (var i = 0; i < 7; i++) ngays.push(cong(d.tuan, i));
    var h = '<h2>Lịch tuần</h2><div class="hang ltLoc"><div class="chonNhom">' + [[-1, 'Tuần trước'], [0, 'Tuần này'], [1, 'Tuần sau']].map(function (x) { return '<button class="' + (lech === x[0] ? 'chon' : '') + '" onclick="ltTuan(' + x[0] + ')">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<select onchange="LT_CN=this.value;veLt()"><option value="">' + (cns.length > 1 ? 'Tất cả chi nhánh' : cns[0]) + '</option>' + (cns.length > 1 ? cns.map(function (c) { return '<option' + (c === LT_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') : '') + '</select>' +
      '<div class="chonNhom">' + [['ngay', 'Theo ngày'], ['nguoi', 'Theo người']].map(function (x) { return '<button class="' + (LT_XEM === x[0] ? 'chon' : '') + '" onclick="LT_XEM=\'' + x[0] + '\';veLt()">' + x[1] + '</button>'; }).join('') + '</div></div>';
    h += '<p class="nho" style="margin:-4px 0 14px">' + thuNgay(d.tuan) + ' – ' + thuNgay(cong(d.tuan, 6)) + (d.chot ? '' : ' · <span class="nhan cam">chưa chốt</span> ' + esc(d.ttDk || '') + '. Tên mờ = mới đăng ký.') + '</p>';
    var lich = d.lich.filter(function (c) { return xem.indexOf(c.cn) >= 0 }), ten = function (x) {   // lịch chỉ để xem ai làm ca nào: tên trơn, chỉ ghi chú khi có chuyện (muộn / không bấm / chưa vào)
      var n = x.st === 'muon' ? '<i class="cam">+' + x.phut + '′</i>' : x.st === 'khong' ? '<i class="do">không bấm</i>' : x.st === 'chua' ? '<i class="do">chưa vào</i>' : '';
      return '<span class="ltTen' + (x.tt === 'ĐK' ? ' dk' : '') + '">' + esc(x.ten) + (x.tt === 'XOAY GẤP' ? '<small> xoay</small>' : '') + (n ? ' ' + n : '') + '</span>'; };
    var dangCa = function (c) { var b = Date.parse(d.bay.replace(' ', 'T') + ':00+07:00'); return c.bd <= b && b < c.kt; };
    if (!lich.length) h += '<div class="the"><p class="nho">Chưa có lịch tuần này.</p></div>';
    else if (LT_XEM === 'ngay') {
      h += '<div class="the ltBang' + (xem.length === 1 ? ' mot' : '') + '"><div class="ltHang ltDau"><div></div>' + xem.map(function (cn) { return '<div>' + vcCham(cn) + cn + '</div>'; }).join('') + '</div>' + ngays.map(function (n) {
        return '<div class="ltHang' + (n === hom ? ' homNay' : '') + (n < hom ? ' qua' : '') + '" id="lt' + n + '"><div class="ltNgay">' + (n === hom ? 'Hôm nay <br>' : '') + thuNgay(n) + '</div>' + xem.map(function (cn) {
          var cas = lich.filter(function (c) { return c.cn === cn && c.ngay === n });
          return '<div class="ltO"><b class="mb">' + vcCham(cn) + cn + '</b>' + (cas.length ? cas.map(function (c) { return '<div class="ltCa' + (dangCa(c) ? ' dang' : '') + '"><span class="ltGio">' + esc(c.ca.replace('Ca ', 'C')) + ' <small>' + esc(c.gio.slice(0, 5)) + '</small></span><span class="ltDs">' + (c.ds.map(ten).join('') || '<span class="nho">chưa xếp</span>') + '</span></div>'; }).join('') : '<span class="nho">–</span>') + '</div>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    } else {
      var P = {}; lich.forEach(function (c) { c.ds.forEach(function (x) { var p = P[x.ten] = P[x.ten] || { ten: x.ten, cn: {}, ca: {} }; p.cn[c.cn] = (p.cn[c.cn] || 0) + 1; (p.ca[c.ngay] = p.ca[c.ngay] || []).push({ c: c, x: x }); }); });
      var ds = Object.keys(P).map(function (k) { var p = P[k]; p.cnc = Object.keys(p.cn).sort(function (a, b) { return p.cn[b] - p.cn[a] })[0]; p.n = Object.keys(p.ca).reduce(function (s, k2) { return s + p.ca[k2].length }, 0); return p; })
        .sort(function (a, b) { return a.cnc.localeCompare(b.cnc) || a.ten.localeCompare(b.ten, 'vi') });
      h += '<div class="the ltCuon"><table class="ltNguoi tdtSo"><tr><th>Nhân viên</th>' + ngays.map(function (n) { return '<th class="' + (n === hom ? 'homNay' : '') + '">' + thuNgay(n).replace(' ', '<br>') + '</th>'; }).join('') + '</tr>' + ds.map(function (p) {
        return '<tr><td>' + vcCham(p.cnc) + esc(p.ten) + '<small class="nho ltSo"> ' + p.n + ' ca</small></td>' + ngays.map(function (n) {
          return '<td class="' + (n === hom ? 'homNay' : '') + '">' + (p.ca[n] || []).map(function (o) { return '<span class="ltO2' + (o.x.tt === 'ĐK' ? ' dk' : '') + (dangCa(o.c) ? ' dang' : '') + (o.x.st === 'muon' ? ' lMuon' : o.x.st === 'khong' ? ' lKhong' : '') + '" title="' + esc(o.c.gio) + '">' + esc(o.c.ca.replace('Ca ', 'C')) + (xem.length > 1 && o.c.cn !== p.cnc ? ' ' + esc(o.c.cn) : '') + (o.x.st === 'muon' ? ' <i class="cam">+' + o.x.phut + '′</i>' : o.x.st === 'khong' ? ' <i class="do">vắng</i>' : '') + '</span>'; }).join('') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</table></div>';
    }
    h += '<p class="nho ghi">Lịch lấy từ Bảng ca (người được XẾP / XOAY GẤP). Ca đã qua chỉ ghi khi có chuyện: +phút (cam) = vào muộn, không bấm (đỏ) = không bấm Vào ca. Vàng = ca đang chạy.</p>';
    $('lt').innerHTML = h;
    var o = document.getElementById('lt' + hom); if (o && LT_XEM === 'ngay' && window.innerWidth < 821) o.scrollIntoView({ block: 'start' });
  }, function (e) { $('lt').innerHTML = ''; bao(e.message) });
}
