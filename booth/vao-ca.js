/* global moiNhat, lkKem, $, esc, goi, dangTai, bao, thuNgay, cong, ngay */
// 30/12: đổi số phiên bản, vì bộ nhớ đệm giữ bản cũ ở địa chỉ mới.
// 17/12 (Hào): tab Vào ca cũ là 1 danh sách dài. Giờ: Vào ca = ai đang trong ca ở 3 CN + đúng giờ 4 tuần (+ nhật ký thu gọn);
// Lịch tuần (tuần này / tuần sau đã chốt, ai làm ca nào) nằm ngay trong tab Vào ca (18/12, Hào gộp). Số liệu: lệnh vaoCaTQ (may-chu src/vao-ca.js).
var VC_D = {}, LT_CUON = 0, LT_TUAN = '', LT_XEM = 'ngay', LT_CN = '';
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
    var h = '<h2>Ca làm</h2><p class="nho" style="margin:-8px 0 16px">Cập nhật ' + esc(d.bay.slice(11)) + '. Đúng giờ = bấm Vào ca trước giờ ca + ' + d.dungGio + '′, cùng cách tính với điểm Tin cậy.</p>';
    h += '<div class="vcBa">' + d.nay.map(function (n) {
      var c = n.dang, t = '<div class="the vcCn"><h3>' + vcCham(n.cn) + esc(n.cn) + (c ? ' <span class="nho">· ' + esc(c.ca) + ' ' + esc(c.gio) + '</span>' : '') + '</h3>';
      if (c) t += c.ds.length ? c.ds.map(vcNguoi).join('') : '<p class="nho">Ca này chưa xếp ai.</p>';
      else t += '<p class="nho">Không có ca đang chạy.</p>';
      t += n.ngoai.map(function (x) { return '<div class="vcNg"><span>' + esc(x.ten) + '</span><span class="nhan">ngoài lịch · từ ' + esc(x.vao) + '</span></div>'; }).join('');
      if (n.toi) t += '<p class="nho vcToi">' + (n.toi.ngay === d.bay.slice(0, 10) ? 'Ca tới' : thuNgay(n.toi.ngay)) + ': ' + esc(n.toi.ca) + ' ' + esc(n.toi.gio.slice(0, 5)) + ' · ' + esc(n.toi.ds.map(function (x) { return x.ten }).join(', ') || 'chưa xếp') + '</p>';
      return t + '</div>';
    }).join('') + '</div>';
    h += '<div id="ltKhoi"></div>';   // 18/12 (Hào): Lịch tuần gộp vào tab Vào ca, ngay dưới "đang trong ca"
    // đúng giờ 4 tuần
    h += '<div class="the cuon"><h3>Đúng giờ 4 tuần</h3><table class="bangDg tdtSo"><tr><th>Nhân viên</th><th class="r">Ca</th><th class="r">Đúng giờ</th><th class="r">Muộn</th><th class="r">Không bấm</th><th class="r pc">Ra sớm</th></tr>' +
      (d.dg.length ? d.dg.map(function (p) {
        var pc = p.pDung == null ? '–' : p.pDung + '%', mau = p.pDung == null ? '' : p.pDung >= 90 ? 'la' : p.pDung >= 70 ? '' : 'cam';
        var gan = p.gan.map(function (g) { return lkKem('ds', { cn: g.cn, ngay: g.ngay }, thuNgay(g.ngay) + ' ' + esc(g.ca) + ' ' + esc(g.cn)) + ': ' + (g.loai === 'khong' ? 'không bấm vào ca' : g.loai === 'muon' ? 'muộn ' + g.phut + '′' : 'ra sớm ' + g.phut + '′'); }).join(' | ');
        var an = p.pDung != null && p.pDung >= 90;   // 18/12 (Hào: gọn): người đúng giờ ≥ 90% gom vào 1 dòng "Xem thêm"
        return '<tr onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden" class="' + (gan ? 'coGan' : '') + (an ? ' dgAn' : '') + '"' + (an ? ' hidden' : '') + '><td>' + vcCham(p.cn) + esc(p.ten) + '</td><td class="r">' + p.lich + '</td><td class="r"><span class="nhan ' + mau + '">' + pc + '</span></td><td class="r">' + (p.muon ? p.muon + (p.tbMuon ? ' <small class="nho">~' + p.tbMuon + '′</small>' : '') : '–') + '</td><td class="r">' + (p.khong || '–') + '</td><td class="r pc">' + (p.raSom || '–') + '</td></tr>' +
          '<tr class="vcGan" hidden><td colspan="6" class="nho">' + (gan || 'Không có lần muộn nào.') + ' ' + lkKem('dt', { nv: p.ten }, 'Điểm tuần ›', 'lk cum') + '</td></tr>';
      }).join('') + (function () { var n = d.dg.filter(function (p) { return p.pDung != null && p.pDung >= 90 }).length; return n ? '<tr class="dgThem" onclick="[].forEach.call(this.parentNode.querySelectorAll(\'tr.dgAn\'),function(r){r.hidden=false});this.remove()"><td colspan="6" class="nho">+ ' + n + ' người đúng giờ từ 90% trở lên · Xem</td></tr>' : ''; })() : '<tr><td colspan="6" class="nho">Chưa có ca nào trong 4 tuần.</td></tr>') + '</table>' +
      '<p class="nho ghi">Xếp người cần nhắc lên đầu. Chạm 1 dòng để xem các lần gần nhất. Muộn trên ' + d.duCa + '′ là quá ngưỡng đủ ca; không bấm vào ca làm giảm phần Giữ ca của điểm Tin cậy.</p></div>';
    // nhật ký thu gọn
    var ngTr = '';
    h += '<details class="the vcNk"><summary><h3>Lịch sử vào ca 7 ngày (' + d.nhat.length + ' lượt)</h3></summary><div class="cuon bangVc"><table><tr><th class="pc">Ngày</th><th>CN</th><th>Nhân viên</th><th>Vào</th><th>Ra</th><th class="pc">Giờ</th><th class="pc"></th></tr>' + d.nhat.map(function (r) {
      var raOk = /^\d{4}-/.test(r.ra), gio = raOk ? ((Date.parse(r.ra.replace(' ', 'T')) - Date.parse(r.vao.replace(' ', 'T'))) / 36e5).toFixed(1) : '';
      var td = r.ngay !== ngTr ? '<tr class="ngayVc mb"><td colspan="4">' + esc(thuNgay(r.ngay)) + '</td></tr>' : ''; ngTr = r.ngay;
      return td + '<tr><td class="thu pc">' + esc(thuNgay(r.ngay)) + '</td><td>' + esc(r.cn) + '</td><td>' + esc(r.ten) + (r.ghi ? '<small class="mb nho">' + esc(r.ghi) + '</small>' : '') + '</td><td>' + esc(String(r.vao).slice(11, 16)) + '</td><td>' + (raOk ? esc(r.ra.slice(11, 16)) : '<span class="nhan ' + (r.ra ? 'do' : 'vang') + '">' + (r.ra ? esc(r.ra) : 'đang ca') + '</span>') + '</td><td class="pc">' + gio + '</td><td class="nho pc">' + esc(r.ghi || '') + '</td></tr>';
    }).join('') + '</table></div><p class="nho ghi">Bản sao trong Tổng hợp tháng › tab \'Vào ca (web)\'. Lương vẫn tính theo Chốt ca.</p></details>';
    $('vc').innerHTML = h; veLt();
  }, function (e) { $('vc').innerHTML = ''; bao(e.message) });
}
// ── Lịch tuần ──
// màu thẻ tên giống Bảng ca app NV (nhan-vien/dang-ky.js PAL); mỗi tên 1 màu cố định (băm theo tên, không đổi giữa các tuần)
var LT_PAL = [['#f8d7da', '#842029'], ['#ffe5cc', '#8a4b08'], ['#fff3bf', '#7a5d00'], ['#d3f9d8', '#1b5e20'], ['#d0ebff', '#0b4f8a'], ['#e5dbff', '#4b2a8f'], ['#ffdeeb', '#8a1c4a'], ['#c3fae8', '#0b6b52'],
  ['#fde2c8', '#7c3a00'], ['#d8f5a2', '#3d6b00'], ['#bac8ff', '#2b3a8f'], ['#ffc9c9', '#8a1111'], ['#99e9f2', '#0b5f6b'], ['#eebefa', '#6b1f7a'], ['#ffd8a8', '#7a4100'], ['#b2f2bb', '#1e6b2e'], ['#a5d8ff', '#114a7a']];
