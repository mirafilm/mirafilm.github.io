// Tab Lịch: Ca của tôi (ca + lương ước tính, xin đổi ca / xoay gấp) · Bảng chung (cả tuần của chi nhánh, tự làm mới) · Đăng ký (nhân viên) · Xếp ca (quản lý).
// Máy chủ: btNV 'dk' {fn: dkThongTin3 | dkTuan3 | dkBam | dkQL | dkGhi} → Durable Object (tên = tài khoản, PIN máy chủ tự điền);
//          btNV 'caToi' (Apps Script dkCaToi) · 'xinDoi' / 'dsDoi' (doi-ca.js).
(function () {
  var A = null, INFO = null, D = null, TUAN = '', CN = '', CHE = 'toi', MENU = '', T = null, LOC = 'cn', $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function dk(fn, args, ql) { return A.nv('dk', { fn: fn, args: args || [], ql: !!ql }); }
  function dkNho(fn, args, ql, ve) { return A.nho('dk', { fn: fn, args: args || [], ql: !!ql }, ve); }   // 05/12: hiện lịch lần trước ngay, rồi thay bằng lịch mới
  function bao(t, ok) { var b = $('dkBao'); if (b) { b.textContent = t || ''; b.classList.toggle('ok', !!ok); } }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  var KY = { 'ĐK': ['', 'đăng ký'], 'XẾP': ['✓ ', 'đã xếp'], 'XOAY GẤP': ['⚡ ', 'xoay gấp'], 'ĐỔI/NGHỈ': ['', 'đổi / nghỉ'] };
  function cnCua() { return A.NV.ql ? ['CN1', 'CN2', 'CN3'] : (((INFO.nv.filter(function (x) { return x.ten === A.NV.ten; })[0]) || {}).cns || A.NV.cn || []); }

  function khung(noiDung) {
    var segs = [['toi', 'Ca của tôi'], ['chung', 'Bảng chung'], ['dk', 'Đăng ký']].concat(A.NV.ql ? [['ql', 'Xếp ca']] : []);
    var h = '<div class="seg" id="dkChe" style="grid-template-columns:repeat(' + segs.length + ',1fr);margin-bottom:12px">' + segs.map(function (s) { return '<button type="button" data-c="' + s[0] + '" class="' + (CHE === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div><div class="bao" id="dkBao"></div>';
    $('dkNoi').innerHTML = h + noiDung;
    [].forEach.call(document.querySelectorAll('#dkChe [data-c]'), function (b) { b.onclick = function () { CHE = b.getAttribute('data-c'); MENU = ''; tai(); }; });
  }
  // 05/12 (Hào): 2 tuần nằm 1 hàng (tên tuần + ngày 2 dòng ngắn), chi nhánh ghi CN1/CN2/CN3
  function chonTuan() {
    return '<div class="seg tuan" style="grid-template-columns:repeat(' + INFO.tuan.length + ',1fr);margin-bottom:10px">' + INFO.tuan.map(function (t) { var p = String(t.nhan).split(' · '); return '<button type="button" class="' + (t.d === TUAN ? 'on' : '') + '" data-tuan="' + t.d + '"><b>' + e(p[0]) + '</b>' + (p[1] ? '<span>' + e(p[1]) + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }
  function chonTuanCN() {
    var ds = cnCua(); if (ds.indexOf(CN) < 0) CN = ds[0];
    return chonTuan() +
      '<p class="cai" style="margin:0 0 8px">' + e(D.tt) + '</p>' +
      '<div class="seg" style="grid-template-columns:repeat(' + ds.length + ',1fr);margin-bottom:12px">' + ds.map(function (c) { return '<button type="button" data-cn="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + e(c) + '</button>'; }).join('') + '</div>';
  }
  function ganTuanCN() {
    [].forEach.call(document.querySelectorAll('#dkNoi [data-tuan]'), function (b) { b.onclick = function () { TUAN = b.getAttribute('data-tuan'); tai(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); MENU = ''; ve(); }; });
  }
  // ---- Bảng chung: cả tuần, 3 ca, ai đăng ký / được xếp – tự làm mới 20 giây
  // màu tên giống trang Đăng ký ca (ca.html): mỗi người 1 màu cố định theo thứ tự danh sách
  var PAL = [['#f8d7da', '#842029'], ['#ffe5cc', '#8a4b08'], ['#fff3bf', '#7a5d00'], ['#d3f9d8', '#1b5e20'], ['#d0ebff', '#0b4f8a'], ['#e5dbff', '#4b2a8f'], ['#ffdeeb', '#8a1c4a'], ['#c3fae8', '#0b6b52'],
    ['#e9ecef', '#343a40'], ['#fde2c8', '#7c3a00'], ['#d8f5a2', '#3d6b00'], ['#bac8ff', '#2b3a8f'], ['#ffc9c9', '#8a1111'], ['#99e9f2', '#0b5f6b'], ['#eebefa', '#6b1f7a'], ['#ffd8a8', '#7a4100'], ['#b2f2bb', '#1e6b2e'], ['#a5d8ff', '#114a7a']];
  function mau(t) { var i = INFO.nv.map(function (x) { return x.ten; }).indexOf(t); return PAL[(i < 0 ? PAL.length - 1 : i) % PAL.length]; }
  function the(x, me) {
    var m = mau(x.ten), st;
    if (x.tt === 'ĐỔI/NGHỈ') st = 'background:transparent;color:var(--phu);border-color:var(--vien);text-decoration:line-through';
    else if (x.tt === 'ĐK') st = 'background:transparent;color:' + m[0] + ';border:1.5px dashed ' + m[0];
    else st = 'background:' + m[0] + ';color:' + m[1] + ';border-color:' + m[0];
    return '<span class="tn" style="' + st + (x.ten === me ? ';box-shadow:0 0 0 2px var(--vang)' : '') + '">' + (x.tt === 'XẾP' ? '✓' : x.tt === 'XOAY GẤP' ? '⚡' : '') + e(x.ten) + '</span>';
  }
  function coTen() { return INFO.nv.some(function (x) { return x.ten === A.NV.ten; }); }
  // Lọc "Chỉ ca của tôi" (04/12 Hào): gom ca của mình ở cả 3 chi nhánh trong tuần – như bộ lọc tab Lịch tuần trên Sheets
  function veCuaToi() {
    var me = A.NV.ten, hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ds = [];
    ['CN1', 'CN2', 'CN3'].forEach(function (cn) { ((D.cns[cn] || {}).ngay || []).forEach(function (n) { n.ca.forEach(function (c, i) { c.ds.forEach(function (x) { if (x.ten === me) ds.push({ d: n.d, nhan: n.nhan, qua: n.qua, ca: i + 1, gio: String(c.gio || ''), cn: cn, tt: x.tt, le: n.le }); }); }); }); });
    ds.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.ca - b.ca; });
    var xep = ds.filter(function (x) { return x.tt === 'XẾP' || x.tt === 'XOAY GẤP'; }).length, dk = ds.filter(function (x) { return x.tt === 'ĐK'; }).length;
    var h = '<p class="cai" style="margin:0 0 8px">' + (ds.length ? 'Tuần này bạn có <b style="color:var(--kem)">' + xep + ' ca đã xếp</b>' + (dk ? ' · ' + dk + ' ca mới đăng ký (chờ quản lý xếp)' : '') : 'Tuần này bạn chưa có ca nào ở cả 3 chi nhánh.') + '</p>';
    if (ds.length) h += '<div class="the" style="padding:4px 16px">' + ds.map(function (x, i) {
      var mot = i === 0 || ds[i - 1].d !== x.d, m = KY[x.tt] || ['', x.tt];
      return '<div style="display:grid;grid-template-columns:64px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:' + (i ? '1px solid var(--vien)' : '0') + ';' + (x.qua ? 'opacity:.5;' : '') + '">' +
        '<div style="font-size:13.5px;' + (x.d === hom ? 'color:var(--vang);font-weight:600' : 'color:var(--phu)') + '">' + (mot ? e(x.nhan).replace(' ', '<br>') : '') + '</div>' +
        '<div><b style="font-weight:600">Ca ' + x.ca + '</b> <span class="cai">' + e(x.gio) + '</span><div style="font-size:13.5px">' + e(x.cn) + '</div></div>' +
        '<span class="tag" style="' + (x.tt === 'ĐK' ? 'border-style:dashed' : x.tt === 'ĐỔI/NGHỈ' ? 'text-decoration:line-through;color:var(--phu)' : 'border-color:var(--vang);color:var(--vang)') + '">' + e(m[0] + m[1]) + '</span></div>';
    }).join('') + '</div>';
    return h;
  }
  function veChung() {
    if (LOC === 'toi' && !coTen()) LOC = 'cn';
    var locH = coTen() ? '<div class="seg" style="margin-bottom:10px"><button type="button" data-loc="cn" class="' + (LOC === 'cn' ? 'on' : '') + '">Cả chi nhánh</button><button type="button" data-loc="toi" class="' + (LOC === 'toi' ? 'on' : '') + '">Chỉ ca của tôi (3 CN)</button></div>' : '';
    if (LOC === 'toi') {
      var hc = locH + chonTuan() + veCuaToi();
      khung(hc); ganTuanCN(); ganLoc(); henLamMoi(); return;
    }
    var me = A.NV.ten, h = locH + chonTuanCN(), ngay = (D.cns[CN] || {}).ngay || [], hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    // giờ ca khác nhau theo loại ngày (Bảng ca: T2-T5 / T6 / T7-CN, VD Ca 3 T6–CN tới 23:30) → tiêu đề ghi đủ các giờ kết thúc trong tuần
    var gio = [0, 1, 2].map(function (i) {
      var bd = '', kt = [];
      ngay.forEach(function (n) { var m = /(\d\d:\d\d)\s*-\s*(\d\d:\d\d)/.exec(String((n.ca[i] || {}).gio || '')); if (m) { bd = bd || m[1]; if (kt.indexOf(m[2]) < 0) kt.push(m[2]); } });
      kt.sort(); return bd ? bd + '–' + kt.join('/') : '';
    });
    h += '<table class="bc"><tr><th></th>' + ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c, i) { return '<th>' + c + '<br><span>' + e(gio[i]) + '</span></th>'; }).join('') + '</tr>' +
      ngay.map(function (n) {
        return '<tr class="' + (n.d === hom ? 'hom' : '') + (n.qua ? ' qua' : '') + '"><td class="ng">' + e(n.nhan).replace(' ', '<br>') + (n.le ? '<br><span style="color:var(--vang)">' + e(n.le.loai) + '</span>' : '') + '</td>' +
          n.ca.map(function (c) { var co = c.ds.filter(function (x) { return x.tt !== 'ĐỔI/NGHỈ'; }).length; return '<td class="' + (co < c.dm && !n.qua ? 'thieu' : '') + '">' + (c.ds.length ? c.ds.map(function (x) { return the(x, me); }).join('') : '<span class="cai">—</span>') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</table>';
    h += '<p class="cai" style="margin-top:8px">Màu đậm ✓ đã xếp · ⚡ xoay gấp · viền gạch = mới đăng ký · gạch ngang = đổi/nghỉ · ô viền cam = còn thiếu người. Tự cập nhật mỗi 20 giây.</p>';
    khung(h); ganTuanCN(); ganLoc(); henLamMoi();
  }
  function ganLoc() { [].forEach.call(document.querySelectorAll('#dkNoi [data-loc]'), function (b) { b.onclick = function () { LOC = b.getAttribute('data-loc'); veChung(); }; }); }
  function henLamMoi() { clearTimeout(T); T = setTimeout(function () { if (dangXem() && CHE === 'chung') dk('dkTuan3', [TUAN], !!A.NV.ql).then(function (d) { D = d; if (CHE === 'chung') veChung(); }); }, 20000); }
  function dangXem() { return !document.hidden && $('tabLich') && !$('tabLich').classList.contains('an'); }
  // ---- Đăng ký (nhân viên) / Xếp ca (quản lý)
  function veDK() {
    var d = D, ql = CHE === 'ql', me = A.NV.ten, h = chonTuanCN();
    var trung = d.trung.filter(function (t) { return ql || t.ten === me; });
    if (trung.length) h += '<div class="the" style="border-color:var(--cam)"><h2>' + (ql ? 'Trùng ca 2 chi nhánh' : 'Bạn đăng ký trùng ca') + '</h2>' + trung.map(function (t) { return '<p class="cai" style="margin:4px 0;color:' + (t.muc === 'do' ? 'var(--cam)' : 'var(--vang)') + '">' + e(t.ten) + ' · ' + e(t.ngay) + ' ' + e(t.ca) + ': ' + e(t.o) + '</p>'; }).join('') + '</div>';
    var dsNV = (d.cns[CN] || {}).nv || [];
    ((d.cns[CN] || {}).ngay || []).forEach(function (n) {
      h += '<div class="the"' + (n.qua ? ' style="opacity:.55"' : '') + '><div class="hang2"><h2>' + e(n.nhan) + '</h2>' + (n.le ? '<span class="cai" style="color:var(--vang)">' + e(n.le.ten || n.le.loai) + '</span>' : '') + '</div>';
      n.ca.forEach(function (c) {
        var co = c.ds.filter(function (x) { return x.tt !== 'ĐỔI/NGHỈ'; }).length, cuaToi = c.ds.filter(function (x) { return x.ten === me; })[0];
        h += '<div class="kd" style="grid-template-columns:52px minmax(0,1fr) 84px;align-items:start"><span class="km">' + e(c.ca) + '</span><div class="kt"><span class="cai">' + e(c.gio) + ' · ' + co + '/' + c.dm + (co < c.dm && !n.qua ? ' <b style="color:var(--cam)">thiếu</b>' : '') + '</span><div>' +
          c.ds.map(function (x) { var k = KY[x.tt] || ['', x.tt], id = c.r + '|' + x.ten; return '<button type="button" class="chip' + (x.tt === 'XẾP' || x.tt === 'XOAY GẤP' ? ' on' : '') + '"' + (ql ? ' data-ten="' + e(x.ten) + '" data-r="' + c.r + '"' : '') + ' style="' + (x.tt === 'ĐỔI/NGHỈ' ? 'text-decoration:line-through;opacity:.6;' : '') + (x.tl ? 'border-color:' + (x.tl === 'do' ? 'var(--cam)' : 'var(--vang)') + ';' : '') + '">' + k[0] + e(x.ten) + (x.tt === 'ĐK' ? ' <span class="cai">ĐK</span>' : '') + '</button>' + (ql && MENU === id ? menu(c.r, x.ten) : ''); }).join('') +
          (ql && !n.qua ? '<select data-them="' + c.r + '" style="width:auto;display:inline-block;padding:6px 8px;font-size:13px"><option value="">+ Xếp người</option>' + dsNV.filter(function (t) { return !c.ds.some(function (x) { return x.ten === t; }); }).map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' : '') +
          (c.gc ? '<div class="cai">Ghi chú: ' + e(c.gc) + '</div>' : '') + '</div></div><span style="justify-self:end;text-align:right">' +
          (!ql && !n.qua ? (cuaToi ? (cuaToi.tt === 'ĐK' ? '<button class="kn2" data-bam="' + c.r + '">Bỏ</button>' : '<span class="cai">' + e(KY[cuaToi.tt] ? KY[cuaToi.tt][1] : cuaToi.tt) + '</span>') : '<button class="kn" data-bam="' + c.r + '">Đăng ký</button>') : '') + '</span></div>';
      });
      h += '</div>';
    });
    khung(h); ganTuanCN(); ganDK();
  }
  function menu(r, ten) {
    return '<div class="kphu" style="padding-left:0">' + [['XẾP', '✓ Xếp'], ['XOAY GẤP', '⚡ Xoay gấp'], ['ĐK', 'Chỉ đăng ký'], ['ĐỔI/NGHỈ', 'Đổi / nghỉ'], ['', '✕ Xoá']].map(function (o) { return '<button class="kn2" data-tt="' + o[0] + '" data-r="' + r + '" data-ten2="' + e(ten) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function khoa() { [].forEach.call(document.querySelectorAll('#dkNoi button, #dkNoi select'), function (b) { b.disabled = true; }); }
  function xong(d) { D = d; bao(''); ve(); }
  function loi(er) { bao(er.message); tai(); }
  function ganDK() {
    [].forEach.call(document.querySelectorAll('#dkNoi [data-bam]'), function (b) { b.onclick = function () { khoa(); dk('dkBam', [CN, +b.getAttribute('data-bam')]).then(function (d) { xong(d); bao('Đã cập nhật đăng ký.', true); }, loi); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-ten]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-r') + '|' + b.getAttribute('data-ten'); MENU = MENU === id ? '' : id; ve(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-tt]'), function (b) { b.onclick = function () { MENU = ''; khoa(); dk('dkQL', [CN, +b.getAttribute('data-r'), b.getAttribute('data-ten2'), b.getAttribute('data-tt')], true).then(xong, loi); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-them]'), function (s) { s.onchange = function () { if (!s.value) return; khoa(); dk('dkQL', [CN, +s.getAttribute('data-them'), s.value, 'XẾP'], true).then(xong, loi); }; });
  }
  // ---- Ca của tôi: ca + lương ước tính (Apps Script) + xin đổi ca / xoay gấp
  var CT = null, CT_TH = 0, DOI = [], DK_DAU = true;
  var TT_DOI = { cho: ['Chờ quản lý duyệt', 'var(--vang)'], dong: ['Đã duyệt', 'var(--xanh)'], tuchoi: ['Không duyệt', 'var(--cam)'] };
  function veToi() {
    var h = '';
    h += '<div class="the"><div class="hang2"><h2>Đổi ca / xoay gấp</h2><button class="kn2" id="xdMo" type="button">+ Gửi yêu cầu</button></div>' +
      '<form id="xdF" class="an" style="margin-top:8px"></form>' +
      (DOI.length ? DOI.map(function (x) { var t = TT_DOI[x.tt] || [x.tt, 'var(--phu)']; return '<div class="kd"><span class="km">' + e(x.ca) + '</span><div class="kt"><span>' + (x.loai === 'doi' ? 'Đổi ca – làm thay ' + e(x.thay) : 'Xoay gấp') + ' · ' + e(x.cn) + ' ' + thu(x.ngay) + '</span><span class="cai">' + e(x.ly_do || '') + (x.ql_gc ? ' · QL: ' + e(x.ql_gc) : '') + '</span></div><span class="cai" style="color:' + t[1] + '">' + t[0] + '</span></div>'; }).join('')
        : '<p class="cai" style="margin:6px 0 0">Muốn làm ca không có tên (xoay gấp) hoặc làm thay người khác (đổi ca): gửi yêu cầu <b>trước giờ ca</b>. Quản lý duyệt xong mới chốt ca được. Ca đã bắt đầu thì quản lý phải ghi chú cho phép.</p>') + '</div>';
    if (!CT) h += '<p class="cai">Đang tải ca + lương…</p>';
    else if (CT.loi) h += '<div class="the"><p class="bao">' + e(CT.loi) + '</p></div>';
    else {
      var th = CT.thang[CT_TH] || CT.thang[0];
      h += '<div class="bang-ca">' + CT.thang.map(function (t, i) { return '<button class="chip' + (i === CT_TH ? ' on' : '') + '" data-th="' + i + '">' + e(t.nhan) + '</button>'; }).join('') + '</div>';
      h += '<div class="kpi" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">' + [['Số ca', th.tong.ca], ['Số giờ', th.tong.gio], ['Tổng lương', tien(th.tong.luong + th.tong.thuong)]].map(function (k) { return '<div class="the" style="margin:0;padding:10px 12px"><div class="cai" style="font-size:12px">' + k[0] + '</div><div style="font-size:18px;font-weight:600">' + k[1] + '</div></div>'; }).join('') + '</div>';
      h += '<div class="the">' + (th.ca.length ? th.ca.map(function (c) { return '<div class="kd"><span class="km">' + thu(c.d) + '</span><div class="kt"><span>' + e(c.cn) + ' · ' + e(c.ca) + ' · ' + c.gio + ' giờ</span><span class="cai">' + e(c.loai) + (c.thuong ? ' · thưởng ' + tien(c.thuong) : '') + '</span></div><span>' + tien(c.luong) + '</span></div>'; }).join('') : '<p class="cai">Chưa có ca nào trong tháng.</p>') + '</div>';
      h += '<p class="cai">Ước tính theo Chốt ca (người giữ két), chưa gồm điều chỉnh/phụ cấp. Cập nhật lúc ' + e(CT.luc || '') + '.</p>';
    }
    khung(h);
    $('xdMo').onclick = xinDoiForm;
    [].forEach.call(document.querySelectorAll('#dkNoi [data-th]'), function (b) { b.onclick = function () { CT_TH = +b.getAttribute('data-th'); veToi(); }; });
  }
  function xinDoiForm() {
    var f = $('xdF'); f.classList.remove('an');
    var hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ngay = [];
    for (var i = 0; i < 7; i++) ngay.push(new Date(Date.parse(hom) + i * 864e5).toISOString().slice(0, 10));
    f.innerHTML = '<label>Chi nhánh</label><select id="xdCN">' + cnCua().map(function (c) { return '<option value="' + c + '">' + e(INFO.ten[c] || c) + '</option>'; }).join('') + '</select>' +
      '<label>Ngày</label><select id="xdNgay">' + ngay.map(function (d, i) { return '<option value="' + d + '">' + (i ? thu(d) : 'Hôm nay ' + thu(d)) + '</option>'; }).join('') + '</select>' +
      '<label>Ca</label><select id="xdCa"><option>Ca 1</option><option>Ca 2</option><option>Ca 3</option></select>' +
      '<div class="seg" id="xdLoai" style="margin-top:12px"><button type="button" data-l="xoay" class="on">Xoay gấp (thêm mình)</button><button type="button" data-l="doi">Đổi ca (làm thay)</button></div>' +
      '<div id="xdThayK" class="an"><label>Làm thay ai</label><select id="xdThay"></select></div>' +
      '<label>Lý do</label><input id="xdLy" maxlength="200" placeholder="VD: chị Thoa bận việc gia đình">' +
      '<p class="cai" id="xdGio" style="margin:8px 0 0"></p><button class="chinh" id="xdGui">Gửi quản lý duyệt</button>';
    var loai = 'xoay', lich = null;
    var napNguoi = function () {
      var cn = $('xdCN').value, ng = $('xdNgay').value, ca = $('xdCa').value;
      $('xdGio').textContent = 'Đang xem lịch…';
      dk('dkTuan3', [ng], false).then(function (d) {
        lich = d; var n = ((d.cns[cn] || {}).ngay || []).filter(function (x) { return x.d === ng; })[0], c = n && n.ca.filter(function (x) { return x.ca === ca; })[0];
        var ds = c ? c.ds.filter(function (x) { return x.ten !== A.NV.ten && x.tt !== 'ĐỔI/NGHỈ'; }) : [];
        $('xdThay').innerHTML = ds.length ? ds.map(function (x) { return '<option>' + e(x.ten) + '</option>'; }).join('') : '<option value="">(ca này chưa có ai)</option>';
        $('xdGio').textContent = c ? c.ca + ' ' + c.gio + ' · đang có: ' + (c.ds.map(function (x) { return x.ten + (x.tt === 'ĐK' ? ' (ĐK)' : ''); }).join(', ') || 'chưa ai') : '';
      }, function (er) { $('xdGio').textContent = er.message; });
    };
    ['xdCN', 'xdNgay', 'xdCa'].forEach(function (id) { $(id).onchange = napNguoi; }); napNguoi();
    [].forEach.call(f.querySelectorAll('#xdLoai button'), function (b) { b.onclick = function () { loai = b.getAttribute('data-l'); [].forEach.call(f.querySelectorAll('#xdLoai button'), function (x) { x.classList.toggle('on', x === b); }); $('xdThayK').classList.toggle('an', loai !== 'doi'); }; });
    f.onsubmit = function (ev) {
      ev.preventDefault(); $('xdGui').disabled = true;
      A.nv('xinDoi', { cn: $('xdCN').value, ngay: $('xdNgay').value, ca: $('xdCa').value, loai: loai, thay: $('xdThay').value, lyDo: $('xdLy').value })
        .then(function (r) { bao(r.sauBD ? 'Đã gửi – ca đã bắt đầu nên quản lý cần ghi chú cho phép khi duyệt.' : 'Đã gửi quản lý duyệt.', true); taiToi(); }, function (er) { bao(er.message); $('xdGui').disabled = false; });
    };
  }
  function taiToi() {
    A.nho('dsDoi', {}, function (d) { DOI = d; if (CHE === 'toi') veToi(); }).catch(function () { });
    var coCT = false;
    A.nho('caToi', {}, function (d) { coCT = true; CT = d; if (CHE === 'toi') veToi(); }).catch(function (er) { if (coCT) return; CT = { loi: er.message }; if (CHE === 'toi') veToi(); });
  }
  function ve() { if (CHE === 'toi') veToi(); else if (CHE === 'chung') veChung(); else veDK(); }
  function tai() {
    if (!A || !A.NV) return; clearTimeout(T);
    if (!D && CHE !== 'toi') $('dkNoi').innerHTML = '<p class="cai">Đang tải lịch…</p>';
    var coD = false, tuCu = '';
    var tiep = function (i) {
      INFO = i; if (!TUAN) TUAN = (i.tuan[0] || {}).d;
      if (CHE === 'toi' && A.NV.ql && !coTen()) CHE = 'chung';   // tài khoản admin / quản lý không có tên trong file Đăng ký ca → mở thẳng Bảng chung
      if (CHE === 'toi') { veToi(); taiToi(); return Promise.resolve(); }
      if (CHE === 'dk' && DK_DAU && i.tuan[1]) { DK_DAU = false; TUAN = i.tuan[1].d; }   // lần đầu mở Đăng ký: mặc định tuần sau
      return dkNho('dkTuan3', [TUAN], CHE === 'ql' || (CHE === 'chung' && !!A.NV.ql), function (d) { coD = true; D = d; ve(); });   // quản lý / admin xem Bảng chung bằng quyền quản lý
    };
    var loi = function (er) { if (coD) return; $('dkNoi').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; };
    if (INFO) { tiep(INFO).catch(loi); return; }
    // 05/12: có thông tin tuần lưu lần trước → tải lịch luôn, không chờ; thông tin mới khác tuần (sang tuần mới) → tải lại theo tuần mới
    dkNho('dkThongTin3', [], false, function (i, cu) {
      if (cu) { tuCu = !TUAN ? (i.tuan[0] || {}).d : ''; tiep(i).catch(loi); return; }
      var dauMoi = (i.tuan[0] || {}).d;
      if (tuCu && dauMoi !== tuCu) { TUAN = ''; DK_DAU = true; }
      tiep(i).catch(loi);
    }).catch(loi);
  }
  window.MoXinDoi = function () { CHE = 'toi'; if (window.chonTabNV) window.chonTabNV('tabLich'); setTimeout(function () { if ($('xdMo')) xinDoiForm(); }, 600); };
  window.DangKy = { gan: function (ctx) { A = ctx; }, mo: tai };
})();
