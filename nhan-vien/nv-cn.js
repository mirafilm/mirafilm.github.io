// 18/12 (Hào): quản lý chỉnh nhân viên làm ở chi nhánh nào – app NV › Thêm › "Nhân viên theo chi nhánh".
// Bật CN cho 1 người → ngay lập tức người đó thấy Chốt ca, Lượt khách… của CN đó; Bảng ca CN đó có cột tên họ sau ≤ 10 phút
// (máy tự tick ô CN ở Tổng hợp tháng › DS nhân viên rồi thêm cột ở file Đăng ký ca). Quản lý chỉ bấm được CN mình phụ trách.
// Máy chủ: btNV 'nvCN' → {qlCN, ds:[{email, ma, ten, cn[], cho}]} · 'nvCNDoi' {email, chiNhanh, bat} → {cn[]} (may-chu src/nv-cn.js).
(function () {
  var A = null, D = null, LOC = '', MO = false, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  (function () {
    var s = document.createElement('style');
    s.textContent = '.nc-tim{width:100%;padding:10px 12px;font-size:16px;margin:2px 0 8px}' +
      '.nc-ds{max-height:60vh;overflow:auto;margin:0 -4px;padding:0 4px}' +
      '.nc-ng{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px 0;border-top:1px solid var(--vien)}.nc-ng:first-child{border-top:0}' +
      '.nc-ng .t b{font-weight:600}.nc-ng .t small{display:block;font-size:12px;color:var(--phu);line-height:1.4}' +
      '.nc-cn{display:flex;gap:6px}.nc-cn button{min-width:52px;padding:8px 0;font-size:13.5px;border-radius:10px;background:transparent;color:var(--phu);border:1px solid var(--vien)}' +
      '.nc-cn button.on{background:var(--vang);border-color:var(--vang);color:#141110;font-weight:600}' +
      '.nc-cn button.khoa{border-style:dashed;cursor:default}.nc-cn button.khoa.on{background:transparent;border:1px solid var(--vang);color:var(--vang);font-weight:500}' +
      '.nc-cho{color:var(--vang)}';
    document.head.appendChild(s);
  })();
  function hang(p) {
    var cho = p.cho ? ' | <span class="nc-cho">đang ghi vào DS nhân viên</span>' : '';
    return '<div class="nc-ng" data-e="' + e(p.email) + '"><div class="t"><b>' + e(p.ten) + '</b><small>' + e(p.ma) + ' | ' + (p.cn.length ? e(p.cn.join(', ')) : 'chưa có chi nhánh') + cho + '</small></div>' +
      '<div class="nc-cn">' + ['CN1', 'CN2', 'CN3'].map(function (c) {
        var on = p.cn.indexOf(c) >= 0, duoc = D.qlCN.indexOf(c) >= 0;
        return '<button type="button" data-nut="tu-do" class="' + (on ? 'on' : '') + (duoc ? '' : ' khoa') + '"' + (duoc ? ' data-cn="' + c + '"' : ' tabindex="-1" aria-disabled="true"') + ' aria-pressed="' + on + '">' + c + '</button>';
      }).join('') + '</div></div>';
  }
  function ve() {
    var o = $('ncNoi'); if (!o || !D) return;
    var q = bo(LOC), ds = D.ds.filter(function (p) { return !q || bo(p.ten + ' ' + p.ma).indexOf(q) >= 0; });
    o.querySelector('.nc-ds').innerHTML = ds.length ? ds.map(hang).join('') : '<p class="cai" style="margin:8px 0">Không thấy ai tên "' + e(LOC) + '".</p>';
  }
  function doi(email, cn, bat, b) {
    var p = D.ds.filter(function (x) { return x.email === email; })[0]; if (!p) return;
    if (b) b.disabled = true;
    A.nv('nvCNDoi', { email: email, chiNhanh: cn, bat: bat ? 1 : 0 }).then(function (r) {
      p.cn = r.cn; if (r.doi) p.cho = true; ve();
      if (!r.doi) return;
      window.MF_NUT.toast(bat ? 'Đã thêm ' + p.ten + ' vào ' + cn : 'Đã bỏ ' + p.ten + ' khỏi ' + cn,
        { loai: 'ok', hoanTac: function () { doi(email, cn, !bat); } });
    }, function (er) { if (b) b.disabled = false; window.MF_NUT.toast(er.message, { loai: 'loi' }); });
  }
  function tai() {
    var o = $('ncNoi');
    o.innerHTML = '<p class="cai" style="margin:6px 0">Đang tải…</p>';
    A.nv('nvCN', {}).then(function (d) {
      D = d;
      o.innerHTML = '<p class="cai" style="margin:0 0 8px">Bấm chi nhánh để thêm hoặc bỏ. Người được thêm thấy Chốt ca, Lượt khách của chi nhánh đó ngay; Bảng ca có tên họ sau khoảng 10 phút. Bạn chỉnh được ' + e(d.qlCN.join(', ')) + '.</p>' +
        '<input class="nc-tim" type="search" id="ncTim" placeholder="Tìm tên hoặc mã nhân viên" autocomplete="off" value="' + e(LOC) + '"><div class="nc-ds"></div>';
      $('ncTim').oninput = function () { LOC = this.value; ve(); };
      o.querySelector('.nc-ds').onclick = function (ev) {
        var b = ev.target.closest('button[data-cn]'); if (!b) return;
        var email = b.closest('.nc-ng').getAttribute('data-e'), cn = b.getAttribute('data-cn'), bat = !b.classList.contains('on');
        if (bat) doi(email, cn, true, b);
        else window.hai(b, 'Bỏ?', function () { doi(email, cn, false, b); });
      };
      ve();
    }, function (er) { o.innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
  }
  window.NvCN = {
    gan: function (a) {
      A = a; var the = $('theNvCN'); if (!the) return;
      the.classList.toggle('an', !(a.NV && a.NV.ql));
      $('nNvCN').onclick = function () { MO = !MO; this.textContent = MO ? 'Đóng' : 'Mở'; $('ncNoi').classList.toggle('an', !MO); if (MO) tai(); };
    },
  };
})();
