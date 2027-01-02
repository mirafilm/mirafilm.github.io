/* Chuyển động nhẹ cho trang khách (02/01/2027, Hào: "10 design tips" + web Khắc Booth animate subtle).
 * 1. Ảnh mẫu bung từ đúng ô vừa bấm rồi thu về ô đó · 2. ô vừa chọn nháy viền vàng 1 lần · 3. ảnh mẫu của phòng mở dần từ trên xuống
 * 4. nét chấm đỏ trên sơ đồ đường đi tự chạy tới tiệm khi khách cuộn tới (mỗi chi nhánh 1 lần) · 5. chữ trên nút đổi bằng lớp mờ (MF_CD.doiChu).
 * Mỗi chuyển động ≤ 0,45 giây (sơ đồ 1,1 giây), chạy 1 lần, không chặn thao tác. Thiếu tệp này hoặc máy bật "Giảm chuyển động" thì trang vẫn đủ nội dung. */
(function () {
  'use strict';
  if (window.MF_CD) return;
  var d = document, giam = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var duoc = !!Element.prototype.animate, MEM = 'cubic-bezier(.2,.8,.2,1)', CHON = ['gio', 'ngay', 'goi', 'p'];
  function chay(el, k, ms, tre, kieu) { return el.animate(k, { duration: ms, delay: tre || 0, easing: kieu || MEM, fill: 'backwards' }); }
  function ma(src) { var m = /anh\/([\w-]+?)(?:_s|_m)?\.(?:webp|jpg)/.exec(src || ''); return m ? m[1] : ''; }
  function thay(r) { return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }

  // Bản sao ảnh bay giữa ô nhỏ và khung lớn: cỡ thật là khung lớn, lúc ở ô nhỏ thì thu lại và cắt đúng phần ô nhỏ đang hiện
  function bay(src, nho, pos, lon, mo, xong) {
    var s = Math.max(nho.width / lon.width, nho.height / lon.height), cw = nho.width / s, ch = nho.height / s, p = String(pos || '50% 50%').split(' ');
    var x = (lon.width - cw) * (parseFloat(p[0]) || 0) / 100, y = (lon.height - ch) * (parseFloat(p[1]) || 0) / 100;
    var o = { transform: 'translate(' + (nho.left - lon.left - x * s) + 'px,' + (nho.top - lon.top - y * s) + 'px) scale(' + s + ')', clipPath: 'inset(' + y + 'px ' + (lon.width - cw - x) + 'px ' + (lon.height - ch - y) + 'px ' + x + 'px round ' + 10 / s + 'px)' };
    var to = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' }, im = new Image();
    im.src = src; im.alt = ''; im.className = 'anhBay'; im.style.cssText = 'left:' + lon.left + 'px;top:' + lon.top + 'px;width:' + lon.width + 'px;height:' + lon.height + 'px';
    d.body.appendChild(im);
    var a = im.animate(mo ? [o, to] : [to, o], { duration: mo ? 340 : 260, easing: MEM, fill: 'both' });
    a.onfinish = a.oncancel = function () { if (xong) xong(); im.remove(); };
  }
  function vua(K, ar) { var w = Math.min(K.width, K.height * ar), h = w / ar; return { left: K.left + (K.width - w) / 2, top: K.top + (K.height - h) / 2, width: w, height: h }; }
  function moAnh(t) {
    var lb = d.querySelector('.lb'), im = lb && lb.querySelector('.lbK img'); if (!im || !t.ar || ma(im.src) !== ma(t.src)) return;
    chay(lb, [{ backgroundColor: 'rgba(10,8,8,0)' }, {}], 260, 0, 'ease-out');
    im.style.opacity = 0;
    var K = im.parentNode.getBoundingClientRect(), hien = function () { im.style.opacity = ''; };
    bay(t.src, t.r, t.pos, vua(K, t.ar), true, hien); setTimeout(hien, 500);
  }
  function dongAnh(t) {
    if (d.querySelector('.lb') || !t.r.width) return;
    var o = [].filter.call(d.querySelectorAll('[data-lb] img'), function (x) { return ma(x.currentSrc || x.src) === ma(t.src); })[0], r = o && o.getBoundingClientRect();
    if (o && thay(r)) bay(t.src, r, getComputedStyle(o).objectPosition, t.r, false);
  }

  d.addEventListener('click', function (e) {
    if (giam.matches || !duoc || !e.target.closest) return;
    var b = e.target.closest('[data-lb],[data-lbx],[data-lbs],button'), x, k, t; if (!b) return; x = b.dataset;
    if (x.lb !== undefined || x.lbx !== undefined) {
      var im = x.lb !== undefined ? b.querySelector('img') : d.querySelector('.lb .lbK img'); if (!im) return;
      t = { src: im.currentSrc || im.src, r: im.getBoundingClientRect(), ar: im.naturalWidth / (im.naturalHeight || 1), pos: getComputedStyle(im).objectPosition };
      requestAnimationFrame(function () { (x.lb !== undefined ? moAnh : dongAnh)(t); }); return;
    }
    if (x.lbs !== undefined) {
      k = +x.lbs * 36;
      requestAnimationFrame(function () { var n = d.querySelector('.lb .lbK img'); if (n) chay(n, [{ transform: 'translateX(' + k + 'px)', opacity: 0 }, {}], 240); }); return;
    }
    k = CHON.filter(function (c) { return x[c] !== undefined; })[0]; if (!k) return; t = x[k];
    requestAnimationFrame(function () {   // trang vẽ lại sau khi bấm nên tìm nút mới theo giá trị
      var n = d.querySelector('button[data-' + k + '="' + t.replace(/"/g, '') + '"]'); if (!n) return;
      if (n.getAttribute('aria-pressed') === 'true' && n.offsetWidth < 600) chay(n, [{ boxShadow: '0 0 0 0 rgba(243,223,174,.75)' }, { boxShadow: '0 0 0 9px rgba(243,223,174,0)' }], 420, 0, 'ease-out');
      if (k === 'p') [].forEach.call(d.querySelectorAll('.rm .gal button'), function (g, i) { chay(g, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], 340, Math.min(i, 8) * 30); });
    });
  }, true);

  // Sơ đồ đường đi
  var daVe = {}, mat = null;
  function soDo() {
    [].forEach.call(d.querySelectorAll('.soDo:not([data-v])'), function (s) {
      var k = s.getAttribute('data-cn'); s.setAttribute('data-v', 1); if (daVe[k]) return;
      s.classList.add('cho'); mat.observe(s);
    });
  }
  if (window.IntersectionObserver && !giam.matches) {
    mat = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (!x.isIntersecting) return; mat.unobserve(x.target); daVe[x.target.getAttribute('data-cn')] = 1; x.target.classList.remove('cho'); x.target.classList.add('ve');
        setTimeout(function () { x.target.classList.remove('ve'); }, 1500); });   // gỡ lớp để đổi chi nhánh qua lại không chạy lại
    }, { threshold: .55 });
    var bd = function () { soDo(); new MutationObserver(soDo).observe(d.body, { childList: true, subtree: true }); };
    if (d.body) bd(); else d.addEventListener('DOMContentLoaded', bd);
  }

  window.MF_CD = {
    doiChu: function (b, chu) {
      if (giam.matches || !duoc) { b.textContent = chu; return; }
      var w = b.offsetWidth, s = d.createElement('span'); s.style.display = 'inline-block'; s.textContent = chu; b.textContent = ''; b.appendChild(s);
      chay(s, [{ opacity: 0, filter: 'blur(5px)', transform: 'scale(.8)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], 260);
      if (b.offsetWidth !== w) chay(b, [{ width: w + 'px' }, { width: b.offsetWidth + 'px' }], 220);
    }
  };
})();
