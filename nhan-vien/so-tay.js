// Tab Sổ tay (06/12: bản sơ đồ). Máy chủ: btNV 'soTay' {cn} → { ban: 2, nhom, muc } (nội dung ở may-chu cloudflare/src/so-tay-noi-dung.js).
// Màn đầu: ô tìm + ô chủ đề theo nhóm. Chạm 1 ô → chỉ chủ đề đó, vẽ bằng sơ đồ: bước nối dọc · câu hỏi rẽ nhánh · chuỗi trạng thái · khoản → ô nhập.
// Theo quy tắc Diagram Design: viền mảnh, không đổ bóng, bo ≤ 10px, lưới 4px, chỉ 1–2 chỗ tô vàng mỗi chủ đề. Bản cũ (dòng của tab Sheets) vẫn vẽ được.
(function () {
  var A = null, CN = '', XEM = null, TIM = '', D = null, $ = function (i) { return document.getElementById(i); };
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
    '.sd-ghi{font-size:13px;line-height:20px;color:var(--sd-phu);margin:0 0 8px}';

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
      h = '<div class="st-mat" style="margin-top:0">' + ds.length + ' chủ đề</div>' + (ds.length ? oChuDe(ds) : '<p class="cai">Không thấy. Thử từ khác, hoặc hỏi quản lý.</p>');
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
    h += '<input class="st-tim" id="stTim" type="search" placeholder="Tìm: két, voucher, khách trễ…" autocomplete="off" value="' + e(TIM) + '"><div id="stLuoi"></div>';
    t.innerHTML = h; luoi();
    $('stTim').oninput = function () { TIM = this.value; luoi(); };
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
    XEM = typeof id === 'string' ? id : null;
    $('tabSoTay').innerHTML = '<p class="cai">Đang tải Sổ tay…</p>'; var coCu = false;
    A.nho('soTay', { cn: CN }, function (d, c) { coCu = coCu || c; ve(d); }).catch(function (er) { if (coCu) return; $('tabSoTay').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  document.addEventListener('click', function (ev) {
    var t = $('tabSoTay'); if (!t || !t.contains(ev.target)) return;
    var b = ev.target.closest('[data-mo],[data-lui],[data-st]'); if (!b) return;
    if (b.hasAttribute('data-st')) { CN = b.getAttribute('data-st'); XEM = null; mo(); return; }
    XEM = b.hasAttribute('data-lui') ? null : b.getAttribute('data-mo'); ve(D);
  });
  window.SoTay = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
