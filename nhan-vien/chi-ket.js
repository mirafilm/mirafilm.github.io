// Chi từ két (10/12, Hào chọn "Làm cả hai"): quản lý (app NV › Quản lý) và admin (/booth/ › Hoá đơn chi) ghi khoản chi tiền mặt lấy từ két.
//  • Trong ca  → gắn đúng ca, trừ vào "két phải còn" của ca đó (giống nút Thêm khoản chi trong Chốt ca).
//  • Ngoài ca  → gắn "Trước Ca x": tiền lấy sau khi ca trước bàn giao, trước khi Ca x nhận két → Ca x nhận ít hơn mà không bị báo lệch.
// Dùng chung 2 trang: ChiKet.mo({ goi: function (lenh, a) → Promise(dữ liệu), xong: function () {} }). Máy chủ: chiKet · chiKetThem · chiKetXoa.
(function () {
  var CA = ['Ca 1', 'Ca 2', 'Ca 3'];
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function soCua(t) { var x = String(t || '').replace(/\D/g, ''); return x === '' ? '' : +x; }
  function cong(d, n) { var p = d.split('-'), x = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return x.toISOString().slice(0, 10); }
  function sau(c) { var i = CA.indexOf(c.ca); return i < 2 ? { ngay: c.ngay, ca: CA[i + 1] } : { ngay: cong(c.ngay, 1), ca: 'Ca 1' }; }
  function truoc(c) { var i = CA.indexOf(c.ca); return i > 0 ? { ngay: c.ngay, ca: CA[i - 1] } : { ngay: cong(c.ngay, -1), ca: 'Ca 3' }; }
  function ngayChu(d, hom) { if (d === hom) return 'hôm nay'; if (d === cong(hom, -1)) return 'hôm qua'; if (d === cong(hom, 1)) return 'ngày mai'; var p = d.split('-'); return p[2] + '/' + p[1]; }
  // nhãn 1 khoản chi trong danh sách: "Trong Ca 2" / "Ngoài ca, trước Ca 3"
  function nhanCa(ca) { return /^Trước /.test(ca) ? 'Ngoài ca, trước ' + ca.slice(6) : ca; }
  var CSS = '.ck-o{position:fixed;inset:0;z-index:60}.ck-nen{position:absolute;inset:0;background:rgba(0,0,0,.5)}' +
    '.ck-the{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;max-height:84vh;overflow:auto;background:var(--the);border:1px solid var(--vien);border-bottom:0;border-radius:18px 18px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom));font-size:14px}' +
    '.ck-dau{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.ck-dau b{font-size:16px}.ck-dong{background:none;border:1px solid var(--vien);color:inherit;border-radius:8px;padding:5px 10px;font:inherit;font-size:13px}' +
    '.ck-the label{display:block;margin:10px 0 4px;font-size:12px;color:var(--phu)}.ck-the input,.ck-the select{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid var(--vien);background:rgba(0,0,0,.25);color:inherit;font:inherit;font-size:16px}' +
    '.ck-seg{display:flex;gap:6px}.ck-seg button{flex:1;padding:8px 0;border-radius:8px;border:1px solid var(--vien);background:none;color:inherit;font:inherit}.ck-seg button.on{border-color:var(--vang);color:var(--vang)}' +
    '.ck-goi{margin:6px 0 0;font-size:12px;color:var(--phu);line-height:1.45}.ck-goi b{color:var(--vang);font-weight:600}.ck-xem{display:block;max-width:120px;margin-top:6px;border-radius:6px}.ck-an{display:none!important}' +
    '.ck-luu{width:100%;margin-top:14px;padding:12px;border:0;border-radius:10px;background:var(--vang);color:#1a1208;font:inherit;font-weight:700}.ck-luu:disabled{opacity:.5}.ck-bao{min-height:18px;margin-top:8px;font-size:13px;color:var(--cam,#F08A7E)}';
  function mo(opt) {
    if (!document.getElementById('ckCss')) { var st = document.createElement('style'); st.id = 'ckCss'; st.textContent = CSS; document.head.appendChild(st); }
    var o = document.createElement('div'); o.className = 'ck-o'; o.innerHTML = '<div class="ck-nen"></div><div class="ck-the"><p class="ck-goi">Đang tải…</p></div>'; document.body.appendChild(o);
    var dong = function () { o.remove(); }; o.firstChild.onclick = dong;
    opt.goi('chiKet', {}).then(function (d) { ve(o, d, opt, dong); }, function (er) { o.lastChild.innerHTML = '<p class="ck-bao">' + e(er.message) + '</p>'; });
  }
  function ve(o, d, opt, dong) {
    var dsCN = Object.keys(d.cn || {}).sort(); if (!dsCN.length) { o.lastChild.innerHTML = '<p class="ck-bao">Chưa có chi nhánh quản lý.</p>'; return; }
    var CN = opt.cn && d.cn[opt.cn] ? opt.cn : dsCN[0], ANH = '', $ = function (i) { return o.querySelector('#' + i); };
    function luaChon() {   // 6 lựa chọn quanh ca hiện tại, mới nhất trên cùng
      var h = d.cn[CN].hienTai, k = sau(h), t1 = truoc(h), t2 = truoc(t1), gui = function (c) { return (d.gui || []).indexOf(CN + '|' + c.ngay + '|' + c.ca) >= 0; };
      var ds = [['truoc', k], ['trong', h], ['truoc', h], ['trong', t1], ['truoc', t1], ['trong', t2]];
      return ds.map(function (x) { var c = x[1], g = gui(c);
        return { loai: x[0], ngay: c.ngay, ca: c.ca, gui: g, nhan: (x[0] === 'trong' ? 'Trong ' + c.ca + ' ' + ngayChu(c.ngay, d.hom) + (g ? ' (đã chốt)' : c === h ? ' (đang chạy)' : '') : 'Ngoài ca, trước ' + c.ca + ' ' + ngayChu(c.ngay, d.hom)) }; });
    }
    function veForm() {
      var lc = luaChon(), mac = lc[1].gui ? 0 : 1;   // ca đang chạy đã chốt (vd sau giờ đóng tiệm) → mặc định "trước ca kế"
      o.lastChild.innerHTML = '<div class="ck-dau"><b>Khoản chi từ két</b><button class="ck-dong" id="ckDong">Đóng</button></div>' +
        (dsCN.length > 1 ? '<div class="ck-seg">' + dsCN.map(function (c) { return '<button type="button" data-cn="' + c + '"' + (c === CN ? ' class="on"' : '') + '>' + c + '</button>'; }).join('') + '</div>' : '<p class="ck-goi" style="margin:0">' + e(CN) + '</p>') +
        '<label for="ckLuc">Lúc chi</label><select id="ckLuc">' + lc.map(function (x, i) { return '<option value="' + i + '"' + (i === mac ? ' selected' : '') + '>' + e(x.nhan) + '</option>'; }).join('') + '</select><p class="ck-goi" id="ckGoi"></p>' +
        '<label for="ckSo">Số tiền</label><input id="ckSo" inputmode="numeric" placeholder="0">' +
        '<label for="ckK">Khoản mục</label><select id="ckK">' + (d.cn[CN].khoan || []).map(function (k) { return '<option>' + e(k) + '</option>'; }).join('') + '</select>' +
        '<label for="ckND">Nội dung</label><input id="ckND" maxlength="200" placeholder="Ví dụ: mua bóng đèn phòng The Pop Art">' +
        '<label for="ckAnh">Ảnh hoá đơn</label><input id="ckAnh" type="file" accept="image/*"><img id="ckXem" class="ck-xem ck-an" alt="">' +
        '<button class="ck-luu" id="ckLuu">Lưu khoản chi</button><div class="ck-bao" id="ckBao"></div>';
      $('ckDong').onclick = dong;
      [].forEach.call(o.querySelectorAll('[data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); veForm(); }; });
      var goi = function () { var x = lc[+$('ckLuc').value];
        $('ckGoi').innerHTML = x.loai === 'trong' ? 'Trừ vào <b>két phải còn</b> của ' + e(x.ca) + '. Ca đó đếm két cuối ca sẽ khớp.' :
          'Tiền lấy từ két sau khi ' + e(truoc(x).ca) + ' bàn giao. ' + e(x.ca) + ' <b>nhận két ít hơn số này</b> mà không bị báo lệch.'; };
      $('ckLuc').onchange = goi; goi();
      $('ckSo').oninput = function () { var x = soCua(this.value); this.value = x === '' ? '' : tien(x); };
      $('ckAnh').onchange = function () {
        var f = this.files && this.files[0]; ANH = ''; $('ckXem').classList.add('ck-an'); if (!f) return;
        var img = new Image(), u = URL.createObjectURL(f);
        img.onload = function () { var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ANH = c.toDataURL('image/jpeg', 0.8); $('ckXem').src = ANH; $('ckXem').classList.remove('ck-an'); URL.revokeObjectURL(u); };
        img.src = u;
      };
      $('ckLuu').onclick = function () {
        var x = lc[+$('ckLuc').value], b = this; b.disabled = true; $('ckBao').textContent = 'Đang lưu…';
        opt.goi('chiKetThem', { cn: CN, loai: x.loai, ngay: x.ngay, ca: x.ca, so: soCua($('ckSo').value), khoan: $('ckK').value, nd: $('ckND').value, anh: ANH })
          .then(function () { dong(); if (opt.xong) opt.xong(); }, function (er) { $('ckBao').textContent = er.message; b.disabled = false; });
      };
    }
    veForm();
  }
  window.ChiKet = { mo: mo, nhanCa: nhanCa };
})();
