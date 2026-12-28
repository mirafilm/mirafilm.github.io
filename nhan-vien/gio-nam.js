// 29/12 (Hào) Lịch › Ca của tôi: thẻ Giờ làm cả năm (hạng vui theo giờ, tiến độ lương thâm niên) + Tổng kết năm kiểu Spotify Wrapped (mở trong tháng 1).
// Số do máy chủ tính (caToi › nam, may-chu cloudflare/src/gio-nam.js); hạng ở mirafilm.json › app_nv.gio_nam. Chỉ để xem, không ảnh hưởng lương. nam trống = ẩn thẻ.
(function () {
  var MO = false, N = null, TEN = '';
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(n) { var p = String(Math.round((n || 0) * 10) / 10).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : ''); }
  function th(ym) { return +ym.slice(5) + '/' + ym.slice(0, 4); }
  function dauThang(ym) { return '01/' + ym.slice(5) + '/' + ym.slice(0, 4); }
  function lui1(ym) { var t = +ym.slice(0, 4) * 12 + (+ym.slice(5)) - 2; return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); }
  function hangCua(tong) { var c = null, ke = null; (N.hang || []).forEach(function (h) { if (tong >= h.tu) c = h; else if (!ke) ke = h; }); return { c: c, ke: ke }; }
  function thanh(phan, lop, nhan) { var p = Math.max(0, Math.min(100, phan)); return '<div class="gn-thanh ' + (lop || '') + '" role="img" aria-label="' + e(nhan) + '"><i style="width:' + p.toFixed(1) + '%"></i></div>'; }
  function cot(ds, denThang) {
    var max = Math.max.apply(null, ds.concat([1])), dinh = ds.indexOf(Math.max.apply(null, ds));
    return '<div class="gn-cot">' + ds.map(function (g, i) { return '<div class="' + (g && i === dinh ? 'dinh' : '') + (denThang && i >= denThang ? ' sau' : '') + '"><span>' + (g ? so(Math.round(g)) : '') + '</span><i style="height:' + (g ? Math.max(3, g / max * 100) : 0) + '%"></i><b>' + (i + 1) + '</b></div>'; }).join('') + '</div>';
  }
  function thamNien(t) {
    if (!t) return '';
    var k = t.ky, h = '<div class="gn-tn"><div class="hang2"><h2>Lương thâm niên</h2><span class="cai">Xét ngày ' + dauThang(k.thang) + '</span></div>';
    if (t.cong) h += '<p class="gn-dc">Bạn đang được cộng ' + so(t.cong) + 'đ mỗi giờ.</p>';
    h += '<p class="gn-so"><b>' + so(k.gio) + '</b> / ' + so(t.min) + ' giờ</p>' + thanh(k.gio / t.min * 100, k.con ? '' : 'du', 'Đã có ' + so(k.gio) + ' trên ' + so(t.min) + ' giờ');
    h += '<p class="gn-cau">' + (k.con ? 'Còn <b>' + so(k.con) + ' giờ</b> nữa là đủ.' : 'Đã đủ giờ. Từ ' + dauThang(k.thang) + ' ' + (t.cong === k.muc ? 'vẫn được cộng ' : 'được cộng ') + '<b>' + so(k.muc) + 'đ mỗi giờ</b>.') + '</p>';
    h += '<p class="cai">Tính giờ làm từ tháng ' + th(k.tu) + ' đến hết tháng ' + th(lui1(k.thang)) + ', cộng cả 3 chi nhánh.' + (t.sau ? ' Nếu chưa kịp thì xét lại ngày ' + dauThang(t.sau.thang) + ', kỳ đó bạn đang có ' + so(t.sau.gio) + ' giờ' + (t.sau.con ? ', còn ' + so(t.sau.con) + ' giờ' : ', đã đủ') + '.' : '') + '</p>';
    return h + '</div>';
  }
  function the(nam, ten) {
    N = nam; TEN = ten || ''; if (!nam || !Array.isArray(nam.th)) return '';
    var h = hangCua(nam.tong), tk = nam.tk, r = '';
    if (tk) r += '<button type="button" class="gn-moi" id="gnTK"><span><b>Năm ' + tk.nam + ' của bạn</b><small>Tổng kết năm đã sẵn sàng</small></span><em>Xem</em></button>';
    r += '<div class="the gn"><div class="hang2"><h2>Giờ làm năm ' + nam.nam + '</h2>' + (h.c ? '<span class="gn-hang">' + e(h.c.ten) + '</span>' : '') + '</div><p class="gn-so to"><b>' + so(nam.tong) + '</b> giờ</p>';
    if (h.c && h.ke) r += thanh((nam.tong - h.c.tu) / (h.ke.tu - h.c.tu) * 100, 'hg', 'Tiến độ lên hạng ' + h.ke.ten) + '<p class="cai">Còn ' + so(h.ke.tu - nam.tong) + ' giờ nữa lên hạng ' + e(h.ke.ten) + '.</p>';
    else if (h.c) r += '<p class="cai">Bạn đang ở hạng cao nhất.</p>';
    r += thamNien(nam.tn);
    r += '<details class="moc gn-ct" id="gnCT"' + (MO ? ' open' : '') + '><summary><h2>Giờ từng tháng' + (h.c ? ' và các hạng' : '') + '</h2></summary>' + cot(nam.th, nam.thang) +
      (h.c ? '<div class="gn-ds">' + nam.hang.map(function (x) { return '<div class="' + (x === h.c ? 'on' : '') + '"><span>' + e(x.ten) + '</span><span>' + (x.tu ? 'từ ' + so(x.tu) + ' giờ' : 'dưới ' + so((nam.hang[1] || {}).tu) + ' giờ') + '</span></div>'; }).join('') + '</div>' : '') +
      '<p class="cai">Giờ tính theo Chốt ca, chưa gồm phút làm thêm hay về sớm. ' + (h.c ? 'Hạng chỉ để vui, không ảnh hưởng lương.' : '') + '</p></details></div>';
    return r;
  }
  function gan() {
    var d = document.getElementById('gnCT'), b = document.getElementById('gnTK');
    if (d) d.ontoggle = function () { MO = this.open; };
    if (b) b.onclick = function () { moTK(b); };
  }

  // ---- Tổng kết năm: 5 màn, chạm phải / trái để qua lại
  function cacMan(t) {
    var h = hangCua(t.tong), thang = t.th.filter(function (x) { return x > 0; }).length, dinh = t.th.indexOf(Math.max.apply(null, t.th)), phim = Math.floor(t.tong / 2);
    var m = [
      '<p class="tk-nho">Mirafilm trình chiếu</p><h1>Năm ' + t.nam + '<br>của ' + e(TEN) + '</h1><p class="tk-cau">Chạm vào màn hình để xem tiếp.</p>',
      '<p class="tk-nho">Năm qua bạn đã làm</p><p class="tk-to">' + so(t.tong) + '</p><p class="tk-dv">giờ ở Mirafilm</p>' + (phim ? '<p class="tk-cau">Thời gian đó đủ để xem ' + so(phim) + ' bộ phim dài 2 tiếng.</p>' : ''),
      '<p class="tk-nho">Bận nhất là</p><h1>Tháng ' + (dinh + 1) + '</h1><p class="tk-cau">' + so(t.th[dinh]) + ' giờ trong một tháng.</p>' + cot(t.th)
    ];
    if (h.c) m.push('<p class="tk-nho">Vai diễn của bạn trong năm ' + t.nam + '</p><div class="tk-ve"><h1>' + e(h.c.ten) + '</h1><p>' + e(h.c.loi) + '</p></div>');
    m.push('<div class="tk-ve dai"><p class="tk-nho">Năm ' + t.nam + '</p><h1>' + e(TEN) + '</h1>' + (h.c ? '<p class="tk-vai">' + e(h.c.ten) + '</p>' : '') + '<dl><div><dt>Giờ làm</dt><dd>' + so(t.tong) + '</dd></div><div><dt>Số tháng có ca</dt><dd>' + thang + '</dd></div><div><dt>Tháng bận nhất</dt><dd>' + (dinh + 1) + '</dd></div></dl></div>' +
      '<p class="tk-cau">Cảm ơn bạn đã ở cùng Mirafilm' + (t.dau ? ' từ tháng ' + th(t.dau) : '') + '.</p>');
    return m;
  }
  function moTK(nut) {
    var t = N && N.tk; if (!t || document.getElementById('gnMan')) return;
    var ds = cacMan(t), i = 0, o = document.createElement('div'); o.id = 'gnMan'; o.className = 'tk'; o.tabIndex = -1;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Tổng kết năm ' + t.nam);
    o.innerHTML = '<div class="tk-vach">' + ds.map(function () { return '<i></i>'; }).join('') + '</div><button type="button" class="tk-dong">Đóng</button><div class="tk-nd" aria-live="polite"></div><div class="tk-nut"><button type="button" data-b="-1">Quay lại</button><button type="button" data-b="1">Tiếp</button></div>';
    var nd = o.querySelector('.tk-nd'), nuts = o.querySelectorAll('.tk-nut button');
    function ve() { nd.innerHTML = '<div class="tk-man">' + ds[i] + '</div>'; [].forEach.call(o.querySelectorAll('.tk-vach i'), function (v, k) { v.className = k <= i ? 'on' : ''; }); nuts[0].style.visibility = i ? '' : 'hidden'; nuts[1].textContent = i === ds.length - 1 ? 'Xong' : 'Tiếp'; }
    function di(b) { if (i + b >= ds.length) return dong(); i = Math.max(0, i + b); ve(); }
    function phim(ev) { if (ev.key === 'Escape') dong(); else if (ev.key === 'ArrowRight') di(1); else if (ev.key === 'ArrowLeft') di(-1); else if (ev.key === 'Tab') { var f = [].filter.call(o.querySelectorAll('button'), function (b) { return b.style.visibility !== 'hidden'; }), k = f.indexOf(document.activeElement); ev.preventDefault(); f[(k + (ev.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } }
    function dong() { document.removeEventListener('keydown', phim); document.documentElement.style.overflow = ''; o.remove(); var b = document.getElementById('gnTK') || nut; if (b && b.focus) b.focus(); }
    nd.onclick = function (ev) { di(ev.clientX < innerWidth * 0.3 ? (i ? -1 : 0) : i === ds.length - 1 ? 0 : 1); };   // màn cuối chạm nhầm không đóng, để còn chụp màn hình
    [].forEach.call(nuts, function (b) { b.onclick = function () { di(+b.getAttribute('data-b')); }; });
    o.querySelector('.tk-dong').onclick = dong; document.addEventListener('keydown', phim); document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(o); ve(); o.focus();
  }
  window.GioNam = { the: the, gan: gan };
})();
