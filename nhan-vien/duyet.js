// Tab Duyệt (chỉ tài khoản quản lý – DS nhân viên cột M): chốt ca hôm nay 3 chi nhánh, ca lệch, ai đang trong ca,
// ghi chú gửi quản lý (đặt hàng), cảnh báo máy, sự cố 48 giờ. Máy chủ: btNV 'duyet' (+ xongGhiChu / xongTB).
(function () {
  var A = null, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function ve(d) {
    var h = '<div class="bao" id="dyBao"></div>';
    // 1. chốt ca hôm nay
    h += '<h2>1. Chốt ca hôm nay</h2><div class="the">';
    ['CN1', 'CN2', 'CN3'].forEach(function (cn) {
      h += '<div class="kd" style="grid-template-columns:44px repeat(3,minmax(0,1fr))"><span class="km">' + cn + '</span>' + ['Ca 1', 'Ca 2', 'Ca 3'].map(function (ca) {
        var a = d.cc.filter(function (r) { return r.cn === cn && r.ngay === d.hom && r.ca === ca; })[0], s = ((d.sheets[cn] || []).filter(function (r) { return r.ca === ca; })[0]) || {};
        var t = a ? (a.lech || a.lechNhan ? '<span style="color:var(--cam)">Lệch ' + tien(a.lech || a.lechNhan) + '</span>' : '<span style="color:var(--xanh)">Khớp</span>') + '<br><span class="cai">app · ' + e(a.ten) + '</span>'
          : s.daGui ? '<span style="color:var(--xanh)">Đã gửi</span><br><span class="cai">Sheets</span>' : '<span class="cai">chưa</span>';
        return '<span style="font-size:13px">' + e(ca) + '<br>' + t + '</span>';
      }).join('') + '</div>';
    });
    h += '</div>';
    // 2. lệch 3 ngày
    var lech = d.cc.filter(function (r) { return r.lech || r.lechNhan; });
    if (lech.length) h += '<h2>2. Ca lệch 3 ngày gần đây</h2><div class="the">' + lech.map(function (r) {
      return '<div class="kd"><span class="km" style="color:var(--cam)">' + tien(r.lech || r.lechNhan) + '</span><div class="kt"><span>' + e(r.cn) + ' · ' + thu(r.ngay) + ' · ' + e(r.ca) + ' · ' + e(r.ten) + '</span><span class="cai">' + (r.lechNhan ? 'Nhận két lệch ' + tien(r.lechNhan) + '. ' : '') + e(r.giaiTrinh || 'chưa giải trình') + '</span></div><span></span></div>';
    }).join('') + '</div>';
    // 3. đang trong ca
    h += '<h2>' + (lech.length ? '3' : '2') + '. Đang trong ca</h2><div class="the">' + (d.dangCa.length ? d.dangCa.map(function (r) { return '<div class="kd"><span class="km">' + e(r.cn) + '</span><div class="kt"><span>' + e(r.ten) + '</span><span class="cai">vào ' + e(String(r.vao).slice(11, 16)) + '</span></div><span></span></div>'; }).join('') : '<p class="cai">Chưa ai bấm Vào ca.</p>') + '</div>';
    var so = lech.length ? 4 : 3;
    // ghi chú đặt hàng
    h += '<h2>' + (so++) + '. Gửi quản lý (đặt hàng, sửa chữa)</h2><div class="the">' + (d.ghiQL.length ? d.ghiQL.map(function (g) {
      return '<div class="kd"><span class="km">' + e(g.cn) + '</span><div class="kt"><span style="white-space:pre-wrap">' + e(g.nd) + '</span><span class="cai">' + e(g.ten) + ' · ' + thu(g.luc.slice(0, 10)) + ' ' + e(g.luc.slice(11, 16)) + '</span></div><span><button class="kn2" data-g="' + g.id + '">Đã xử lý</button></span></div>';
    }).join('') : '<p class="cai">Không có việc chờ.</p>') + '</div>';
    // máy + sự cố
    h += '<h2>' + (so++) + '. Máy booth & sự cố</h2><div class="the">' + (d.tb.length || d.suCo.length ? d.tb.map(function (t) {
      return '<div class="kd"><span class="km">' + e(t.cn) + '</span><div class="kt"><span>' + e(t.nd) + '</span><span class="cai">' + e(t.luc.slice(11, 16)) + '</span></div><span><button class="kn2" data-tb="' + t.id + '">Đã xem</button></span></div>';
    }).join('') + d.suCo.map(function (s) {
      return '<div class="kd"><span class="km" style="color:var(--cam)">' + e(s.cn) + '</span><div class="kt"><span>🚨 ' + e(s.phong) + ' – ' + e(s.mo) + '</span><span class="cai">' + e(s.ten) + ' · ' + e(s.luc.slice(11, 16)) + (s.anh ? ' · <a href="https://api.mirafilm.vn/su-co/' + e(s.anh) + '.jpg" target="_blank" style="color:var(--vang)">ảnh</a>' : '') + '</span></div><span></span></div>';
    }).join('') : '<p class="cai">Không có cảnh báo.</p>') + '</div>';
    $('tabDuyet').innerHTML = h;
    [].forEach.call(document.querySelectorAll('#tabDuyet [data-g]'), function (b) { b.onclick = function () { b.disabled = true; A.nv('xongGhiChu', { id: +b.getAttribute('data-g') }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#tabDuyet [data-tb]'), function (b) { b.onclick = function () { b.disabled = true; A.nv('xongTB', { id: +b.getAttribute('data-tb') }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); }; });
  }
  function mo() {
    if (!A || !A.NV || !A.NV.ql) return;
    if (!$('tabDuyet').innerHTML) $('tabDuyet').innerHTML = '<p class="cai">Đang tải…</p>';
    A.nv('duyet').then(ve, function (er) { $('tabDuyet').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.Duyet = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
