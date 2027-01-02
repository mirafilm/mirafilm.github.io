// Tab Quản lý › Việc quản lý (09/12, bản thử): thay "Bảng điều hành" của sheet Tổng hợp tuần.
// Việc nào app đã có dữ liệu thì tự đánh dấu (nhãn "tự"): ca đã chốt, việc trong ca, điều chỉnh công, giải trình lệch,
// lịch tuần sau đủ người. Quản lý chỉ tick phần máy không biết: hoá đơn, chi tiền mặt, ảnh khách, kiểm kho, đặt hàng.
// Máy chủ: btNV 'viecQL' (đọc) · 'vqlTick' {loai, id, xong} · 'vqlLyDo' {id, nd}. Chỉ chi nhánh quản lý phụ trách.
(function () {
  var A = null, D = null, LUOT = 0, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thuR(d) { return thu(d).replace(/^CN/, 'Chủ nhật'); }   // đứng cạnh tên chi nhánh thì ghi rõ
  function ro(t) { return String(t || '').replace(/Đ\.chỉnh công/g, 'Điều chỉnh công').replace(/đăng kí/g, 'đăng ký').replace(/ · /g, ' | ').replace(/(\d)′/g, '$1 phút'); }   // ghi chú từ Sheets viết tắt
  function phan(t, dau) { return ro(t).split(' | ').filter(function (x) { return x.indexOf(dau) === 0; }).map(function (x) { return x.slice(dau.length).replace(/^: */, ''); }).join(', '); }
  // ảnh món: ảnh thật (quản lý chụp 1 lần, dùng chung 3 CN) hoặc hình vẽ theo loại khi chưa có ảnh
  var HV = { chai: '<path d="M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z"/><path d="M8 13h8"/>', hop: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    cuon: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>', xap: '<rect x="5" y="7" width="14" height="10" rx="1"/><path d="M7 5h10M7 19h10"/>',
    thu: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M3 7l9 6 9-6"/>', cai: '<path d="M5 16a7 7 0 0 1 14 0"/><path d="M7 11L5 5l5 3M17 11l2-6-5 3"/>',
    mu: '<path d="M4 17h16M7 17c0-5 2-9 5-9s5 4 5 9"/>', hoa: '<circle cx="12" cy="9" r="2"/><path d="M12 5a2 2 0 1 1 0 0M8 9a4 4 0 0 0 8 0M12 11v9M12 16l-3-2"/>' };
  function anh(m) { return m.anh ? '<img class="vq-anh" src="' + e(m.anh) + '" alt="" loading="lazy">' : '<span class="vq-anh vq-hv"><svg viewBox="0 0 24 24">' + (HV[m.hv] || HV.hop) + '</svg></span>'; }
  function sl(n) { return String(n).replace('.', ','); }   // số lẻ kiểu VN: 0,5
  var TU = '<span class="vq-tu" title="App tự đánh dấu từ dữ liệu">tự</span>';
  // ô trong bảng việc hằng ngày: o = {can, xong, tu, so, ghi}
  function o(x, loai, id, nay) {
    var thieu = nay ? 'vq-cho' : 'vq-thieu';   // hôm nay chưa hết ngày → chưa tô đỏ
    if (!x || !x.can) return '<span class="vq-o vq-khong">–</span>';
    if (x.so != null) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + e(x.so) + '</span>';
    if (x.tu) return '<span class="vq-o ' + (x.xong ? 'vq-ok' : thieu) + '"' + (x.ghi ? ' title="' + e(x.ghi) + '"' : '') + '>' + (x.xong ? MFIC('tick') : nay ? '·' : '!') + '</span>';
    return '<label class="vq-o"><input type="checkbox" data-key="' + e(x.key) + '"' + (x.xong ? ' checked' : '') + '></label>';
  }
  function ve(d) {
    D = d;
    var ngay = d.ngay || [], conSot = 0, homX = 0, homY = 0;
    ngay.forEach(function (r) { ['chot', 'viecCa', 'hd', 'chi', 'cong'].forEach(function (k) { var x = r[k]; if (!x || !x.can) return; var ok = x.xong; if (r.ngay === d.hom) { homY++; if (ok) homX++; } else if (!ok) conSot++; }); });
    // 14/12: soi camera giao cho mình (hạn hết hôm nay) + ghi số điện nước đến hạn → tính vào "Hôm nay"
    var soi = d.soi || [], dnKy = (d.dn && d.dn.ky) || [];
    soi.forEach(function () { homY++; });
    dnKy.forEach(function (x) { if (x.han > d.hom) return; homY++; if (x.xong) homX++; });
    // 14/12 (Hào: khối lượng nhiều → ưu tiên lên đầu): gom mọi việc đang chờ thành 1 danh sách "Cần làm" theo độ gấp
    // Trễ (hạn đã qua) → Hôm nay (soi camera trước vì camera chỉ lưu 1–2 ngày, rồi theo giờ) → Sắp tới (≤ 3 ngày). Các mục chi tiết bên dưới thu gọn, bấm để mở.
    var CL = [], han3 = cong(d.hom, 3), TEN = { hd: 'Hoá đơn', chi: 'Chi tiền mặt', cong: 'Điều chỉnh công', chot: 'Chốt ca', viecCa: 'Việc ca' };
    var them = function (ngayHan, gio, ten, phu, nut) { var m = ngayHan < d.hom ? 0 : ngayHan === d.hom ? 1 : ngayHan <= han3 ? 2 : -1; if (m >= 0) CL.push({ m: m, n: ngayHan, g: gio || '99', ten: ten, phu: phu, nut: nut }); };
    var hop = function (key) { return '<label class="vq-o"><input type="checkbox" data-key="' + e(key) + '"></label>'; };
    soi.forEach(function (x) { them(x.het, '0a', 'Soi camera ' + x.cn + ' | ' + x.ca, thuR(x.ngay) + ' | camera ' + x.tu + '–' + x.den, '<button class="kn" data-soi="' + e(x.id) + '">Soi</button>'); });
    dnKy.forEach(function (x) { if (!x.xong) them(x.han, x.gio, 'Ghi số ' + (x.loai === 'nuoc' ? 'nước ' : 'điện ') + x.cn, x.ten + (x.truoc.ngay === '–' ? ' | chưa có số kỳ trước' : ' | kỳ trước ' + so(x.truoc.so)), '<button class="kn" data-dn="' + e(x.key) + '">Ghi số</button>'); });
    (d.lech || []).forEach(function (x, i) { if (!x.lyDo) them(x.ngay, '', 'Giải trình lệch ' + tien(x.lech), x.cn + ' | ' + thuR(x.ngay), '<button class="kn2" data-lyo="' + i + '">Ghi lý do</button>'); });
    ngay.forEach(function (r) { var nay = r.ngay === d.hom;
      ['hd', 'chi', 'cong', 'chot', 'viecCa'].forEach(function (k) { var x = r[k]; if (!x || !x.can || x.xong) return; var tu = k === 'chot' || k === 'viecCa';
        if (nay && (tu || k === 'cong')) return;   // hôm nay: chốt ca / việc ca app tự điền, Đ.chỉnh công giữ tới chốt tháng
        them(r.ngay, nay ? '22' : '', TEN[k] + ' ' + r.cn, (nay ? 'cuối ngày' : thuR(r.ngay)) + (!nay && (k === 'cong' || k === 'viecCa') && phan(r.ghi, TEN[k]) ? ' | ' + phan(r.ghi, TEN[k]) : ''), tu ? '<span class="vq-dem2">' + e(x.so) + '</span>' : hop(x.key)); }); });
    (d.tuan || []).forEach(function (x) { if (!x.xong) them(x.han, '', ro(x.ten), (x.mo ? x.mo + ' | ' : 'việc tuần | ') + 'hạn ' + thuR(x.han), x.nut ? '<button class="kn2" data-mo="' + e(x.nut[1]) + '">' + e(x.nut[0]) + '</button>' : x.tu ? '<span class="cai" style="text-align:center">tự ghi</span>' : hop(x.key)); });
    (d.kho || []).forEach(function (x) { var can = (x.mon || []).filter(function (m) { return m.dat > 0; });
      if (!x.kiemKy) them(x.han, '', 'Kiểm ' + x.ten.toLowerCase() + ' ' + x.cn, 'kỳ kiểm kho ' + (d.kyKho || ''), '<button class="kn" data-kiem="' + e(x.key) + '">Kiểm</button>');
      else if (can.length && !x.dat) them(d.hom, '21', 'Đặt hàng ' + x.ten.toLowerCase() + ' ' + x.cn, can.length + ' món: ' + can.slice(0, 3).map(function (m) { return m.ten; }).join(', ') + (can.length > 3 ? '…' : ''), '<button class="kn" data-dh="' + e(x.key) + '">Đặt</button>'); });
    (d.gyKho || []).forEach(function (x) { if (!x.xem) them(d.hom, '00', 'Góp ý kho: ' + x.mon, x.ai + ': ' + x.nd, '<button class="kn" data-gyx="' + e(x.id) + '">Xem</button>'); });   // 18/12 góp ý của chủ ở /booth › Kho
    CL.sort(function (p, q) { return p.m - q.m || (p.n < q.n ? -1 : p.n > q.n ? 1 : p.g < q.g ? -1 : p.g > q.g ? 1 : 0); });
    var dem = [0, 0, 0]; CL.forEach(function (x) { dem[x.m]++; });
    var canGT = (d.lech || []).filter(function (x) { return !x.lyDo; }).length, tre = (d.tuan || []).filter(function (x) { return !x.xong && x.han < d.hom; }).length;
    var h = '<div class="vq-kpi">' + [['Trễ hạn', dem[0], dem[0]], ['Hôm nay', dem[1], dem[1]], ['3 ngày tới', dem[2], 0], ['Đã xong', homX + '/' + homY, 0]].map(function (k) {
      return '<div><b class="' + (k[2] ? 'do' : '') + '">' + k[1] + '</b><span>' + k[0] + '</span></div>'; }).join('') + '</div>';
    var NHOM = ['Trễ hạn', 'Hôm nay', '3 ngày tới'], nhomTr = -1;
    h += '<div class="the vq-cl">' + (CL.length ? CL.map(function (x) {
      var dau = x.m !== nhomTr ? '<p class="vq-nhom vq-nhom-' + x.m + '">' + NHOM[nhomTr = x.m] + '</p>' : '';
      var nhan = x.m === 0 ? thu(x.n).slice(3) : x.m === 1 ? (x.g === '0a' ? 'hết ngày' : /^\d\d:\d\d$/.test(x.g) ? x.g : 'hôm nay') : thu(x.n);
      return dau + '<div class="vq-c"><span class="vq-nh vq-nh-' + x.m + '">' + e(nhan) + '</span><span class="vq-tt"><span>' + e(x.ten) + '</span><small>' + e(x.phu) + '</small></span>' + x.nut + '</div>';
    }).join('') : '<p class="cai" style="margin:0">Không còn việc nào chờ.</p>') + '</div>';
    h += '<p class="cai" style="margin:4px 0 2px">' + (d.luc ? 'Cập nhật ' + e(String(d.luc).slice(11, 16)) + ' | ' : '') + 'Tuần ' + e(d.tuanNhan) + ' | chốt tháng ' + e(d.chotThang) + '</p>';
    var mo2 = function (ten, tt, phai) { return '<details class="vq-mo"><summary><span>' + ten + '</span><small' + (phai ? ' class="vq-tre"' : '') + '>' + tt + '</small></summary>'; };
    // chi tiết (thu gọn)
    var dnNay = dnKy.filter(function (x) { return x.han <= d.hom; });
    if (d.dn) {
      h += mo2('Điện | Nước', (dnNay.length ? dnNay.filter(function (x) { return x.xong; }).length + '/' + dnNay.length + ' đã ghi' : 'kỳ tới ' + e(String(d.dn.toi || '').split(' | ')[0]))) + '<div class="the">' + dnNay.map(function (x) {
        var xg = x.xong, tre = !xg && x.han < d.hom;
        return '<div class="vq-t"><span class="vq-o ' + (xg ? 'vq-ok' : tre ? 'vq-thieu' : 'vq-cho') + '">' + (xg ? MFIC('tick') : tre ? '!' : '–') + '</span><span class="vq-tt"><span>' + (x.loai === 'nuoc' ? 'Nước ' : 'Điện ') + e(x.cn) + ' | ' + e(x.ten) + '</span>' +
          (xg ? '<small>' + so(xg.so) + ' ' + e(x.dv) + (x.truoc.ngay !== '–' ? ' | dùng ' + so(xg.so - x.truoc.so) + ' ' + e(x.dv) : '') + ' | ' + (xg.luc === 'sheet' ? 'ghi trên sheet' : e(xg.luc)) + '</small>' : '<small>Kỳ trước ' + so(x.truoc.so) + '</small>') + '</span>' +
          (xg && xg.anh ? '<img class="vq-anh" src="' + e(xg.anh) + '" alt="">' : '<span></span>') + '<button class="kn2" data-dn="' + e(x.key) + '">' + (xg ? 'Sửa' : 'Ghi số') + '</button></div>';
      }).join('') + (d.dn.gs25 ? '<div class="vq-t"><span class="vq-o vq-ok">' + MFIC('tick') + '</span><span class="vq-tt"><span>CN3 | GS25 gửi qua email, không cần ghi</span><small>' + e(d.dn.gs25) + '</small></span><span></span><span></span></div>' : '') +
        '<p class="cai" style="margin:6px 0 0">Lịch: điện ngày 1 lúc 10:00 | nước CN1 ngày 11, CN2 ngày 1. Kỳ tới: ' + e(d.dn.toi) + '.</p></div></details>';
    }
    // 1. việc hằng ngày
    h += mo2('Việc hằng ngày', conSot ? conSot + ' việc ngày trước còn sót' : MFIC('tick') + 'không sót', conSot) + '<div class="the vq-bang"><div class="vq-h"><span></span><span>Chốt ca</span><span>Việc ca</span><span>Hoá đơn</span><span>Chi tiền mặt</span><span>Điều chỉnh công</span></div>' + ngay.map(function (r) {
      var nay = r.ngay === d.hom, sot = !nay && ['chot', 'viecCa', 'hd', 'chi', 'cong'].some(function (k) { return r[k] && r[k].can && !r[k].xong; });
      return '<div class="vq-r' + (sot ? ' sot' : '') + (nay ? ' nay' : '') + '"><span class="vq-ng">' + (nay ? 'Hôm nay' : thu(r.ngay).slice(3)) + '<small>' + e(r.cn) + '</small></span>' +
        o(r.chot, 0, 0, nay) + o(r.viecCa, 0, 0, nay) + o(r.hd) + o(r.chi) + o(r.cong, 0, 0, nay) + '</div>' +
        (r.ghi ? '<p class="vq-ghi' + (nay ? ' nay' : '') + '">' + e(ro(r.ghi)) + '</p>' : '');
    }).join('') + '<p class="cai" style="margin:6px 0 0">' + TU + ' Chốt ca và Việc ca app tự điền. Hàng hồng là ngày trước còn sót.</p></div></details>';
    // 1b. chi từ két (10/12): quản lý ghi khoản chi trong ca / ngoài ca – danh sách 3 ngày nạp sau (chiKet)
    h += mo2('Chi từ két', '3 ngày gần nhất') + '<div class="the"><button class="kn2" id="vqChiThem" style="padding:4px 10px;font-size:12px;margin-bottom:6px">+ Khoản chi</button><div id="vqChi"><p class="cai" style="margin:0">Đang tải…</p></div></div></details>';
    // 2. giải trình lệch
    var lech = d.lech || [];
    h += mo2('Giải trình lệch doanh thu', canGT ? canGT + ' ngày chưa ghi lý do' : MFIC('tick') + 'đủ', canGT) + '<div class="the">' + (lech.length ? lech.map(function (x, i) {
      return '<div class="vq-lech"><span class="km" style="color:' + (x.lyDo ? 'var(--phu)' : 'var(--cam)') + '">' + tien(x.lech) + '</span><span class="cai" style="line-height:1.25">' + e(x.cn) + '<br>' + thu(x.ngay) + '</span>' +
        (x.lyDo ? '<span class="vq-ly">' + e(x.lyDo) + '</span>' : '<span class="vq-nhap"><input id="vqL' + i + '" placeholder="Lý do lệch" maxlength="150"><button class="kn" data-ly="' + i + '">Lưu</button></span>') + '</div>';
    }).join('') : '<p class="cai">Không có ngày lệch.</p>') + '</div></details>';
    // 3. việc tuần
    h += mo2('Việc tuần', (d.tuan || []).filter(function (x) { return x.xong; }).length + '/' + (d.tuan || []).length + ' xong' + (tre ? ' | ' + tre + ' trễ' : ''), tre) + '<div class="the">' + (d.tuan || []).map(function (x) {
      var tr = !x.xong && x.han < d.hom;
      return '<div class="vq-t' + (x.xong ? ' xong' : '') + '">' + (x.tu ? '<span class="vq-o ' + (x.xong ? 'vq-ok' : 'vq-cho') + '">' + (x.xong ? MFIC('tick') : '·') + '</span>' : '<label class="vq-o"><input type="checkbox" data-key="' + e(x.key) + '"' + (x.xong ? ' checked' : '') + '></label>') +
        '<span class="vq-tt"><span>' + e(ro(x.ten)) + (x.tu ? ' ' + TU : '') + '</span>' + (x.mo ? '<small>' + e(x.mo) + '</small>' : '') + '</span>' +
        '<span class="cai' + (tr ? ' vq-tre' : '') + '">' + (tr ? 'trễ | ' : '') + thu(x.han) + '</span>' + (x.nut ? '<button class="kn2" data-mo="' + e(x.nut[1]) + '">' + e(x.nut[0]) + '</button>' : '<span></span>') + '</div>';
    }).join('') + '</div></details>';
    // 4. kho – 09/12: ảnh nhỏ từng món (dải ảnh món cần đặt; màn Kiểm có ảnh cạnh ô đếm)
    var gyK = d.gyKho || [], gyMoi = gyK.filter(function (x) { return !x.xem; }).length;
    h += mo2('Kho | Phụ kiện | Đặt hàng', (gyMoi ? gyMoi + ' góp ý mới | ' : '') + 'kỳ kiểm ' + e(d.kyKho), gyMoi).replace('<details class="vq-mo">', '<details class="vq-mo" id="vqKho"' + (gyMoi ? ' open' : '') + '>') +
      (gyK.length ? '<div class="the vq-gy">' + gyK.map(function (x) {
        return '<div class="vq-gy1' + (x.xem ? ' xem' : '') + '" id="vqGy' + e(x.id) + '"><div class="cai"><b>' + e(x.ai) + '</b> | ' + e(x.luc) + ' | ' + e(x.loai === 'PK' ? 'Phụ kiện' : 'Tồn kho') + '</div>' +
          '<div class="vq-gy-mon">' + e(x.mon) + (x.cn ? ' <span class="cai">' + e(x.cn) + '</span>' : '') + '</div><div>' + e(x.nd) + '</div>' +
          (x.xem ? '<div class="cai vq-gy-tl">' + MFIC('tick') + e(x.nguoiXem) + ' đã xem ' + e(x.lucXem) + (x.tl ? ': ' + e(x.tl) : '') + '</div>'
            : '<textarea id="vqGyT' + e(x.id) + '" rows="2" placeholder="Trả lời anh (không bắt buộc)"></textarea><button class="kn" data-gyd="' + e(x.id) + '">Đã xem</button>') + '</div>';
      }).join('') + '</div>' : '') + '<div class="the">' + (d.kho || []).map(function (x) {
      var hon = x.han < d.hom && !x.kiemKy, can = (x.mon || []).filter(function (m) { return m.dat > 0; });
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b> ' + e(x.ten) + '</span><span class="cai' + (hon ? ' vq-tre' : '') + '">' + (x.kiemKy ? MFIC('tick') + 'kiểm ' + e(x.kiem) : 'hạn ' + thu(x.han)) + '</span>' +
        '<span class="cai">' + (x.dat ? MFIC('tick') + e(x.dat) : can.length ? '<span style="color:var(--cam)">cần đặt ' + can.length + ' món</span>' : 'không cần đặt') + '</span>' +
        (x.kiemKy ? (can.length && !x.dat ? '<button class="kn2" data-dat="' + e(x.dKey) + '">Đã đặt</button>' : '<span></span>') : '<button class="kn" data-kiem="' + e(x.key) + '">Kiểm</button>') + '</div>' +
        (can.length && !x.dat ? '<div class="vq-dai" role="button" tabindex="0" data-dh="' + e(x.key) + '" aria-label="Mở link đặt hàng">' + can.slice(0, 6).map(function (m) { return '<span class="vq-mon">' + anh(m) + '<b>' + sl(m.dat) + '</b></span>'; }).join('') + (can.length > 6 ? '<span class="vq-them">+' + (can.length - 6) + '</span>' : '') + '<span class="vq-dai-ten">' + can.map(function (m) { return e(m.ten); }).join(', ') + '</span><span class="vq-dai-mo">Mở link đặt</span></div>' : '');
    }).join('') + '<p class="cai" style="margin:6px 0 0">Ảnh nhỏ là món cần đặt, số vàng là số lượng. Bấm Kiểm để đếm từng món, app ghi số vào Sheets.</p></div></details>';
    // 5. lịch tuần sau
    var thieuCa = (d.lichSau || []).reduce(function (t, x) { return t + x.thieu; }, 0);
    h += mo2('Lịch ca tuần ' + e(d.tuanSau), thieuCa ? thieuCa + ' ca thiếu' : MFIC('tick') + 'đủ người', thieuCa) + '<div class="the">' + (d.lichSau || []).map(function (x) {
      return '<div class="vq-k"><span><b>' + e(x.cn) + '</b></span><span class="cai" style="grid-column:span 2;' + (x.thieu ? 'color:var(--cam)' : '') + '">' + (x.thieu ? x.thieu + ' ca chưa đủ người' + (x.ds ? ' | ' + e(x.ds) : '') : MFIC('tick') + 'đủ người') + '</span><button class="kn2" data-mo="lich">Bảng ca</button></div>';
    }).join('') + '<p class="cai" style="margin:6px 0 0">Hạn công bố lịch: ' + e(d.hanLich) + '.</p></div></details>';
    $('vqlNoi').innerHTML = '<div class="bao" id="vqBao"></div>' + h;
    $('vqlDem').textContent = dem[0] + dem[1] || '';
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-lyo]'), function (b) { b.onclick = function () { moLy(+b.getAttribute('data-lyo')); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi input[data-key]'), function (c) { c.onchange = function () { c.disabled = true;
      A.nv('vqlTick', { key: c.getAttribute('data-key'), xong: c.checked }).then(mo, function (er) { $('vqBao').textContent = er.message; c.checked = !c.checked; c.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-dat]'), function (b) { b.onclick = function () { b.disabled = true;
      A.nv('vqlTick', { key: b.getAttribute('data-dat'), xong: true }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-ly]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-ly'), v = ($('vqL' + i) || {}).value || ''; if (v.trim().length < 3) { $('vqBao').textContent = 'Ghi lý do lệch trước khi lưu.'; return; } b.disabled = true;
      A.nv('vqlLyDo', { key: D.lech[i].key, nd: v.trim() }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-soi]'), function (b) { b.onclick = function () { moSoi(+b.getAttribute('data-soi')); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-dn]'), function (b) { b.onclick = function () { moDN(b.getAttribute('data-dn')); }; });
    $('vqChiThem').onclick = function () { window.ChiKet.mo({ goi: function (l, a) { return A.nv(l, a); }, xong: function () { A.bao('Đã lưu khoản chi.', true); veChi(); } }); };
    veChi();
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-gyx]'), function (b) { b.onclick = function () { var k = $('vqKho'); if (k) k.open = true; var g = $('vqGy' + b.getAttribute('data-gyx')); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-gyd]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-gyd'); b.disabled = true;
      A.nv('vqlGyKho', { id: id, tl: (($('vqGyT' + id) || {}).value || '').trim() }).then(mo, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-kiem]'), function (b) { b.onclick = function () { moKiem(b.getAttribute('data-kiem')); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-dh]'), function (b) { b.onclick = function () { moDat(b.getAttribute('data-dh')); }; b.onkeydown = function (ev) { if (ev.key === 'Enter') moDat(b.getAttribute('data-dh')); }; });
    [].forEach.call(document.querySelectorAll('#vqlNoi [data-mo]'), function (b) { b.onclick = function () { var m = b.getAttribute('data-mo');
      if (m === 'lich') window.chonTabNV('tabLich'); else $('vqBao').textContent = m === 'kho' ? 'Bản thử: màn kiểm kho làm ở bước 2.' : ''; }; });
  }
  // danh sách chi từ két 3 ngày (mọi khoản: nhân viên ghi trong chốt ca + quản lý / admin), xoá được
  function veChi() {
    var luot = LUOT;
    A.nv('chiKet', {}).then(function (k) {
      if (luot !== LUOT) return;
      var ds = k.ds || [], el = $('vqChi'); if (!el) return;
      el.innerHTML = (ds.length ? ds.slice(0, 8).map(function (x) {
        return '<div class="vq-chi"><span><b>' + e(thu(x.ngay)) + '</b><small>' + e(x.cn) + ' | ' + e(window.ChiKet.nhanCa(x.ca)) + '</small></span><span>' + e(x.khoan) + (x.nd ? '<small>' + e(x.nd) + '</small>' : '<small>' + e(x.nguoi) + '</small>') + '</span><span class="vq-chi-so">' + tien(-x.so) + (x.anh ? '' : '<small class="vq-thieu-anh">chưa ảnh</small>') + '</span><button class="kn2" data-xchi="' + x.id + '|' + x.cn + '">Xoá</button></div>';
      }).join('') + (ds.length > 8 ? '<p class="cai" style="margin:6px 0 0">+' + (ds.length - 8) + ' khoản nữa. Xem ở /booth, mục Hoá đơn chi.</p>' : '') : '<p class="cai" style="margin:0">3 ngày qua chưa có khoản chi nào.</p>') +
        '<p class="cai" style="margin:6px 0 0">Chi lúc tiệm đang mở: chọn "Trong ca". Lấy tiền két sau khi ca trước bàn giao (sau giờ đóng): chọn "Ngoài ca", ca sau nhận két ít hơn mà không bị báo lệch.</p>';
      [].forEach.call(el.querySelectorAll('[data-xchi]'), function (b) { b.onclick = function () { window.hai(b, 'Xoá?', function () { var p = b.getAttribute('data-xchi').split('|'); b.disabled = true;
        A.nv('chiKetXoa', { id: +p[0], cn: p[1] }).then(veChi, function (er) { $('vqBao').textContent = er.message; b.disabled = false; }); }); }; });
    }, function (er) { var el = $('vqChi'); if (el) el.innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
  }
  // màn Kiểm: bảng trượt từ dưới, mỗi món 1 dòng – ảnh 40px | tên + tối thiểu | − số +
  function moKiem(id) {
    var k = (D.kho || []).filter(function (x) { return x.key === id; })[0]; if (!k) return;
    var o = $('vqO'); if (!o) { o = document.createElement('div'); o.id = 'vqO'; o.className = 'oca'; o.innerHTML = '<div class="oca-nen"></div><div class="oca-the"></div>'; document.body.appendChild(o); o.firstChild.onclick = function () { o.remove(); }; }
    var so = {}, nhom = '';
    var h = '<div class="oca-dau"><div><b>Kiểm ' + e(k.ten.toLowerCase()) + ' ' + e(k.cn) + '</b><p class="cai" style="margin:2px 0 0">' + (k.kiem ? 'Số đang hiện là lần kiểm ' + e(k.kiem) + '. ' : '') + 'Chạm vào số để gõ số mới, hoặc bấm − / +.</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      (k.mon || []).map(function (m, i) { so[i] = Number(m.ton) || 0; var dn = m.nhom !== nhom ? '<p class="vq-nhom">' + e(nhom = m.nhom) + '</p>' : '';
        return dn + '<div class="vq-dem-r"><button class="vq-chup" data-chup="' + i + '" aria-label="Ảnh ' + e(m.ten) + '">' + anh(m) + '</button><span class="vq-tt"><span>' + e(m.ten) + '</span><small>' + e(k.nhanMin || 'tối thiểu') + ' ' + e(sl(m.min)) + ' ' + e(m.dvt) + '<span class="vq-truoc" id="vqT' + i + '"></span></small></span>' +
          '<span class="vq-sl"><button data-tr="' + i + '" aria-label="Bớt 1">−</button><input id="vqS' + i + '" data-so="' + i + '" type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="Số ' + e(m.ten) + '" class="' + (typeof m.min === 'number' && so[i] < m.min ? 'thieu' : '') + '" value="' + sl(so[i]) + '"><button data-co="' + i + '" aria-label="Thêm 1">+</button></span></div>'; }).join('') +
      '<p class="bao" id="vqKiemBao" role="alert" style="margin:8px 0"></p><button class="chinh" id="vqXongKiem">Xong kiểm</button>';
    o.lastChild.innerHTML = h; $('vqDong').onclick = function () { o.remove(); };
    // 15/12: quản lý gõ thẳng số (0,5 được), − / + vẫn còn để chỉnh 1 đơn vị. Số khác lần kiểm trước thì hiện "trước X" dưới ô.
    var goc = (k.mon || []).map(function (m) { return Number(m.ton) || 0; });
    function doc(t) { t = String(t).trim().replace(',', '.'); return /^\d{0,5}(\.\d{0,2})?$/.test(t) && t !== '' && t !== '.' ? Number(t) : null; }
    function to(i) { var m = k.mon[i], b = $('vqS' + i), t = $('vqT' + i), doi = so[i] !== goc[i];
      b.className = (typeof m.min === 'number' && so[i] < m.min ? 'thieu' : '') + (doi ? ' doi' : ''); t.textContent = doi ? ' | trước ' + sl(goc[i]) : ''; }
    function dat(i, v) { so[i] = Math.max(0, Math.round(v * 100) / 100); $('vqS' + i).value = sl(so[i]); to(i); }
    [].forEach.call(o.querySelectorAll('[data-tr]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-tr'); dat(i, so[i] - 1); }; });
    [].forEach.call(o.querySelectorAll('[data-co]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-co'); dat(i, so[i] + 1); }; });
    var oSo = [].slice.call(o.querySelectorAll('[data-so]'));
    oSo.forEach(function (b, j) { var i = +b.getAttribute('data-so');
      // chạm vào ô là bôi đen cả số → gõ là thay luôn (iPhone cần setSelectionRange, chặn mouseup kẻo bỏ bôi đen)
      var vua = false; function boi() { try { b.setSelectionRange(0, b.value.length); } catch (er) { b.select(); } }
      b.onfocus = function () { vua = true; boi(); setTimeout(boi, 0); };
      b.onmouseup = function (ev) { if (vua) { ev.preventDefault(); vua = false; } };
      b.oninput = function () { var n = doc(b.value); if (n != null) { so[i] = n; to(i); } };
      b.onblur = function () { var n = doc(b.value); dat(i, n == null ? so[i] : n); };
      b.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (oSo[j + 1]) oSo[j + 1].focus(); else b.blur(); } };
    });
    [].forEach.call(o.querySelectorAll('[data-chup]'), function (b) { b.onclick = function () { $('vqKiemBao').textContent = 'Ảnh lấy từ cột Hình ảnh tab Phụ kiện (sheet Tổng hợp tuần). Món chưa có ảnh: dán ảnh vào ô đó, app tự cập nhật trong ngày.'; }; });
    $('vqXongKiem').onclick = function () { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); var b = this; b.disabled = true; $('vqKiemBao').textContent = ''; A.nv('vqlKiem', { loai: k.loai, cn: k.cn, so: (function () { var g = {}; (k.mon || []).forEach(function (m, i) { g[m.dong] = so[i]; }); return g; })() }).then(function () { o.remove(); mo(); }, function (er) { b.disabled = false; if ($('vqKiemBao')) $('vqKiemBao').textContent = er.message; }); };
  }
  window.vqMoKiem = moKiem;
  // 15/12 (Hào): màn Đặt hàng – món cần đặt kèm link mua lấy từ sheet (Tồn kho cột "Link mua hàng", Phụ kiện cột "Link đặt"); quản lý dán link mới thì app ghi ngược vào ô đó
  function moDat(id) {
    var k = (D.kho || []).filter(function (x) { return x.key === id; })[0]; if (!k) return;
    var o = tam(), can = (k.mon || []).filter(function (m) { return m.dat > 0; }), khac = (k.mon || []).filter(function (m) { return !(m.dat > 0); });
    function nut(m) { var i = k.mon.indexOf(m), l = m.link || [];
      return '<span class="vq-dh-nut" id="vqDH' + i + '">' + l.map(function (u, j) { return '<a class="kn" href="' + e(u) + '" target="_blank" rel="noopener">' + (l.length > 1 ? 'Link ' + (j + 1) : 'Mở link') + '</a>'; }).join('') +
        '<button class="kn2" data-sua="' + i + '" aria-label="' + (l.length ? 'Sửa link ' : 'Thêm link ') + e(m.ten) + '">' + (l.length ? 'Sửa' : '+ Link') + '</button></span>'; }
    function dong(m) { return '<div class="vq-dem-r vq-dh-r">' + anh(m) + '<span class="vq-tt"><span>' + e(m.ten) + '</span><small>' + (m.dat > 0 ? '<b class="vq-dh-sl">cần ' + e(sl(m.dat)) + ' ' + e(m.dvt) + '</b>' : 'còn ' + e(sl(m.ton)) + ' ' + e(m.dvt)) + (m.ncc ? ' | ' + e(m.ncc) : '') + '</small></span>' + nut(m) + '</div>'; }
    o.lastChild.innerHTML = '<div class="oca-dau"><div><b>Đặt hàng ' + e(k.ten.toLowerCase()) + ' ' + e(k.cn) + '</b><p class="cai" style="margin:2px 0 0">' + (can.length ? can.length + ' món cần đặt. ' : '') + 'Chạm Mở link để mua. Món chưa có link: chạm + Link rồi dán link vào.' + (k.loai === 'TK' ? ' Link tồn kho dùng chung 3 chi nhánh.' : '') + '</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      '<p class="bao" id="vqDhBao" style="margin:0"></p>' + (can.length ? can.map(dong).join('') : '<p class="cai">Kỳ này không có món cần đặt.</p>') +
      (khac.length ? '<details class="vq-dh-khac"><summary>Món khác (' + khac.length + ')</summary>' + khac.map(dong).join('') + '</details>' : '') +
      (k.kiemKy && can.length && !k.dat ? '<button class="chinh" id="vqDaDat">Đã đặt xong</button>' : '');
    $('vqDong').onclick = function () { o.remove(); };
    if ($('vqDaDat')) $('vqDaDat').onclick = function () { var b = this; b.disabled = true; A.nv('vqlTick', { key: k.dKey, xong: true }).then(function () { o.remove(); mo(); }, function (er) { $('vqDhBao').textContent = er.message; b.disabled = false; }); };
    function gan() { [].forEach.call(o.querySelectorAll('[data-sua]'), function (b) { b.onclick = function () { sua(+b.getAttribute('data-sua')); }; }); }
    function sua(i) { var m = k.mon[i], ch = $('vqDH' + i);
      ch.innerHTML = '<input type="url" inputmode="url" id="vqDHi' + i + '" placeholder="Dán link (https://…)" value="' + e((m.link || [])[0] || '') + '" autocomplete="off"><button class="kn" id="vqDHl' + i + '">Lưu</button>';
      ch.className = 'vq-dh-nut sua'; var ip = $('vqDHi' + i); ip.focus();
      $('vqDHl' + i).onclick = function () { var b = this, u = ip.value.trim(), c = u.match(/https?:\/\/\S+/i); if (c) u = c[0];
        if (u && !/^https?:\/\/\S+$/i.test(u)) { $('vqDhBao').textContent = 'Link phải bắt đầu bằng https://'; return; }
        b.disabled = true; A.nv('vqlLink', { loai: k.loai, cn: k.cn, dong: m.dong, link: u }).then(function () {
          m.link = u ? [u] : []; if (k.loai === 'TK') (D.kho || []).forEach(function (x) { if (x.loai === 'TK') (x.mon || []).forEach(function (y) { if (y.dong === m.dong) y.link = m.link; }); });
          ch.outerHTML = nut(m); gan(); $('vqDhBao').textContent = ''; A.bao(u ? 'Đã lưu link, sheet cập nhật trong vài phút.' : 'Đã xoá link.', true);
        }, function (er) { $('vqDhBao').textContent = er.message; b.disabled = false; }); };
      ip.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); $('vqDHl' + i).click(); } };
    }
    gan();
  }
  function cong(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function moLy(i) {
    var x = D.lech[i], o = tam();
    o.lastChild.innerHTML = '<div class="oca-dau"><div><b>Giải trình lệch ' + tien(x.lech) + '</b><p class="cai" style="margin:2px 0 0">' + e(x.cn) + ' | ' + thu(x.ngay) + '</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      '<textarea id="vqLyNd" rows="3" maxlength="150" placeholder="Lý do lệch" style="width:100%;box-sizing:border-box;margin-bottom:10px"></textarea><p class="cai vq-tre" id="vqLyBao" style="margin:0 0 8px"></p><button class="chinh" id="vqLyLuu" style="width:100%">Lưu</button>';
    $('vqDong').onclick = function () { o.remove(); };
    $('vqLyLuu').onclick = function () { var v = $('vqLyNd').value.trim(), b = this; if (v.length < 3) { $('vqLyBao').textContent = 'Ghi lý do lệch trước khi lưu.'; return; } b.disabled = true;
      A.nv('vqlLyDo', { key: x.key, nd: v }).then(function () { o.remove(); mo(); }, function (er) { $('vqLyBao').textContent = er.message; b.disabled = false; }); };
  }
  function so(n) { return String(Math.round(n * 10) / 10).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function tam() { var o = $('vqO'); if (o) o.remove(); o = document.createElement('div'); o.id = 'vqO'; o.className = 'oca'; o.innerHTML = '<div class="oca-nen"></div><div class="oca-the"></div>'; document.body.appendChild(o); o.firstChild.onclick = function () { o.remove(); }; return o; }
  // soi camera (14/12): cùng 8 câu với /booth › Soi camera – 5 câu quy trình + 3 câu thái độ (có "Không thấy")
  function moSoi(id) {
    var x = (D.soi || []).filter(function (s) { return s.id === id; })[0]; if (!x) return;
    var cau = D.soiCau || [], td = D.soiTD || [], tl = cau.map(function () { return undefined; }), o = tam();
    o.lastChild.innerHTML = '<div class="oca-dau"><div><b>Soi camera ' + e(x.cn) + ' | ' + e(x.ca) + '</b><p class="cai" style="margin:2px 0 0">' + thu(x.ngay) + ' | mở camera ' + e(x.tu) + '–' + e(x.den) + '</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      cau.map(function (c, i) { var t = td.indexOf(i) >= 0;
        return (i === 0 ? '<p class="vq-nhom">Quy trình</p>' : i === td[0] ? '<p class="vq-nhom">Thái độ với khách</p>' : '') + '<div class="oca-ng vq-soi"><span>' + e(c) + '</span><div class="oca-nut">' +
          [[1, 'Có'], [0, 'Không']].concat(t ? [[null, 'Không thấy']] : []).map(function (v, j) { return '<button class="kn2" data-c="' + i + '" data-v="' + j + '">' + v[1] + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<textarea id="vqSoiGhi" rows="2" placeholder="1 hành vi cụ thể bạn thấy, khen trước" style="width:100%;box-sizing:border-box;margin:10px 0"></textarea>' +
      '<div style="display:flex;gap:8px"><button class="chinh" id="vqSoiGui" style="flex:1">Gửi</button><button class="kn2" id="vqSoiBo">Không xem được camera</button></div>';
    $('vqDong').onclick = function () { o.remove(); };
    [].forEach.call(o.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-c'), j = +b.getAttribute('data-v'); tl[i] = [1, 0, null][j];
      [].forEach.call(b.parentNode.children, function (y) { y.classList.toggle('on', y === b); }); }; });
    var gui = function (a) { A.nv('soiGui', a).then(function () { o.remove(); A.bao(a.khongXem ? 'Đã ghi: không xem được camera.' : 'Đã gửi lượt soi.', true); mo(); }, function (er) { $('vqBao').textContent = er.message; o.remove(); }); };
    $('vqSoiGui').onclick = function () { if (tl.some(function (v) { return v === undefined; })) { this.textContent = 'Trả lời đủ ' + cau.length + ' câu'; return; } gui({ id: id, tl: tl, ghi: $('vqSoiGhi').value }); };
    $('vqSoiBo').onclick = function () { gui({ id: id, khongXem: 1, ghi: $('vqSoiGhi').value }); };
  }
  // ghi số điện nước (14/12): bắt buộc ảnh công tơ; so với kỳ trước + trung bình để bắt nhập nhầm
  function moDN(key) {
    var x = ((D.dn && D.dn.ky) || []).filter(function (k) { return k.key === key; })[0]; if (!x) return;
    var o = tam(), anhB64 = x.xong && x.xong.anh || '', ten = (x.loai === 'nuoc' ? 'nước ' : 'điện ') + x.cn;
    o.lastChild.innerHTML = '<div class="oca-dau"><div><b>Ghi số ' + e(ten) + '</b><p class="cai" style="margin:2px 0 0">' + e(x.ten) + (x.truoc.ngay === '–' ? ' | kỳ đầu, chưa có số trước' : ' | trước ' + so(x.truoc.so) + ' (' + e(x.truoc.ngay) + ')') + (x.tb ? ' | trung bình ' + so(x.tb) + ' mỗi tháng' : '') + '</p></div><button class="kn2" id="vqDong">Đóng</button></div>' +
      '<label class="vq-dn-anh" id="vqDnKhung">' + (anhB64 ? '<img src="' + e(anhB64) + '" alt="">' : '<span>Chạm để chụp mặt công tơ</span>') + '<input type="file" accept="image/*" capture="environment" id="vqDnFile" hidden></label>' +
      '<input type="file" accept="image/*" id="vqDnCoSan" hidden><button type="button" class="kn2" id="vqDnChon" style="width:100%;min-height:44px;margin-top:8px">Chọn ảnh có sẵn</button>' +   // 01/01: quản lý chụp trước rồi ghi sau; nút riêng vì capture mở thẳng máy ảnh
      '<p class="vq-nhom">Chỉ số mới (' + e(x.dv) + ')</p><input id="vqDnSo" inputmode="decimal" autocomplete="off" placeholder="Số trên mặt công tơ" value="' + (x.xong ? e(String(x.xong.so).replace('.', ',')) : '') + '" style="width:100%;box-sizing:border-box;font-size:22px;padding:10px 12px;letter-spacing:.04em">' +
      '<p class="cai" id="vqDnTinh" style="margin:6px 0 12px;min-height:18px"></p><button class="chinh" id="vqDnLuu" style="width:100%">Lưu</button>';
    $('vqDong').onclick = function () { o.remove(); };
    var tinh = function () { var v = parseFloat(($('vqDnSo').value || '').replace(/\./g, '').replace(',', '.')), el = $('vqDnTinh'), ok = isFinite(v);
      if (!ok || x.truoc.ngay === '–') { el.textContent = ''; el.className = 'cai'; return; }
      var dung = v - x.truoc.so, canh = dung < 0 ? 'Nhỏ hơn kỳ trước: kiểm lại số, hoặc báo anh Hào nếu công tơ vừa thay.' : x.tb && dung > x.tb * 1.6 ? 'Cao gấp ' + so(dung / x.tb) + ' lần trung bình: kiểm lại số trên ảnh.' : x.tb && dung < x.tb * 0.4 ? 'Thấp bất thường so với trung bình: kiểm lại số trên ảnh.' : '';
      el.textContent = 'Dùng ' + so(dung) + ' ' + x.dv + ' từ ' + x.truoc.ngay + (canh ? '. ' + canh : ''); el.className = 'cai' + (canh ? ' vq-tre' : ''); };
    $('vqDnSo').oninput = tinh; tinh();
    var loiAnh = function () { $('vqDnTinh').textContent = 'Không mở được ảnh này. Chọn ảnh khác hoặc chụp lại.'; $('vqDnTinh').className = 'cai vq-tre'; };
    var nhanAnh = function () { var f = this.files && this.files[0]; this.value = ''; if (!f) return; var r = new FileReader(); r.onerror = loiAnh; r.onload = function () {
      var im = new Image(); im.onerror = loiAnh; im.onload = function () { if (!o.isConnected) return; var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        anhB64 = c.toDataURL('image/jpeg', 0.82); $('vqDnKhung').firstChild.outerHTML = '<img src="' + anhB64 + '" alt="">'; tinh(); }; im.src = r.result; }; r.readAsDataURL(f); };
    $('vqDnFile').onchange = nhanAnh; $('vqDnCoSan').onchange = nhanAnh;
    $('vqDnChon').onclick = function () { $('vqDnCoSan').click(); };
    $('vqDnLuu').onclick = function () { var b = this, v = parseFloat(($('vqDnSo').value || '').replace(/\./g, '').replace(',', '.'));
      if (!anhB64) { $('vqDnTinh').textContent = 'Thêm ảnh mặt công tơ trước khi lưu.'; $('vqDnTinh').className = 'cai vq-tre'; return; }
      if (!isFinite(v)) { $('vqDnTinh').textContent = 'Nhập chỉ số mới.'; $('vqDnTinh').className = 'cai vq-tre'; return; }
      b.disabled = true; A.nv('dnGhi', { key: key, so: v, anh: anhB64 }).then(function () { o.remove(); A.bao('Đã lưu số ' + ten + '.', true); mo(); }, function (er) { $('vqDnTinh').textContent = er.message; b.disabled = false; }); };
  }
  function mo() {
    if (!A || !A.NV || !A.NV.ql) return;
    if (!$('vqlNoi').innerHTML) $('vqlNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    A.nho('viecQL', {}, function (d) { ve(d); }).catch(function (er) { if (!D) window.loiTai($('vqlNoi'), er, function () { window.ViecQL.mo(); }); });
  }
  function quen() { LUOT++; D = null; $('vqlNoi').innerHTML = ''; $('vqlDem').textContent = ''; }   // 02/01/2027 đăng xuất: xoá việc, khoản chi của người vừa dùng máy
  window.ViecQL = { quen: quen, gan: function (ctx) { A = ctx; }, mo: mo };
})();
