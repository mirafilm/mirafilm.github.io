// Tab Ca › Lượt khách (gom màn nhân viên nv.html vào app, Hào duyệt bố cục 04/12 12h25).
// Máy chủ: btNV 'khach' {cn, fn: bsNhanVien|bsLenh|bsDoiInfo|bsDoiSlots|bsDoiDL, args} → Durable Object, PIN do máy chủ điền.
// Nhân viên KHÔNG xác nhận cọc (Lark tự xác nhận); quản lý mới thấy Xác nhận / Bỏ xác nhận / Dời giờ.
(function () {
  var A = null, D = null, CN = '', T = null, MO = {}, NGAY_MO = {}, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function goi(fn, args) { return A.nv('khach', { cn: CN, fn: fn, args: args || [] }); }
  function bao(t, ok) { var b = $('khBao'); if (b) { b.textContent = t || ''; b.classList.toggle('ok', !!ok); } }
  function nut(txt, lenh, p, ma, x, chinh) { return '<button class="' + (chinh ? 'kn' : 'kn2') + '" data-l="' + lenh + '" data-p="' + (p || 0) + '" data-ma="' + e(ma || '') + '" data-x="' + e(x || '') + '">' + txt + '</button>'; }
  var TT = { cho_ck: 'Chờ tiền', het_han: 'Hết giữ chỗ', da_xn: 'Đã cọc', checkin: 'Đã đến', goi: 'Đang chụp', xong: 'Xong', khong_den: 'Không đến', huy: 'Đã huỷ' };

  function dongLich(x, p, ql) {
    var chinh = '', phu = '';
    // khách đặt lịch tới: 1 nút "Mời vào" (= khách đến + mời vào phòng). Quá giờ hẹn 30′ chưa mời → máy chủ tự chuyển Vắng.
    if (x.tt === 'da_xn' || x.tt === 'checkin') chinh = x.xh ? '<span class="cai" style="color:var(--cam)">trễ &gt;15′ – đã xếp số cuối</span>' : '<button class="kn" data-moi="' + e(x.ma) + '" data-p="' + p + '">Mời vào</button>';
    if (ql && (x.tt === 'da_xn' || x.tt === 'khong_den')) phu += '<button class="kn2" data-doi="' + e(x.ma) + '">Dời giờ</button>';
    if (ql && (x.tt === 'da_xn' || x.tt === 'checkin' || x.tt === 'khong_den')) phu += nut(x.tt === 'da_xn' ? 'Bỏ xác nhận' : 'Hoàn tác', 'boxn', p, x.ma);
    var id = 'l' + x.ma;
    return '<div class="kd"><span class="km vang">' + e(x.gio) + '</span><div class="kt" data-mo="' + id + '"><span>' + e(x.ten) + ' – đặt lịch ' + x.phut + '′</span><span class="cai">' + e(TT[x.tt] || x.tt) + ' · cọc ' + tien(x.tien) + (x.tq ? ' · đã thu thêm ' + tien(x.tq) : '') + (x.ra && x.tt !== 'xong' ? ' · xong ~' + e(x.ra) : '') + (phu ? ' · ⋯' : '') + '</span></div><span>' + chinh + '</span></div>' +
      (phu ? '<div class="kphu' + (MO[id] ? '' : ' an') + '" id="' + id + '">' + phu + '</div>' : '');
  }
  function ve() {
    var d = D, ql = !!A.NV.ql, h = '';
    h += '<div class="hang2" style="margin:2px 0 10px"><span class="cai">' + e(d.ten) + ' · cập nhật ' + String(d.gio).slice(0, 5) + '</span>' +
      ((ql || A.NV.cn.length > 1) ? '<select id="khCN" style="width:auto;padding:6px 10px">' + (ql ? ['CN1', 'CN2', 'CN3'] : A.NV.cn).map(function (c) { return '<option' + (c === CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>';
    h += '<div class="bao" id="khBao"></div>';
    // 1. cọc
    h += '<div class="hang2"><h2>1. Cọc đặt lịch hôm nay</h2><span class="cai">Lark tự xác nhận</span></div><div class="the" style="padding:4px 16px">';
    h += d.choCK.length ? d.choCK.map(function (x) {
      var tt = x.gy ? '<span style="color:var(--cam)">Có CK lúc ' + e(x.gy) + ' – chờ quản lý</span>' : x.tt === 'het_han' ? '<span style="color:var(--cam)">Hết giữ chỗ</span>' : 'đang chờ tiền về';
      var b = ql ? (x.gy ? nut('Xác nhận', 'xn', 0, x.ma, '', 1) : nut('QL xác nhận', 'xnql', 0, x.ma, '', 0)) : '<span class="cai">' + (x.gy ? 'Đã báo QL' : 'Chờ tiền') + '</span>';
      return '<div class="kd"><span class="km vang">' + e(x.gio) + '</span><div class="kt"><span>' + e(x.phong.replace(/ \(.*\)/, '')) + ' · ' + e(x.ten) + '</span><span class="cai">' + e(x.ma) + ' · cọc ' + tien(x.tien) + ' · ' + tt + '</span></div><span>' + b + '</span></div>';
    }).join('') : '<p class="cai">Không có lịch nào đang chờ tiền.</p>';
    h += '</div>';
    // 2. từng phòng
    h += '<h2 style="margin-top:16px">2. Từng phòng – đang chụp và tiếp theo</h2>';
    d.phong.forEach(function (p) {
      var dg = p.dangGoi[0], lich = p.lich.filter(function (x) { return x.tt !== 'xong' && x.tt !== 'goi'; });
      h += '<div class="the"><div class="hang2"><span style="font-weight:500">' + e(p.ten) + '</span><span class="cai" style="color:' + (dg ? 'var(--phu)' : 'var(--xanh)') + '">' + (dg ? 'Đang chụp' + (dg.ra ? ' · xong ~' + e(dg.ra) : '') : 'Trống') + '</span></div>';
      if (dg) {
        var dl = /^Đặt /.test(dg.nhan);
        h += '<div class="kd"><span class="km">' + e(dl ? dg.nhan.slice(5) : 'Số ' + dg.nhan) + '</span><div class="kt"><span>Đang chụp' + (dl ? ' – đặt lịch' : '') + '</span><span class="cai">' + e(dg.ten) + (dg.vao ? ' · vào ' + e(dg.vao) : '') + '</span></div><span></span></div>';
        if (p.sb && p.sb.length) h += '<div class="kphu">' + p.sb.map(function (n) { return nut(n + '′', 'phut', p.p, dg.ma, n, dg.p === n); }).join('') + '</div>';
      }
      lich.forEach(function (x) { h += dongLich(x, p.p, ql); });
      p.cho.forEach(function (x, i) {
        var id = 's' + x.ma;
        h += '<div class="kd"><span class="km">Số ' + e(x.nhan) + '</span><div class="kt" data-mo="' + id + '"><span>Đang chờ' + (x.vao ? ' · vào ~' + e(x.vao) : '') + '</span><span class="cai">' + e(x.ten) + (x.sdt ? ' · ' + e(x.sdt) : '') + ' · bốc ' + e(String(x.bc).slice(0, 5)) + (i ? ' · ⋯' : '') + '</span></div><span>' + (i === 0 ? nut(dg ? 'Xong → gọi' : 'Gọi', 'goi', p.p, '', '', 1) : '') + '</span></div>' +
          (i ? '<div class="kphu' + (MO[id] ? '' : ' an') + '" id="' + id + '">' + nut('Đôn lên đầu', 'don', p.p, x.ma) + '</div>' : '');
      });
      p.boQua.forEach(function (x) { h += '<div class="kd" style="opacity:.7"><span class="km">Số ' + e(x.nhan) + '</span><div class="kt"><span>Đã bỏ qua</span><span class="cai">' + e(x.ten) + '</span></div><span>' + nut('Gọi lại', 'goilai', p.p, x.ma) + '</span></div>'; });
      if (!dg && !lich.length && !p.cho.length && !p.boQua.length) h += '<p class="cai" style="margin:8px 0 0">Chưa có khách chờ.</p>';
      if (dg) h += '<div class="kphu">' + (p.cho.length ? '' : nut('Xong', 'goi', p.p, '', '', 0)) + nut('Bỏ qua (khách không có mặt)', 'boqua', p.p) + '</div>';
      if (p.xong) h += '<p class="cai" style="margin:6px 0 0">Đã chụp xong hôm nay: ' + p.xong + '</p>';
      h += '</div>';
    });
    // 3. ngày tới
    var theoNgay = {}; d.sap.forEach(function (x) { (theoNgay[x.ngayNhan] = theoNgay[x.ngayNhan] || []).push(x); });
    h += '<h2 style="margin-top:16px">3. Đặt lịch các ngày tới</h2><div class="the" style="padding:4px 16px">' + (Object.keys(theoNgay).length ? Object.keys(theoNgay).map(function (n) {
      var ds = theoNgay[n];
      return '<div class="kd" data-ngay="' + e(n) + '" style="cursor:pointer"><span class="km">' + e(n) + '</span><div class="kt"><span>' + ds.length + ' lịch đã cọc</span></div><span class="cai">' + (NGAY_MO[n] ? '▴' : '▾') + '</span></div>' +
        (NGAY_MO[n] ? ds.map(function (x) { return '<div class="kd" style="padding-left:12px"><span class="km vang">' + e(x.gio) + '</span><div class="kt"><span>' + e(x.phong.replace(/ \(.*\)/, '')) + ' · ' + x.phut + '′</span><span class="cai">' + e(x.ten) + '</span></div><span>' + (ql ? '<button class="kn2" data-doi="' + e(x.ma) + '">Dời giờ</button>' : '') + '</span></div>'; }).join('') : '');
    }).join('') : '<p class="cai">Chưa có lịch đã cọc các ngày tới.</p>') + '</div>';
    h += '<div class="kht an" id="khHT"></div><button type="button" class="qr-noi" id="khQRn" aria-label="QR bốc số"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z"/></svg>QR bốc số</button>';
    $('segKhach').innerHTML = h; gan(); veHT(); $('khQRn').onclick = qr;
  }
  var HT = null, HT_T = null;   // hoàn tác thao tác vừa bấm (máy chủ giữ 5 phút)
  function veHT() {
    var b = $('khHT'); if (!b) return;
    if (!HT) { b.classList.add('an'); return; }
    b.classList.remove('an'); b.innerHTML = '<span>' + e(HT.ten) + '</span><button type="button" id="khHTn">Hoàn tác</button>';
    $('khHTn').onclick = function () { var id = HT.id; HT = null; veHT(); A.nv('khach', { cn: CN, fn: 'hoanTac', id: id }).then(function (d) { D = d; ve(); bao('Đã hoàn tác.', true); }, function (er) { bao(er.message); }); };
  }
  function sauLenh(d, ten) { D = d; bao(''); HT = d.hoanTac ? { id: d.hoanTac, ten: ten } : null; clearTimeout(HT_T); if (HT) HT_T = setTimeout(function () { HT = null; veHT(); }, 5 * 60e3); ve(); veHT(); }
  var TEN_L = { goi: 'Đã gọi lượt tiếp', boqua: 'Đã bỏ qua', goilai: 'Đã gọi lại', don: 'Đã đôn lên', phut: 'Đã chọn gói', xnql: 'Đã xác nhận cọc', xn: 'Đã xác nhận cọc', boxn: 'Đã hoàn tác đơn' };
  function gan() {
    [].forEach.call(document.querySelectorAll('#segKhach [data-moi]'), function (b) {
      b.onclick = function () {
        [].forEach.call(document.querySelectorAll('#segKhach button'), function (x) { x.disabled = true; });
        goi('moiVao', [+b.getAttribute('data-p'), b.getAttribute('data-moi')]).then(function (d) { sauLenh(d, 'Đã mời ' + b.getAttribute('data-moi') + ' vào'); }, function (er) { bao(er.message); tai(); });
      };
    });
    [].forEach.call(document.querySelectorAll('#segKhach [data-l]'), function (b) {
      b.onclick = function () {
        var l = b.getAttribute('data-l');
        if ((l === 'boqua' || l === 'boxn') && !confirm(l === 'boqua' ? 'Bỏ qua khách đang gọi?' : 'Đưa đơn về bước trước?')) return;
        [].forEach.call(document.querySelectorAll('#segKhach button'), function (x) { x.disabled = true; });
        goi('bsLenh', [l, +b.getAttribute('data-p'), b.getAttribute('data-ma'), b.getAttribute('data-x')]).then(function (d) { sauLenh(d, TEN_L[l] || 'Đã cập nhật'); }, function (er) { bao(er.message); tai(); });
      };
    });
    [].forEach.call(document.querySelectorAll('#segKhach [data-mo]'), function (el) { el.onclick = function () { var id = el.getAttribute('data-mo'), x = $(id); if (!x) return; MO[id] = !MO[id]; x.classList.toggle('an', !MO[id]); }; });
    [].forEach.call(document.querySelectorAll('#segKhach [data-ngay]'), function (el) { el.onclick = function () { var n = el.getAttribute('data-ngay'); NGAY_MO[n] = !NGAY_MO[n]; ve(); }; });
    [].forEach.call(document.querySelectorAll('#segKhach [data-doi]'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); doiGio(b.getAttribute('data-doi')); }; });
    if ($('khCN')) $('khCN').onchange = function () { CN = this.value; D = null; tai(); };
  }
  function doiGio(ma) {
    clearTimeout(T);
    var m = $('khModal'); m.classList.remove('an'); m.innerHTML = '<div class="the"><p class="cai">Đang tải…</p></div>';
    var DN = { ngay: '', gio: '' }, dong = function () { m.classList.add('an'); m.innerHTML = ''; tai(); };
    goi('bsDoiInfo', [ma]).then(function (d) {
      m.innerHTML = '<div class="the"><h2>Dời giờ ' + e(d.ma) + '</h2><p class="cai">' + e(d.ten) + ' · ' + e(d.phong) + ' · đang đặt ' + e(d.gio + ' ' + d.ngayNhan) + '</p><div class="bang-ca" id="dgN">' +
        d.ngay.map(function (n) { return '<button class="chip" data-n="' + n.d + '">' + e(n.nhan) + '</button>'; }).join('') + '</div><div id="dgG"></div><div class="bao" id="dgB"></div>' +
        '<div style="display:flex;gap:8px"><button class="kn2" id="dgDong">Đóng</button><button class="kn" id="dgOk" disabled>Dời</button></div></div>';
      $('dgDong').onclick = dong;
      [].forEach.call(m.querySelectorAll('[data-n]'), function (b) {
        b.onclick = function () {
          DN.ngay = b.getAttribute('data-n'); DN.gio = ''; $('dgOk').disabled = true;
          [].forEach.call(m.querySelectorAll('[data-n]'), function (x) { x.classList.toggle('on', x === b); });
          $('dgG').innerHTML = '<p class="cai">Đang tìm giờ trống…</p>';
          goi('bsDoiSlots', [ma, DN.ngay]).then(function (a) {
            $('dgG').innerHTML = a.length ? '<div class="bang-ca">' + a.map(function (g) { return '<button class="chip" data-g="' + g + '">' + g + '</button>'; }).join('') + '</div>' : '<p class="cai">Ngày này hết giờ trống</p>';
            [].forEach.call(m.querySelectorAll('[data-g]'), function (c) { c.onclick = function () { DN.gio = c.getAttribute('data-g'); [].forEach.call(m.querySelectorAll('[data-g]'), function (x) { x.classList.toggle('on', x === c); }); $('dgOk').disabled = false; }; });
          }, function (er) { $('dgG').innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
        };
      });
      $('dgOk').onclick = function () { this.disabled = true; goi('bsDoiDL', [ma, DN.ngay, DN.gio]).then(function (d) { D = d; m.classList.add('an'); m.innerHTML = ''; bao('Đã dời ' + ma + ' sang ' + DN.gio + '.', true); ve(); tai(); }, function (er) { $('dgB').textContent = er.message; $('dgOk').disabled = false; }); };
    }, function (er) { m.innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p><button class="kn2" id="dgDong">Đóng</button></div>'; $('dgDong').onclick = dong; });
  }
  function tai() {
    clearTimeout(T); if (!A || !A.NV) return;
    if (!CN) CN = (A.NV.dangCa && A.NV.dangCa.cn) || A.NV.cn[0] || (A.NV.ql ? 'CN1' : '');
    if (!CN) { $('segKhach').innerHTML = '<p class="cai">Tài khoản chưa được xếp chi nhánh.</p>'; return; }
    if (!D) $('segKhach').innerHTML = '<p class="cai">Đang tải lượt khách…</p>';
    goi('bsNhanVien').then(function (d) { D = d; if (!$('khModal').classList.contains('an')) return; ve(); }, function (er) { if (!D) $('segKhach').innerHTML = '<p class="bao">' + e(er.message) + '</p>'; else bao(er.message); })
      .then(function () { if (dangXem()) T = setTimeout(tai, 8000); });
  }
  function dangXem() { return !document.hidden && $('segKhach') && !$('segKhach').classList.contains('an') && !$('tabCa').classList.contains('an'); }
  document.addEventListener('visibilitychange', function () { if (dangXem()) tai(); });
  function qr() {
    if (!D) return;
    var url = D.site || (D.url + 'lay-so/?cn=' + encodeURIComponent(CN)), m = $('khModal');
    m.classList.remove('an');
    m.innerHTML = '<div class="the" style="text-align:center;background:#F1EDE2;color:#141110"><b style="font-size:18px">Quét mã để lấy số thứ tự</b><div id="khQR" style="display:flex;justify-content:center;margin:16px 0"></div><div style="font-size:13px">Mã quầy hôm nay</div><div style="font-size:48px;letter-spacing:.2em;font-variant-numeric:tabular-nums">' + e(D.maQuay) + '</div><div style="font-size:13px;margin-top:8px">Chạm để đóng</div></div>';
    m.onclick = function () { m.classList.add('an'); m.innerHTML = ''; m.onclick = null; };
    var ve2 = function () { try { new window.QRCode($('khQR'), { text: url, width: 240, height: 240, colorDark: '#141110', colorLight: '#F1EDE2' }); } catch (er) { $('khQR').textContent = url; } };
    if (window.QRCode) ve2(); else { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = ve2; s.onerror = function () { $('khQR').textContent = url; }; document.head.appendChild(s); }
  }
  window.Khach = { gan: function (ctx) { A = ctx; }, mo: tai, dung: function () { clearTimeout(T); }, qr: qr };
})();
