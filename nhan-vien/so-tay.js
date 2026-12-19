// Tab Sổ tay (06/12: bản sơ đồ). Máy chủ: btNV 'soTay' {cn} → { ban: 2, nhom, muc } (nội dung ở may-chu cloudflare/src/so-tay-noi-dung.js).
// Màn đầu: ô hỏi/tìm + ô chủ đề theo nhóm. 20/12 Hỏi Sổ tay: bấm Hỏi → btNV hdHoi (trợ lý đọc Sổ tay; câu chưa có gửi anh Hào duyệt ở /van-phong/), hdDS (câu đã hỏi + Hỏi đáp đã duyệt), hdDG (Rõ rồi / Chưa đúng).
// Màn đầu cũ: ô tìm + ô chủ đề theo nhóm. Chạm 1 ô → chỉ chủ đề đó, vẽ bằng sơ đồ: bước nối dọc · câu hỏi rẽ nhánh · chuỗi trạng thái · khoản → ô nhập.
// Theo quy tắc Diagram Design: viền mảnh, không đổ bóng, bo ≤ 10px, lưới 4px, chỉ 1–2 chỗ tô vàng mỗi chủ đề. Bản cũ (dòng của tab Sheets) vẫn vẽ được.
(function () {
  var A = null, CN = '', XEM = null, TIM = '', D = null, HD = null, KQ = null, DANG = false, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase(); }
  var CSS = '#tabSoTay{--sd-giay:var(--the);--sd-giay2:#171412;--sd-muc:var(--kem);--sd-phu:var(--phu);--sd-ke:var(--vien);--sd-ke2:#4A403B;--sd-nhan:var(--vang);--sd-nhan-nen:rgba(232,176,74,.08)}' +
    '.st-tim{width:100%;box-sizing:border-box;font-size:16px;padding:12px 12px 12px 36px;border-radius:8px;border:1px solid var(--sd-ke);background:var(--sd-giay2) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' fill=\'none\' stroke=\'%23A89E95\' stroke-width=\'1.6\'%3E%3Ccircle cx=\'7\' cy=\'7\' r=\'5\'/%3E%3Cpath d=\'M11 11l4 4\'/%3E%3C/svg%3E") 12px 50%/16px no-repeat;color:var(--sd-muc);margin:0 0 16px}' +
    '.st-mat{font:500 11px/16px ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sd-phu);margin:20px 0 8px}' +
    '.st-o{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.st-o button{all:unset;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;min-height:84px;padding:12px;border:1px solid var(--sd-ke);border-radius:8px;background:var(--sd-giay);cursor:pointer;-webkit-user-select:none;user-select:none;transition:scale .12s ease-out,border-color .12s}' +
    '.st-o button:active{scale:.96}.st-o button:focus-visible{outline:2px solid var(--sd-nhan);outline-offset:2px}' +
    '.st-o b{font-size:15px;line-height:20px;font-weight:600;color:var(--sd-muc);text-wrap:balance}.st-o span{font-size:12px;line-height:16px;color:var(--sd-phu);text-wrap:pretty}' +
    '.st-lui{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:4px;min-height:44px;color:var(--sd-phu);font-size:14px}' +
    '.st-h{font-size:22px;line-height:28px;font-weight:600;color:var(--sd-muc);margin:0 0 4px;text-wrap:balance}.st-tom{font-size:14px;color:var(--sd-phu);margin:0 0 20px}' +
    '.sd{margin:0 0 24px}' +
    /* bước nối dọc */
    '.sd-buoc{list-style:none;margin:0;padding:0}' +
    '.sd li{border-top:0;font-size:inherit}.sd-buoc li{position:relative;display:grid;grid-template-columns:28px 1fr;gap:12px;padding:0 0 12px}' +
    '.sd-buoc li:not(:last-child)::before{content:"";position:absolute;left:13.5px;top:28px;bottom:0;border-left:1px solid var(--sd-ke2)}' +
    '.sd-so{width:28px;height:28px;box-sizing:border-box;border:1px solid var(--sd-ke2);border-radius:6px;display:grid;place-items:center;font:600 12px ui-monospace,"SF Mono",Menlo,monospace;color:var(--sd-muc);background:var(--sd-giay2)}' +
    '.sd-hop{border:1px solid var(--sd-ke);border-radius:8px;padding:8px 12px 12px;background:var(--sd-giay)}' +
    '.sd-the{font:500 10px/16px ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sd-phu)}' +
    '.sd-t{font-size:15px;line-height:20px;font-weight:600;color:var(--sd-muc);text-wrap:pretty}.sd-d{font-size:13px;line-height:20px;color:var(--sd-phu);margin-top:4px;text-wrap:pretty}' +
    '.sd .nhan .sd-hop{border-color:var(--sd-nhan);background:var(--sd-nhan-nen)}.sd .nhan .sd-so{background:var(--sd-nhan);border-color:var(--sd-nhan);color:#1E1A18}.sd .nhan .sd-the{color:var(--sd-nhan)}' +
    /* câu hỏi rẽ nhánh: 1 thân dọc, mỗi nhánh 1 khuỷu vuông bo 8px + mũi tên */
    '.sd-hoi{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--sd-ke2);border-radius:8px;padding:8px 12px;font-size:15px;font-weight:600;color:var(--sd-muc);background:var(--sd-giay2)}' +
    '.sd-hoi::before{content:"?";display:grid;place-items:center;width:20px;height:20px;border-radius:4px;border:1px solid var(--sd-ke2);font:600 12px ui-monospace,Menlo,monospace;color:var(--sd-phu)}' +
    '.sd-nh{list-style:none;margin:0;padding:0 0 0 16px}' +
    '.sd-nh li{position:relative;display:block;padding:8px 0 0 24px}' +
    '.sd-nh li::before{content:"";position:absolute;left:0;top:0;height:28px;width:16px;border-left:1px solid var(--sd-ke2);border-bottom:1px solid var(--sd-ke2);border-bottom-left-radius:8px}' +
    '.sd-nh li:not(:last-child)::after{content:"";position:absolute;left:0;top:20px;bottom:-8px;border-left:1px solid var(--sd-ke2)}' +
    '.sd-nh .mui{position:absolute;left:16px;top:24px;border:4px solid transparent;border-left:6px solid var(--sd-ke2)}' +
    '.sd-nh .nhan .mui{border-left-color:var(--sd-nhan)}.sd-nh .nhan::before{border-color:var(--sd-ke2)}' +
    /* chuỗi trạng thái */
    '.sd-chuoi{list-style:none;margin:0;padding:0}' +
    '.sd-chuoi li{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px solid var(--sd-ke);border-radius:8px;padding:8px 12px;background:var(--sd-giay);margin-bottom:20px}' +
    '.sd-chuoi li:not(:last-child)::after{content:"";position:absolute;left:24px;bottom:-21px;height:14px;border-left:1px solid var(--sd-ke2)}' +
    '.sd-chuoi li:not(:last-child)::before{content:"";position:absolute;left:20.5px;bottom:-21px;border:4px solid transparent;border-top:6px solid var(--sd-ke2);border-bottom:0}' +
    '.sd-chuoi li.nhan{border-color:var(--sd-nhan);background:var(--sd-nhan-nen)}.sd-chuoi .ai{font-size:12px;color:var(--sd-phu);text-align:right}' +
    /* khoản → ô */
    '.sd-ghep{border:1px solid var(--sd-ke);border-radius:8px;overflow:hidden}' +
    '.sd-ghep>div{display:grid;grid-template-columns:1fr 16px minmax(0,.9fr);gap:8px;align-items:center;padding:8px 12px;border-top:1px solid var(--sd-ke);font-size:13px;line-height:20px;color:var(--sd-muc)}' +
    '.sd-ghep>div:first-child{border-top:0;background:var(--sd-giay2)}.sd-ghep>div:first-child span{font:500 10px/16px ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sd-phu)}' +
    '.sd-ghep i{font-style:normal;color:var(--sd-phu);text-align:center}.sd-ghep b{font-weight:600;border:1px solid var(--sd-ke2);border-radius:4px;padding:2px 8px;justify-self:start}' +
    /* lời thoại, cảnh báo, ghi chú */
    '.sd-loi{font:italic 16px/24px Georgia,"Times New Roman",serif;color:var(--sd-muc);border-left:2px solid var(--sd-ke2);padding:0 0 0 12px;margin:0 0 12px;text-wrap:pretty}' +
    '.sd-canh{border:1px solid rgba(240,138,126,.45);border-radius:8px;padding:8px 12px;color:var(--cam);font-size:14px;line-height:20px;font-weight:500}' +
    '.sd-ghi{font-size:13px;line-height:20px;color:var(--sd-phu);margin:0 0 8px}' +
    /* 20/12 Hỏi Sổ tay */
    '.hd-o{display:flex;gap:8px;margin:0 0 8px}.hd-o .st-tim{margin:0;flex:1;min-width:0}.hd-o button{flex:none;min-height:46px;padding:0 16px;border:0;border-radius:8px;background:var(--sd-nhan);color:#141110;font-weight:600;font-size:15px}' +
    '.hd-o button:disabled{opacity:.5}.hd-goi{font-size:12px;color:var(--sd-phu);margin:0 0 16px}' +
    '.hd-the{border:1px solid var(--sd-ke);border-radius:12px;background:var(--sd-giay);padding:12px;margin:0 0 12px;font-size:14px;line-height:20px;color:var(--sd-muc)}' +
    '.hd-the.vang{border-color:rgba(232,176,74,.45)}.hd-hoi{font-weight:600;margin:0 0 6px;text-wrap:pretty}' +
    '.hd-nhan{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sd-phu);margin:0 0 6px}.hd-cham{width:8px;height:8px;border-radius:50%;background:var(--sd-nhan);flex:none}' +
    '.hd-cham.xanh{background:#6FBF7E}.hd-cham.cam{background:var(--cam)}.hd-cham.xam{background:var(--sd-ke2)}' +
    '.hd-the ol{margin:6px 0 4px;padding-left:22px;list-style:decimal}.hd-the li{display:list-item;margin:2px 0;padding:0;border:0;font-size:14px;line-height:20px}' +
    '.hd-cho{display:flex;gap:8px;align-items:center;border:1px solid rgba(232,176,74,.45);background:var(--sd-nhan-nen);border-radius:8px;padding:8px 10px;font-size:13px;margin-top:8px}' +
    '.hd-khach{font:italic 15px/22px Georgia,"Times New Roman",serif;border-left:2px solid var(--sd-ke2);padding-left:10px;margin:6px 0 0}' +
    '.hd-nguon{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px solid var(--sd-ke);margin-top:10px;padding-top:8px;font-size:12px;color:var(--sd-phu)}' +
    '.hd-nguon button{all:unset;cursor:pointer;color:var(--sd-nhan);border:1px solid rgba(232,176,74,.4);border-radius:6px;padding:3px 8px;min-height:24px}' +
    '.hd-nut{display:flex;gap:8px;margin-top:10px}.hd-nut button{flex:1;margin:0;width:auto;min-height:44px;border-radius:8px;border:1px solid var(--sd-ke2);background:transparent;color:var(--sd-muc);font-size:14px}' +
    '.hd-nut button.chinh{background:var(--sd-nhan);border-color:var(--sd-nhan);color:#141110;font-weight:600}' +
    '.hd-faq{border:1px solid var(--sd-ke);border-radius:8px;background:var(--sd-giay);margin:0 0 8px}.hd-faq summary{list-style:none;cursor:pointer;padding:10px 12px;font-size:14px;font-weight:600;color:var(--sd-muc)}' +
    '.hd-faq summary::-webkit-details-marker{display:none}.hd-faq p{margin:0;padding:0 12px 10px;font-size:13px;line-height:20px;color:var(--sd-phu);white-space:pre-wrap}' +
    '.hd-moi{font-size:11px;font-weight:600;color:#141110;background:var(--sd-nhan);border-radius:999px;padding:1px 7px;margin-left:6px}';
  // ---------- 20/12 Hỏi Sổ tay ----------
  var LOAI = { co: ['xanh', 'Có trong Sổ tay'], gap: ['cam', 'Gấp: làm ngay, không chờ duyệt'], chua: ['', 'Chưa có quy định'], ngoai: ['xam', 'Ngoài Sổ tay'] };
  function tenChuDe(id) { var m = D && D.muc && D.muc.filter(function (x) { return x.id === id; })[0]; return m ? m.ten : ''; }
  function theHD(r, day) {
    var x = r.tt === 'xong' ? ['', 'Anh Hào đã trả lời'] : r.tt === 'bo' ? ['xam', 'Đã đóng'] : LOAI[r.loai] || LOAI.chua, h = '';
    h += '<div class="hd-the' + (r.tt === 'xong' && r.moi ? ' vang' : '') + '">';
    if (!day) h += '<div class="hd-hoi">' + e(r.hoi) + '</div>';
    h += '<div class="hd-nhan"><span class="hd-cham ' + x[0] + '"></span>' + e(x[1]) + (r.tt === 'xong' && r.moi ? '<span class="hd-moi">mới</span>' : '') + '</div>';
    if (r.tt === 'xong') h += '<div style="white-space:pre-wrap">' + e(r.anh) + '</div>';
    else if (r.tt === 'bo') h += '<div>' + e(r.dong || 'Câu này không cần trả lời thêm.') + '</div>';
    else {
      if (r.tra_loi) h += '<div>' + e(r.tra_loi) + '</div>';
      if (r.buoc && r.buoc.length) h += '<ol>' + r.buoc.map(function (b) { return '<li>' + e(b) + '</li>'; }).join('') + '</ol>';
      if (r.tt === 'cho') h += '<div class="hd-cho"><span class="hd-cham"></span>Đã gửi anh Hào. Có câu trả lời app sẽ báo em.</div>';
      if (r.tt === 'cho' && r.noi_khach) h += '<div class="st-mat">Bây giờ em nói với khách</div><p class="hd-khach">' + e(r.noi_khach) + '</p>';
    }
    var ng = (r.nguon || []).filter(function (n) { return tenChuDe(n); });
    if (ng.length && r.tt !== 'xong') h += '<div class="hd-nguon">Xem thêm' + ng.map(function (n) { return '<button type="button" data-mo="' + e(n) + '">' + e(tenChuDe(n)) + '</button>'; }).join('') + '</div>';
    if (r.tt === 'da_tra' && r.loai === 'co' && !r.danh_gia) h += '<div class="hd-nut"><button type="button" data-dg="0" data-id="' + r.id + '">Chưa đúng</button><button type="button" class="chinh" data-dg="1" data-id="' + r.id + '">Rõ rồi</button></div>';
    if (r.tt === 'da_tra' && r.loai === 'gap') h += '<div class="hd-nut"><button type="button" class="chinh" data-suco>Báo sự cố</button></div>';
    return h + '</div>';
  }
  function veHD() {
    var o = $('stHD'); if (!o) return;
    var h = '';
    if (KQ) h += theHD(KQ);
    var cua = ((HD && HD.cua) || []).filter(function (r) { return !KQ || r.id !== KQ.id; });
    var noi = cua.filter(function (r) { return r.tt === 'cho' || (r.tt === 'xong' && r.moi); }).concat(cua.filter(function (r) { return !(r.tt === 'cho' || (r.tt === 'xong' && r.moi)); })).slice(0, KQ ? 2 : 3);
    if (noi.length) h += '<div class="st-mat">Câu em đã hỏi</div>' + noi.map(function (r) { return theHD(r); }).join('');
    var faq = (HD && HD.faq) || [];
    if (faq.length) h += '<div class="st-mat">Hỏi đáp đã duyệt</div>' + faq.slice(0, 30).map(function (f) { return '<details class="hd-faq"><summary>' + e(f.hoi) + '</summary><p>' + e(f.tra) + '</p></details>'; }).join('');
    o.innerHTML = h;
  }
  function taiHD() {
    if (!A || !A.nv) return;
    A.nv('hdDS', { cn: CN, doc: 1 }).then(function (d) { HD = d; veHD(); }, function () { });
  }
  function hoi() {
    var i = $('stTim'), q = (i && i.value || '').trim();
    if (DANG) return; if (q.length < 4) { if (i) i.focus(); return; }
    DANG = true; var n = $('stHoi'); if (n) { n.disabled = true; n.textContent = 'Đang hỏi…'; }
    A.nv('hdHoi', { cn: CN, hoi: q }).then(function (r) { KQ = r; TIM = ''; if (i) i.value = ''; luoi(); veHD(); taiHD(); }, function (er) { if (window.MF_NUT) window.MF_NUT.bao(er.message); else alert(er.message); })
      .then(function () { DANG = false; var b = $('stHoi'); if (b) { b.disabled = false; b.textContent = 'Hỏi'; } });
  }

  function buoc(k) {
    return '<ol class="sd sd-buoc">' + k.ds.map(function (x, i) {
      return '<li class="' + (x.nhan ? 'nhan' : '') + '"><span class="sd-so">' + (i + 1) + '</span><div class="sd-hop">' + (x.o ? '<div class="sd-the">' + e(x.o) + '</div>' : '') +
        '<div class="sd-t">' + e(x.t) + '</div>' + (x.d ? '<div class="sd-d">' + e(x.d) + '</div>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }
  function re(k) {
    return '<div class="sd"><div class="sd-hoi">' + e(k.hoi) + '</div><ul class="sd-nh">' + k.nhanh.map(function (x) {
      return '<li class="' + (x.nhan ? 'nhan' : '') + '"><span class="mui"></span><div class="sd-hop"><div class="sd-t">' + e(x.neu) + '</div><div class="sd-d">' + e(x.thi) + '</div></div></li>';
    }).join('') + '</ul></div>';
  }
  function chuoi(k) {
    return '<div class="sd">' + (k.dau ? '<div class="st-mat" style="margin-top:0">' + e(k.dau) + '</div>' : '') + '<ol class="sd-chuoi">' + k.ds.map(function (x) {
      return '<li class="' + (x.nhan ? 'nhan' : '') + '"><span class="sd-t">' + e(x.t) + '</span><span class="ai">' + e(x.ai || '') + '</span></li>';
    }).join('') + '</ol></div>';
  }
  function ghep(k) {
    var h = k.dau ? '<div><span>' + e(k.dau[0]) + '</span><i></i><span>' + e(k.dau[1]) + '</span></div>' : '';
    return '<div class="sd sd-ghep">' + h + k.ds.map(function (r) { return '<div><span>' + e(r[0]) + '</span><i>→</i><b>' + e(r[1]) + '</b></div>'; }).join('') + '</div>';
  }
  function khoi(k) {
    if (k.k === 'buoc') return buoc(k);
    if (k.k === 're') return re(k);
    if (k.k === 'chuoi') return chuoi(k);
    if (k.k === 'ghep') return ghep(k);
    if (k.k === 'loi') return '<p class="sd-loi">' + e(k.t) + '</p>';
    if (k.k === 'canh') return '<div class="sd sd-canh">' + e(k.t) + '</div>';
    return '<p class="sd-ghi">' + e(k.t) + '</p>';
  }
  function chu(m) { if (!m._c) m._c = bo([m.ten, m.tom, m.tu, JSON.stringify(m.khoi)].join(' ')); return m._c; }
  function oChuDe(ds) { return '<div class="st-o">' + ds.map(function (m) { return '<button type="button" data-mo="' + e(m.id) + '"><b>' + e(m.ten) + '</b><span>' + e(m.tom || '') + '</span></button>'; }).join('') + '</div>'; }
  function luoi() {
    var q = bo(TIM.trim()), h = '';
    if (q) {
      var ds = D.muc.filter(function (m) { return q.split(/\s+/).every(function (w) { return chu(m).indexOf(w) >= 0; }); });
      h = '<div class="st-mat" style="margin-top:0">' + ds.length + ' chủ đề</div>' + (ds.length ? oChuDe(ds) : '<p class="cai">Không thấy chủ đề nào. Bấm Hỏi để hỏi trợ lý.</p>');
    } else D.nhom.forEach(function (n, i) {
      var ds = D.muc.filter(function (m) { return m.nhom === n.id; }); if (!ds.length) return;
      h += '<div class="st-mat"' + (i ? '' : ' style="margin-top:0"') + '>' + e(n.ten) + '</div>' + oChuDe(ds);
    });
    $('stLuoi').innerHTML = h;
  }
  function moi() {   // bản sơ đồ
    var t = $('tabSoTay'), h = '';
    if (XEM) {
      var m = D.muc.filter(function (x) { return x.id === XEM; })[0];
      if (m) {
        h += '<button type="button" class="st-lui" data-lui>‹ Sổ tay</button><h1 class="st-h">' + e(m.ten) + '</h1>' + (m.tom ? '<p class="st-tom">' + e(m.tom) + '</p>' : '');
        h += m.khoi.map(khoi).join('');
        t.innerHTML = h; window.scrollTo(0, 0); return;
      }
      XEM = null;
    }
    var ds = A.NV.ql ? ['CN1', 'CN2', 'CN3'] : A.NV.cn;
    h = '<h1 style="margin:4px 0 12px">Sổ tay</h1>';
    if (ds.length > 1) h += '<div class="seg" style="grid-template-columns:repeat(' + ds.length + ',1fr);margin-bottom:12px">' + ds.map(function (c) { return '<button type="button" data-st="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + c + '</button>'; }).join('') + '</div>';
    h += '<div class="hd-o"><input class="st-tim" id="stTim" type="search" enterkeyhint="send" placeholder="Hỏi hoặc tìm: két, khách trễ…" autocomplete="off" value="' + e(TIM) + '"><button type="button" id="stHoi">Hỏi</button></div>' +
      '<p class="hd-goi">Gõ câu hỏi rồi bấm Hỏi. Câu chưa có trong Sổ tay sẽ được gửi anh Hào.</p><div id="stHD"></div><div id="stLuoi"></div>';
    t.innerHTML = h; luoi(); veHD();
    $('stTim').oninput = function () { TIM = this.value; luoi(); };
    $('stTim').onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); hoi(); } };
    $('stHoi').onclick = hoi;
  }
  function cu(d) {   // bản cũ: dòng của tab 📖 Sổ tay trên Sheets
    function o(x) {
      var t = e(x.t).replace(/\n/g, '<br>');
      if (x.l && /^https?:\/\//.test(x.l)) t = '<a href="' + e(x.l) + '" target="_blank" rel="noopener" style="color:var(--vang)">' + t + '</a>';
      return x.b ? '<b style="font-weight:600">' + t + '</b>' : t;
    }
    var ds = A.NV.ql ? ['CN1', 'CN2', 'CN3'] : A.NV.cn, h = '<h1 style="margin:4px 0 10px">Sổ tay</h1>';
    if (ds.length > 1) h += '<div class="seg" style="grid-template-columns:repeat(' + ds.length + ',1fr);margin-bottom:12px">' + ds.map(function (c) { return '<button type="button" data-st="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + c + '</button>'; }).join('') + '</div>';
    if (!d.dong || !d.dong.length) h += '<div class="the"><p class="cai">Sổ tay chi nhánh này chưa có trên app.</p></div>';
    else {
      var the = '';
      d.dong.forEach(function (r) {
        var dau = r.length === 1 && r[0].b && r[0].n && r[0].t.length < 80;
        if (dau) { if (the) h += '<div class="the">' + the + '</div>'; the = '<h2>' + e(r[0].t) + '</h2>'; return; }
        the += r.length === 1 ? '<p style="margin:6px 0;font-size:15px;line-height:1.5">' + o(r[0]) + '</p>'
          : '<div style="display:grid;grid-template-columns:repeat(' + Math.min(r.length, 3) + ',minmax(0,1fr));gap:8px;margin:6px 0;font-size:14px;line-height:1.45">' + r.map(function (x) { return '<div>' + o(x) + '</div>'; }).join('') + '</div>';
      });
      if (the) h += '<div class="the">' + the + '</div>';
      h += '<p class="cai">Cập nhật ' + e(d.luc) + '.</p>';
    }
    $('tabSoTay').innerHTML = h;
  }
  function ve(d) { D = d; if (d && d.ban === 2) moi(); else cu(d || {}); }
  function mo(id) {
    if (!A || !A.NV) return;
    if (!document.getElementById('stCss')) { var s = document.createElement('style'); s.id = 'stCss'; s.textContent = CSS; document.head.appendChild(s); }
    if (!CN) CN = (A.NV.dangCa && A.NV.dangCa.cn) || A.NV.cn[0] || 'CN1';
    XEM = typeof id === 'string' ? id : null; KQ = null; taiHD();
    $('tabSoTay').innerHTML = '<p class="cai">Đang tải Sổ tay…</p>'; var coCu = false;
    A.nho('soTay', { cn: CN }, function (d, c) { coCu = coCu || c; ve(d); }).catch(function (er) { if (coCu) return; $('tabSoTay').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  document.addEventListener('click', function (ev) {
    var t = $('tabSoTay'); if (!t || !t.contains(ev.target)) return;
    var g = ev.target.closest('[data-dg],[data-suco]');
    if (g && g.hasAttribute('data-suco')) { window.chonTabNV('tabCa'); var f = $('fSuCo'); if (f && f.classList.contains('an')) $('nSuCo').click(); if (f) f.scrollIntoView({ block: 'center' }); return; }
    if (g) { g.disabled = true; A.nv('hdDG', { id: +g.getAttribute('data-id'), ro: g.getAttribute('data-dg') === '1' }).then(function (r) { if (KQ && KQ.id === r.id) KQ = r; veHD(); taiHD(); }, function (er) { g.disabled = false; if (window.MF_NUT) window.MF_NUT.bao(er.message); }); return; }
    var b = ev.target.closest('[data-mo],[data-lui],[data-st]'); if (!b) return;
    if (b.hasAttribute('data-st')) { CN = b.getAttribute('data-st'); XEM = null; mo(); return; }
    if (b.hasAttribute('data-lui')) { XEM = null; ve(D); return; }
    XEM = b.hasAttribute('data-lui') ? null : b.getAttribute('data-mo'); ve(D);
  });
  window.SoTay = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
