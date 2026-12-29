// Thêm › Tìm phiên chụp (30/12, Hào: quản lý làm việc trong app NV, không qua /booth). Chỉ quản lý, chỉ chi nhánh mình quản, không cộng tổng tiền.
// Máy chủ: btNV 'qlPhien' {ngay} hoặc {tim: mã | link album} → {ngay, ds:[{id, luc, cn, phong, loai, khung, kieu, kho, sl, tt, tien, ghi, nv, khach, al, anh, het}]}
(function () {
  var A = null, NGAY = '', TIM = '', CN = '', PH = '', DS = null, CHON = '', LUOT = 0, HIEN = 30, LOI = '', $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hom() { return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); }
  function cong(n, d) { return new Date(Date.parse(n) + d * 864e5).toISOString().slice(0, 10); }
  function thu(n) { return ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][new Date(n).getUTCDay()] + ' ' + n.slice(8, 10) + '/' + n.slice(5, 7); }
  function phong(x) { return String(x || '').replace(/^The /, ''); }
  function mauTT(x) { return /⚠/.test(x.ghi) ? 'cam' : /^Test/.test(x.tt) ? '' : /^(Mã 100%|Thử|Chưa in|Chụp bù|Hoàn tiền)/.test(x.tt) ? 'vang' : 'xanh'; }
  function moTa(x) { return x.loai === 'sb' ? ['Self-booth', x.khung, x.khach] : [x.khung, x.kieu, x.kho ? 'ảnh ' + (x.kho === 'nho' ? 'nhỏ' : x.kho === 'lon' ? 'lớn' : x.kho) + (x.sl > 1 ? ' × ' + x.sl : '') : '']; }
  function gop(a) { return a.filter(Boolean).map(e).join(' | '); }
  function anh(x, to) { return A.API + '/f/' + x.al + '/' + (to ? '' : 'n-') + x.anh; }
  function loc() { return (DS || []).filter(function (x) { return (!CN || x.cn === CN) && (!PH || x.phong === PH); }); }

  function chiTiet(x) {
    var d = [['Khung', gop(moTa(x))], ['Thanh toán', gop([x.tt, x.tien ? x.tien.toLocaleString('vi-VN') + 'đ' : ''])], ['Nhân viên', e(x.nv)], ['Ghi chú', e(x.ghi)], ['Album', x.al ? e(x.al) : x.het ? 'đã hết hạn, ảnh đã xoá' : 'phiên này không có album']];
    return '<div class="tp-ct">' + (x.anh ? '<a href="https://mirafilm.vn/a/#' + e(x.al) + '" target="_blank" rel="noopener"><img src="' + e(anh(x, 1)) + '" alt="Ảnh của phiên"></a>' : '') +
      '<dl>' + d.filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' +
      (x.al ? '<div class="tp-nut"><a class="kn" href="https://mirafilm.vn/a/#' + e(x.al) + '" target="_blank" rel="noopener">Mở album</a><button type="button" class="kn2" data-chep="' + e(x.al) + '">Chép link</button><button type="button" class="kn2" data-qr="' + e(x.al) + '">QR album</button></div>' : '') + '</div>';
  }
  function dsHtml() {
    if (LOI) return '<div class="the"><p class="bao" style="margin:0">' + e(LOI) + '</p></div>';
    if (!DS) return '<p class="cai">Đang tải…</p>';
    var ds = loc(), h = '';
    if (!ds.length) return '<div class="the"><p class="cai" style="margin:0">' + (TIM ? 'Không thấy album này ở chi nhánh bạn quản lý. Kiểm lại mã, hoặc album thuộc chi nhánh khác.' : 'Chưa có phiên nào trong ngày này.') + '</p></div>';
    h = '<div class="the tp-ds"><div class="hang2"><h2>' + (TIM ? 'Kết quả' : thu(NGAY)) + '</h2><span class="cai">' + ds.length + ' phiên</span></div>';
    h += ds.slice(0, HIEN).map(function (x) {
      var mo = x.id === CHON;
      return '<div class="tp-o"><button type="button" class="tp-d" data-ph="' + e(x.id) + '" aria-expanded="' + mo + '">' + (x.anh ? '<img loading="lazy" src="' + e(anh(x)) + '" data-goc="' + e(anh(x, 1)) + '" alt="">' : '<span class="tp-k"></span>') +
        '<span class="tp-g"><b>' + (TIM ? e(String(x.luc).slice(8, 10) + '/' + String(x.luc).slice(5, 7)) + ' ' : '') + e(String(x.luc).slice(11, 16)) + ' | ' + e(phong(x.phong)) + '</b><small>' + (gop(moTa(x)) || '&nbsp;') + '</small></span>' +
        '<span class="sc ' + mauTT(x) + '">' + e(x.tt || 'chưa rõ') + '</span></button>' + (mo ? chiTiet(x) : '') + '</div>';
    }).join('');
    if (ds.length > HIEN) h += '<button type="button" class="st-them" id="tpThem">Xem thêm ' + Math.min(30, ds.length - HIEN) + ' phiên</button>';
    return h + '</div>';
  }
  function veDs() {
    var k = $('tpDs'); if (!k) return; k.innerHTML = dsHtml(); veLoc();
    [].forEach.call(k.querySelectorAll('.tp-d'), function (b) { b.onclick = function () { var i = b.getAttribute('data-ph'); CHON = CHON === i ? '' : i; veDs(); }; });
    [].forEach.call(k.querySelectorAll('.tp-d img'), function (m) { m.onerror = function () { m.onerror = null; m.src = m.getAttribute('data-goc'); }; });
    [].forEach.call(k.querySelectorAll('[data-chep]'), function (b) { b.onclick = function () { navigator.clipboard.writeText('https://mirafilm.vn/a/#' + b.getAttribute('data-chep')).then(function () { b.textContent = 'Đã chép'; }, function () { b.textContent = 'Không chép được'; }); }; });
    [].forEach.call(k.querySelectorAll('[data-qr]'), function (b) { b.onclick = function () { window.StoryCa.qr(b.getAttribute('data-qr')); }; });
    if ($('tpThem')) $('tpThem').onclick = function () { HIEN += 30; veDs(); };
  }
  function veLoc() {   // ô lọc chỉ hiện khi có từ 2 lựa chọn
    var k = $('tpLoc'), cn = {}, ph = {}; if (!k) return;
    if (!TIM) (DS || []).forEach(function (x) { cn[x.cn] = 1; if (!CN || x.cn === CN) ph[x.phong] = 1; });
    var o = function (id, nhan, ds, chon) { return ds.length < 2 && !chon ? '' : '<select id="' + id + '" aria-label="' + nhan + '"><option value="">' + nhan + '</option>' + ds.sort().map(function (v) { return '<option' + (v === chon ? ' selected' : '') + ' value="' + e(v) + '">' + e(phong(v)) + '</option>'; }).join('') + '</select>'; };
    k.innerHTML = o('tpCn', 'Mọi chi nhánh', Object.keys(cn), CN) + o('tpPh', 'Mọi phòng', Object.keys(ph), PH);
    if ($('tpCn')) $('tpCn').onchange = function () { CN = this.value; PH = ''; HIEN = 30; veDs(); };
    if ($('tpPh')) $('tpPh').onchange = function () { PH = this.value; HIEN = 30; veDs(); };
  }
  function tai() {
    var l = ++LUOT; DS = null; LOI = ''; CHON = ''; HIEN = 30; CN = PH = ''; veDs();
    A.nv('qlPhien', TIM ? { tim: TIM } : { ngay: NGAY }).then(function (d) { if (l !== LUOT) return; DS = d.ds || []; if (TIM && DS.length === 1) CHON = DS[0].id; veDs(); }, function (er) { if (l !== LUOT) return; LOI = er.message; veDs(); });
  }
  function doiNgay(n) { NGAY = n > hom() ? hom() : n; TIM = ''; ve(); tai(); }
  function ve() {
    $('tabPhien').innerHTML = '<h1 style="margin:4px 0 10px">Tìm phiên chụp</h1><form class="the" id="tpF"><div class="tp-tim"><input id="tpTim" type="search" placeholder="Mã album hoặc link album" autocapitalize="none" autocomplete="off" value="' + e(TIM) + '"><button class="kn" type="submit">Tìm</button></div>' +
      '<div class="tp-ngay"><button type="button" class="kn2" id="tpTr" aria-label="Ngày trước">‹</button><input id="tpNgay" type="date" aria-label="Ngày chụp" max="' + hom() + '" min="' + cong(hom(), -60) + '" value="' + e(NGAY) + '"><button type="button" class="kn2" id="tpSa" aria-label="Ngày sau"' + (NGAY >= hom() ? ' disabled' : '') + '>›</button></div>' +
      '<div class="tp-loc" id="tpLoc"></div></form><div id="tpDs"></div>';
    $('tpF').onsubmit = function (v) { v.preventDefault(); TIM = $('tpTim').value.trim(); if (!TIM) return doiNgay(NGAY); $('tpTim').blur(); tai(); };
    $('tpTr').onclick = function () { doiNgay(cong(NGAY, -1)); }; $('tpSa').onclick = function () { doiNgay(cong(NGAY, 1)); };
    $('tpNgay').onchange = function () { if (this.value) doiNgay(this.value); };
  }
  window.TimPhien = {
    gan: function (a) { if (A && A.NV && a.NV && A.NV.email !== a.NV.email) window.TimPhien.dong(); A = a; },
    mo: function () { if (!A || !A.NV || !A.NV.ql) return; if (!NGAY) NGAY = hom(); ve(); tai(); },
    dong: function () { LUOT++; DS = null; TIM = CN = PH = CHON = NGAY = ''; $('tabPhien').innerHTML = ''; }   // đăng xuất: người sau không thấy danh sách của người trước
  };
})();
