/* Mirafilm demo – khung ghép ảnh (toạ độ và hình ô lấy từ trang chọn ảnh thật). */
(function () {
var SVG = MF_KHUNG_SB.svg;
var KHUNG = MF_KHUNG_SB.khung;  // nguồn: cau-hinh/khung-sb.json

  var PHOTOS = ["1Izlc7V925KSNHRbnknQanarpodtOsJHi", "16Fo3kR9BosDVej7SNtpwy_Oxu8NtPrk8", "1-v7qvMO1EYoc60qObdv3Otiv1En0cA3f", "1fxEzygz28khSU3lDVkkQ8zekCgEucYH5", "1M8pzNcFKH3jAKz61fT9VLfSKfbthH0dL", "1fDLBmwNzbwB6fa9dIQLsBFt-0Sg1cMbk", "19e7PAO21Q_aAssnRdqY7_AlSOXQHLE8p", "1JKe_44OqDYSEIkgQ23axRjAi-ZuC48Pi", "10MAlcrAQrfjeDxpKG7-djVq7AObvonAe", "1uoqYcJ7sEhbME7cgyyCfFdNdM0Jt77fF"];           // ảnh chụp tại tiệm (#01…)
  var UP0 = [{ k: 'c1', id: '1Fr0zzHnZna0fOKL70jcTqFSOwzRfA3Pt', low: false }, { k: 'c2', id: '1rxcRwQe8NbjItuAFlj4PVd-LM_Y_H3fw', low: true }];  // ảnh khách tải lên mẫu
  var NAME = {}, ORDER = Object.keys(KHUNG).filter(function (k) { return !KHUNG[k].an; });
  ORDER.forEach(function (k) { NAME[k] = { vi: KHUNG[k].ten, en: KHUNG[k].ten_en || KHUNG[k].ten }; });
  function mask(sh, xoay) {
    var h = SVG[sh][0].split(' ').map(Number), d = "<path d='" + SVG[sh][1] + "'/>";
    if (xoay) { d = "<g transform='translate(" + -h[1] + ' ' + (h[0] + h[2]) + ") rotate(-90)'>" + d + '</g>'; h = [0, 0, h[3], h[2]]; }   // ô in nằm ngang: hình ghi theo chiều ảnh, xoay -90° theo trang
    var s = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='" + h.join(' ') + "' preserveAspectRatio='none'>" + d + '</svg>';
    var u = 'url(data:image/svg+xml,' + encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
    return '-webkit-mask:' + u + ' center/100% 100% no-repeat;mask:' + u + ' center/100% 100% no-repeat;';
  }
  // ảnh 3:2; crop = { x, y: tâm (0..1), z: phóng (>=1) }
  function place(W, H, c) {
    c = c || { x: .5, y: .5, z: 1 };
    var iw = 3, ih = 2, s = Math.max(W / iw, H / ih) * c.z, dw = iw * s, dh = ih * s;
    var l = Math.min(0, Math.max(W - dw, W / 2 - c.x * dw)), t = Math.min(0, Math.max(H - dh, H / 2 - c.y * dh));
    return 'position:absolute;left:' + l.toFixed(1) + 'px;top:' + t.toFixed(1) + 'px;width:' + dw.toFixed(1) + 'px;height:' + dh.toFixed(1) + 'px;max-width:none;';
  }
  function load() {
    var d = null; try { d = JSON.parse(sessionStorage.getItem('mf_demo_sel') || 'null'); } catch (e) {}
    if (!d) d = { k: 'tapchi', by: { tapchi: { gan: { 0: 2, 1: 'c1', 2: 1, 3: 8, 4: 'c2' }, act: 5, bw: false, crop: {} }, bao: { gan: {}, act: 0, bw: false, crop: {} }, valentine: { gan: {}, act: 0, bw: false, crop: {} } }, loved: [2, 5, 8], up: UP0.slice(), sent: false };
    ORDER.forEach(function (k) { if (!d.by[k]) d.by[k] = { gan: {}, act: 0, bw: false, crop: {} }; });
    return d;
  }
  function save(d) { try { sessionStorage.setItem('mf_demo_sel', JSON.stringify(d)); } catch (e) {} }
  function src(d, v, big) { if (typeof v === 'string') { var u = d.up.filter(function (x) { return x.k === v; })[0]; return u ? MF.img(u.id, big) : ''; } return MF.img(PHOTOS[v], big); }
  function isLow(d, v) { if (typeof v !== 'string') return false; var u = d.up.filter(function (x) { return x.k === v; })[0]; return !!(u && u.low); }
  function label(v) { return typeof v === 'string' ? v.toUpperCase() : String(v + 1).padStart(2, '0'); }
  // vẽ khung; W = bề rộng px
  function sheet(d, key, W, opt) {
    opt = opt || {};
    var K = KHUNG[key], st = d.by[key], k = W / 576, H = Math.round(768 * k);
    var h = '<div class="sheet" style="position:relative;width:' + W + 'px;height:' + H + 'px;background:#EFEDEB;overflow:hidden;border-radius:' + (opt.r || 4) + 'px">';
    h += '<img src="../chon-anh/' + K.bg + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">';
    K.o.forEach(function (r, j) {
      var v = st.gan[j], has = v !== undefined, w = r[2] * k, hh = r[3] * k;
      var shape = r[4] !== 'r' ? mask(r[4], r[5]) : '';
      var low = has && isLow(d, v), on = opt.act === j;
      h += '<button type="button" data-slot="' + j + '" aria-label="' + (MF.L === 'vi' ? 'Ô ' : 'Slot ') + String(j + 1).padStart(2, '0') + '" style="position:absolute;padding:0;border:0;overflow:visible;background:transparent;left:' + (r[0] * k).toFixed(1) + 'px;top:' + (r[1] * k).toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + hh.toFixed(1) + 'px">';
      h += '<span style="position:absolute;inset:0;overflow:hidden;background:rgba(20,17,16,.35);' + shape + '">';
      if (has) h += (r[5] ? '<span style="position:absolute;overflow:hidden;left:50%;top:50%;width:' + hh + 'px;height:' + w + 'px;transform:translate(-50%,-50%) rotate(-90deg)">' : '') + '<img src="' + window.MFK.src(d, v) + '" alt="" style="' + place(r[5] ? hh : w, r[5] ? w : hh, st.crop[j]) + (st.bw ? 'filter:grayscale(1) contrast(.95) brightness(1.03);' : '') + '">' + (r[5] ? '</span>' : '');
      else h += '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#F7F5EE;font-size:' + Math.max(9, Math.round(13 * W / 358)) + 'px;font-weight:500">' + String(j + 1).padStart(2, '0') + '</span>';
      h += '</span>';
      var ring = on ? '#D4A95E' : low ? '#F08A7E' : !has ? 'rgba(247,245,238,.8)' : '';
      if (ring) h += '<span style="position:absolute;inset:0;pointer-events:none;border:' + (on || low ? '2px solid ' : '1px dashed ') + ring + '"></span>';
      if (opt.move && has) h += '<span style="position:absolute;right:4px;top:4px;width:22px;height:22px;border-radius:999px;background:rgba(20,17,16,.6);color:#F7F5EE;display:flex;align-items:center;justify-content:center"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg></span>';
      h += '</button>';
    });
    if (K.chu) h += '<img src="../chon-anh/chu_mirafilm.png" alt="" style="position:absolute;pointer-events:none;left:' + K.chu[0] * k + 'px;top:' + K.chu[1] * k + 'px;width:' + K.chu[2] * k + 'px;height:' + K.chu[3] * k + 'px">';
    if (K.tren) h += '<img src="../chon-anh/' + K.tren + '" alt="" style="position:absolute;pointer-events:none;inset:0;width:100%;height:100%">';
    return h + '</div>';
  }
  // trình chỉnh vị trí: kéo để dời, chụm 2 ngón / lăn chuột để phóng
  function editor(d, key, j, onDone) {
    var K = KHUNG[key], r = K.o[j], st = d.by[key], v = st.gan[j];
    var c = Object.assign({ x: .5, y: .5, z: 1 }, st.crop[j] || {});
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:80;background:#141110;color:#F1EDE2;display:flex;flex-direction:column';
    var maxW = Math.min(window.innerWidth, 480) - 32, maxH = window.innerHeight - 220, ar = r[5] ? r[3] / r[2] : r[2] / r[3];
    var W = Math.min(maxW, maxH * ar), H = W / ar;
    ov.innerHTML = '<div class="row" style="padding:16px 16px 8px;max-width:480px;width:100%;margin:0 auto"><span style="font-size:18px;font-weight:500">' + (MF.L === 'vi' ? 'Ô ' : 'Slot ') + String(j + 1).padStart(2, '0') + ' · ' + (MF.L === 'vi' ? 'tấm #' : 'photo #') + label(v) + '</span><button type="button" data-x aria-label="Close" style="border:0;background:transparent;color:inherit;font-size:28px;line-height:1">×</button></div>' +
      '<div style="flex:1;display:flex;align-items:center;justify-content:center"><div id="ebox" style="position:relative;width:' + W + 'px;height:' + H + 'px;overflow:hidden;touch-action:none;background:#2A2421;' + (r[4] !== 'r' ? '' : '') + '"><img id="eimg" src="' + window.MFK.src(d, v, true) + '" alt="" draggable="false" style="user-select:none;-webkit-user-drag:none">' +
      '<div style="position:absolute;inset:0;pointer-events:none;border:1px solid rgba(247,245,238,.7);background:linear-gradient(rgba(247,245,238,.25),rgba(247,245,238,.25)) 33.33% 0/1px 100% no-repeat,linear-gradient(rgba(247,245,238,.25),rgba(247,245,238,.25)) 66.66% 0/1px 100% no-repeat,linear-gradient(rgba(247,245,238,.25),rgba(247,245,238,.25)) 0 33.33%/100% 1px no-repeat,linear-gradient(rgba(247,245,238,.25),rgba(247,245,238,.25)) 0 66.66%/100% 1px no-repeat"></div></div></div>' +
      '<div style="padding:12px 16px calc(20px + env(safe-area-inset-bottom));max-width:480px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:12px"><div class="small muted" style="text-align:center;color:#B4AAA0">' + (MF.L === 'vi' ? 'Kéo để dời ảnh · Chụm 2 ngón để phóng to' : 'Drag to move · Pinch to zoom') + '</div>' +
      '<div style="display:flex;gap:8px"><button type="button" data-c class="btn" style="flex:1;background:transparent;border:1px solid #3A322E;color:#F1EDE2">' + (MF.L === 'vi' ? 'Căn giữa' : 'Center') + '</button><button type="button" data-ok class="btn" style="flex:1;background:#F1EDE2;color:#141110">' + (MF.L === 'vi' ? 'Xong' : 'Done') + '</button></div></div>';
    document.body.appendChild(ov);
    var img = ov.querySelector('#eimg'), box = ov.querySelector('#ebox');
    function draw() { var s = Math.max(W / 3, H / 2) * c.z, dw = 3 * s, dh = 2 * s; c.x = Math.min(1 - W / 2 / dw, Math.max(W / 2 / dw, c.x)); c.y = Math.min(1 - H / 2 / dh, Math.max(H / 2 / dh, c.y)); img.style.cssText = place(W, H, c) + 'user-select:none'; }
    draw();
    var pts = {}, last = null;
    box.addEventListener('pointerdown', function (e) { box.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; last = null; });
    box.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; var p = pts[e.pointerId], ids = Object.keys(pts);
      var s = Math.max(W / 3, H / 2) * c.z;
      if (ids.length === 1) { c.x -= (e.clientX - p.x) / (3 * s); c.y -= (e.clientY - p.y) / (2 * s); }
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y); if (last) c.z = Math.min(4, Math.max(1, c.z * dd / last)); last = dd; }
      draw();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { box.addEventListener(ev, function (e) { delete pts[e.pointerId]; last = null; }); });
    box.addEventListener('wheel', function (e) { e.preventDefault(); c.z = Math.min(4, Math.max(1, c.z * (e.deltaY < 0 ? 1.08 : .93))); draw(); }, { passive: false });
    ov.addEventListener('click', function (e) {
      if (e.target.closest('[data-c]')) { c = { x: .5, y: .5, z: 1 }; draw(); }
      else if (e.target.closest('[data-ok]')) { st.crop[j] = c; save(d); ov.remove(); onDone && onDone(); }
      else if (e.target.closest('[data-x]')) { ov.remove(); }
    });
  }
  window.MFK = { KHUNG: KHUNG, PHOTOS: PHOTOS, NAME: NAME, ORDER: ORDER, load: load, save: save, src: src, isLow: isLow, label: label, sheet: sheet, editor: editor };
})();
