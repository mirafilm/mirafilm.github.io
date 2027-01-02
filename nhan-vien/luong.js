// 18/12 BẢN THỬ (Hào: "quản lý duyệt lương trên điện thoại") – app NV › Quản lý › Lương.
// Quản lý xem lương ca theo chi nhánh mình phụ trách + tổng, dự phóng cả tháng, và DUYỆT THEO TUẦN (T2→CN):
//   tuần đã hết → mỗi người 1 dòng, nút Duyệt; "Duyệt N người khớp" duyệt cả tuần (trừ người còn mục đối chiếu công).
//   Số đã duyệt lưu theo tuần|mã NV|CN; lương đổi sau khi duyệt (thêm điều chỉnh, sửa chốt ca) → lên đầu, ghi số cũ → số mới.
// Máy chủ: btNV 'luong' {th, cn} (may-chu cloudflare/src/luong.js; bản thử demo-mock dùng luong-mau.js, cùng dạng); 'luongDuyet' {ds:[{tu (ngày đầu phần tuần trong tháng), ten, cn, so}]}.
(function () {
  var A = null, D = null, TH = '', CN = '', MO = {}, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function tr(n) { return (Math.round((n || 0) / 1e5) / 10).toString().replace('.', ',') + ' triệu'; }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thNhan(th) { return 'Tháng ' + +th.slice(5) + '/' + th.slice(0, 4); }
  function thLui(th, n) { var p = th.split('-'), d = new Date(+p[0], +p[1] - 1 - n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  (function () {
    var s = document.createElement('style');
    s.textContent = '#segQL{grid-template-columns:1fr 1fr 1fr}' +
      '.lg-cho>*:not(.lg-loc):not(.bao){opacity:.4}.lg-loc{display:flex;gap:8px;margin-bottom:10px}.lg-loc select{flex:1 1 0;min-width:0;padding:9px 10px;font-size:16px}' +
      '.lg-hero{padding:14px 14px 12px}.lg-so{font-size:28px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.15;margin:2px 0}' +
      '.lg-bar{height:8px;border-radius:99px;background:#141110;overflow:hidden;margin:10px 0 6px;display:flex}.lg-bar i{display:block;height:100%;background:var(--vang)}.lg-bar i+i{background:repeating-linear-gradient(90deg,rgba(232,176,74,.45) 0 4px,transparent 4px 7px)}' +
      '.lg-dp span{white-space:nowrap}.lg-dp{flex-wrap:wrap;display:flex;justify-content:space-between;gap:8px;font-size:13px;font-variant-numeric:tabular-nums}.lg-dp b{font-weight:600;color:var(--kem)}' +
      '.lg-cn{display:grid;grid-template-columns:72px 1fr auto;gap:2px 20px;padding:8px 0 0;margin-top:8px;border-top:1px solid var(--vien);font-size:13.5px;font-variant-numeric:tabular-nums;align-items:baseline}.lg-cn .r{text-align:right}' +
      '.lg-ng{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:10px 0;border-top:1px solid var(--vien);align-items:center}.lg-ng:first-child{border-top:0;padding-top:2px}.lg-nh{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--vang);padding:12px 0 2px;border-top:1px solid var(--vien);font-variant-numeric:tabular-nums}.lg-nh+.lg-ng{border-top:0;padding-top:4px}.lg-nh:first-child{border-top:0;padding-top:0}' +
      '.lg-ng .t b{font-weight:600}.lg-ng .t small{display:block;font-size:12px;color:var(--phu);line-height:1.4}.lg-ng .s{text-align:right;font-variant-numeric:tabular-nums;font-size:15px}.lg-ng .s small{display:block;font-size:12px;color:var(--phu)}' +
      '.lg-ng .kn{width:88px;padding-inline:4px}#lgTheo>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:32px;font-weight:600}#lgTheo>summary::-webkit-details-marker{display:none}#lgTheo>summary::after{content:"";width:7px;height:7px;border:solid var(--phu);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:-3px 4px 0 0}#lgTheo[open]>summary::after{transform:rotate(-135deg)}.lg-ng .canh{grid-column:1/3;font-size:12.5px;color:var(--cam);line-height:1.4;margin:0}.lg-ng .doi{grid-column:1/3;font-size:12.5px;color:var(--cam);line-height:1.4;margin:0}' +
      '.lg-nut{display:flex;align-items:center;gap:8px}.lg-xem{background:none;color:var(--phu);font-size:12px;padding:4px 0;text-decoration:underline;border-radius:0}' +
      '.lg-ct{grid-column:1/3;background:#141110;border-radius:10px;padding:6px 10px;font-size:12.5px;font-variant-numeric:tabular-nums}.lg-ct div{display:flex;justify-content:space-between;gap:8px;padding:3px 0;color:var(--phu)}.lg-ct div span:last-child{color:var(--kem)}' +
      '.lg-tat{width:100%;padding:13px;font-size:15px;font-weight:600;background:var(--vang);color:#141110;border-radius:12px;margin-top:10px}' +
      '.lg-o{display:inline-flex;gap:3px;vertical-align:middle}.lg-o i{width:14px;height:14px;border-radius:4px;background:#141110;box-shadow:inset 0 0 0 1px var(--vien)}.lg-o i.ok{background:var(--xanh);box-shadow:none}.lg-o i.cho{background:transparent;box-shadow:inset 0 0 0 1.5px var(--vang)}.lg-o i.doi{background:var(--cam);box-shadow:none}' +
      '.lg-dem{display:inline-block;min-width:18px;padding:0 5px;border-radius:99px;background:var(--vang);color:#141110;font-size:11px;font-weight:600;text-align:center;margin-left:4px}';
    document.head.appendChild(s);
  })();

  // trạng thái 1 tuần của 1 người
  function tt(t, w) { if (!t || w.tt !== 'xong') return w.tt === 'chay' ? 'chay' : ''; if (!t.duyet) return 'cho'; return Math.round(t.duyet.so) === Math.round(t.tong) ? 'ok' : 'doi'; }
  function viec(d) {   // danh sách cần duyệt: [{p, w, t, k:'cho'|'doi'}] – lương đổi trước, rồi tuần cũ trước
    var ds = [];
    d.tuan.forEach(function (w) { d.nguoi.forEach(function (p) { var t = p.tuan[w.tu], k = tt(t, w); if (k === 'cho' || k === 'doi') ds.push({ p: p, w: w, t: t, k: k }); }); });
    return ds.sort(function (a, b) { return (a.k === 'doi' ? 0 : 1) - (b.k === 'doi' ? 0 : 1) || (a.w.tu < b.w.tu ? -1 : 1) || b.t.tong - a.t.tong; });
  }
  function chiTiet(p, tu, den) {
    var ca = p.dsCa.filter(function (c) { return (!tu || c.d >= tu) && (!den || c.d <= den); }), dc = p.dsDc.filter(function (c) { return (!tu || c.d >= tu) && (!den || c.d <= den); });
    return '<div class="lg-ct">' + ca.map(function (c) { return '<div><span>' + thu(c.d) + ' | ' + e(c.ca) + ' | ' + c.gio + ' giờ' + (c.thuong ? ' | thưởng ' + tien(c.thuong) : '') + '</span><span>' + tien(c.luong + c.thuong) + '</span></div>'; }).join('') +
      dc.map(function (c) { return '<div><span>' + thu(c.d) + ' | ' + e(c.nd) + '</span><span>' + (c.tien > 0 ? '+' : '') + tien(c.tien) + '</span></div>'; }).join('') + '</div>';
  }
  function ve() {
    var d = D, h = '<div class="bao" id="lgBao">' + e(LOI) + '</div>';
    var cns = Object.keys(d.cn), cnDs = (A.NV.qlCN && A.NV.qlCN.length ? A.NV.qlCN : cns);
    h += '<div class="lg-loc"><select id="lgTh">' + [0, 1, 2].map(function (n) { var t = thLui(d.hom.slice(0, 7), n); return '<option value="' + t + '"' + (t === d.th ? ' selected' : '') + '>' + thNhan(t) + '</option>'; }).join('') + '</select>' +
      (cnDs.length > 1 ? '<select id="lgCn"><option value="">' + 'Cả ' + cnDs.length + ' chi nhánh' + '</option>' + cnDs.map(function (c) { return '<option' + (c === CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>';
    var S = { tam: 0, ca: 0, gio: 0, du: 0, nv: 0, cd: 0, truoc: 0, cungKy: 0 };
    cns.forEach(function (c) { var x = d.cn[c]; S.tam += x.tam.tong; S.ca += x.tam.ca; S.gio += x.tam.gio; S.du += x.du.nv; S.cd += x.du.baoVe + x.du.keToan; S.truoc += x.truoc.caThang; S.cungKy += x.truoc.cungKy; });
    var pt = S.du ? Math.min(100, S.tam / S.du * 100) : 100, ss = S.truoc ? Math.round((S.du - S.truoc) / S.truoc * 100) : 0;
    // 2. cần duyệt
    var vs = viec(d), khop = vs.filter(function (v) { return v.k === 'cho' && !v.p.canh; }), tongKhop = khop.reduce(function (s, v) { return s + v.t.tong; }, 0);
    $('lgDem').textContent = vs.length || '';
    if (vs.length) {
      var nhom = '';
      h += '<div class="lg-cd"><h2 class="dy-tieu">Lương tuần<span>' + vs.length + ' cần duyệt</span></h2><div class="the">' +
        (khop.length ? '<button class="lg-tat" id="lgTat" style="margin:0 0 4px">Duyệt ' + khop.length + ' người khớp | ' + tien(tongKhop) + '</button><p class="cai" style="margin:0 0 6px">Dòng cam thì duyệt riêng từng người.</p>' : '') +
        vs.map(function (v, i) {
        var p = v.p, id = 'v' + i, mo = MO[p.ten + p.cn + v.w.tu], n = v.k === 'doi' ? 'Lương đổi sau khi duyệt' : p.cn + ' | tuần ' + v.w.nhan, dau = '';
        if (n !== nhom) { nhom = n; var cung = vs.filter(function (z) { return (z.k === 'doi' ? 'Lương đổi sau khi duyệt' : z.p.cn + ' | tuần ' + z.w.nhan) === n; });
          dau = '<div class="lg-nh"><span>' + e(n) + '</span><span>' + cung.length + ' người | ' + tien(cung.reduce(function (s2, z) { return s2 + z.t.tong; }, 0)) + '</span></div>'; }
        return dau + '<div class="lg-ng"><div class="t"><b>' + e(p.ten) + '</b><small>' + (v.k === 'doi' ? e(p.cn) + ' | tuần ' + e(v.w.nhan) + ' | ' : '') + v.t.ca + ' ca | ' + v.t.gio + ' giờ | <button class="lg-xem" data-mo="' + e(p.ten + p.cn + v.w.tu) + '">' + (mo ? 'ẩn ca' : 'xem ca') + '</button></small></div>' +
          '<div class="lg-nut"><div class="s">' + tien(v.t.tong) + '</div><button class="kn" id="' + id + '" data-d="' + i + '">' + (v.k === 'doi' ? 'Duyệt lại' : 'Duyệt') + '</button></div>' +
          (v.k === 'doi' ? '<p class="doi">' + e(v.t.duyet.boi) + ' đã duyệt ' + tien(v.t.duyet.so) + ', nay ' + tien(v.t.tong) + ' (' + (v.t.tong > v.t.duyet.so ? '+' : '') + tien(v.t.tong - v.t.duyet.so) + '). Kiểm với nhân viên rồi duyệt lại.</p>' : '') +
          (p.canh ? '<p class="canh">' + e(String(p.canh).replace(/ → /g, ', ')) + '. <a href="#" data-dc="1" style="color:var(--vang)">Mở Cần duyệt</a></p>' : '') +
          (mo ? chiTiet(p, v.w.tu, v.w.den) : '') + '</div>';
      }).join('') + '</div></div>';
    } else h += '<div class="the lg-cd"><p class="cai" style="margin:0">Đã duyệt hết các tuần đã xong của ' + thNhan(d.th) + '.</p></div>';
    // 3. tuần đang chạy
    var chay = d.tuan.filter(function (w) { return w.tt === 'chay'; })[0];
    if (chay) { var tc = 0, nc = 0; d.nguoi.forEach(function (p) { var t = p.tuan[chay.tu]; if (t) { tc += t.tong; nc += t.ca; } });
      h += '<div class="the" style="padding:10px 14px"><div class="hang2"><span>Tuần ' + e(chay.nhan) + ' đang chạy</span><b style="font-weight:600;font-variant-numeric:tabular-nums">' + tien(tc) + '</b></div><p class="cai" style="margin:2px 0 0">' + nc + ' ca đã chốt. Duyệt từ thứ Hai, sau khi hết tuần.</p></div>'; }
    // 1. tổng + dự phóng: 30/12 để dưới phần duyệt, việc phải làm lên trước
    h += '<div class="the lg-hero"><div class="cai">' + (d.dangChay ? 'Lương nhân viên ca tạm tính | ' + thNhan(d.th) : 'Lương nhân viên ca | ' + thNhan(d.th)) + '</div>' +
      '<div class="lg-so">' + tien(S.tam) + 'đ</div><div class="cai">' + S.ca + ' ca | ' + tien(S.gio) + ' giờ | ' + (d.dangChay ? 'ca đã chốt tới hết ' + thu(d.den) : 'cả tháng') + '</div>' +
      (d.dangChay ? '<div class="lg-bar"><i style="width:' + pt.toFixed(1) + '%"></i><i style="width:' + (100 - pt).toFixed(1) + '%"></i></div>' +
        '<div class="lg-dp"><span>Dự phóng cả tháng <b>' + tr(S.du) + '</b></span><span class="cai">' + thNhan(thLui(d.th, 1)) + ': ' + tr(S.truoc) + ' (' + (ss >= 0 ? '+' : '') + ss + '%)</span></div>' : '') +
      (cns.length > 1 ? '<div class="lg-cn"><span class="cai">Chi nhánh</span><span class="cai r">' + (d.dangChay ? 'Tạm tính' : 'Cả tháng') + '</span><span class="cai r">' + (d.dangChay ? 'Dự phóng' : '') + '</span>' + cns.map(function (c) { var x = d.cn[c]; return '<span>' + c + '</span><span class="r">' + tien(x.tam.tong) + '</span><span class="r">' + (d.dangChay ? tr(x.du.nv) : '') + '</span>'; }).join('') + '</div>' : '') + '</div>';
    // 4. theo người cả tháng
    h += '<details class="the" id="lgTheo"' + (MO.theo ? ' open' : '') + '><summary style="cursor:pointer;color:var(--vang);font-size:14px"><span>Theo người, ' + thNhan(d.th).toLowerCase() + ' (' + d.nguoi.length + ')</span></summary>' + d.nguoi.map(function (p) {
      var o = d.tuan.filter(function (w) { return w.tt !== 'sau'; }).map(function (w) { var k = tt(p.tuan[w.tu], w); return '<i class="' + (k === 'chay' ? '' : k) + '" title="' + e(w.nhan) + '"></i>'; }).join(''), mo = MO[p.ten + p.cn + 'th'];
      return '<div class="lg-ng"><div class="t"><b>' + e(p.ten) + '</b><small>' + e(p.cn) + ' | ' + p.ca + ' ca | ' + p.gio + ' giờ' + (p.thuong ? ' | thưởng ' + tien(p.thuong) : '') + (p.dc ? ' | điều chỉnh ' + (p.dc > 0 ? '+' : '') + tien(p.dc) : '') + ' | ' +
        '<button class="lg-xem" data-mo="' + e(p.ten + p.cn + 'th') + '">' + (mo ? 'ẩn ca' : 'xem ca') + '</button></small></div>' +
        '<div class="s">' + tien(p.tong) + '<small><span class="lg-o">' + o + '</span></small></div>' + (mo ? chiTiet(p) : '') + '</div>';
    }).join('') + '<p class="cai" style="margin:8px 0 0"><span class="lg-o"><i class="ok"></i></span> đã duyệt | <span class="lg-o"><i class="cho"></i></span> chờ duyệt | <span class="lg-o"><i class="doi"></i></span> lương đổi | <span class="lg-o"><i></i></span> tuần đang chạy. Lương gồm giờ ca theo Chốt ca, thưởng và điều chỉnh công.</p></details>';
    $('lgNoi').innerHTML = h;
    $('lgTh').onchange = function () { TH = this.value; khoa(); tai(); };
    if ($('lgCn')) $('lgCn').onchange = function () { CN = this.value; khoa(); tai(); };
    [].forEach.call(document.querySelectorAll('#lgNoi [data-mo]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-mo'); MO[k] = !MO[k]; MO.theo = !!($('lgTheo') && $('lgTheo').open); ve(); }; });
    [].forEach.call(document.querySelectorAll('#lgNoi [data-dc]'), function (b) { b.onclick = function (ev) { ev.preventDefault(); var q = document.querySelector('#segQL [data-q="dyNoi"]'); if (q) q.click(); }; });
    [].forEach.call(document.querySelectorAll('#lgNoi [data-d]'), function (b) {
      b.onclick = function () { var v = vs[+b.getAttribute('data-d')]; gui([v], b); };
    });
    if ($('lgTat')) $('lgTat').onclick = function () { var b = this; window.hai(b, 'Bấm lần nữa: duyệt ' + khop.length + ' người', function () { gui(khop, b); }); };
  }
  // DOI: tăng khi đổi tháng, chi nhánh. PHIEN: tăng khi đăng xuất. LOI: câu báo duyệt hỏng, giữ lại khi màn vẽ lại (duyệt liền 2 người, người trước xong làm màn tải lại)
  var DOI = 0, PHIEN = 0, LOI = '';
  function gui(ds, b) {
    b.disabled = true; var doi = DOI, phien = PHIEN, ai = ds.length > 1 ? ds.length + ' người của ' + thNhan(D.th).toLowerCase() : ds[0].p.ten + ', ' + ds[0].p.cn + ' tuần ' + ds[0].w.nhan; LOI = ''; if ($('lgBao')) $('lgBao').textContent = '';   // ghi rõ tháng, tuần: đổi sang tháng khác rồi mới hỏng thì vẫn phải báo, kẻo tưởng đã duyệt
    A.nv('luongDuyet', { ds: ds.map(function (v) { return { tu: v.w.tu, ma: v.p.ma, ten: v.p.ten, cn: v.p.cn, so: v.t.tong }; }) }).then(function () {
      if (window.MF_NUT && window.MF_NUT.toast) window.MF_NUT.toast('Đã duyệt ' + ds.length + ' người'); mo();
    }, function (er) { if (phien !== PHIEN) return; LOI = 'Chưa duyệt được ' + ai + '. ' + er.message; if ($('lgBao') && !$('lgNoi').classList.contains('lg-cho')) $('lgBao').textContent = LOI; if (doi === DOI) b.disabled = false;   /* đã sang tháng khác thì đừng mở lại nút cũ */ });
  }
  // đổi tháng, chi nhánh: số đang hiện là của lựa chọn cũ, mờ đi và khoá nút Duyệt tới khi có số mới
  function khoa() { DOI++; LOI = ''; $('lgNoi').classList.add('lg-cho'); [].forEach.call(document.querySelectorAll('#lgNoi button'), function (b) { b.disabled = true; }); if ($('lgBao')) $('lgBao').textContent = 'Đang tải…'; }
  var LAN = 0;
  function tai() {
    if (!$('lgNoi').innerHTML) $('lgNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    var lan = ++LAN, hong = function (t) { $('lgNoi').classList.remove('lg-cho'); $('lgNoi').innerHTML = '<div class="the"><p class="bao">' + e(t) + '</p><button type="button" class="kn2" id="lgLai">Thử lại</button></div>'; $('lgLai').onclick = function () { $('lgNoi').innerHTML = ''; tai(); }; };
    A.nv('luong', { th: TH, cn: CN }).then(function (d) { if (lan !== LAN) return; if (!d || !d.cn || !d.nguoi) return hong('Chưa có dữ liệu lương.'); D = d; TH = d.th; $('lgNoi').classList.remove('lg-cho'); ve(); }, function (er) { if (lan === LAN) hong(er.message); });   // chỉ nhận lần hỏi mới nhất
  }
  function mo() { if (!A || !A.NV || !A.NV.ql) return; tai(); }
  // 02/01/2027 đăng xuất: xoá bảng lương của người vừa dùng máy; trả lời còn đang về thì bỏ (LAN)
  function quen() { LAN++; DOI++; PHIEN++; LOI = ''; D = null; TH = ''; CN = ''; MO = {}; $('lgNoi').innerHTML = ''; $('lgNoi').classList.remove('lg-cho'); $('lgDem').textContent = ''; }
  window.LuongQL = { quen: quen, thang: function (th) { TH = th; CN = ''; if (D) khoa(); }, gan: function (ctx) { A = ctx; }, mo: mo };
})();
