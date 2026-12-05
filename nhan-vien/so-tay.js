// Tab Sổ tay: nội dung tab 📖 Sổ tay của chi nhánh (3 file Quản lý ca) – Apps Script đẩy lên (sửa bằng soTayMoi như cũ). Máy chủ: btNV 'soTay' {cn}.
(function () {
  var A = null, CN = '', $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function o(x) {
    var t = e(x.t).replace(/\n/g, '<br>');
    if (x.l && /^https?:\/\//.test(x.l)) t = '<a href="' + e(x.l) + '" target="_blank" rel="noopener" style="color:var(--vang)">' + t + '</a>';
    return x.b ? '<b style="font-weight:600">' + t + '</b>' : t;
  }
  function ve(d) {
    var ds = A.NV.ql ? ['CN1', 'CN2', 'CN3'] : A.NV.cn, h = '<h1 style="margin:4px 0 10px">Sổ tay</h1>';
    if (ds.length > 1) h += '<div class="seg" style="grid-template-columns:repeat(' + ds.length + ',1fr);margin-bottom:12px">' + ds.map(function (c) { return '<button type="button" data-st="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + c + '</button>'; }).join('') + '</div>';
    if (!d.dong.length) h += '<div class="the"><p class="cai">Sổ tay chi nhánh này chưa được đẩy lên app (Apps Script làm tự động trong vài giờ, hoặc chạy soTayDayApp).</p></div>';
    else {
      var the = '';
      d.dong.forEach(function (r) {
        var dau = r.length === 1 && r[0].b && r[0].n && r[0].t.length < 80;   // dòng tiêu đề mục (chữ đậm trên nền màu)
        if (dau) { if (the) h += '<div class="the">' + the + '</div>'; the = '<h2>' + e(r[0].t) + '</h2>'; return; }
        the += r.length === 1 ? '<p style="margin:6px 0;font-size:15px;line-height:1.5">' + o(r[0]) + '</p>'
          : '<div style="display:grid;grid-template-columns:repeat(' + Math.min(r.length, 3) + ',minmax(0,1fr));gap:8px;margin:6px 0;font-size:14px;line-height:1.45">' + r.map(function (x) { return '<div>' + o(x) + '</div>'; }).join('') + '</div>';
      });
      if (the) h += '<div class="the">' + the + '</div>';
      h += '<p class="cai">Cập nhật ' + e(d.luc) + ' · nội dung từ tab 📖 Sổ tay trong file Quản lý ca.</p>';
    }
    $('tabSoTay').innerHTML = h;
    [].forEach.call(document.querySelectorAll('#tabSoTay [data-st]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-st'); mo(); }; });
  }
  function mo() {
    if (!A || !A.NV) return;
    if (!CN) CN = (A.NV.dangCa && A.NV.dangCa.cn) || A.NV.cn[0] || 'CN1';
    $('tabSoTay').innerHTML = '<p class="cai">Đang tải Sổ tay…</p>'; var coCu = false;
    A.nho('soTay', { cn: CN }, function (d, cu) { coCu = coCu || cu; ve(d); }).catch(function (er) { if (coCu) return; $('tabSoTay').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.SoTay = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