function ltMau(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return LT_PAL[h % LT_PAL.length]; }
function ltThe(x) {
  var m = ltMau(x.ten), st = x.tt === 'ĐK' ? 'background:transparent;color:' + m[0] + ';border:1.5px dashed ' + m[0] : 'background:' + m[0] + ';color:' + m[1];
  var gc = x.st === 'muon' ? '<i class="cam">+' + x.phut + '′</i>' : x.st === 'khong' ? '<i class="do">không bấm</i>' : x.st === 'chua' ? '<i class="do">chưa vào</i>' : '';
  return '<div class="ltThe"><span class="ltTn' + (x.st === 'khong' ? ' vang' : '') + '" style="' + st + '">' + esc(x.ten) + '</span>' + (x.tt === 'XOAY GẤP' ? '<i class="xoay">xoay</i>' : '') + gc + '</div>';
}
function ltTuan(n) { var d = VC_D.nay && VC_D.nay.d; LT_TUAN = n === 0 || !d ? '' : cong(d.tuanNay, 7 * n); veLt(); }
// 30/12 (Hào) xếp ca dồn: 3 ca trong ngày, Ca 1 + Ca 3, 2 ca liền mà một mình. d.don do máy chủ tính (may-chu src/ca-don.js); máy chủ cũ chưa có thì ẩn thẻ
var DON_TEN = { '3ca': '3 ca trong ngày', cach: 'Ca 1 và Ca 3', mot: '2 ca liền, một mình' };
function ltDon(d) {
  var o = d.don; if (!o) return '';
  var h = '<div class="the vcDon"><h3>Xếp ca dồn</h3><table class="bangDg tdtSo"><tr><th>Quản lý</th><th class="r">Tuần đang xem</th><th class="r">4 tuần trước</th></tr>' + o.ql.map(function (q, i) {
    var q4 = o.ql4 && o.ql4[i];
    return '<tr><td>' + esc(q.ten || 'Chưa có quản lý') + ' <small class="nho">' + esc(q.cn.join(', ')) + '</small></td><td class="r">' + (q.n ? '<span class="nhan cam">' + q.n + '</span>' : '0') + '</td><td class="r">' + (q4 ? q4.n : '–') + '</td></tr>';
  }).join('') + '</table>';
  h += o.ds.length ? o.ds.map(function (x) {
    return '<div class="vcNg"><span>' + esc(x.ten) + '<small class="nho">' + esc(thuNgay(x.ngay)) + ' | ' + x.cas.map(function (c) { return esc(c.ca + ' ' + c.cn); }).join(', ') + '</small>' +
      '<small class="nho">' + (x.ranh.length ? 'Đã đăng ký, có thể thay: ' + x.ranh.map(function (r) { return esc(r.ten + ' (' + r.ca + ' ' + r.cn + ')'); }).join(', ') : 'Không có bạn nào khác đăng ký phù hợp') + '</small></span><span class="nhan ' + (x.loai === '3ca' ? 'do' : 'cam') + '">' + (DON_TEN[x.loai] || '') + '</span></div>';
  }).join('') : '<p class="nho">Tuần này không có ai bị xếp dồn.</p>';
  return h + '<p class="nho ghi">Tính cả 3 ca trong ngày, Ca 1 và Ca 3 cùng ngày, và 2 ca liền mà cả 2 ca chỉ có một người. Người làm ở 2 chi nhánh được tính cho cả hai quản lý.</p></div>';
}
function veLt() {
  var k = $('ltKhoi'); if (!k) return; k.style.opacity = '.55';
  moiNhat('lt', vcTai(LT_TUAN)).then(function (d) {
    var cns = d.nay.map(function (n) { return n.cn }), hom = d.bay.slice(0, 10), lech = Math.round((Date.parse(d.tuan) - Date.parse(d.tuanNay)) / 6048e5);
    if (LT_CN && cns.indexOf(LT_CN) < 0) LT_CN = '';
    var dt = window.matchMedia('(max-width:820px)').matches;   // 18/12 (Hào): điện thoại = 3 nút CN chuyển qua lại, không xếp 3 lưới dài
    if (dt && !LT_CN && cns.length > 1) LT_CN = cns[0];
    var xem = LT_CN ? [LT_CN] : cns, ngays = []; for (var i = 0; i < 7; i++) ngays.push(cong(d.tuan, i));
    var h = '<h3 class="ltTieuDe">Lịch tuần</h3><div class="hang ltLoc"><div class="chonNhom">' + (lech < -1 ? '<button class="chon">' + thuNgay(d.tuan) + '</button>' : '') + [[-1, 'Tuần trước'], [0, 'Tuần này'], [1, 'Tuần sau']].map(function (x) { return '<button class="' + (lech === x[0] ? 'chon' : '') + '" onclick="ltTuan(' + x[0] + ')">' + x[1] + '</button>'; }).join('') + '</div>' +
      (dt && cns.length > 1 ? '<div class="chonNhom ltCnNut">' + cns.map(function (c) { return '<button class="' + (c === LT_CN ? 'chon' : '') + '" onclick="LT_CN=\'' + c + '\';veLt()">' + vcCham(c) + c + '</button>'; }).join('') + '</div>' :
      '<select onchange="LT_CN=this.value;veLt()"><option value="">' + (cns.length > 1 ? 'Tất cả chi nhánh' : cns[0]) + '</option>' + (cns.length > 1 ? cns.map(function (c) { return '<option' + (c === LT_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') : '') + '</select>') +
      '<div class="chonNhom">' + [['ngay', 'Theo ngày'], ['nguoi', 'Theo người']].map(function (x) { return '<button class="' + (LT_XEM === x[0] ? 'chon' : '') + '" onclick="LT_XEM=\'' + x[0] + '\';veLt()">' + x[1] + '</button>'; }).join('') + '</div></div>';
    h += '<p class="nho" style="margin:-4px 0 14px">' + thuNgay(d.tuan) + ' – ' + thuNgay(cong(d.tuan, 6)) + (d.chot ? '' : ' · <span class="nhan cam">chưa chốt</span> ' + esc(d.ttDk || '') + '. Tên mờ = mới đăng ký.') + '</p>';
    var lich = d.lich.filter(function (c) { return xem.indexOf(c.cn) >= 0 });
    var dangCa = function (c) { var b = Date.parse(d.bay.replace(' ', 'T') + ':00+07:00'); return c.bd <= b && b < c.kt; };
    if (!lich.length) h += '<div class="the"><p class="nho">Chưa có lịch tuần này.</p></div>';
    else if (LT_XEM === 'ngay') {   // 18/12 (Hào): kẻ lưới như Bảng ca app NV – hàng = ngày, cột = Ca 1/2/3 từng CN, tên = thẻ màu cố định mỗi người
      var rong = xem.length > 1 && window.matchMedia('(min-width:1100px)').matches, nhom = rong ? [xem] : xem.map(function (c) { return [c] });
      nhom.forEach(function (g) {
        var gioCa = function (cn, i) { var dem = {}; lich.forEach(function (c) { if (c.cn === cn && c.ca === 'Ca ' + (i + 1)) dem[c.gio] = (dem[c.gio] || 0) + 1; }); return Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a] })[0] || ''; };
        h += '<div class="the ltLuoiThe"><table class="ltLuoi tdtSo' + (rong ? ' rong' : '') + '">' + (rong ? '<tr class="ltCnDau"><th></th>' + g.map(function (cn) { return '<th colspan="3">' + vcCham(cn) + cn + '</th>'; }).join('') + '</tr>' : dt ? '' : '<caption>' + vcCham(g[0]) + g[0] + '</caption>') +
          '<tr><th></th>' + g.map(function (cn) { return [0, 1, 2].map(function (i) { return '<th class="' + (i === 0 ? 'dauCn' : '') + '">Ca ' + (i + 1) + '<span>' + esc(gioCa(cn, i)).replace('–', '–<wbr>') + '</span></th>'; }).join(''); }).join('') + '</tr>' +
          ngays.map(function (n) {
            return '<tr class="' + (n === hom ? 'hom' : '') + (n < hom ? ' qua' : '') + '"><td class="ng">' + esc(thuNgay(n)).replace(' ', '<br>') + '</td>' + g.map(function (cn) {
              return [0, 1, 2].map(function (i) { var c = lich.filter(function (x) { return x.cn === cn && x.ngay === n && x.ca === 'Ca ' + (i + 1) })[0];
                return '<td class="' + (i === 0 ? 'dauCn' : '') + (c && dangCa(c) ? ' dang' : '') + '">' + (c ? c.ds.map(ltThe).join('') : '') + '</td>'; }).join('');
            }).join('') + '</tr>';
          }).join('') + '</table></div>';
      });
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
    h += '<p class="nho ghi">Lịch lấy từ Bảng ca (người được XẾP / XOAY GẤP). Mỗi người 1 màu, viền gạch = mới đăng ký. Ca đã qua chỉ ghi khi có chuyện: +phút = vào muộn, không bấm = không bấm Vào ca. Ô viền vàng = ca đang chạy.</p>';
    h += ltDon(d);
    k.innerHTML = h; k.style.opacity = ''; if (LT_CUON) { LT_CUON = 0; k.scrollIntoView({ block: 'start' }); }
  }, function (e) { k.style.opacity = ''; bao(e.message) });
}
