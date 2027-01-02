// Tab Hỏi đáp: 21/12 nhóm chat → 21/12 03:14 hỏi riêng (Hào: nhóm chat làm nhân viên ngại hỏi vì lộ danh tính).
// Mỗi nhân viên hỏi riêng với trợ lý, các bạn khác không thấy. Máy chủ (may-chu cloudflare/src/hoi-dap.js):
// hdKenh (câu của mình; quản lý loc 'cho_toi' = câu chờ mình trả lời), hdHoi (trợ lý trả lời theo Sổ tay; chuyện riêng → thẳng anh / QL),
// hdDG (Rõ rồi / Chưa đúng), hdChung (mục "Cả tiệm hay hỏi": câu đã chốt viết lại, không tên, không chi nhánh, từ hôm sau),
// hdGopY (góp ý ẩn danh, 3/ngày), hdTim (tìm không dấu: câu của mình + mục chung), hdTrung (câu ở mục chung giống ý trước khi gửi),
// quản lý: hdGot (AI gọt câu trả lời) → hdTL (gửi), hdChuyen (chuyển anh Hào).
// 22/12 ảnh kèm câu hỏi: nút ảnh / dán (Ctrl+V), ≤ 2 ảnh, thu nhỏ 1280px trên máy (vẽ lại nên mất GPS); xem lại qua /hdh/<id>/<n> (cần phiên), tự xoá sau 30 ngày.
// Mỗi câu trả lời có nút "làm ngay" (danh sách cố định NUT) mở đúng màn hình app + chip Sổ tay mở đúng bước.
(function () {
  var A = null, $ = function (i) { return document.getElementById(i); };
  var DS = {}, LOC = '', HET = false, META = {}, DOI = 0, T = null, TIM = null, CHO = [], DANG = false, MO = false, ST = null, LAN = 0, XEM = 'hoi', CHUNG = null, GY = null, HINH = [], HINH_DOC = 0, HINH_TOI_DA = 2;
  var NHAP_K = 'mfnv_hd_nhap';
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  var NUT = { chot_ca: 'Mở Chốt ca', hoa_don: 'Mở Hoá đơn ở Chốt ca', ma_giam: 'Mở Mã giảm giá', km_cho: 'Mở Khuyến mãi chờ', dang_ky_ca: 'Mở Đăng ký ca', vao_ca: 'Mở Vào ca',
    su_co: 'Báo sự cố ngay', ban_giao: 'Ghi bàn giao ca sau', gui_ql: 'Ghi chú gửi quản lý', thong_bao: 'Mở Bảng thông báo', ql_duyet: 'Mở Cần duyệt', ql_viec: 'Mở Việc quản lý' };
  var IC = {
    tim: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    so: '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
    gui: '<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2-7z"/></svg>',
    toi: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    lui: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    len: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    xuong: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    mo: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>',
    anh: '<svg viewBox="0 0 24 24"><path d="M4 8h3.2l1.6-2.4h6.4L16.8 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    bo: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    khoa: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
  };
  var CSS = '#tabHoiDap button:focus-visible{outline:2px solid var(--vang);outline-offset:2px}#tabHoiDap{--hd-the2:#252020;--hd-ok:#6FBF7E;--hd-xanh:#8FB6D9}' +
    '#tabHoiDap svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}' +
    '.hd-dau{display:flex;align-items:center;gap:8px;margin:4px 0 10px}.hd-dau h1{flex:1;margin:0;font-size:22px;line-height:1.2}.hd-dau h1 span{display:block;font-size:12px;font-weight:400;color:var(--phu);margin-top:2px;letter-spacing:0}' +
    '.hd-tron{all:unset;box-sizing:border-box;width:44px;height:44px;border-radius:10px;background:var(--the);border:1px solid var(--vien);display:grid;place-items:center;color:var(--kem);cursor:pointer}' +
    '.hd-tron:focus-visible,.hd-loc button:focus-visible,.hd-andanh:focus-visible{outline:2px solid var(--vang);outline-offset:2px}' +
    '.hd-loc{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -12px 6px;padding:0 12px 6px}.hd-loc::-webkit-scrollbar{display:none}' +
    '.hd-loc button{all:unset;box-sizing:border-box;flex:none;font-size:13px;padding:0 12px;min-height:34px;display:inline-flex;align-items:center;gap:5px;border-radius:99px;background:var(--the);border:1px solid var(--vien);color:var(--phu);cursor:pointer;white-space:nowrap}' +
    '.hd-loc button.on{background:rgba(232,176,74,.14);border-color:rgba(232,176,74,.5);color:var(--vang)}.hd-loc b{color:var(--kem);font-weight:600}' +
    '.hd-luong{display:flex;flex-direction:column;gap:16px;padding:6px 0 12px}.hd-luong.cc{gap:8px}.hd-luong.cc .hd-hang{margin:0}.hd-luong.cc .hd-tieu{margin:12px 0 0}' +
    '.hd-cu{all:unset;align-self:center;cursor:pointer;font-size:13px;color:var(--phu);border:1px solid var(--vien);border-radius:99px;padding:6px 12px;min-height:20px}' +
    '.hd-ngay{align-self:center;font-size:12px;color:var(--phu);background:var(--the);border:1px solid var(--vien);padding:2px 10px;border-radius:99px}' +
    '.hd-cap{display:flex;flex-direction:column;gap:4px;max-width:88%;scroll-margin:90px 0 140px}.hd-cap.ban{align-self:flex-end;align-items:flex-end}' +
    '.hd-cap.sang .hd-hoi{box-shadow:0 0 0 2px var(--vang)}' +
    '.hd-ai{font-size:12px;color:var(--phu);display:flex;gap:6px;align-items:center;flex-wrap:wrap}.hd-ai b{font-weight:600;color:var(--kem)}' +
    '.hd-cn{font-size:12px;padding:0 5px;border-radius:4px;border:1px solid var(--vien);color:var(--phu);line-height:16px}' +
    '.hd-hoi{background:var(--the);border:1px solid var(--vien);border-radius:14px 14px 14px 4px;padding:9px 12px;font-size:15px;line-height:1.42;white-space:pre-wrap;word-break:break-word;transition:box-shadow .3s}' +
    '.ban .hd-hoi{background:#3A2E1A;border-color:#5A4522;border-radius:14px 14px 4px 14px}' +
    '.hd-dap{margin:2px 0 0 10px;border-left:2px solid var(--vien);padding-left:10px;display:flex;flex-direction:column;gap:6px;align-self:stretch;text-align:left}' +
    '.hd-dap.bot{border-left-color:#2F5A3A}.hd-dap.ql{border-left-color:#35506A}.hd-dap.hao{border-left-color:#6A5020}' +
    '.hd-noi{font-size:14.5px;line-height:1.45;word-break:break-word}.hd-noi p{margin:0 0 4px}.hd-noi ol{margin:3px 0 0;padding-left:20px}.hd-noi li{margin:2px 0;padding:0;border:0;display:list-item;font-size:14.5px}' +
    '.hd-vai{font-size:12px;font-weight:600;display:flex;gap:6px;align-items:center}.hd-vai span{font-weight:400;color:var(--phu)}' +
    '.hd-vai.bot{color:var(--hd-ok)}.hd-vai.ql{color:var(--hd-xanh)}.hd-vai.hao{color:var(--vang)}' +
    '.hd-tt{font-size:12px;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-weight:600;align-self:flex-start}' +
    '.hd-tt.ql{background:rgba(143,182,217,.13);color:var(--hd-xanh)}.hd-tt.hao{background:rgba(232,176,74,.13);color:var(--vang)}' +
    '.hd-tt.gap{background:rgba(240,138,126,.14);color:var(--cam)}.hd-tt.xong{background:rgba(111,191,126,.12);color:var(--hd-ok)}.hd-tt.rieng{background:var(--the);color:var(--phu);border:1px solid var(--vien)}' +
    '.hd-hanh{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}' +
    '.hd-lam{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:600;color:#1A1408;background:var(--vang);border-radius:10px;padding:0 10px 0 12px;min-height:44px}' +
    '.hd-lam svg{width:16px!important;height:16px!important}.hd-lam.do{background:var(--cam);color:#2A0F0B}' +
    '.hd-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--vang);background:rgba(232,176,74,.1);border:1px solid rgba(232,176,74,.35);border-radius:10px;padding:0 12px;min-height:44px;max-width:100%}' +
    '.hd-chip svg{width:15px!important;height:15px!important}.hd-chip span{line-height:1.3;padding:4px 0}' +
    '.hd-duoi{display:flex;gap:6px;align-items:center;flex-wrap:wrap}' +
    '.hd-duoi button{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;color:var(--phu);border:1px solid var(--vien);border-radius:99px;padding:0 14px;min-height:40px;display:inline-flex;align-items:center;gap:5px}' +
    '.hd-duoi button.ok{color:var(--hd-ok);border-color:#2C4A33}.hd-duoi button:disabled{opacity:.5}' +
    '.hd-kt{font-size:12px;line-height:1.4;color:var(--phu);display:flex;gap:6px;align-items:flex-start}.hd-kt svg{margin-top:1px}.hd-kt svg{width:14px!important;height:14px!important}' +
    '.hd-dang{font-size:13px;color:var(--phu);display:flex;align-items:center;gap:8px}' +
    '.hd-cham{display:inline-flex;gap:3px}.hd-cham i{width:5px;height:5px;border-radius:50%;background:var(--hd-ok);animation:hdNhay 1.2s infinite}.hd-cham i:nth-child(2){animation-delay:.2s}.hd-cham i:nth-child(3){animation-delay:.4s}' +
    '@keyframes hdNhay{0%,100%{opacity:.3}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.hd-cham i{animation:none;opacity:.8}}' +
    '.hd-loi{font-size:13px;color:var(--cam);display:flex;gap:8px;align-items:center}.hd-loi button{all:unset;cursor:pointer;color:var(--kem);border:1px solid var(--vien);border-radius:8px;padding:0 10px;min-height:32px;display:inline-flex;align-items:center;background:var(--the)}' +
    '.hd-gon{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;color:var(--phu);display:flex;gap:6px;align-items:center;padding:6px 10px;border:1px dashed var(--vien);border-radius:10px;align-self:flex-start;min-height:36px}.hd-gon svg{width:15px!important;height:15px!important}' +
    '.hd-khach{font-size:14.5px;line-height:1.45;border-left:2px solid var(--vang);padding-left:10px;margin:0}' +
    '.hd-nho{font-size:12px;color:var(--phu)}' +
    /* ô gửi dính đáy, trên thanh nút */
    '.hd-goi{position:sticky;bottom:var(--hd-day,64px);z-index:5;background:var(--nen);border-top:1px solid var(--vien);margin:0 -12px;padding:8px 12px}' +
    'body.dangGo .hd-goi{bottom:0}' +
    '.hd-o{display:flex;gap:8px;align-items:flex-end}' +
    '.hd-o textarea{flex:1;min-height:46px;max-height:140px;margin:0;resize:none;font-size:16px;line-height:1.4;padding:11px 12px;border-radius:12px;background:var(--the)}' +
    '.hd-gui{all:unset;box-sizing:border-box;cursor:pointer;width:46px;height:46px;border-radius:12px;background:var(--vang);display:grid;place-items:center;color:#1A1408;flex:none}.hd-gui:disabled{opacity:.45;cursor:default}' +
    '.hd-chup{margin:0!important;position:relative;width:46px;height:46px;border-radius:12px;background:var(--the);border:1px solid var(--vien);display:grid;place-items:center;color:var(--kem);flex:none;cursor:pointer;box-sizing:border-box;overflow:hidden}' +
    '.hd-chup input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;font-size:0}.hd-chup:focus-within{outline:2px solid var(--vang);outline-offset:2px}.hd-chup.het{opacity:.45}.hd-chup.het input{pointer-events:none}' +
    '.hd-kem{display:flex;gap:12px;padding:6px 0 10px}.hd-kem>span{position:relative;width:68px;height:68px;border-radius:10px;border:1px solid var(--vien);background:var(--the);display:grid;place-items:center}' +
    '.hd-kem img{width:100%;height:100%;object-fit:cover;border-radius:9px;display:block}' +
    '.hd-kem button{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;top:-14px;right:-14px;width:40px;height:40px;display:grid;place-items:center}.hd-kem button i{width:24px;height:24px;border-radius:50%;background:var(--kem);color:#1A1408;display:grid;place-items:center}.hd-kem button svg{width:14px!important;height:14px!important;stroke-width:2.4}.hd-kem button:focus-visible i{outline:2px solid var(--vang);outline-offset:2px}' +
    '.hd-hinh{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}.hd-cap:not(.ban) .hd-hinh{justify-content:flex-start}' +
    '.hd-hinh button{all:unset;box-sizing:border-box;cursor:zoom-in;width:132px;height:132px;border-radius:12px;border:1px solid var(--vien);background:var(--the);overflow:hidden}.hd-hinh button:only-child{width:184px;height:150px}.hd-hinh button:focus-visible{outline:2px solid var(--vang);outline-offset:2px}' +
    '.hd-hinh img{width:100%;height:100%;object-fit:cover;display:block}.hd-hinh .mat{font-size:12.5px;line-height:1.4;color:var(--phu);border:1px dashed var(--vien);border-radius:10px;padding:8px 10px}' +
    '.hd-phong{position:fixed;inset:0;z-index:60;background:rgba(10,8,7,.94);display:grid;place-items:center;overflow:auto;cursor:zoom-out;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}.hd-phong img{max-width:100vw;max-height:100vh;object-fit:contain;display:block}' +
    '.hd-phong button{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;top:calc(12px + env(safe-area-inset-top));right:12px;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;display:grid;place-items:center}.hd-phong button:focus-visible{outline:2px solid var(--vang)}.hd-phong svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}' +
    '.hd-han{font-size:12px;color:var(--phu);margin:5px 2px 0}' +
    /* thẻ câu giống, gọt, bảng riêng */
    '.hd-trung{background:var(--the);border:1px solid #2C4A33;border-radius:14px;padding:12px;margin:0 0 8px;max-height:52vh;overflow:auto}.hd-trung h3{font-size:13.5px;color:var(--hd-ok);font-weight:600;margin:0 0 8px}' +
    '.hd-trung .hd-cap{max-width:100%}' +
    '.hd-nuts{display:flex;gap:8px;margin-top:10px}.hd-nuts button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;text-align:center;font-size:14.5px;font-weight:600;min-height:44px;padding:0 6px;border-radius:10px;border:1px solid var(--vien);background:var(--hd-the2);color:var(--kem);display:grid;place-items:center}' +
    '.hd-nuts button.chinh{background:var(--vang);color:#1A1408;border-color:var(--vang);margin:0;width:auto}.hd-nuts button:disabled{opacity:.5}' +
    '.hd-got{background:var(--the);border:1px solid var(--vien);border-radius:14px;padding:12px;align-self:stretch;max-width:100%}.hd-got h3{font-size:12.5px;font-weight:600;color:var(--phu);margin:0 0 6px}' +
    '.hd-got textarea{margin:0;min-height:84px;font-size:16px}.hd-got textarea[id^=hdGotB]{min-height:150px}.hd-got .canh{font-size:13px;color:var(--cam);margin:8px 0 0}' +
    '.hd-nen{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:30}' +
    '.hd-chan{position:fixed;left:0;right:0;bottom:0;z-index:31;max-width:460px;margin:0 auto;background:#1A1715;border-top:1px solid var(--vien);border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(0,0,0,.6)}' +
    '.hd-chan h3{font-size:17px;margin:0 0 6px}.hd-chan p{font-size:14px;color:var(--phu);line-height:1.45;margin:0}.hd-chan .hd-nuts{flex-direction:column}' +
    '.hd-chan .hd-nuts button.nhe{border:0;background:none;color:var(--phu);font-weight:500}' +
    '.hd-nhay{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top));z-index:20;background:var(--vang);color:#1A1408;font-size:13px;font-weight:600;padding:0 14px;min-height:36px;border-radius:99px;display:flex;gap:6px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.5);white-space:nowrap}' +
    '.hd-nhay.duoi{top:auto;bottom:calc(var(--hd-day,64px) + 96px)}.hd-nhay svg{width:16px!important;height:16px!important}' +
    /* màn trống + tìm */
    '.hd-trong{padding:12px 0 8px}.hd-trong h2{font-size:20px;line-height:1.3;font-weight:650;margin:0}.hd-trong p{font-size:14px;color:var(--phu);line-height:1.5;margin:6px 0 0}' +
    '.hd-tieu{font-size:13px;color:var(--phu);margin:18px 0 8px;font-weight:600}.hd-gioi+.hd-tieu{margin-top:10px}' +
    '.hd-goiy{display:flex;flex-direction:column;gap:8px}.hd-goiy button{all:unset;box-sizing:border-box;cursor:pointer;font-size:14.5px;padding:11px 12px;border:1px solid var(--vien);background:var(--the);border-radius:12px;display:flex;justify-content:space-between;gap:10px;align-items:center;min-height:44px}' +
    '.hd-goiy button{line-height:1.4}.hd-goiy i{font-style:normal;font-size:12px;color:var(--phu);white-space:nowrap}' +
    '.hd-tim{display:flex;gap:8px;align-items:center;background:var(--the);border:1px solid rgba(232,176,74,.5);border-radius:12px;padding:0 12px;margin:0 0 8px}.hd-tim input{border:0;background:none;padding:12px 0;margin:0;outline:none;font-size:16px}' +
    '.hd-dem{font-size:12.5px;color:var(--phu);margin:8px 2px 2px}' +
    '.hd-kq{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;padding:12px 0;border-bottom:1px solid var(--vien)}' +
    '.hd-kq .h{font-size:15px;line-height:1.4}.hd-kq .t{font-size:13.5px;color:var(--phu);margin-top:4px;line-height:1.4}.hd-kq .m{font-size:12px;color:var(--phu);margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.hd-kq mark{background:rgba(232,176,74,.25);color:var(--kem);border-radius:3px;padding:0 2px}' +
    '.hd-mo-kq{padding:8px 0 12px;border-bottom:1px solid var(--vien)}.hd-mo-kq .hd-cap{max-width:100%}' +
    /* hỏi riêng: câu hỏi bên phải, câu trả lời bong bóng bên trái theo màu người trả lời */
    '.hd-seg{display:grid;gap:4px;background:var(--nen);border:1px solid var(--vien);border-radius:12px;padding:4px;margin:0 0 8px}' +
    '.hd-seg button{all:unset;box-sizing:border-box;text-align:center;font-size:14px;min-height:38px;padding:0 4px;border-radius:9px;color:var(--phu);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}' +
    '.hd-seg button.on{background:var(--vien);color:var(--kem);font-weight:600}.hd-seg b{color:var(--vang);font-weight:700}.hd-seg button:focus-visible{outline:2px solid var(--vang);outline-offset:1px}' +
    '.hd-mot{display:flex;flex-direction:column;gap:6px;scroll-margin:90px 0 140px}.hd-mot.sang .hd-hoi{box-shadow:0 0 0 2px var(--vang)}' +
    '.hd-bot{align-self:flex-start;width:92%;display:flex;flex-direction:column;gap:6px}' +
    '.hd-bong{background:var(--the);border:1px solid var(--vien);border-radius:4px 14px 14px 14px;padding:9px 12px;font-size:14.5px;line-height:1.45;word-break:break-word}' +
    '.hd-bong p{margin:0 0 4px}.hd-bong p:last-child{margin:0}.hd-bong ol{margin:3px 0 0;padding-left:20px}.hd-bong li{margin:2px 0;padding:0;border:0;display:list-item;font-size:14.5px}' +
    '.hd-bong.bot{border-color:#2F4A36;background:#1B201B}.hd-bong.ql{border-color:#33475A;background:#1A1E23}.hd-bong.hao{border-color:#5A4522;background:#221C14}.hd-bong.nho{color:var(--phu)}' +
    '.hd-cho{font-size:14.5px;line-height:1.45;border-radius:4px 14px 14px 14px;padding:9px 12px;border:1px solid rgba(232,176,74,.35);background:rgba(232,176,74,.07);color:var(--kem)}.hd-cho.ql{border-color:rgba(143,182,217,.35);background:rgba(143,182,217,.07)}' +
    '.hd-khoa{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:var(--phu);line-height:1.45;padding:9px 11px;border:1px solid var(--vien);border-radius:10px;background:var(--the)}' +
    '.hd-khoa svg{width:16px!important;height:16px!important;color:var(--hd-ok);margin-top:1px}' +
    '.hd-gioi{font-size:13px;color:var(--phu);line-height:1.45;margin:0 0 4px}' +
    '.hd-hang{background:var(--the);border:1px solid var(--vien);border-radius:12px;padding:11px 12px;margin-bottom:8px;display:flex;flex-direction:column;gap:6px;transition:box-shadow .3s;scroll-margin:90px 0 120px}.hd-hang.sang{box-shadow:0 0 0 2px var(--vang)}' +
    '.hd-hang .q{font-size:15px;line-height:1.4;font-weight:600;margin:0}.hd-hang .a{font-size:14px;color:#D9D2C6;line-height:1.45}.hd-hang .a p{margin:0 0 4px}.hd-hang .a ol{margin:2px 0 0;padding-left:20px}.hd-hang .a li{display:list-item;border:0;padding:0;margin:2px 0;font-size:14px}' +
    '.hd-hang .m .hd-tt{align-self:center}.hd-hang .m{margin-top:2px;display:flex;gap:4px 8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--phu)}' +
    '.hd-hang .m button{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;color:var(--phu);border:1px solid var(--vien);border-radius:99px;padding:0 14px;min-height:40px;display:inline-flex;align-items:center;gap:4px;margin-left:auto}.hd-hang .m button.ok{color:var(--hd-ok);border-color:#2C4A33}' +
    '.hd-demn{font-size:12px;color:var(--vang);font-weight:600}' +
    '.hd-andanh{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:12px;align-items:center;width:100%;margin:14px 0 4px;padding:12px;border:1px dashed #4A3F38;border-radius:12px}' +
    '.hd-andanh>span:nth-child(2){flex:1}.hd-andanh b{display:block;font-size:15px}.hd-andanh i{display:block;font-style:normal;font-size:13px;color:var(--phu);margin-top:2px;line-height:1.4}.hd-andanh .hd-tron{width:40px;height:40px;color:var(--hd-ok)}' +
    '.hd-gy h2{font-size:20px;line-height:1.3;font-weight:650;margin:4px 0 0}.hd-gy>p{font-size:14px;color:var(--phu);line-height:1.5;margin:6px 0 0}' +
    '.hd-chips{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0}.hd-chips button{all:unset;box-sizing:border-box;cursor:pointer;font-size:14px;padding:0 12px;min-height:38px;display:inline-flex;align-items:center;border-radius:99px;border:1px solid var(--vien);background:var(--the);color:var(--phu)}' +
    '.hd-chips button.on{color:var(--vang);border-color:rgba(232,176,74,.5);background:rgba(232,176,74,.12)}.hd-chips button:focus-visible{outline:2px solid var(--vang);outline-offset:2px}' +
    '.hd-an{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.hd-gy textarea{margin:12px 0 0;min-height:150px;font-size:16px;line-height:1.5}' +
    '.hd-camket{margin-top:12px;font-size:13px;color:var(--phu);line-height:1.5;padding:10px 12px;border-radius:10px;background:rgba(111,191,126,.07);border:1px solid #2C4A33}.hd-camket b{color:var(--hd-ok)}' +
    '.hd-nutto{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:14px;text-align:center;font-weight:600;font-size:16px;min-height:50px;line-height:50px;border-radius:12px;background:var(--vang);color:#1A1408}.hd-nutto:disabled{opacity:.5;cursor:default}';

  // ---------- tiện ích ----------
  function cnToi() { var N = A.NV; return (N.dangCa && N.dangCa.cn) || (N.cn && N.cn[0]) || (N.qlCN && N.qlCN[0]) || ''; }
  function qlCua(cn) { var N = A.NV; return !!N.ql && (!N.qlCN || !N.qlCN.length || N.qlCN.indexOf(cn) >= 0); }
  function gio(s) { var d = new Date(s * 1000); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ngay(s) {
    var d = new Date(s * 1000), h = new Date(); h.setHours(0, 0, 0, 0);
    var k = Math.round((h - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return k === 0 ? 'Hôm nay' : k === 1 ? 'Hôm qua' : ['Chủ nhật', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()] + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  function thuong(n) { return /^T\d/.test(n) ? n : n.toLowerCase(); }   // giữa dòng: "hôm qua", "T3 29/12"
  function luc(s) { var n = ngay(s); return (n === 'Hôm nay' ? '' : thuong(n) + ' ') + gio(s); }
  function chu(t) {   // chữ trả lời: dòng "1. …" liền nhau → danh sách số
    var dong = String(t || '').split('\n'), h = '', ol = '';
    dong.forEach(function (d) {
      var m = /^\s*\d+[.)]\s+(.*)$/.exec(d);
      if (m) { ol += '<li>' + e(m[1]) + '</li>'; return; }
      if (ol) { h += '<ol>' + ol + '</ol>'; ol = ''; }
      if (d.trim()) h += '<p>' + e(d) + '</p>';
    });
    return h + (ol ? '<ol>' + ol + '</ol>' : '');
  }
  function tenMuc(m) {
    var id = String(m || '').split(':')[0], x = ST && ST.muc && ST.muc.filter(function (y) { return y.id === id; })[0];
    return x ? x.ten : '';
  }
  function taiST() {   // tên chủ đề Sổ tay cho chip (dùng chung bản lưu với tab Sổ tay)
    if (ST) return;
    var c = A.nhoDoc && A.nhoDoc('soTay', { chung: 1 }); if (c && c.muc) ST = c;
    A.nho('soTay', { chung: 1 }, function (d) { ST = d; if (MO) veLuong(); }).catch(function () { });
  }
  function bao(t, ok) { if (window.MF_NUT) window.MF_NUT.bao(t, ok ? true : undefined); else A.bao(t, ok); }

  // ---------- 1 câu hỏi + câu trả lời ----------
  function vaiCua(r) { return r.vai_tl === 'ql' ? 'ql' : r.vai_tl === 'hao' ? 'hao' : 'bot'; }
  function hanh(r) {
    var h = '';
    if (r.nut && NUT[r.nut] && (r.nut.indexOf('ql_') !== 0 || A.NV.ql)) h += '<button type="button" class="hd-lam' + (r.nut === 'su_co' ? ' do' : '') + '" data-lam="' + e(r.nut) + '" data-id="' + r.id + '">' + e(NUT[r.nut]) + IC.toi + '</button>';
    var tm = tenMuc(r.muc);
    if (tm) h += '<button type="button" class="hd-chip" data-muc="' + e(r.muc) + '" data-id="' + r.id + '">' + IC.so + '<span>Sổ tay: ' + e(tm) + '</span></button>';
    return h ? '<div class="hd-hanh">' + h + '</div>' : '';
  }
  function duoi(r) {
    var h = '';
    if (r.tt === 'xong' || (r.tt === 'da_tra' && r.loai !== 'gap')) {
      h += '<button type="button" class="' + (r.toi_ro ? 'ok' : '') + '" data-ro="' + r.id + '"' + (r.toi_ro ? ' disabled' : '') + '>' + (r.toi_ro ? IC.tick.replace('<svg', '<svg style="width:14px;height:14px"') : '') + 'Rõ rồi' + (r.ro > 1 ? ' (' + r.ro + ')' : '') + '</button>';
      if (r.cua_toi && r.vai_tl === 'bot' && r.danh_gia !== 'sai') h += '<button type="button" data-sai="' + r.id + '">Chưa đúng</button>';
    }
    return h ? '<div class="hd-duoi">' + h + '</div>' : '';
  }
  function noiBot(r) { return chu([r.tra_loi].concat((r.buoc || []).map(function (b, i) { return (i + 1) + '. ' + b; })).join('\n')); }
  function ten(v, r) { return v === 'bot' ? 'Trợ lý' : e(r.nguoi_tl || (v === 'hao' ? 'Anh Hào' : 'Quản lý')); }
  function dap(r) {   // câu trả lời: bong bóng bên trái, màu theo người trả lời
    var v = vaiCua(r), h = '';
    if (r.tt === 'dang') return '<div class="hd-bot bot"><div class="hd-dang"><span class="hd-cham"><i></i><i></i><i></i></span>' + dangDoc(r.hinh && r.hinh.length) + '</div></div>';
    if (r.tt === 'bo') return '<div class="hd-bot"><div class="hd-bong nho">Câu này đã đóng' + (r.dong ? ': ' + e(r.dong) : '.') + '</div></div>';
    if (r.tt === 'ngoai') return '<div class="hd-bot bot"><div class="hd-vai bot">Trợ lý</div><div class="hd-bong bot nho">' + e(r.tra_loi || 'Mục này để hỏi việc ở tiệm.') + '</div></div>';
    if (r.tt === 'xong' || r.tt === 'da_tra') {
      var noi = r.tt === 'xong' && r.vai_tl !== 'bot' ? chu(r.anh) : noiBot(r) || chu(r.anh);
      h += '<div class="hd-vai ' + v + '">' + ten(v, r) + (v === 'ql' && r.nguoi_tl !== 'Quản lý' ? '<span>Quản lý</span>' : '') + '<span>' + (r.luc_tl ? gio(r.luc_tl) : '') + '</span></div>';
      if (r.loai === 'gap') h += '<span class="hd-tt gap">Gấp: đã báo quản lý ' + e(r.cn || '') + '</span>';
      h += '<div class="hd-bong ' + v + '">' + noi + '</div>' + hanh(r) + duoi(r);
      if (r.cua_toi && r.cong && r.tt === 'xong') h += '<div class="hd-kt">' + IC.tick + 'Câu này sẽ vào mục Cả tiệm hay hỏi, không kèm tên bạn.</div>';
      return '<div class="hd-bot ' + v + '">' + h + '</div>';
    }
    // đang chờ người trả lời
    var la = r.kenh === 'rieng' ? e(r.tra_loi || 'Câu này là chuyện riêng của bạn nên mình gửi riêng.')
      : r.tt === 'cho_ql' ? 'Việc này quản lý chi nhánh quyết. Mình đã gửi quản lý ' + e(r.cn || '') + ', có câu trả lời app sẽ báo bạn.'
        : 'Sổ tay chưa có câu này. Mình đã gửi anh Hào, có câu trả lời app sẽ báo bạn.';
    if (!r.cua_toi) return '<div class="hd-bot">' + '<span class="hd-tt ' + (r.tt === 'cho_ql' ? 'ql">Chờ bạn trả lời' : 'hao">Đã chuyển anh Hào') + '</span>' + hanh(r) +
      (r.tt === 'cho_ql' && qlCua(r.cn) ? '<div class="hd-nuts" data-tlo="' + r.id + '"><button type="button" data-tl="' + r.id + '" class="chinh">Trả lời</button><button type="button" data-chuyen="' + r.id + '">Chuyển anh Hào</button></div><div id="hdGot' + r.id + '"></div>' : '') + '</div>';
    h += '<div class="hd-vai bot">Trợ lý<span>' + gio(r.luc) + '</span></div>';
    if (r.kenh !== 'rieng' && r.tra_loi && !/^Hôm nay bạn đã hỏi/.test(r.tra_loi)) h += '<div class="hd-bong bot">' + noiBot(r) + '</div>';
    h += '<div class="hd-cho ' + (r.tt === 'cho_ql' ? 'ql' : 'hao') + '">' + la + '</div>';
    if (r.noi_khach && r.cua_toi) h += '<div class="hd-nho">Trong lúc chờ, bạn nói với khách</div><p class="hd-khach">' + e(r.noi_khach) + '</p>';
    h += hanh(r);
    return '<div class="hd-bot bot">' + h + '</div>';
  }
  function hinhHtml(l) {   // ảnh kèm câu (đường dẫn máy chủ hoặc ảnh vừa chọn)
    if (!l || !l.length) return '';
    return '<div class="hd-hinh">' + l.map(function (u, i) { return '<button type="button" data-phong aria-label="Xem ảnh ' + (i + 1) + '"><img src="' + e(u.charAt(0) === '/' ? A.API + u : u) + '" alt="Ảnh kèm câu hỏi"></button>'; }).join('') + '</div>';
  }
  function dangDoc(c) { return c ? 'Trợ lý đang xem ảnh…' : 'Trợ lý đang đọc Sổ tay…'; }
  function cap(r, rieng) {
    var h = '<div class="hd-mot" id="hdC' + (rieng || '') + r.id + '"><div class="hd-cap' + (r.cua_toi ? ' ban' : '') + '">';
    h += '<div class="hd-ai">' + (r.cua_toi ? 'Bạn | ' + luc(r.luc) : r.ten ? '<b>' + e(r.ten) + '</b>' + (r.cn ? '<span class="hd-cn">' + e(r.cn) + '</span>' : '') + luc(r.luc) : 'Một bạn đã hỏi') + '</div>';
    h += hinhHtml(r.hinh) + '<div class="hd-hoi">' + e(r.hoi) + '</div></div>';
    return h + dap(r) + '</div>';
  }
  function capCho(c) {   // câu đang gửi / gửi lỗi (chưa có trên máy chủ)
    return '<div class="hd-mot" id="hdT' + c.k + '"><div class="hd-cap ban"><div class="hd-ai">Bạn | ' + gio(c.luc) + '</div>' + hinhHtml(c.hinh) + (c.hoi ? '<div class="hd-hoi">' + e(c.hoi) + '</div>' : '') +
      (c.loi ? '<div class="hd-loi">' + e(c.loi) + '<button type="button" data-lai="' + c.k + '">Gửi lại</button><button type="button" data-xoa="' + c.k + '">Bỏ</button></div></div>'
        : '</div><div class="hd-bot bot"><div class="hd-dang"><span class="hd-cham"><i></i><i></i><i></i></span>' + dangDoc(c.hinh && c.hinh.length) + '</div></div>') + '</div>';
  }
  // 1 dòng ở mục chung (câu viết lại, không tên)
  function hang(r, n) {
    var v = vaiCua(r), tra = r.tt === 'xong' && r.vai_tl !== 'bot' ? chu(r.anh) : noiBot(r) || chu(r.anh);
    return '<div class="hd-hang" id="hdCc' + r.id + '"><p class="q">' + e(r.hoi) + '</p><div class="a">' + tra + '</div>' + hanh(r) +
      '<div class="m">' + (n > 1 ? '<span class="hd-demn">' + n + ' bạn đã hỏi</span>' : '') + '<span class="hd-tt ' + (v === 'bot' ? 'xong' : v) + '">' + (v === 'hao' ? 'Anh Hào trả lời' : v === 'ql' ? 'Quản lý trả lời' : 'Trợ lý trả lời') + '</span>' +
      '<span>' + thuong(ngay(r.luc_tl)) + '</span>' + duoi(r).replace('<div class="hd-duoi">', '').replace(/<\/div>$/, '') + '</div></div>';
  }

  // ---------- luồng hỏi riêng ----------
  function ds() { return Object.keys(DS).map(function (k) { return DS[k]; }).filter(function (r) { return r.cua_toi || r.ten; }).sort(function (a, b) { return a.id - b.id; }); }
  function locOK(r) {
    if (LOC === 'cho_toi') return r.tt === 'cho_ql' && qlCua(r.cn) && !r.cua_toi;
    return r.cua_toi;
  }
  function veLoc() {
    var o = $('hdLoc'); if (!o) return;
    var l = [['hoi', 'Hỏi trợ lý'], ['chung', 'Cả tiệm hay hỏi']];
    if (A.NV.ql) l.splice(1, 0, ['cho_toi', 'Chờ bạn' + (META.cho_toi ? ' <b>' + META.cho_toi + '</b>' : '')]);
    var on = XEM === 'chung' ? 'chung' : LOC === 'cho_toi' ? 'cho_toi' : 'hoi';
    o.style.gridTemplateColumns = 'repeat(' + l.length + ',1fr)';
    o.innerHTML = l.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (on === x[0]) + '" data-xem="' + x[0] + '" class="' + (on === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('');
  }
  var KHOA = '<div class="hd-khoa">' + IC.khoa + '<span>Chỉ bạn thấy câu mình hỏi. Trợ lý chưa trả lời được thì anh Hào trả lời. Việc ca ở chi nhánh như đổi ca, nghỉ 1 ca thì quản lý chi nhánh trả lời.</span></div>';
  function veLuong() {
    var o = $('hdLuong'); if (!o || XEM !== 'hoi') return;
    o.classList.remove('cc');
    var l = ds().filter(locOK), h = '', nCu = '';
    if (!l.length && !CHO.length) {
      if (LOC === 'cho_toi') { o.innerHTML = '<p class="cai" style="text-align:center;margin:24px 0">Không có câu nào chờ bạn trả lời.</p>'; return; }
      var g = META.goi_y || [];
      o.innerHTML = KHOA + '<div class="hd-trong"><h2>Chưa chắc làm sao? Cứ hỏi.</h2><p>Câu nào cũng được hỏi, kể cả câu bạn nghĩ ai cũng biết. Trợ lý trả lời theo Sổ tay và chỉ luôn chỗ bấm trong app. Máy hay app báo lỗi thì bạn chụp gửi kèm.</p>' +
        (g.length ? '<p class="hd-tieu">Nhiều bạn cũng hỏi</p><div class="hd-goiy">' + g.map(function (x) { return '<button type="button" data-goiy="' + x.id + '">' + e(x.hoi) + (x.n > 1 ? '<i>' + x.n + ' bạn</i>' : '') + '</button>'; }).join('') + '</div>' : '') + '</div>';
      return;
    }
    if (!HET) h += '<button type="button" class="hd-cu" data-cu>Xem câu cũ hơn</button>';
    l.forEach(function (r) { var n = ngay(r.luc); if (n !== nCu) { h += '<span class="hd-ngay">' + n + '</span>'; nCu = n; } h += cap(r); });
    if (CHO.length && LOC !== 'cho_toi') { if (nCu !== 'Hôm nay') h += '<span class="hd-ngay">Hôm nay</span>'; h += CHO.map(capCho).join(''); }
    // giữ ô gọt đang gõ (quản lý) khi vẽ lại
    var giu = {}; [].forEach.call(o.querySelectorAll('[id^=hdGot]'), function (x) { if (x.innerHTML) giu[x.id] = x; });
    o.innerHTML = h;
    Object.keys(giu).forEach(function (k) { var x = $(k); if (x) { x.parentNode.replaceChild(giu[k], x); var n = giu[k].previousElementSibling; if (n && n.hasAttribute('data-tlo')) n.classList.add('an'); } });
  }
  function veHan() { var o = $('hdHan'); if (o) o.textContent = META.con == null ? '' : META.con > 0 ? 'Hôm nay trợ lý còn trả lời bạn ' + META.con + ' câu' : 'Hôm nay bạn đã hỏi đủ ' + (META.toi_da || 15) + ' câu. Câu mới sẽ chuyển quản lý trả lời.'; }
  function gopVao(d, giuMoi) {   // gộp kết quả máy chủ; trả về id câu vừa có câu trả lời mới
    var moi = [];
    (d.ds || []).forEach(function (r) {
      var cu = DS[r.id];
      if (giuMoi && cu && cu.tt !== r.tt && ['xong', 'da_tra'].indexOf(r.tt) >= 0) moi.push(r.id);
      DS[r.id] = r; if (r.sua > DOI) DOI = r.sua;
    });
    ['con', 'toi_da', 'cho_toi', 'chua', 'goi_y'].forEach(function (k) { if (d[k] != null) META[k] = d[k]; });
    return moi;
  }
  function cuoiDay() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160; }
  function xuongDay() { window.scrollTo(0, document.documentElement.scrollHeight); }
  function tai(dau) {
    var a = { loc: LOC }, gan = cuoiDay();
    if (!dau && !LOC && DOI) a.doi = DOI;
    return A.nv('hdKenh', a).then(function (d) {
      if (dau) { DS = {}; DOI = 0; HET = !!d.het; }
      var moi = gopVao(d, !dau);
      if (XEM !== 'hoi') { veLoc(); return; }
      veLoc(); veHan();
      if (TIM) return;
      veLuong();
      if (dau) { xuongDay(); return; }
      var tren = moi.filter(function (id) { var x = $('hdC' + id); return x && x.getBoundingClientRect().bottom < 60; });
      if (tren.length) nhay(tren[tren.length - 1], tren.length + ' câu trả lời mới ở trên', true);
      else if (moi.length && !gan) nhay(moi[moi.length - 1], 'Câu trả lời mới ở dưới', false);
      else if (gan) xuongDay();
    });
  }
  function nhay(id, chuT, len) {
    var o = $('hdNhay'); if (!o) return;
    o.className = 'hd-nhay' + (len ? '' : ' duoi'); o.innerHTML = (len ? IC.len : IC.xuong) + e(chuT); o.setAttribute('data-den', id); o.classList.remove('an');
    clearTimeout(o._t); o._t = setTimeout(function () { o.classList.add('an'); }, 12000);
  }
  function den(id) {
    var x = $('hdC' + id) || $('hdCc' + id); if (!x) return;
    x.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    x.classList.add('sang'); setTimeout(function () { x.classList.remove('sang'); }, 2200);
  }
  function taiCu() {
    var l = ds(); if (!l.length) return;
    var b = document.querySelector('[data-cu]'); if (b) { b.disabled = true; b.textContent = 'Đang tải…'; }
    var h0 = document.documentElement.scrollHeight;
    A.nv('hdKenh', { loc: LOC, truoc: l[0].id }).then(function (d) {
      HET = !!d.het; (d.ds || []).forEach(function (r) { if (!DS[r.id]) DS[r.id] = r; }); veLuong();
      window.scrollBy(0, document.documentElement.scrollHeight - h0);   // giữ chỗ đang đọc
    }, function (er) { bao(er.message); if (b) { b.disabled = false; b.textContent = 'Xem câu cũ hơn'; } });
  }
  function hen() { clearTimeout(T); T = setTimeout(function () { if (!MO || document.hidden) return; (XEM === 'hoi' && !TIM ? tai(false) : Promise.resolve()).catch(function () { }).then(hen); }, 20000); }

  // ---------- Cả tiệm hay hỏi ----------
  function veChung() {
    var o = $('hdLuong'); if (!o) return;
    o.classList.add('cc');
    if (!CHUNG) { o.innerHTML = '<p class="cai" style="text-align:center">Đang tải…</p>'; return; }
    var hay = CHUNG.hay || [], co = {}, h = '<p class="hd-gioi">Câu đã trả lời xong, viết lại gọn, không tên, không chi nhánh. Câu mới hiện từ hôm sau.</p>';
    hay.forEach(function (r) { co[r.id] = 1; DS[r.id] = DS[r.id] || r; });
    var moi = (CHUNG.moi || []).filter(function (r) { DS[r.id] = DS[r.id] || r; return !co[r.id]; });
    if (hay.length) h += '<h3 class="hd-tieu">Hỏi nhiều nhất 30 ngày</h3>' + hay.map(function (r) { return hang(r, r.n); }).join('');
    if (moi.length) h += '<h3 class="hd-tieu">Mới trả lời</h3>' + moi.map(function (r) { return hang(r, 0); }).join('');
    if ((CHUNG.gop || []).length) h += '<h3 class="hd-tieu">Anh Hào trả lời góp ý</h3>' + CHUNG.gop.map(function (g) {
      return '<div class="hd-hang"><p class="q">' + e(g.tieu_de) + '</p><div class="a">' + chu(g.tra_loi) + '</div><div class="m"><span class="hd-tt hao">Góp ý ẩn danh | ' + e(g.chu_de) + '</span><span>' + thuong(ngay(g.luc_tl)) + '</span></div></div>';
    }).join('');
    if (!hay.length && !moi.length && !(CHUNG.gop || []).length) h += '<p class="cai" style="text-align:center;margin:20px 0">Chưa có câu nào. Câu đã trả lời xong sẽ hiện ở đây từ hôm sau.</p>';
    h += '<button type="button" class="hd-andanh" data-gopy><span class="hd-tron" aria-hidden="true">' + IC.khoa + '</span><span><b>Góp ý ẩn danh</b><i>Điều bạn ngại nói trực tiếp. App không gửi tên bạn.</i></span>' + IC.toi + '</button>';
    o.innerHTML = h;
  }
  function taiChung() {
    return A.nv('hdChung', {}).then(function (d) { CHUNG = d; if (XEM === 'chung' && !TIM) veChung(); }, function (er) { if (XEM === 'chung' && !CHUNG) $('hdLuong').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  function moXem(x) {
    var goi = $('hdGoi');
    if (x === 'chung') { XEM = 'chung'; veLoc(); if (goi) goi.classList.add('an'); veChung(); taiChung(); window.scrollTo(0, 0); return; }
    XEM = 'hoi'; if (goi) goi.classList.toggle('an', x === 'cho_toi');
    var doi = (x === 'cho_toi') !== (LOC === 'cho_toi');
    LOC = x === 'cho_toi' ? 'cho_toi' : ''; veLoc();
    if (doi) { DS = {}; DOI = 0; $('hdLuong').innerHTML = '<p class="cai" style="text-align:center">Đang tải…</p>'; tai(true).catch(function (er) { bao(er.message); }); }
    else { veLuong(); xuongDay(); }
  }

  // ---------- góp ý ẩn danh ----------
  var CD = [['ca', 'Ca làm'], ['ql', 'Quản lý'], ['quy_trinh', 'Quy trình, app'], ['do_dung', 'Đồ dùng, máy'], ['khac', 'Khác']];
  function veGopY() {
    var t = $('tabHoiDap'), con = CHUNG && CHUNG.gop_con != null ? CHUNG.gop_con : 3;
    GY = GY || { cd: 'ca', nd: '' };
    t.innerHTML = '<div class="hd-dau"><button type="button" class="hd-tron" data-gy-dong aria-label="Quay lại Cả tiệm hay hỏi">' + IC.lui + '</button><h1>Góp ý ẩn danh</h1></div>' +
      '<div class="hd-gy"><h2>Điều gì làm việc ở tiệm khó hơn?</h2><p>Anh Hào đọc từng góp ý. Trợ lý AI cũng đọc để soạn sẵn câu trả lời, anh Hào duyệt rồi mới đăng ở mục Cả tiệm hay hỏi.</p>' +
      '<div class="hd-chips" role="radiogroup" aria-label="Chủ đề">' + CD.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (GY.cd === x[0]) + '" data-cd="' + x[0] + '" class="' + (GY.cd === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<label class="hd-an" for="hdGyND">Nội dung góp ý</label><textarea id="hdGyND" maxlength="800" placeholder="Viết điều bạn muốn góp ý…">' + e(GY.nd) + '</textarea>' +
      '<div class="hd-camket"><b>Ẩn danh thật.</b> App không gửi tên, email hay chi nhánh của bạn. Anh Hào chỉ thấy nội dung và ngày gửi, sáng hôm sau mới nhận thông báo. Nếu bạn ghi chi tiết riêng như tên mình hay ca cụ thể, người đọc vẫn có thể đoán ra.</div>' +
      '<button type="button" class="hd-nutto" id="hdGyGui"' + (con ? '' : ' disabled') + '>Gửi ẩn danh</button><p class="hd-han" style="text-align:center">' + (con ? 'Hôm nay bạn gửi được thêm ' + con + ' góp ý' : 'Hôm nay bạn đã gửi đủ 3 góp ý, mai gửi tiếp nhé') + '</p></div>';
    var n = $('hdGyND'); n.oninput = function () { GY.nd = n.value; };
    window.scrollTo(0, 0);
  }
  function guiGopY(b) {
    var nd = ($('hdGyND').value || '').trim(); if (nd.length < 6) { bao('Viết góp ý dài hơn một chút.'); $('hdGyND').focus(); return; }
    b.disabled = true; b.textContent = 'Đang gửi…';
    A.nv('hdGopY', { chu_de: GY.cd, nd: nd, ai: 1 }).then(function (r) {
      GY = null; if (CHUNG) CHUNG.gop_con = r.con; bao('Đã gửi. Anh Hào sẽ đọc.', true);
      khung(); moXem('chung');
    }, function (er) { bao(er.message); b.disabled = false; b.textContent = 'Gửi ẩn danh'; });
  }

  // ---------- gửi ----------
  function nhap() { return $('hdNhap'); }
  function coGian() { var t = nhap(); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight + 2) + 'px'; var g = $('hdGui'); if (g) g.disabled = HINH_DOC > 0 || (!HINH.length && t.value.trim().length < 4); }
  // ---------- ảnh kèm câu hỏi ----------
  function veHinh() {
    var o = $('hdKem'); if (!o) return;
    var h = HINH.map(function (u, i) { return '<span><img src="' + u + '" alt="Ảnh ' + (i + 1) + '"><button type="button" data-bo-hinh="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '"><i>' + IC.bo + '</i></button></span>'; }).join('');
    for (var k = 0; k < HINH_DOC; k++) h += '<span class="hd-cham" style="display:grid" aria-label="Đang mở ảnh"><i></i></span>';
    o.innerHTML = h; o.classList.toggle('an', !h);
    var c = $('hdChup'); if (c) c.classList.toggle('het', HINH.length + HINH_DOC >= HINH_TOI_DA);
    var n = nhap(); if (n) n.placeholder = HINH.length ? 'Bạn cần hỏi gì về ảnh?' : 'Hỏi trợ lý…';
    coGian();
  }
  function themHinh(fs) {
    var l = [].filter.call(fs || [], function (f) { return /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name || ''); }), con = HINH_TOI_DA - HINH.length - HINH_DOC;
    if (!l.length) return;
    if (l.length > con) bao('Mỗi câu gửi tối đa ' + HINH_TOI_DA + ' ảnh.');
    l.slice(0, Math.max(0, con)).forEach(function (f) {
      HINH_DOC++; var u = URL.createObjectURL(f), img = new Image();
      var xong = function (d) { HINH_DOC--; URL.revokeObjectURL(u); if (d) HINH.push(d); else bao('Không mở được ảnh này. Bạn chọn ảnh khác hoặc chụp màn hình lại.'); veHinh(); };
      img.onload = function () {
        try {
          var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          var d = c.toDataURL('image/jpeg', 0.82); xong(/^data:image\/jpeg/.test(d) ? d : '');
        } catch (er) { xong(''); }
      };
      img.onerror = function () { xong(''); };
      img.src = u;
    });
    veHinh();
  }
  var TRUOC = null;
  function moPhong(b) {   // xem ảnh to
    dongPhong(); TRUOC = b; var o = document.createElement('div'); o.className = 'hd-phong'; o.id = 'hdPhong'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Ảnh kèm câu hỏi');
    o.innerHTML = '<img src="' + e(b.querySelector('img').src) + '" alt="Ảnh kèm câu hỏi"><button type="button" aria-label="Đóng ảnh">' + IC.bo + '</button>';
    o.onclick = dongPhong; document.body.appendChild(o); o.querySelector('button').focus();
  }
  function dongPhong() { var o = $('hdPhong'); if (!o) return; o.remove(); if (TRUOC && TRUOC.isConnected) TRUOC.focus(); TRUOC = null; }
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') dongPhong(); });
  document.addEventListener('error', function (ev) {   // ảnh đã tự xoá
    var i = ev.target, b = i && i.tagName === 'IMG' && i.closest('#tabHoiDap .hd-hinh button'); if (!b) return;
    var m = document.createElement('div'); m.className = 'mat'; m.textContent = 'Không mở được ảnh. Ảnh tự xoá sau 30 ngày.'; b.parentNode.replaceChild(m, b);
  }, true);

  function luuNhap() { try { localStorage.setItem(NHAP_K, nhap().value); } catch (x) { } }
  function bat() {   // bấm gửi: tìm câu giống ý ở mục chung trước (không tốn lượt), rồi mới gửi
    var t = nhap(), q = t.value.trim(); if (DANG || HINH_DOC || (!HINH.length && q.length < 4)) return;
    if (HINH.length || q.length < 10) return gui(q);   // có ảnh: hỏi thẳng, câu ở mục chung không xem được ảnh
    DANG = true;
    A.nv('hdTrung', { q: q }).then(function (d) {
      DANG = false;
      if (!d.trung) return gui(q);
      var o = $('hdTrung'); DS[d.trung.id] = DS[d.trung.id] || d.trung;
      o.innerHTML = '<div class="hd-trung"><h3>Câu này có trong Cả tiệm hay hỏi</h3>' + hang(d.trung, 0) +
        '<div class="hd-nuts"><button type="button" class="chinh" data-trung-ro="' + d.trung.id + '">Rõ rồi, không hỏi nữa</button><button type="button" data-trung-van>Vẫn hỏi trợ lý</button></div></div>';
      o.classList.remove('an');
    }, function () { DANG = false; gui(q); });
  }
  function gui(q, them) {
    var c = { k: Date.now(), hoi: q, hinh: HINH.slice(), luc: Math.floor(Date.now() / 1000), them: them || {} };
    CHO.push(c); HINH = []; veHinh(); nhap().value = ''; luuNhap(); coGian(); $('hdTrung').classList.add('an');
    veLuong(); xuongDay(); guiMot(c);
  }
  function guiMot(c) {
    c.loi = ''; veLuong();
    A.nv('hdHoi', Object.assign({ cn: cnToi(), hoi: c.hoi }, c.hinh.length ? { anh: c.hinh } : {}, c.them)).then(function (r) {
      CHO = CHO.filter(function (x) { return x !== c; });
      DS[r.id] = r; if (r.sua > DOI) DOI = r.sua; if (META.con) META.con--; veHan(); veLuong(); xuongDay();
      tai(false).catch(function () { });
    }, function (er) {
      c.loi = /Mất kết nối|Failed|network/i.test(er.message) ? 'Chưa gửi được, mạng yếu.' : er.message; veLuong();
    });
  }

  // ---------- quản lý trả lời: gõ tự nhiên → AI gọt → đăng ----------
  function moGot(id) {
    var o = $('hdGot' + id); if (!o) return;
    var n = o.previousElementSibling; if (n) n.classList.add('an');
    o.innerHTML = '<div class="hd-got"><h3>Bạn trả lời</h3><textarea id="hdGotN' + id + '" maxlength="1200" placeholder="Gõ tự nhiên như nhắn tin. AI sẽ gọt gọn, đúng câu hỏi trước khi gửi."></textarea>' +
      '<div class="hd-nuts"><button type="button" data-got-huy="' + id + '">Huỷ</button><button type="button" class="chinh" data-got="' + id + '">Gọt câu trả lời</button></div></div>';
    $('hdGotN' + id).focus();
  }
  function got(id, b) {
    var t = $('hdGotN' + id), v = t && t.value.trim(); if (!v || v.length < 2) { if (t) t.focus(); return; }
    b.disabled = true; b.textContent = 'AI đang gọt…';
    A.nv('hdGot', { id: id, nhap: v }).then(function (g) {
      var o = $('hdGot' + id); o._g = g; o._nhap = v;
      var mau = { id: id, nut: g.nut, muc: g.muc };
      o.innerHTML = '<div class="hd-got"><h3>Bạn gõ</h3><p class="hd-nho" style="margin:0;font-size:13.5px;line-height:1.4">' + e(v) + '</p>' +
        '<h3 style="margin-top:12px">' + (g.khong_got ? 'Bản sẽ gửi (AI đang nghỉ, chưa gọt được)' : 'Bản gọn sẽ gửi, sửa được') + '</h3><textarea id="hdGotB' + id + '" maxlength="900">' + e(g.ban_gon) + '</textarea>' +
        (g.lech ? '<p class="canh">AI thấy câu trả lời chưa đúng câu hỏi: ' + e(g.lech_ly_do || 'thiếu ý chính') + '</p>' : '') + hanh(mau) +
        '<div class="hd-nuts"><button type="button" data-got-lai="' + id + '">Sửa câu gốc</button><button type="button" class="chinh" data-dang="' + id + '">Gửi bản gọn</button></div></div>';
    }, function (er) { bao(er.message); b.disabled = false; b.textContent = 'Gọt câu trả lời'; });
  }
  function dang(id, b) {
    var o = $('hdGot' + id), g = o._g || {}, t = $('hdGotB' + id), v = t && t.value.trim(); if (!v) return;
    b.disabled = true; b.textContent = 'Đang gửi…';
    A.nv('hdTL', { id: id, tra_loi: v, nut: g.nut, muc: g.muc, cau_gon: g.cau_gon }).then(function (r) {
      DS[r.id] = r; o.innerHTML = ''; if (META.cho_toi) META.cho_toi--; bao('Đã gửi câu trả lời.', true);
      veLoc(); tai(true).catch(function () { });
    },
      function (er) { bao(er.message); b.disabled = false; b.textContent = 'Gửi bản gọn'; });
  }

  // ---------- tìm ----------
  function danh(t, tu) {   // tô từ khoá (không dấu) trong chữ có dấu: bỏ dấu từng ký tự giữ nguyên vị trí
    var s = String(t || ''), f = s.split('').map(function (c) { return bo(c).charAt(0) || c; }).join(''), mk = new Array(s.length + 1).join('0').split('');
    (tu || []).forEach(function (w) { var i = -1; while ((i = f.indexOf(w, i + 1)) >= 0) for (var j = i; j < i + w.length; j++) mk[j] = '1'; });
    var h = '', on = false;
    for (var i = 0; i < s.length; i++) { if (mk[i] === '1' && !on) { h += '<mark>'; on = true; } if (mk[i] !== '1' && on) { h += '</mark>'; on = false; } h += e(s[i]); }
    return h + (on ? '</mark>' : '');
  }
  function veTim() {
    var t = $('tabHoiDap');
    t.innerHTML = '<div class="hd-dau"><button type="button" class="hd-tron" data-tim-dong aria-label="Quay lại Hỏi đáp">' + IC.lui + '</button><h1>Tìm trong Hỏi đáp</h1></div>' +
      '<label class="hd-tim">' + IC.tim + '<input id="hdTimO" type="search" enterkeyhint="search" autocomplete="off" placeholder="Gõ không dấu cũng được: doi tien, ket lech…" value="' + e(TIM.q) + '"></label>' +
      '<div class="hd-loc" id="hdTimLoc">' + [['', 'Tất cả'], ['tra', 'Đã trả lời'], ['so_tay', 'Có trong Sổ tay'], ['cua', 'Của bạn']].map(function (x) { return '<button type="button" data-tloc="' + x[0] + '" class="' + (TIM.loc === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div id="hdTimKQ"></div>';
    var i = $('hdTimO'); i.oninput = function () { TIM.q = i.value; clearTimeout(TIM.t); TIM.t = setTimeout(timNgay, 300); };
    i.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); timNgay(); } };
    if (TIM.q) timNgay(); else i.focus();
  }
  function timNgay() {
    var o = $('hdTimKQ'), q = TIM.q.trim(), lan = ++LAN; if (!o) return;
    if (q.length < 2) { o.innerHTML = '<p class="hd-dem">Gõ ít nhất 2 chữ. Tìm trong câu bạn đã hỏi và mục Cả tiệm hay hỏi.</p>'; return; }
    o.innerHTML = '<p class="hd-dem">Đang tìm…</p>';
    A.nv('hdTim', { q: q, loc: TIM.loc }).then(function (d) {
      if (lan !== LAN || !$('hdTimKQ')) return;
      var l = d.ds || []; TIM.ds = l;
      o.innerHTML = '<p class="hd-dem">' + (l.length ? l.length + (l.length >= 40 ? '+' : '') + ' câu, mới nhất trước' : 'Không thấy câu nào. Thử từ khác, hoặc quay lại hỏi trợ lý.') + '</p>' + l.map(function (r) {
        var tra = r.tt === 'xong' && r.anh ? r.anh : r.tra_loi, ai = r.tt === 'xong' || r.tt === 'da_tra' ? (r.nguoi_tl || 'Trợ lý') + ': ' : '';
        var tt = r.tt === 'cho_ql' ? '<span class="hd-tt ql">Chờ quản lý ' + e(r.cn) + '</span>' : r.tt === 'cho' ? '<span class="hd-tt hao">Chờ anh Hào</span>' : r.vai_tl === 'hao' ? '<span class="hd-tt hao">Anh Hào trả lời</span>' : r.vai_tl === 'ql' ? '<span class="hd-tt ql">Quản lý trả lời</span>' : '';
        return '<button type="button" class="hd-kq" data-kq="' + r.id + '"><div class="h">' + danh(r.hoi, d.tu) + '</div><div class="t">' + (tra ? e(ai) + danh(String(tra).slice(0, 160), d.tu) : 'Chưa có câu trả lời') + '</div>' +
          '<div class="m"><span>' + (r.cua_toi ? 'Bạn hỏi, ' + luc(r.luc) : 'Cả tiệm hay hỏi') + '</span>' + tt + '</div></button><div id="hdKqMo' + r.id + '"></div>';
      }).join('');
    }, function (er) { if (lan === LAN) o.innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
  }

  // ---------- nút làm ngay ----------
  function lam(k, id) {
    var r = DS[id] || {}, tab = window.chonTabNV;
    function caCN(fn) {   // Ghi chú, Báo sự cố nằm trong khối "đang trong ca" của tab Ca
      tab('tabCa'); var cnK = $('khoiCN');
      if (cnK && cnK.classList.contains('an')) { bao('Ghi chú và Báo sự cố hiện khi bạn đang trong ca. Vào ca trước, hoặc gọi quản lý.'); return; }
      setTimeout(fn, 30);
    }
    if (k === 'chot_ca' || k === 'hoa_don') tab('tabChot');
    else if (k === 'ma_giam' || k === 'km_cho') { if (window.UuDai.chon) window.UuDai.chon(k === 'km_cho' ? 'km' : 'ma'); tab('tabUuDai'); }
    else if (k === 'dang_ky_ca') tab('tabLich');
    else if (k === 'vao_ca') tab('tabCa');
    else if (k === 'thong_bao') window.MoTB();
    else if (k === 'ql_duyet' || k === 'ql_viec') { tab('tabDuyet'); var b = document.querySelector('#segQL [data-q="' + (k === 'ql_duyet' ? 'dyNoi' : 'vqlNoi') + '"]'); if (b) b.click(); }
    else if (k === 'su_co') caCN(function () {
      var f = $('fSuCo'); if (f.classList.contains('an')) $('nSuCo').click();
      if (!$('sMo').value.trim()) $('sMo').value = r.hoi || '';
      f.scrollIntoView({ block: 'center' });
    });
    else if (k === 'ban_giao' || k === 'gui_ql') caCN(function () {
      var b = document.querySelector('#segGhi [data-l="' + (k === 'gui_ql' ? 'ql' : 'ca') + '"]'); if (b) b.click();
      if ($('fGhi').classList.contains('an')) $('nGhiMo').click();   // 30/12 ô viết đang thu gọn
      $('fGhi').scrollIntoView({ block: 'center' }); $('gND').focus();
    });
  }

  // ---------- khung tab ----------
  function khung() {
    var t = $('tabHoiDap');
    t.innerHTML = '<div class="hd-dau"><h1>Hỏi đáp<span>Hỏi riêng, các bạn khác không thấy</span></h1>' +
      '<button type="button" class="hd-tron" data-tim aria-label="Tìm trong Hỏi đáp">' + IC.tim + '</button><button type="button" class="hd-tron" data-sotay aria-label="Mở Sổ tay">' + IC.so + '</button></div>' +
      '<div class="hd-seg" id="hdLoc" role="tablist" aria-label="Hỏi đáp"></div><div class="hd-luong" id="hdLuong"><p class="cai" style="text-align:center">Đang tải…</p></div>' +
      '<div class="hd-goi" id="hdGoi"><div id="hdTrung" class="an"></div><div class="hd-kem an" id="hdKem"></div><div class="hd-o">' +
      '<label class="hd-chup" id="hdChup">' + IC.anh + '<input type="file" id="hdFile" accept="image/*" multiple aria-label="Thêm ảnh"></label><textarea id="hdNhap" rows="1" maxlength="400" enterkeyhint="send" placeholder="Hỏi trợ lý…" aria-label="Câu hỏi"></textarea>' +
      '<button type="button" class="hd-gui" id="hdGui" aria-label="Gửi câu hỏi" disabled>' + IC.gui + '</button></div><p class="hd-han" id="hdHan"></p></div>' +
      '<button type="button" class="hd-nhay an" id="hdNhay"></button>';
    var n = nhap(); try { n.value = localStorage.getItem(NHAP_K) || ''; } catch (x) { }
    n.oninput = function () { coGian(); luuNhap(); $('hdTrung').classList.add('an'); };
    n.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && window.matchMedia('(hover: hover)').matches) { ev.preventDefault(); bat(); } };
    n.onpaste = function (ev) { var f = ev.clipboardData && ev.clipboardData.files; if (f && f.length) { ev.preventDefault(); themHinh(f); } };
    $('hdFile').onchange = function () { themHinh(this.files); this.value = ''; };
    $('hdGui').onclick = bat;
    veHinh(); veLoc(); veHan();
  }
  function mo() {
    if (!A || !A.NV) return;
    if (!$('hdCss')) { var s = document.createElement('style'); s.id = 'hdCss'; s.textContent = CSS; document.head.appendChild(s); }
    MO = true; TIM = null; GY = null; taiST();
    var c = A.nhoDoc && A.nhoDoc('hdKenh', { loc: '' });
    khung();
    if (XEM === 'chung') { moXem('chung'); tai(true).catch(function () { }).then(hen); return; }
    if (LOC === 'cho_toi') $('hdGoi').classList.add('an');
    if (c && c.ds && !Object.keys(DS).length) { gopVao(c); HET = !!c.het; veLoc(); veHan(); veLuong(); xuongDay(); }
    else if (Object.keys(DS).length) { veLuong(); xuongDay(); }
    tai(true).catch(function (er) { if (!Object.keys(DS).length) window.loiTai($('hdLuong'), er, function () { window.HoiDap.mo(); }); }).then(hen);
    if (LOC === '' && A.nho) A.nho('hdKenh', { loc: '' }).catch(function () { });   // bản lưu để lần sau mở ngay
  }
  function dung() { MO = false; clearTimeout(T); dongPhong(); var o = $('hdNhay'); if (o) o.classList.add('an'); }
  function quayVe(id) { window.chonTabNV('tabHoiDap'); setTimeout(function () { den(id); }, 160); }

  document.addEventListener('visibilitychange', function () { if (MO && !document.hidden && !TIM && XEM === 'hoi') tai(false).catch(function () { }).then(hen); });
  document.addEventListener('click', function (ev) {
    var t = $('tabHoiDap'), b; if (!t || t.classList.contains('an')) return;
    if (ev.target.closest('#hdNhay')) { var nh = $('hdNhay'); nh.classList.add('an'); den(nh.getAttribute('data-den')); return; }
    if (!t.contains(ev.target)) return;
    if ((b = ev.target.closest('[data-xem]'))) { moXem(b.getAttribute('data-xem')); return; }
    if ((b = ev.target.closest('[data-phong]'))) { moPhong(b); return; }
    if ((b = ev.target.closest('[data-bo-hinh]'))) { HINH.splice(+b.getAttribute('data-bo-hinh'), 1); veHinh(); nhap().focus(); return; }
    if (ev.target.closest('[data-gopy]')) { veGopY(); return; }
    if (ev.target.closest('[data-gy-dong]')) { khung(); moXem('chung'); return; }
    if ((b = ev.target.closest('[data-cd]'))) { GY.cd = b.getAttribute('data-cd'); [].forEach.call(document.querySelectorAll('[data-cd]'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); return; }
    if ((b = ev.target.closest('#hdGyGui'))) { guiGopY(b); return; }
    if (ev.target.closest('[data-tim]')) { TIM = { q: '', loc: '' }; veTim(); return; }
    if (ev.target.closest('[data-tim-dong]')) { TIM = null; khung(); if (XEM === 'chung') moXem('chung'); else { if (LOC === 'cho_toi') $('hdGoi').classList.add('an'); veLuong(); xuongDay(); } return; }
    if ((b = ev.target.closest('[data-tloc]'))) { TIM.loc = b.getAttribute('data-tloc'); [].forEach.call(document.querySelectorAll('#hdTimLoc button'), function (x) { x.classList.toggle('on', x === b); }); timNgay(); return; }
    if ((b = ev.target.closest('[data-kq]'))) {
      var id = +b.getAttribute('data-kq'), o = $('hdKqMo' + id), r = (TIM.ds || []).filter(function (x) { return x.id === id; })[0];
      if (o.innerHTML) { o.innerHTML = ''; o.className = ''; return; }
      DS[id] = DS[id] || r; o.className = 'hd-mo-kq'; o.innerHTML = r.cua_toi ? cap(r, 'k') : hang(r, 0); return;
    }
    if (ev.target.closest('[data-sotay]')) { window.chonTabNV('tabSoTay'); return; }
    if ((b = ev.target.closest('[data-goiy]'))) { var gy = +b.getAttribute('data-goiy'); moXem('chung'); taiChung().then(function () { den(gy); }); return; }
    if (ev.target.closest('[data-cu]')) { taiCu(); return; }
    if ((b = ev.target.closest('[data-lam]'))) { lam(b.getAttribute('data-lam'), b.getAttribute('data-id')); return; }
    if ((b = ev.target.closest('[data-muc]'))) {
      var m = b.getAttribute('data-muc').split(':'), qid = b.getAttribute('data-id');
      window.chonTabNV('tabSoTay'); window.SoTay.mo(m[0], +m[1] || 0, function () { quayVe(qid); }); return;
    }
    if ((b = ev.target.closest('[data-ro],[data-sai],[data-trung-ro]'))) {
      var ro = !b.hasAttribute('data-sai'), rid = +(b.getAttribute('data-ro') || b.getAttribute('data-sai') || b.getAttribute('data-trung-ro'));
      var lam2 = function () {
        b.disabled = true;
        A.nv('hdDG', { id: rid, ro: ro }).then(function (r) {
          DS[r.id] = r;
          if (b.hasAttribute('data-trung-ro')) { $('hdTrung').classList.add('an'); nhap().value = ''; luuNhap(); coGian(); bao('Câu này đã có câu trả lời, bạn không cần hỏi lại.', true); }
          if (!ro) bao('Đã chuyển câu này cho anh Hào xem lại.', true);
          if (TIM) { var o2 = $('hdKqMo' + r.id); if (o2 && o2.innerHTML) o2.innerHTML = r.cua_toi ? cap(r, 'k') : hang(r, 0); }
          else if (XEM === 'chung' && CHUNG) { ['hay', 'moi'].forEach(function (k) { (CHUNG[k] || []).forEach(function (x, i) { if (x.id === r.id) CHUNG[k][i] = Object.assign(r, { n: x.n }); }); }); veChung(); }
          else veLuong();
        }, function (er) { b.disabled = false; bao(er.message); });
      };
      if (ro) lam2(); else window.hai(b, 'Bấm lần nữa: gửi anh Hào', lam2);
      return;
    }
    if (ev.target.closest('[data-trung-van]')) { var q = nhap().value.trim(); $('hdTrung').classList.add('an'); if (q) gui(q); return; }
    if ((b = ev.target.closest('[data-lai]'))) { var c = CHO.filter(function (x) { return String(x.k) === b.getAttribute('data-lai'); })[0]; if (c) guiMot(c); return; }
    if ((b = ev.target.closest('[data-xoa]'))) { CHO = CHO.filter(function (x) { return String(x.k) !== b.getAttribute('data-xoa'); }); veLuong(); return; }
    if ((b = ev.target.closest('[data-tl]'))) { moGot(+b.getAttribute('data-tl')); return; }
    if ((b = ev.target.closest('[data-chuyen]'))) {
      var cb = b; window.hai(cb, 'Bấm lần nữa để chuyển', function () {
        cb.disabled = true;
        A.nv('hdChuyen', { id: +cb.getAttribute('data-chuyen') }).then(function (r) { DS[r.id] = r; if (META.cho_toi) META.cho_toi--; veLoc(); veLuong(); bao('Đã chuyển anh Hào.', true); }, function (er) { cb.disabled = false; bao(er.message); });
      });
      return;
    }
    if ((b = ev.target.closest('[data-got]'))) { got(+b.getAttribute('data-got'), b); return; }
    if ((b = ev.target.closest('[data-got-huy]'))) { var gid = b.getAttribute('data-got-huy'), go = $('hdGot' + gid); go.innerHTML = ''; var p = go.previousElementSibling; if (p) p.classList.remove('an'); return; }
    if ((b = ev.target.closest('[data-got-lai]'))) { var lid = +b.getAttribute('data-got-lai'), lo = $('hdGot' + lid), cu = lo._nhap; moGot(lid); $('hdGotN' + lid).value = cu || ''; return; }
    if ((b = ev.target.closest('[data-dang]'))) { dang(+b.getAttribute('data-dang'), b); return; }
  });
  window.HoiDap = { gan: function (ctx) { A = ctx; }, mo: mo, dung: dung };
})();
