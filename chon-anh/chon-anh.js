/* global NHOM */
/* Trang chọn ảnh ghép khung self-booth (mirafilm.vn/chon-anh/#<mã thư mục>). Tách khỏi index.html 30/11/2026.
   29/12: đang gửi in thì khoá mọi thao tác đổi khung, xem khoaGui() và guiHet(). */
var API = 'https://script.google.com/macros/s/AKfycbxl8dBI77yUPkthdDzZ2yw2Yepv1GX-y65FakG1LxUPD45cmOd0tEZO6x-6FVJELPCtPg/exec';
var SVG = MF_KHUNG_SB.svg;  // hình ô tim / đặc biệt – nguồn: cau-hinh/khung-sb.json
// ô theo khung Canva 576x768: x, y, w, h, hình (r/h/s), xoay (1 = ảnh nằm ngang trong khung)
var KHUNG = MF_KHUNG_SB.khung;  // nguồn: cau-hinh/khung-sb.json (một chỗ cho web + PC admin)
// chữ in trên khung đè lên ảnh (lấy từ mẫu Canva, toạ độ theo khung 576×768) – để khách căn ảnh tránh chữ đè mặt
var CHU_KHUNG = MF_KHUNG_SB.chu;
function chuKhungHtml(o, ox, oy, k) {  // ox, oy = góc trên trái của vùng vẽ theo toạ độ khung; k = px trên 1 đơn vị khung
  var ds = (CHU_KHUNG[S.khung] || {})[o]; if (!ds) return '';
  return ds.map(function (d) {
    var p = 'left:' + (d.x - ox) * k + 'px;top:' + (d.y - oy) * k + 'px;';
    if (d.r) return '<i style="position:absolute;background:#efedeb;left:' + (d.r[0] - ox) * k + 'px;top:' + (d.r[1] - oy) * k + 'px;width:' + Math.max(1, d.r[2] * k) + 'px;height:' + Math.max(1, d.r[3] * k) + 'px"></i>';
    if (d.g) return '<i class="gc ' + d.g + '" style="' + p + 'width:' + (d.s || 22) * k + 'px;height:' + (d.s || 22) * k + 'px"></i>';
    return '<span class="gt" style="' + p + 'width:' + d.w * k + 'px;font-size:' + d.f * k + 'px;text-align:' + (d.a || 'left') + ';' + (d.st || '') + '">' + d.t + '</span>';
  }).join('');
}
var S = { b2: false, buoc: 1, khay: 'tim', xl: {}, tach: {}, tachCho: {}, tachLoi: {}, tim: {}, upCho: 0, ganK: {}, snk: null, xem: false, cat: {}, tl: {}, tlCho: {}, mat: {}, matCho: {}, lonCho: {}, ce: null, qr: /[?&]qr=1/.test(location.search), anBar: false, ghep: null, dangLen: false, luc0: Date.now(), f: '', demo: false, ten: '', anh: [], img: {}, khung: 'valentine', act: 0, gan: {}, bw: false, zoom: null, phong: false, lon: {}, xong: null, dangGui: false, daGui: 0, tong: 0, lan: [], het: false };
var NN = (function () { try { var v = localStorage.getItem('mf_lang'); if (v) return v; } catch (e) {} var q = /[?&]lang=(vi|en)/.exec(location.search); if (q) return q[1]; return /^vi/i.test(navigator.language || 'vi') ? 'vi' : 'en'; })();
var TX = {
  vi: { tieude: 'Chọn ảnh ghép khung', o: 'Ô ', tam: 'tấm #', chuaco: 'chưa có ảnh', ngang: ' | nằm ngang',
    mau: 'In màu', td: 'Trắng đen', mau_t: 'in màu', td_t: 'in trắng đen', soTam: ' tấm', bamXem: 'Bấm vào ảnh để phóng to',
    daChon: 'Đã chọn ', kiemTra: 'Kiểm tra lại rồi bấm Gửi', con: 'Còn ', oTrong: ' ô trống', dangGui: 'Đang gửi…', gui: 'Gửi để in',
    chamO: 'Chạm vào ô để chọn | ', dangChon: ' đang chọn', xong: 'Xong', dangCo: ' đang có tấm #', seThay: ', sẽ thay bằng tấm này',
    oDay: 'Tấm này đang ở ', chuyen: ', sẽ chuyển sang ', chum: 'Chụm 2 ngón để phóng to\nVuốt trái/phải để đổi tấm',
    tamH: 'Tấm #', bo: 'Bỏ khỏi ', dat: 'Đặt vào ', dangTai: 'Ảnh của bạn đang được tải lên. Bạn thử mở lại link sau 1–2 phút nhé.',
    khongMo: 'Không mở được link ({0}). Bạn ra quầy để nhân viên hỗ trợ nhé.', duCombo: 'Bạn đã gửi đủ {0} combo', duCombo1: 'Bạn đã gửi đủ 1 combo',
    duComboP: 'Nhân viên đang căn chỉnh và in, bạn ra quầy nhận ảnh nhé.', xongH: 'Ghép ảnh hoàn tất', xongP: 'Tải ảnh ghép khung và ảnh gốc bên dưới. Cảm ơn bạn đã chụp cùng Mirafilm.',
    daGuiC: 'Đã nhận combo {0}/{1}', daGuiL: 'Đã gửi lựa chọn', khung: 'Khung ', conC: 'Bạn còn {0} combo nữa, bấm nút bên dưới để chọn tiếp nhé.', conK: 'Combo sau có thể dùng lại khung {0} với ảnh khác, hoặc đổi khung tuỳ bạn.',
    inNgay: 'Nhân viên đang căn chỉnh và in, bạn ra quầy nhận ảnh nhé.', chonC: 'Chọn ảnh cho combo ', chonThem: 'Chọn thêm combo khác',
    chuaGui: 'Chưa gửi được: {0}. Bạn bấm Gửi lại nhé.', khoaGui: 'Đang gửi ảnh, bạn chờ chút nhé.', xemKhung: 'Xem khung lớn', oTruoc: 'Ô trước', oSau: 'Ô sau', dong: 'Đóng',
    tTruoc: 'Tấm trước', tSau: 'Tấm sau', xemTam: 'Xem tấm ',
    dangLen: 'Đang tải thêm ảnh…', dangLenP: 'Ảnh của bạn đang được tải lên, trang sẽ tự hiện ảnh trong giây lát…', taiGoc: 'Tải ảnh gốc', luuLink: 'Lưu link', alDai: 'Album của bạn: lưu ảnh, góp ý, tích lượt Khách quen', alH: 'Album của bạn', alP: 'Lưu ảnh, xem video hiệu ứng, góp ý cho tiệm và tích lượt Khách quen.', alCho: 'Ảnh lẻ đã có sẵn. Ảnh ghép khung sẽ vào album khi nhân viên chỉnh xong.', alNut: 'Mở album', alXongP: 'Ảnh ghép khung và ảnh gốc đã có trong album. Cảm ơn bạn đã chụp cùng Mirafilm.',
    luuGoiY: 'Lưu link để mở lại trang này sau', daCopy: 'Đã copy link. Dán vào Ghi chú hoặc gửi cho chính bạn, hoặc chụp màn hình trang này.',
    khongCopy: 'Chụp màn hình để giữ link này:', ghepTai: 'Bấm vào ảnh để mở và tải về máy.',
    chinh: 'Chỉnh vị trí', ceGoiY: 'Kéo để dời ảnh | Chụm 2 ngón để phóng to', ceGiua: 'Căn giữa', chamCo: 'Chạm vào ô có ảnh để chỉnh vị trí | ', xemH: 'Kiểm tra trước khi in', xemP: 'Chạm vào ô để chỉnh vị trí ảnh', quayLai: 'Quay lại', daDat: 'Đã đặt tấm #{0} vào {1}', gTach: 'Ô này chỉ giữ người, bỏ phông phía sau. Nên chọn ảnh thấy rõ người.', gChu: 'Ảnh sẽ đè lên chữ MIRAFILM và nằm dưới các dòng chữ nhỏ. Tránh để chữ nhỏ đè lên mặt.', xoay: 'Xoay dọc điện thoại để chọn ảnh', inNgang: ' | ô in nằm ngang', upNut: 'Tải ảnh đã chỉnh lên', upDem: '{0}/{1}', upDay: 'Đã đủ {0} ảnh tải lên', dc: 'Đã chỉnh', dcNho: 'Ảnh nhỏ', dangUp: 'Đang tải lên…', upThem: 'Đã tải lên {0} ảnh đã chỉnh.', upNho: ' {0} ảnh có kích thước nhỏ, in ra có thể không nét.', upQua: 'Mỗi combo tải lên tối đa {0} ảnh.', upLoi: 'Không tải lên được {0} ảnh', upLoiDoc: 'Không đọc được {0} tệp (chỉ nhận ảnh JPG, PNG, HEIC).', dangUpCho: 'Ảnh đang tải lên, chờ chút rồi gửi nhé.', luuAnh: 'Lưu ảnh', luuDang: 'Đang tải ảnh nét', luuBam: 'Bấm để lưu', luuGiu: 'Nhấn giữ ảnh rồi chọn Lưu vào Ảnh', luuXong: 'Đã lưu ảnh nét về máy.', luuXongA: 'Đã lưu. Bạn mở Thư viện ảnh, mục Download để xem.', luuLoi: 'Chưa tải được ảnh nét, bạn thử lại nhé.', taiTim: 'Tải {0} ảnh', tim: 'Thả tim tấm ', xoaUp: 'Xoá ảnh này', daXoa: 'Đã xoá ảnh #{0}.', xoaHoi: 'Xoá ảnh #{0} bạn đã tải lên?', luuY1: 'Ảnh có viền cam là ảnh nhỏ, in ra có thể không nét.', timTrong: 'Thả tim (♡) các ảnh muốn tải về máy trước nhé.', upHd: 'Bạn muốn tự chỉnh ảnh bằng app bên ngoài (Xingtu/Meitu/...)? Bấm vào ảnh, chọn Lưu ảnh, chỉnh xong thì upload lên lại nhé', timH: 'Tải ảnh đã thả tim', timP: 'Bấm Lưu ảnh ở từng tấm để lưu bản gốc về máy.', taiHet: 'Tải tất cả', tai: 'Tải', nhoCanh: 'Ảnh này kích thước nhỏ, in ra có thể không nét.',
    b1H: 'Bước 1/2: Thả tim ảnh bạn thích', b1P: 'Bấm vào từng ảnh để phóng to. Thả tim những tấm bạn thích, qua bước 2 bạn sẽ ghép các ảnh đã thả tim vào khung.', daThich: 'Đã thích {0} tấm', canO: 'Khung có {0} ô', ghepKhung: 'Ghép khung', chonKhung: 'Chọn khung', chonKhungH: 'Bước 2/2: Chọn khung', chonKhungP: 'Mỗi ô cần 1 ảnh, đổi khung lúc nào cũng được', doiKhung: 'Đổi khung', soO: '{0} ô', dangGhepK: '{0}/{1} ô', canOKhoang: 'Khung có {0} đến {1} ô', kiemAnh: 'Kiểm tra ảnh', b2H: 'Bước 2/2: Ghép khung', veB1: 'Chọn ảnh', khayTim: 'Thích: {0}', khayHet: 'Tất cả: {0}', khayTrong: 'Bạn chưa thả tim ảnh nào. Xem Tất cả hoặc quay lại bước 1.', datVao: 'Chọn ảnh ở khay bên dưới', chamO1: 'Chạm vào ô để chỉnh ảnh', doiKhay: 'Chọn ảnh khác ở khay', doiN: 'Đổi ảnh', conO: 'Còn {0} ô trống', duO: 'Đủ ô rồi', xoayN: 'Xoay', latN: 'Lật', boN: 'Bỏ ảnh', tDang: 'Đang xoá phông…', tXem: 'Xoá phông bản xem thử, nhân viên sẽ chỉnh lại', tNV: 'Nhân viên sẽ xoá phông ô này trước khi in', timZ: 'Thả tim', boTimZ: 'Đã thả tim', timGoiY: 'Ảnh thả tim sẽ hiện ở bước ghép khung', daGhep: 'Đã ghép {0}/{1}' },
  en: { tieude: 'Photos & Frame', o: 'Slot ', tam: 'photo #', chuaco: 'empty', ngang: ' | landscape',
    mau: 'Color', td: 'B&W', mau_t: 'color', td_t: 'black & white', soTam: ' photos', bamXem: 'Tap a photo to zoom in',
    daChon: 'Selected ', kiemTra: 'Check, then tap Send', con: '', oTrong: ' slots left', khoaGui: 'Sending your photos, one moment please.', dangGui: 'Sending…', gui: 'Send to print',
    chamO: 'Tap a slot to choose | ', dangChon: ' selected', xong: 'Done', dangCo: ' has photo #', seThay: ' – will be replaced',
    oDay: 'This photo is in ', chuyen: ' – will move to ', chum: 'Pinch to zoom in\nSwipe left/right to change photo',
    tamH: 'Photo #', bo: 'Remove from ', dat: 'Put in ', dangTai: 'Your photos are still uploading. Please reopen the link in 1–2 minutes.',
    khongMo: 'Could not open this link ({0}). Please ask our staff at the counter.', duCombo: 'All {0} combos sent', duCombo1: 'Your combo has been sent',
    duComboP: 'Our staff are adjusting and printing your photos – please collect them at the counter.', xongH: 'Your photos are ready', xongP: 'Download your framed photo and the originals below. Thank you for shooting with Mirafilm.',
    daGuiC: 'Combo {0} of {1} received', daGuiL: 'Selection sent', khung: 'Frame: ', conC: '{0} more combo(s) to go – tap below to continue.', conK: 'You can use the {0} frame again with different photos, or pick another frame.',
    inNgay: 'Our staff are adjusting and printing your photos – please collect them at the counter.', chonC: 'Choose photos for combo ', chonThem: 'Choose another combo',
    chuaGui: 'Not sent: {0}. Please tap Send again.', xemKhung: 'View large frame', oTruoc: 'Previous slot', oSau: 'Next slot', dong: 'Close',
    tTruoc: 'Previous photo', tSau: 'Next photo', xemTam: 'View photo ',
    dangLen: 'More photos uploading…', dangLenP: 'Your photos are uploading – they will appear here in a moment…', taiGoc: 'Download originals', luuLink: 'Save link', alDai: 'Your album: save photos, give feedback, collect loyalty visits', alH: 'Your album', alP: 'Save photos, watch the effect video, tell us how it went and collect loyalty visits.', alCho: 'Your single photos are in the album. The framed photo will be added once our staff finish it.', alNut: 'Open album', alXongP: 'Your framed photo and originals are in your album. Thank you for shooting with Mirafilm.',
    luuGoiY: 'Save this link to reopen the page later', daCopy: 'Link copied. Paste it into Notes or send it to yourself – or take a screenshot of this page.',
    khongCopy: 'Take a screenshot to keep this link:', ghepTai: 'Tap the image to open and download it.',
    chinh: 'Adjust', ceGoiY: 'Drag to move | Pinch to zoom', ceGiua: 'Re-center', chamCo: 'Tap a filled slot to adjust it | ', xemH: 'Check before printing', xemP: 'Tap a slot to adjust its photo', quayLai: 'Back', daDat: 'Photo #{0} placed in {1}', gTach: 'Only people stay in this slot, the background is removed. Pick a photo where everyone is clear.', gChu: 'Your photo covers the MIRAFILM title and sits under the small text. Keep the small text off faces.', xoay: 'Please rotate your phone to portrait', inNgang: ' | printed sideways', upNut: 'Upload edited photos', upDem: '{0}/{1}', upDay: 'All {0} uploads used', dc: 'Edited', dcNho: 'Low res', dangUp: 'Uploading…', upThem: '{0} edited photo(s) uploaded.', upNho: ' {0} photo(s) are low resolution and may print soft.', upQua: 'Up to {0} uploads per combo.', upLoi: 'Could not upload {0} photo(s)', upLoiDoc: 'Could not read {0} file(s) (JPG, PNG or HEIC only).', dangUpCho: 'Photos are still uploading – please wait a moment.', luuAnh: 'Save photo', luuDang: 'Loading full size', luuBam: 'Tap to save', luuGiu: 'Press and hold the photo, then choose Save to Photos', luuXong: 'Full-size photo saved.', luuXongA: 'Saved. Find it in your gallery, under Download.', luuLoi: 'Could not load the full-size photo, please try again.', taiTim: 'Download {0}', tim: 'Heart photo ', xoaUp: 'Delete this photo', daXoa: 'Photo #{0} deleted.', xoaHoi: 'Delete your uploaded photo #{0}?', luuY1: 'Photos with an orange border are low resolution and may print soft.', timTrong: 'Heart (♡) the photos you want to download first.', upHd: 'Want to edit in another app (Xingtu/Meitu/...)? Tap a photo to save it, edit, then upload it back', timH: 'Download hearted photos', timP: 'Tap Save photo on each one to keep the original.', taiHet: 'Download all', tai: 'Download', nhoCanh: 'This photo is small and may print blurry.',
    b1H: 'Step 1/2: Heart your favourites', b1P: 'Tap a photo to zoom in. Heart the ones you like, then add them to your frame in step 2.', daThich: '{0} hearted', canO: 'Frame has {0} slots', ghepKhung: 'Make frame', chonKhung: 'Choose frame', chonKhungH: 'Step 2/2: Choose a frame', chonKhungP: 'One photo per slot. Switch frames anytime.', doiKhung: 'Change', soO: '{0} slots', dangGhepK: '{0}/{1}', canOKhoang: '{0} to {1} slots', kiemAnh: 'Review', b2H: 'Step 2/2: Frame', veB1: 'Photos', khayTim: 'Hearted: {0}', khayHet: 'All: {0}', khayTrong: 'No hearted photos yet. Show All or go back to step 1.', datVao: 'Pick a photo from the tray below', chamO1: 'Tap a slot to adjust', doiKhay: 'Pick another photo below', doiN: 'Change', conO: '{0} slots left', duO: 'All set', xoayN: 'Rotate', latN: 'Flip', boN: 'Remove', tDang: 'Removing background…', tXem: 'Cut-out preview, our staff will refine it', tNV: 'Our staff will cut out this photo before printing', timZ: 'Heart', boTimZ: 'Hearted', timGoiY: 'Hearted photos show up in the frame step', daGhep: '{0}/{1} placed' }
};
// loi tu may chu (tieng Viet) -> tieng Anh
var LOI_EN = [[/Quầy chưa ghi nhận/, 'The counter has not registered this session yet. Please let our staff know – your selection is kept'],
  [/gửi đủ (\d+) combo/, function (m) { return 'You have already sent ' + m[1] + ' combo(s). To print more, ask our staff'; }],
  [/Chưa chọn đủ (\d+)/, function (m) { return 'Please fill all ' + m[1] + ' slots'; }], [/Link không đúng/, 'Invalid link']];
function T(k) { var s = (TX[NN] && TX[NN][k] !== undefined ? TX[NN][k] : TX.vi[k]), a = arguments; return String(s).replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; }); }
function loiDich(m) { if (NN === 'vi') return m; for (var i = 0; i < LOI_EN.length; i++) { var x = String(m).match(LOI_EN[i][0]); if (x) return typeof LOI_EN[i][1] === 'function' ? LOI_EN[i][1](x) : LOI_EN[i][1]; } return m; }
// 23/12: tên khung, thứ tự, khung tạm ẩn (an: true, vd. hết mùa) đều lấy từ cau-hinh/khung-sb.json; ?khung=<id> để xem thử khung đang ẩn
function tenKhung(k) { var K = KHUNG[k]; return K ? (NN === 'vi' ? K.ten : K.ten_en || K.ten) : k; }
var XEM_KHUNG = (/[?&]khung=([a-z0-9_]+)/.exec(location.search) || [])[1] || '';
if (KHUNG[XEM_KHUNG]) { S.khung = XEM_KHUNG; S.daChonK = true; } else if (KHUNG[S.khung].an) S.khung = Object.keys(KHUNG).filter(function (k) { return !KHUNG[k].an; })[0] || S.khung;
function dsKhung() { return Object.keys(KHUNG).filter(function (k) { var g = S.ganK[k]; return !KHUNG[k].an || k === XEM_KHUNG || k === S.khung || !!(g && Object.keys(g.gan || {}).length); }); }   // khung ẩn mà khách đã đặt ảnh dở thì còn nút để quay lại
// 30/12: bước 2 mở bằng lưới khung nhìn đủ cả tờ; ghép rồi thì chỉ còn 1 hàng tên khung + nút Đổi khung. Máy không giữ nút Gửi in thì theo khung của máy chính.
function theoMayChinh() { return !!(window.NHOM && NHOM.footHtml()); }
function luoiKhung() { return dsKhung().every(function (k) { return KHUNG[k].mau; }); }
function daChon() { return !!S.daChonK || Object.keys(S.gan).length > 0; }   // mở lại link, nhận nút Gửi in: đã có ảnh trong khung thì coi như đã chọn khung
// đang dùng khung nào thì khung đó không nằm trong ganK, để gỡ ảnh không dồn số thứ tự 2 lần
function doiKhung(k) { S.ganK[S.khung] = { gan: S.gan, act: S.act }; var g = S.ganK[k]; delete S.ganK[k]; S.khung = k; S.gan = g ? g.gan : {}; S.act = g ? g.act : 0; S.snk = null; }
function khoangO() { var n = dsKhung().map(function (k) { return KHUNG[k].o.length; }); return T('canOKhoang', Math.min.apply(null, n), Math.max.apply(null, n)); }
function luoiHtml() {
  return '<div class="b2w lk"><div class="lkd"><button class="lui" data-k="b1" aria-label="' + T('veB1') + '">' + ic('lui') + '<span>' + T('veB1') + '</span></button><span class="lb">' + T('daThich', dsTim().length) + '</span></div>' +
    '<div class="b1h"><b>' + T('chonKhungH') + '</b><span>' + T('chonKhungP') + '</span></div><div class="lkg">' + dsKhung().map(function (k) {
      var tong = KHUNG[k].o.length, g = k === S.khung ? S.gan : (S.ganK[k] || {}).gan || {}, d = Object.keys(g).filter(function (o) { return +o < tong; }).length;
      return '<button data-mau="' + k + '"' + (k === S.khung && daChon() ? ' class="on"' : '') + '><img alt="" width="360" height="480" src="' + KHUNG[k].mau + '"><b>' + esc(tenKhung(k)) + '</b><small>' + (d ? T('dangGhepK', d, tong) : T('soO', tong)) + '</small></button>';
    }).join('') + '</div></div>';
}
function hangKhungHtml() {
  if (!luoiKhung()) return chonKhungHtml();
  return '<div class="hk"><b>' + esc(tenKhung(S.khung)) + '</b><span>' + T('soO', KHUNG[S.khung].o.length) + '</span></div>' + (theoMayChinh() ? '' : '<button class="dk" data-k="doikhung">' + T('doiKhung') + '</button>');
}
function chonKhungHtml() {
  var ds = dsKhung();
  return '<div class="seg' + (ds.length > 3 ? ' nhieu' : '') + '"' + (ds.length > 3 ? '' : ' style="grid-template-columns:repeat(' + ds.length + ',minmax(0,1fr))"') + '>' +
    ds.map(function (k) { return '<button data-khung="' + k + '" class="' + (k === S.khung ? 'on' : '') + '">' + esc(tenKhung(k)) + '</button>'; }).join('') + '</div>';
}
function vienChonHtml(r, k) {   // khung có lớp in đè: viền báo ô đang chọn vẽ trên cùng, không để hoa văn che mất
  var h = r[4] === 'r' ? [0, 0, 1, 1] : SVG[r[4]][0].split(' ').map(Number), d = r[4] === 'r' ? 'M0 0H1V1H0Z' : SVG[r[4]][1], t = '';
  if (r[5]) { t = 'translate(' + -h[1] + ' ' + (h[0] + h[2]) + ') rotate(-90)'; h = [0, 0, h[3], h[2]]; }
  var p = function (m, w) { return '<path fill="none" stroke="' + m + '" stroke-width="' + w + '" vector-effect="non-scaling-stroke" transform="' + t + '" d="' + d + '"/>'; };
  return '<svg class="vchon" aria-hidden="true" preserveAspectRatio="none" viewBox="' + h.join(' ') + '" style="position:absolute;z-index:3;overflow:visible;pointer-events:none;left:' + r[0] * k + 'px;top:' + r[1] * k + 'px;width:' + r[2] * k + 'px;height:' + r[3] * k + 'px">' + p('#140202', 5) + p('#D4A95E', 2.5) + '</svg>';
}
function trenHtml(K, x, y, k) {  // lớp chữ/hoạ tiết in đè lên ảnh (ảnh PNG trong suốt cả tấm), dời theo góc ô khi phóng to
  return K.tren ? '<img class="tren" alt="" src="' + K.tren + '" style="position:absolute;pointer-events:none;max-width:none;z-index:2;left:' + -x * k + 'px;top:' + -y * k + 'px;width:' + 576 * k + 'px;height:' + 768 * k + 'px">' : '';
}
function doiNN(n, luu) { NN = n; if ($('xoayc')) $('xoayc').textContent = T('xoay'); if (luu) try { localStorage.setItem('mf_lang', n); } catch (e) {} document.documentElement.lang = n; $('tieude').textContent = T('tieude');
  $('nn').innerHTML = '<button data-nn="vi" class="' + (n === 'vi' ? 'on' : '') + '">VI</button><button data-nn="en" class="' + (n === 'en' ? 'on' : '') + '">EN</button>'; if (S.anh.length || S.xong || S.het) ve(); }
var $ = function (id) { return document.getElementById(id); };
var pad = function (n) { return String(n).padStart(2, '0'); };
var oTen = function (i) { return T('o') + pad(i + 1); };
function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function mask(sh, xoay) {
  var h = SVG[sh][0].split(' ').map(Number), d = "<path d='" + SVG[sh][1] + "'/>";
  if (xoay) { d = "<g transform='translate(" + -h[1] + ' ' + (h[0] + h[2]) + ") rotate(-90)'>" + d + '</g>'; h = [0, 0, h[3], h[2]]; }   // ô in nằm ngang: hình ghi theo chiều ảnh, xoay -90° theo trang
  var s = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='" + h.join(' ') + "' preserveAspectRatio='none'>" + d + '</svg>';
  var u = 'url(data:image/svg+xml,' + encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
  return '-webkit-mask:' + u + ' center/100% 100% no-repeat;mask:' + u + ' center/100% 100% no-repeat;';
}
function src(i) { var a = S.anh[i]; return a ? (S.img[a.id] || '') : ''; }

// ---------- tải dữ liệu ----------
function goi(q) { return fetch(API + '?' + q).then(function (r) { return r.json(); }); }
// 23/12 (Hào duyệt): đếm thao tác ẩn danh (chung/dem.js) – chỉ số lượt qua từng bước, không gửi link hay ảnh. Bật: mirafilm.json › dem_thao_tac.chon_anh
var DEM_T1 = null;   // giây lúc sang bước ghép khung lần đầu
function demCA(k) {
  if (!window.DEM || S.demo) return;
  if (window.NHOM && !NHOM.laChinh()) return DEM.buoc('ban');   // bạn cùng nhóm (máy không giữ nút Gửi in): đếm riêng, không làm lệch phễu
  DEM.buoc('mo'); if (k === 'guiloi') DEM.dem(k); else if (k) DEM.buoc(k);
}
function demGhep() { if (DEM_T1 !== null || !window.DEM) return; demCA('ghep'); DEM_T1 = DEM.giay(); if (!S.demo && !(window.NHOM && !NHOM.laChinh())) DEM.khoang('t1_', DEM_T1); }
function demGui() { if (!window.DEM || S.demo) return; if (!S.demDaGui) { S.demDaGui = true; if (DEM_T1 !== null) DEM.khoang('t2_', DEM.giay() - DEM_T1); } demCA('gui'); }
function batDau() {
  doiNN(NN);
  if (window.DEM) DEM.batDau('ca', function () { if (S.demo || !S.anh.length) return false; if (S.demHet) DEM.buoc('xemlai'); else demCA(); return true; });
  S.f = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!S.f || /^demo/.test(S.f)) return demo();
  goi('a=mo&f=' + encodeURIComponent(S.f)).then(function (r) {
    if (!r.ok) throw new Error(r.loi);
    S.ten = r.ten; S.ngay = r.ngay; S.anh = r.anh.concat(chuanUp(r.up)); S.tim = docTim(); S.daGui = r.daGui || 0; S.tong = r.tong || 0; S.lan = r.lan || []; S.ghep = r.ghep || null;
    S.het = S.tong > 0 && S.daGui >= S.tong; S.demHet = S.het;
    S.dangLen = !S.anh.length || r.tuoi < 150;
    if (S.dangLen) setTimeout(capNhat, 15000);
    if (S.het) theoDoiGhep();
    if (S.ghep && S.ghep.length) taiIds(S.ghep.map(function (x) { return x.id; }), 640);
    if (!S.anh.length) { $('main').innerHTML = '<p>' + T('dangLenP') + '</p>'; return; }
    ve();
    thuTruc(function (ok) {
      if (ok) { ganTruc(S.anh.map(function (a) { return a.id; })); ve(); }
      else for (var j = 0; j < 3; j++) taiAnh(j * 6);
      if (window.requestIdleCallback) requestIdleCallback(function () { boDoMat().catch(function () {}); }, { timeout: 8000 });
      else setTimeout(function () { boDoMat().catch(function () {}); }, 4000);   // tải sẵn bộ nhận diện mặt khi rảnh
    });
  }).catch(function (e) { $('main').innerHTML = '<p>' + T('khongMo', esc(loiDich(e.message || e))) + '</p>'; });
}
// ảnh xem trước: ưu tiên lấy thẳng ảnh thu nhỏ của Drive (nhanh, tải song song, có bộ nhớ đệm);
// trình duyệt chặn (Instagram...) hoặc ảnh vừa lên chưa có ảnh thu nhỏ -> lấy qua máy chủ như cũ
var DRV = 'https://drive.google.com/thumbnail?sz=w400&id=';
function thuTruc(xong) {
  if (S.truc !== undefined || S.demo) return xong(!!S.truc);
  var a = S.anh[0], im = new Image(), da = false;
  function kq(ok) { if (da) return; da = true; S.truc = ok; xong(ok); }
  im.onload = function () { kq(im.naturalWidth > 50); };
  im.onerror = function () { kq(false); };
  setTimeout(function () { kq(false); }, 4000);
  im.src = DRV + encodeURIComponent(a.id);
}
function ganTruc(ids) { ids.forEach(function (id) { if (!S.img[id]) S.img[id] = DRV + encodeURIComponent(id); }); }
document.addEventListener('error', function (e) {  // ảnh Drive lỗi -> lấy bản qua máy chủ cho đúng tấm đó
  var t = e.target, u = t && t.tagName === 'IMG' && t.getAttribute('src') || '';
  if (u.indexOf(DRV) !== 0) return;
  var id = decodeURIComponent(u.slice(DRV.length));
  if (t.closest && t.closest('.tile')) t.remove();   // ve() se gan lai anh moi vao o luoi
  if (S.img[id] === u) { delete S.img[id]; S.loiTruc = (S.loiTruc || 0) + 1; taiIds([id], 400); }
}, true);
// tải ảnh xem trước theo lô 6 tấm, 3 lô chạy song song
function taiAnh(tu, lan) {
  var ids = S.anh.slice(tu, tu + 6).map(function (a) { return a.id; });
  if (!ids.length) return;
  goi('a=anh&f=' + encodeURIComponent(S.f) + '&s=400&ids=' + ids.join(',')).then(function (r) {
    Object.keys(r.anh || {}).forEach(function (k) { S.img[k] = r.anh[k]; });
    ve(); taiAnh(tu + 18);
  }).catch(function () { if ((lan || 0) < 3) setTimeout(function () { taiAnh(tu, (lan || 0) + 1); }, 3000); });
}
// ảnh cuối còn đang lên Drive (vừa hết giờ): đọc lại thư mục mỗi 15 giây, tự hiện tấm mới
function capNhat() {
  goi('a=mo&moi=1&f=' + encodeURIComponent(S.f)).then(function (r) {
    if (!r.ok) throw new Error(r.loi);
    var dau = !S.anh.length;
    var moi = r.anh.concat(chuanUp(r.up)).concat(S.anh.filter(function (a) { return a.cho; }));
    if (moi.map(function (a) { return a.id; }).join() !== S.anh.map(function (a) { return a.id; }).join()) ganLai(moi);
    S.dangLen = r.tuoi < 150 && Date.now() - S.luc0 < 600000;
    if (dau && !S.anh.length) { if (S.dangLen) setTimeout(capNhat, 15000); return; }
    if (dau) { var m = $('main'); if (m) m.remove(); }
    var thieu = S.anh.filter(function (a) { return !S.img[a.id]; }).map(function (a) { return a.id; });
    if (S.truc) ganTruc(thieu); else taiIds(thieu, 400);
    ve();
    if (S.dangLen) setTimeout(capNhat, 15000);
  }).catch(function () { if (Date.now() - S.luc0 < 600000) setTimeout(capNhat, 20000); });
}
// danh sách ảnh mới (đã sắp theo số) -> giữ đúng ảnh khách đã đặt vào các ô
function ganLai(moi) {
  var cu = S.anh, id = function (i) { return cu[i] && cu[i].id; }, z = S.zoom !== null ? id(S.zoom) : null;
  S.anh = moi; var vt = {}; S.anh.forEach(function (a, i) { vt[a.id] = i; });
  function doi(g) { var r = {}; Object.keys(g).forEach(function (o) { var v = vt[id(g[o])]; if (v !== undefined) r[o] = v; }); return r; }
  S.gan = doi(S.gan); Object.keys(S.ganK).forEach(function (k) { if (S.ganK[k] && S.ganK[k].gan) S.ganK[k].gan = doi(S.ganK[k].gan); });
  if (z !== null) S.zoom = vt[z] !== undefined ? vt[z] : null;
}
function taiIds(ids, sz, lan) {
  if (!ids.length) return;
  var lo = ids.slice(0, 6);
  goi('a=anh&f=' + encodeURIComponent(S.f) + '&s=' + sz + '&ids=' + lo.join(',')).then(function (r) {
    Object.keys(r.anh || {}).forEach(function (k) { S.img[k] = r.anh[k]; });
    ve(); taiIds(ids.slice(6), sz);
  }).catch(function () { if ((lan || 0) < 3) setTimeout(function () { taiIds(ids, sz, (lan || 0) + 1); }, 3000); });
}
// màn hình đã gửi: chờ PC admin xuất ảnh ghép khung (sau khi nhân viên căn chỉnh và in), tối đa 40 phút
function theoDoiGhep() {
  if (S.demo || S.dangGhep) return;
  S.dangGhep = true;
  var t0 = Date.now();
  (function lap() {
    goi('a=mo&moi=1&f=' + encodeURIComponent(S.f)).then(function (r) {
      if (r.ok && !r.ghep) S.ghep = null;
      if (r.ok && r.ghep) {
        var cu = (S.ghep || []).map(function (x) { return x.id; }).join();
        S.ghep = r.ghep;
        if (S.ghep.map(function (x) { return x.id; }).join() !== cu) ve();
        taiIds(S.ghep.filter(function (x) { return !S.img[x.id]; }).map(function (x) { return x.id; }), 640);
      }
    }).catch(function () {}).then(hoiAlbum).then(function () {
      var du = linkAlbum() ? coDuGhep() : !S.ghep || S.ghep.length >= Math.max(1, S.daGui);
      if (!du && Date.now() - t0 < 2400000) setTimeout(lap, 30000); else S.dangGhep = false;
    });
  })();
}
document.addEventListener('visibilitychange', function () { if (!document.hidden && (S.het || S.xong)) theoDoiGhep(); });   // khách quay lại trang sau khi hết 40 phút hỏi
function linkTrang() { return location.origin + location.pathname + '#' + encodeURIComponent(S.f); }
function luuLink() {
  var u = linkTrang();
  if (navigator.share) { navigator.share({ title: 'Mirafilm | ' + T('tieude'), url: u }).catch(function () {}); return; }
  var hong = function () { toast(T('khongCopy') + '<br>' + esc(u)); };
  try { navigator.clipboard.writeText(u).then(function () { toast(T('daCopy')); }, hong); } catch (e) { hong(); }
}
function toast(html) {
  var t = $('toast'); if (t) t.remove();
  document.body.insertAdjacentHTML('beforeend', '<div class="toast" id="toast">' + html + '</div>');
  clearTimeout(S.tTimer); S.tTimer = setTimeout(function () { var x = $('toast'); if (x) x.remove(); }, 7000);
}
function nutLuu() {
  if (linkAlbum()) return '';   // 19/12 (Hào): có album thì thẻ album thay 2 nút Tải ảnh gốc / Lưu link
  return '<div class="hai"><a class="btn ghost" href="https://drive.google.com/drive/folders/' + encodeURIComponent(S.f) + '" target="_blank" rel="noopener">' + T('taiGoc') + '</a>' +
    '<button class="btn ghost" data-k="luu">' + T('luuLink') + '</button></div>';
}
// 19/12 (Hào): khách selfbooth chưa bao giờ thấy album /a/ -> QR phòng mang thêm ?a=<mã album>; nhớ theo thư mục để mở lại link cũ vẫn có
function maAlbum() {
  if (S.al !== undefined) return S.al;
  var m = /[?&]a=([a-z0-9]{12})(?:&|$)/i.exec(location.search), k = 'mf_al_' + S.f;
  S.al = m ? m[1].toLowerCase() : S.demo ? 'demo' : '';
  try { if (S.al && !S.demo) localStorage.setItem(k, S.al); else if (!S.al) S.al = localStorage.getItem(k) || ''; } catch (e) {}
  return S.al;
}
function albumHet() {   // 23/12: album /a/ chỉ giữ 7 ngày (luu_anh.album_booth_ngay), ảnh Drive của khách chưa chọn giữ tới 30 ngày → hết album thì trả lại nút Tải ảnh gốc
  var d = String(S.ngay || '').match(/\d+/g); if (!d || d.length < 3) return false;
  return Date.now() >= Date.UTC(+d[2], d[1] - 1, +d[0]) - 7 * 3600e3 + 7 * 864e5;
}
function linkAlbum() { if (albumHet()) return ''; var a = maAlbum(); return a === 'demo' && S.b2 ? '/a/#demosb' : a ? '/a/?' + a : ''; }
function daiAlbum() {   // dải mảnh trên lưới ảnh khi đang chọn
  var u = linkAlbum(); if (!u) return '';
  return '<a class="aldai" href="' + u + '" target="_blank" rel="noopener"><span>' + T('alDai') + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></a>';
}
// 23/12 (Hào): ảnh ghép khung vào album sau khi nhân viên chỉnh xong -> hỏi đúng album đã có đủ ảnh ghép chưa
// (S.alSo = số ảnh ghép trong album; chưa hỏi được thì tạm theo thư mục Drive)
function coDuGhep() { var n = S.alSo !== undefined ? S.alSo : (S.ghep || []).length; return linkAlbum() ? n >= Math.max(1, S.daGui) : n > 0; }
function hoiAlbum() {   // lan=2: máy chủ không tính là 1 lượt mở album
  var a = maAlbum(); if (!a || S.demo) return Promise.resolve();
  return fetch('https://api.mirafilm.vn/album/' + a + '?lan=2', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok) return;
    var cu = coDuGhep(); S.alSo = j.d.file.filter(function (x) { return /^ghep(-\d)?\.jpg$/.test(x.t); }).length;
    if (coDuGhep() !== cu && (S.het || S.xong)) ve();
  }).catch(function () {});
}
function theAlbum(chinh) {   // thẻ album sau khi gửi in; chinh = nút chính (đã gửi hết combo)
  var u = linkAlbum(), du = coDuGhep(); if (!u) return '';
  if (!du) chinh = false;   // chưa có ảnh ghép: nút viền, không mời mở album như đã xong
  return '<div class="althe"><div><b>' + T('alH') + '</b><p>' + T(du ? 'alP' : 'alCho') + '</p></div><a class="btn' + (chinh ? '' : ' ghost') + '" href="' + u + '" target="_blank" rel="noopener">' + T('alNut') + '</a></div>';
}
function ghepHtml() {
  if (linkAlbum()) return '';   // 19/12 (Hào): ảnh ghép đã vào album /a/ (app quầy gửi sau khi Canva xong)
  if (!S.ghep || !S.ghep.length) return '';  // chưa có (hoặc máy chủ chưa hỗ trợ) thì ẩn hẳn
  var n = S.ghep.length, h = '<div class="ghep"><div class="g' + (n === 1 ? ' mot' : '') + '" id="ghepg">';
  S.ghep.forEach(function (x) {
    h += '<a href="https://drive.google.com/file/d/' + encodeURIComponent(x.id) + '/view" target="_blank" rel="noopener" aria-label="' + esc(x.ten) + '">' +
      (S.img[x.id] ? '<img alt="" src="' + S.img[x.id] + '">' : '') + '</a>';
  });
  h += '</div>';
  if (n > 1) { h += '<div class="ch">'; for (var i = 0; i < n; i++) h += '<i' + (i === (S.ghepI || 0) ? ' class="on"' : '') + '></i>'; h += '</div>'; }
  return h + '</div>';
}
function demo() {
  S.demo = true; S.ten = NN === 'vi' ? 'Khách mẫu' : 'Sample guest'; S.tong = /demo(\d)/.test(location.hash) ? +RegExp.$1 : 0;
  var tones = ['#8a6f62', '#6f5a52', '#5c6a70', '#9a7f6a', '#7a6b60', '#6b5650'];
  for (var i = 1; i <= 27; i++) {
    var s = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400' width='600' height='400'><defs><linearGradient id='g' x1='0' y1='0' x2='0.4' y2='1'><stop offset='0' stop-color='" + tones[i % 6] + "'/><stop offset='1' stop-color='#2b1f1b'/></linearGradient></defs><rect width='600' height='400' fill='url(#g)'/><g fill='rgba(255,255,255,.45)'><circle cx='230' cy='170' r='48'/><circle cx='370' cy='175' r='45'/><path d='M140 400C140 300 180 250 230 250C280 250 320 300 320 400Z'/><path d='M285 400C285 305 325 255 370 255C415 255 455 305 455 400Z'/></g></svg>";
    S.anh.push({ id: 'd' + i, ten: 'Mau_' + pad(i) + '.jpg', so: pad(i) });
    S.img['d' + i] = 'data:image/svg+xml,' + encodeURIComponent(s);
  }
  Object.keys(KHUNG).forEach(function (k) { if (location.hash.indexOf(k) >= 0) { S.khung = k; S.daChonK = true; } });
  if (/2buoc/.test(location.hash)) S.b2 = true;   // 20/12 demo trang chọn ảnh 2 bước: #demo2buoc
  if (/nhom/.test(location.hash) && window.NHOM) NHOM.batDau(false);   // demo chọn cùng nhóm: #demo2nhom (mở thêm tab = thêm 1 người)
  ve();
  // Bản giả lập: thay ảnh vẽ sẵn bằng ảnh mẫu thật của các phòng self-booth (để thấy tách nền, khuôn mặt… như khách thật)
  fetch('../cau-hinh/anh-mau.json').then(function (r) { return r.json(); }).then(function (j) {
    var p = j.phong || {}, ds = [].concat(p['The Prologue'] || [], p['The Drama'] || [], p['The Reverie'] || [], p['The Classic'] || []);
    ds.slice(0, 27).forEach(function (id, k) { S.img['d' + (k + 1)] = '../anh/' + id + '.jpg'; });
    var l0 = $('list'); if (l0) l0.remove();   // lưới giữ ảnh cũ khi danh sách không đổi -> bỏ để vẽ lại bằng ảnh mẫu thật
    ve();
  }).catch(function () {});
}

// ---------- ảnh khách tự chỉnh (Xingtu, Meitu…) rồi tải lên lại để ghép khung ----------
// Máy chủ "Chon anh": POST a=tailen lưu vào "<thư mục khách>/Ảnh khách chỉnh/Chinh_NN.jpg", a=xoaup bỏ ảnh tải nhầm; a=mo trả thêm r.up.
// PC admin (chon_anh_worker) tự lấy ảnh Chinh_NN.jpg khi ghép Canva.
var UP_MOI_COMBO = 12, UP_NHO = 1200, UP_CANH = 3000;   // cạnh ngắn < 1200px -> cảnh báo in không nét; ảnh lớn thu về cạnh dài 3000px
// 04/12: ba số trên đọc từ cau-hinh/mirafilm.json › chon_anh_sb (một quy tắc – một chỗ); số trên chỉ là dự phòng khi không tải được
fetch('../cau-hinh/mirafilm.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
  var c = j.chon_anh_sb || {};
  if (window.DEM) DEM.bat(j.dem_thao_tac && j.dem_thao_tac.chon_anh);
  if (+c.tai_len_toi_da_moi_combo > 0) UP_MOI_COMBO = +c.tai_len_toi_da_moi_combo;
  if (+c.anh_nho_canh_px > 0) UP_NHO = +c.anh_nho_canh_px;
  if (+c.anh_lon_canh_px > 0) UP_CANH = +c.anh_lon_canh_px;
  // 17/12: chọn ảnh cùng nhóm (nhom.js) – bật bằng chon_anh_sb.nhom = true; ?nhom=1 trên link để thử trước khi bật cho mọi khách
  if ((c.nhom || /[?&]nhom=1/.test(location.search)) && window.NHOM && S.f && !S.demo) NHOM.batDau(true, c.nhom_toi_da);
  // 20/12 (Hào): tách bước chọn ảnh (lưới lớn, thả tim) và bước ghép khung (khung lớn, xoay/lật). Bật bằng chon_anh_sb.hai_buoc = true; ?b2=1 để thử
  if ((c.hai_buoc || /[?&]b2=1/.test(location.search)) && !S.b2) { S.b2 = true; if (S.anh.length) ve(); }
}).catch(function () {});
function chuanUp(ds) { return (ds || []).map(function (u) { return { id: u.id, ten: u.ten, so: u.so, up: 1, w: u.w, h: u.h, nho: u.w && u.h && Math.min(u.w, u.h) < UP_NHO ? 1 : 0 }; }); }
function upToiDa() { return UP_MOI_COMBO * Math.max(1, S.tong || 1); }
function nUp() { return S.anh.filter(function (a) { return a.up; }).length; }
function docTim() { try { return JSON.parse(localStorage.getItem('ca_tim_' + S.f) || '{}'); } catch (e) { return {}; } }
function luuTim() { try { localStorage.setItem('ca_tim_' + S.f, JSON.stringify(S.tim)); } catch (e) {} }
function dsTim() { return S.anh.filter(function (a) { return S.tim[a.id] && !a.cho; }); }
function themHtml() {
  var n = nUp(), toiDa = upToiDa(), day = n >= toiDa;
  return '<label class="them' + (day ? ' day' : '') + '" id="them"><input type="file" id="up" accept="image/*" multiple' + (day ? ' disabled' : '') + '>' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>' +
    '<b>' + (day ? T('upDay', toiDa) : T('upNut')) + '</b><small>' + T('upDem', n, toiDa) + '</small></label>';
}
function urlGoc(a) { var u = 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(a.id); return [u + '=d', u + '=w4000']; }   // đúng tệp gốc trên Drive (X-T5 ~18 MB); hỏng thì bản 4000px. Chỉ nguồn này cho trang khác đọc được tệp (thử 31/12: drive.usercontent chặn trình duyệt)
function boKhoiO(i) {   // bỏ ảnh thứ i khỏi danh sách: gỡ khỏi mọi ô (cả khung khác) và dồn số thứ tự
  var a = S.anh[i];
  function don(g) { Object.keys(g).forEach(function (o) { if (g[o] === i) delete g[o]; else if (g[o] > i) g[o]--; }); }
  don(S.gan); Object.keys(S.ganK).forEach(function (k) { if (S.ganK[k] && S.ganK[k].gan) don(S.ganK[k].gan); });
  Object.keys(S.cat).forEach(function (k) { if (S.cat[k].id === a.id) delete S.cat[k]; });
  S.anh.splice(i, 1); delete S.tim[a.id];
  if (S.zoom !== null) S.zoom = null;
}
function xoaUp(i) {
  var a = S.anh[i]; if (!a || !a.up || a.cho) return;
  if (!confirm(T('xoaHoi', a.so))) return;
  function xong() { var j = S.anh.indexOf(a); if (j >= 0) boKhoiO(j); S.snk = null; ve(); toast(T('daXoa', a.so)); }
  if (S.demo) return xong();
  fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a: 'xoaup', f: S.f, id: a.id }) })
    .then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw new Error(r.loi); xong(); })
    .catch(function (e) { toast(esc(loiDich(e.message || e))); });
}
// đọc ảnh -> JPEG (HEIC/PNG cũng ra JPEG), cạnh dài tối đa 3000px
function docAnh(file, xong, loi) {
  var u = URL.createObjectURL(file), im = new Image();
  im.onload = function () {
    var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, UP_CANH / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u);
    var d = c.toDataURL('image/jpeg', 0.92);
    xong({ b64: d.slice(d.indexOf(',') + 1), w: w, h: h, xem: c.width > 800 ? (function () { var c2 = document.createElement('canvas'), k2 = 800 / c.width; c2.width = 800; c2.height = Math.round(c.height * k2); c2.getContext('2d').drawImage(c, 0, 0, c2.width, c2.height); return c2.toDataURL('image/jpeg', 0.85); })() : d });
  };
  im.onerror = function () { URL.revokeObjectURL(u); loi(); };
  im.src = u;
}
document.addEventListener('change', function (e) {
  var inp = e.target; if (inp.id !== 'up') return;
  if (khoaGui()) { inp.value = ''; return; }
  var fs = [].slice.call(inp.files || []), con = upToiDa() - nUp();
  var qua = fs.length > con; fs = fs.slice(0, Math.max(0, con)); inp.value = '';
  if (!fs.length) return toast(T('upQua', upToiDa()));
  var them = 0, nho = 0, loi = 0, loiDoc = 0, cho = fs.length, loiMsg = '';
  function het() {
    if (--cho) return;
    ve(); var l = $('list'); if (l) l.scrollTop = 0;
    toast((them ? T('upThem', them) : '') + (nho ? T('upNho', nho) : '') + (loiDoc ? ' ' + T('upLoiDoc', loiDoc) : '') +
      (loi ? ' ' + T('upLoi', loi) + (loiMsg ? ': ' + esc(loiDich(loiMsg)) : '') : '') + (qua ? ' ' + T('upQua', upToiDa()) : ''));
  }
  // tải lần lượt từng ảnh (máy chủ đánh số Chinh_NN theo thứ tự)
  var hang = fs.slice();
  (function tiep() {
    var f = hang.shift(); if (!f) return;
    docAnh(f, function (x) {
      var tam = 'cho' + Date.now() + '_' + hang.length;
      var a = { id: tam, ten: '', so: '…', up: 1, cho: 1, w: x.w, h: x.h, nho: Math.min(x.w, x.h) < UP_NHO ? 1 : 0 };
      S.anh.push(a); S.img[tam] = x.xem; S.lon[tam] = x.xem; S.tl[tam] = x.w / x.h; S.upCho++; ve();
      function xong(r) {
        S.upCho--;
        if (r && r.ok) {
          S.img[r.id] = x.xem; S.lon[r.id] = x.xem; S.tl[r.id] = x.w / x.h;
          a.id = r.id; a.ten = r.ten; a.so = r.so; delete a.cho;
          Object.keys(S.cat).forEach(function (k) { if (S.cat[k].id === tam) S.cat[k].id = r.id; });
          them++; nho += a.nho; demCA('tailen');
        } else {
          loi++; loiMsg = r && r.loi || loiMsg; var j = S.anh.indexOf(a); if (j >= 0) boKhoiO(j);
        }
        delete S.img[tam]; delete S.lon[tam];
        het(); tiep();
      }
      if (S.demo) return setTimeout(function () { var n = nUp(); xong({ ok: true, id: 'upd' + Date.now(), ten: 'Chinh_' + pad(n) + '.jpg', so: 'C' + n }); }, 600);
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ a: 'tailen', f: S.f, b64: x.b64, w: x.w, h: x.h }) })
        .then(function (r) { return r.json(); }).then(xong, function (e) { xong({ ok: false, loi: String(e.message || e) }); });
    }, function () { loiDoc++; het(); tiep(); });
  })();
});
// thả tim -> tải bản gốc về máy (link tải thẳng của Drive, thư mục khách đã chia sẻ bằng link)
function timHtml() {
  var ds = dsTim();
  return '<div class="klon tim-ds"><h3>' + T('timH') + '</h3><div class="lb">' + T('timP') + '</div><div class="tds">' +
    ds.map(function (a) { var i = S.anh.indexOf(a); return '<div class="tr"><img alt="" src="' + src(i) + '"><span>#' + esc(a.so) + '</span><button class="btn ghost" data-luu="' + esc(a.id) + '">' + T('luuAnh') + '</button></div>'; }).join('') +
    '</div><div class="hai"><button class="btn ghost" data-k="timdong">' + T('dong') + '</button><button class="btn" data-k="taihet">' + T('taiHet') + '</button></div></div>';
}
function taiHet() { luuAnh(dsTim()); }

// ---------- lưu ảnh gốc vào mục Ảnh (31/12, Hào) ----------
// Ảnh trên lưới, khung, khay chỉ là bản xem trước (nhẹ, không nét): chặn nhấn giữ để lưu. Muốn lưu thì mở ảnh rồi bấm Lưu ảnh, luôn ra bản gốc.
// iPhone: bảng chia sẻ có "Lưu hình ảnh" (vào thẳng Ảnh), chỉ mở được ngay trong lần bấm nên tải sẵn khi khách dừng ở 1 tấm.
// Android, máy tính: tải thẳng, không mở trang Google. Zalo, Instagram… không cho cả hai cách: hiện bản nét để nhấn giữ.
var IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
var TRONG_APP = /; wv\)|FBAN|FBAV|Instagram|Zalo|Line\//i.test(navigator.userAgent);
var TREO_MS = 20000, GOC = {}, GOC_TT = [];   // mã ảnh -> { p, file, pc, huy }; giữ 3 tấm gần nhất cho nhẹ máy
function layGoc(a) {
  if (GOC[a.id]) return GOC[a.id].p;
  var o = GOC[a.id] = { pc: 0, huy: null };
  GOC_TT.push(a.id);
  for (var k = 0; GOC_TT.length > 3 && k < GOC_TT.length - 1;) { if (GOC[GOC_TT[k]] && GOC[GOC_TT[k]].giu) k++; else boGoc(GOC_TT[k]); }
  o.p = taiGoc(a, o).then(function (b) { return (o.file = new File([b], tenGoc(a), { type: 'image/jpeg' })); });
  o.p.then(function () { nutLuuVe(a.id); }, function () { if (GOC[a.id] === o) boGoc(a.id); nutLuuVe(a.id); });
  return o.p;
}
function boGoc(id) { var o = GOC[id]; delete GOC[id]; GOC_TT = GOC_TT.filter(function (x) { return x !== id; }); if (o && !o.file && o.huy) o.huy.abort(); if (o && o.url) URL.revokeObjectURL(o.url); }
function tenGoc(a) { return 'mirafilm-' + String(a.ten || a.id).replace(/\.[a-z0-9]+$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-') + '.jpg'; }
function taiGoc(a, o) {
  var u = S.demo ? [S.img[a.id]] : urlGoc(a);
  return taiTep(u[0], a, o).catch(function (e) { if (!u[1] || e.name === 'AbortError') throw e; return taiTep(u[1], a, o); });
}
function taiTep(u, a, o) {   // 20 giây không nhận thêm gì thì coi như mạng treo, chuyển sang cách khác
  var h = o.huy = window.AbortController ? new AbortController() : null, hen, hong, treo = new Promise(function (_, tu) { hong = tu; });
  function dem() { clearTimeout(hen); hen = setTimeout(function () { hong(new Error('mạng treo')); if (h) h.abort(); }, TREO_MS); }
  dem();
  var tai = fetch(u, { referrerPolicy: 'no-referrer', signal: h ? h.signal : undefined }).then(function (x) {
    if (!x.ok || !/^(image\/|application\/octet-stream)/.test(x.headers.get('Content-Type') || '')) throw new Error('ảnh gốc ' + x.status);
    var tong = +x.headers.get('Content-Length') || 0; if (!x.body || !x.body.getReader) { clearTimeout(hen); return x.blob(); }
    var doc = x.body.getReader(), manh = [], co = 0; dem();
    return doc.read().then(function nhan(m) {
      if (m.done) return new Blob(manh, { type: 'image/jpeg' });
      dem(); manh.push(m.value); co += m.value.length; var pc = tong ? Math.min(99, Math.floor(co / tong * 100)) : 0; if (pc !== o.pc) { o.pc = pc; nutLuuVe(a.id); }
      return doc.read().then(nhan);
    });
  });
  return Promise.race([tai, treo]).then(function (b) { clearTimeout(hen); return b; }, function (e) { clearTimeout(hen); throw e; });
}
function nutLuuChu(id) { var o = GOC[id]; return o && o.bam ? (o.file ? T('luuBam') : T('luuDang') + (o.pc ? ' ' + o.pc + '%' : '…')) : T('luuAnh'); }
function nutLuuVe(id) { [].forEach.call(document.querySelectorAll('[data-luu]'), function (n) { if (n.dataset.luu === id) { var c = n.querySelector('span') || n; c.textContent = nutLuuChu(id); } }); }
function xuongMay(f) { var u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
function gocSrc(id) { var o = GOC[id]; return o && o.file ? o.url || (o.url = URL.createObjectURL(o.file)) : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w4000'; }
function giuDeLuu(a) {   // không có bảng chia sẻ: thay bản nét vào màn xem lớn và cho nhấn giữ
  var i = S.anh.indexOf(a); if (S.timMo && S.zoom === null) { S.timMo = false; moZoom(i); }   // bấm từ bảng ảnh đã tim: mở ảnh lên mới nhấn giữ được
  if (S.zoom !== i) return toast(T('luuLoi'));
  S.zoomGoc = a.id; var im = zImg(); if (!im) { ve(); im = zImg(); }
  im.onerror = function () { im.onerror = null; if (S.zoomGoc !== a.id) return; S.zoomGoc = null; ve(); toast(T('luuLoi')); };   // trình duyệt chặn cả bản nét: trả lại ảnh đang xem
  im.classList.add('full'); im.src = gocSrc(a.id);
  toast(T('luuGiu'));
}
function luuAnh(ds) {
  if (!ds.length) return;
  function quen() { ds.forEach(function (a) { if (GOC[a.id]) { GOC[a.id].bam = GOC[a.id].giu = false; nutLuuVe(a.id); } }); }
  function dua(fs, ngay) {   // ngay = gọi thẳng trong lần bấm
    if (IOS) {
      if (!navigator.canShare || !navigator.canShare({ files: fs })) { quen(); return giuDeLuu(ds[0]); }
      return navigator.share({ files: fs }).then(quen, function (e) {
        if (e && e.name === 'NotAllowedError' && ngay !== true) return ds.forEach(function (a) { nutLuuVe(a.id); });   // tải lâu quá, hết hiệu lực lần bấm: nút đổi thành Bấm để lưu
        quen(); if (!e || e.name !== 'AbortError') giuDeLuu(ds[0]);
      });
    }
    quen(); if (TRONG_APP) return giuDeLuu(ds[0]);
    fs.forEach(function (f, k) { setTimeout(function () { xuongMay(f); }, k * 600); });
    toast(T(/Android/i.test(navigator.userAgent) ? 'luuXongA' : 'luuXong'));
  }
  var san = ds.map(function (a) { return GOC[a.id] && GOC[a.id].file; });
  if (san.every(Boolean)) return dua(san, true);   // gọi bảng chia sẻ ngay trong lần bấm
  if (ds.every(function (a) { return GOC[a.id] && GOC[a.id].bam; })) return;   // đang tải rồi
  Promise.all(ds.map(function (a) { var p = layGoc(a), o = GOC[a.id]; o.bam = o.giu = true; nutLuuVe(a.id); return p; })).then(dua, function () { quen(); if (IOS || TRONG_APP || /Android/i.test(navigator.userAgent)) giuDeLuu(ds[0]); else toast(T('luuLoi')); });
}

// ---------- vị trí ảnh trong ô (zoom / dời / tự căn theo mặt) ----------
// Lưu theo tỉ lệ ảnh: z >= 1 (1 = vừa khít ô), cx/cy = tâm khung nhìn trên ảnh (0..1).
// PC admin sẽ cắt ảnh gốc đúng khung này trước khi đưa lên Canva.
var veHen = null;
function veSau() {  // ảnh đã đo tỉ lệ / đã tìm mặt: chỉ vẽ lại các khung xem trước, không vẽ lại cả lưới ảnh (tránh nhấp nháy)
  if (S.ce) return; clearTimeout(veHen);
  veHen = setTimeout(function () {
    [].forEach.call(document.querySelectorAll('.frame[data-w]'), function (f) { f.outerHTML = frameHtml(+f.dataset.w, f.dataset.big === '1'); });
    [].forEach.call(document.querySelectorAll('.tachn'), function (n) { n.textContent = tachChu(); });
  }, 120);
}
function tl(id) {  // tỉ lệ rộng/cao của ảnh (đọc từ ảnh xem trước)
  if (S.tl[id]) return S.tl[id];
  var u = S.img[id];
  if (u && !S.tlCho[id]) { S.tlCho[id] = 1; var im = new Image(); im.onload = function () { S.tl[id] = im.naturalWidth / im.naturalHeight; veSau(); }; im.src = u; }
  return 1.5;
}
function oHop(o) { var r = KHUNG[S.khung].o[o]; return r[5] ? [r[3], r[2]] : [r[2], r[3]]; }  // khung ô theo chiều ảnh
// 20/12: xoay 90° / lật gương ảnh trong ô (giống app booth: xoay trước rồi lật). Lưu theo khung|ô, chỉ áp khi đúng tấm đang ở ô.
function xlO(o, id) { var x = S.xl[S.khung + '|' + o]; return x && x.id === id ? x : { r: 0, l: 0 }; }
function cuaSo(o, id, z) {  // phần ảnh nhìn thấy trong ô (theo tỉ lệ 0..1 của ảnh đã xoay/lật)
  var b = oHop(o), A = b[0] / b[1], a = tl(id), ww = 1, wh = 1;
  if (xlO(o, id).r % 180) a = 1 / a;
  if (a > A) ww = A / a; else wh = a / A;
  return [ww / z, wh / z];
}
function kep(c, o) {
  c.z = Math.min(4, Math.max(1, c.z));
  var w = cuaSo(o, c.id, c.z);
  c.cx = Math.min(1 - w[0] / 2, Math.max(w[0] / 2, c.cx));
  c.cy = Math.min(1 - w[1] / 2, Math.max(w[1] / 2, c.cy));
  return c;
}
function catTuDong(o, id) {
  var w = cuaSo(o, id, 1), c = { id: id, z: 1, cx: 0.5, cy: w[1] / 2 + (1 - w[1]) * 0.25, mat: false };
  var m = xlO(o, id).r || xlO(o, id).l ? [] : (S.mat[id] || []);   // đã xoay/lật: toạ độ mặt không còn khớp, căn giữa
  if (m.length) {
    var lon = Math.max.apply(null, m.map(function (f) { return f.w; }));
    m = m.filter(function (f) { return f.w >= lon * 0.35; });  // bỏ mặt quá nhỏ ở hậu cảnh
    var x0 = Math.min.apply(null, m.map(function (f) { return f.x; })), x1 = Math.max.apply(null, m.map(function (f) { return f.x + f.w; }));
    var y0 = Math.min.apply(null, m.map(function (f) { return f.y; })), y1 = Math.max.apply(null, m.map(function (f) { return f.y + f.h; }));
    c.cx = (x0 + x1) / 2; c.cy = (y0 + y1) / 2 + w[1] * 0.12; c.mat = true;  // mặt hơi cao hơn tâm ô
  }
  return kep(c, o);
}
function catCua(o) {
  var a = S.anh[S.gan[o]], c = S.cat[S.khung + '|' + o];
  if (c && c.id === a.id) return kep(c, o);
  matCho(a.id);
  return catTuDong(o, a.id);
}
function anhSt(c, o, W, H) {
  var w = cuaSo(o, c.id, c.z), DW = W / w[0], DH = H / w[1];
  return 'left:' + (W / 2 - c.cx * DW) + 'px;top:' + (H / 2 - c.cy * DH) + 'px;width:' + DW + 'px;height:' + DH + 'px';
}
function xlSt(o, id, W, H, c) {  // ảnh bên trong hộp đã xoay/lật: hộp W×H là ảnh SAU khi xoay
  var x = xlO(o, id); if (!x.r && !x.l) return '';
  var w = cuaSo(o, id, c.z), DW = W / w[0], DH = H / w[1], d = x.r % 180;
  return 'position:absolute;left:50%;top:50%;max-width:none;width:' + (d ? DH : DW) + 'px;height:' + (d ? DW : DH) + 'px;transform:translate(-50%,-50%)' + (x.l ? ' scaleX(-1)' : '') + (x.r ? ' rotate(' + x.r + 'deg)' : '');
}
function anhImg(u, c, o, W, H, cls) {
  var x = xlO(o, c.id);
  if (!x.r && !x.l) return '<img class="' + cls + '" alt="" src="' + u + '" style="' + anhSt(c, o, W, H) + '">';
  return '<span style="position:absolute;' + anhSt(c, o, W, H) + '"><img class="' + cls + '" alt="" src="' + u + '" style="' + xlSt(o, c.id, W, H, c) + '"></span>';
}

// ---- tách nền người (ô bìa Tạp chí, chỉ để xem trước giống bản in: người đè lên chữ MIRAFILM) ----
var dTach = null;
function boTach() {
  if (!dTach) dTach = import(MP + '/vision_bundle.mjs').then(function (v) {
    return v.FilesetResolver.forVisionTasks(MP + '/wasm').then(function (fs) {
      return v.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: 'CPU' },
        runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
    });
  }).catch(function (e) { dTach = null; throw e; });
  return dTach;
}
function lonMay(id) {   // bản lớn qua máy chủ: tách nền và tìm mặt cùng cần một tấm thì chỉ tải một lần
  if (S.lonCho[id]) return S.lonCho[id];
  var p = goi('a=anh&f=' + encodeURIComponent(S.f) + '&s=1200&ids=' + id).then(function (r) { var u = p.u = r.anh && r.anh[id]; if (u && !S.lon[id]) S.lon[id] = u; if (!u) delete S.lonCho[id]; return u; }, function (e) { delete S.lonCho[id]; throw e; });
  S.lonCho[id] = p;
  return S.lonCho[id];
}
function quenLon(id, u) { if (S.lonCho[id] && S.lonCho[id].u === u) delete S.lonCho[id]; if (S.lon[id] === u) delete S.lon[id]; }   // ảnh máy chủ trả về bị hỏng: lần thử sau tải lại
function tachNen(id) {
  if (S.tach[id] !== undefined || S.tachCho[id]) return;
  S.tachCho[id] = 1;
  // ảnh lấy thẳng từ Drive thì trình duyệt không cho đọc điểm ảnh: phải dùng bản máy chủ trả về (data:)
  var sach = [S.lon[id], S.img[id]].filter(function (u) { return u && (S.demo || /^(data|blob):/.test(u)); })[0];
  var lay = sach ? Promise.resolve(sach) : lonMay(id).then(function (u) { if (!u) throw new Error('không lấy được ảnh'); return u; });
  Promise.all([boTach(), lay.then(function (u) { return new Promise(function (ok, loi) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function (e) { quenLon(id, u); loi(e); }; im.src = u; }); })]).then(function (x) {
    var im = x[1], k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight));
    var cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    g.drawImage(im, 0, 0, cv.width, cv.height);
    var kq = x[0].segment(cv), ms = kq.confidenceMasks, m = ms[ms.length - 1], a = m.getAsFloat32Array();
    var d = g.getImageData(0, 0, cv.width, cv.height), n = Math.min(a.length, cv.width * cv.height), nguoi = 0;
    for (var i = 0; i < n; i++) { var t = (a[i] - 0.35) / 0.3; if (t > 0.5) nguoi++; d.data[i * 4 + 3] = t <= 0 ? 0 : t >= 1 ? 255 : Math.round(t * 255); }
    if (m.width !== cv.width) throw new Error('mask ' + m.width + 'x' + m.height);
    g.putImageData(d, 0, 0); kq.close && kq.close();
    S.tach[id] = nguoi > n * 0.01 ? cv.toDataURL('image/png') : '';   // không thấy người nào: giữ ảnh thường, đừng để ô trống
    delete S.tachCho[id];
  }).catch(function (e) {   // lỗi mạng: thử lại 2 lần, vẫn hỏng thì giữ ảnh thường
    console.log('[tach]', e); S.tachLoi[id] = (S.tachLoi[id] || 0) + 1;
    if (S.tachLoi[id] < 3) setTimeout(function () { delete S.tachCho[id]; tachNen(id); }, 3000); else { S.tach[id] = ''; delete S.tachCho[id]; }
  }).then(function () { if (!S.ce) veSau(); else if (S.ce.id === id) ceVeSau(); });
}

// ---- nhận diện khuôn mặt (bản thử: chạy trên điện thoại; bản thật sẽ để PC admin làm sẵn) ----
var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
var dMat = null;
function boDoMat() {
  if (!dMat) dMat = import(MP + '/vision_bundle.mjs').then(function (v) {
    return v.FilesetResolver.forVisionTasks(MP + '/wasm').then(function (fs) {
      return v.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: 'CPU' },
        runningMode: 'IMAGE', minDetectionConfidence: 0.5 });
    });
  }).catch(function (e) { dMat = null; throw e; });  // lỗi mạng thì lần sau thử lại
  return dMat;
}
function timMat(det, im) {  // dò cả ảnh + từng mảnh nhỏ (mặt nhỏ trong ảnh toàn thân vẫn bắt được)
  var W = im.naturalWidth, H = im.naturalHeight, ds = [];
  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  function quet(x, y, tw, th) {
    var k = Math.min(1, 640 / Math.max(tw, th)); cv.width = Math.round(tw * k); cv.height = Math.round(th * k);
    g.drawImage(im, x, y, tw, th, 0, 0, cv.width, cv.height);
    (det.detect(cv).detections || []).forEach(function (d) {
      var b = d.boundingBox, sc = d.categories && d.categories[0] ? d.categories[0].score : 1;
      ds.push({ x: (x + b.originX / k) / W, y: (y + b.originY / k) / H, w: b.width / k / W, h: b.height / k / H, s: sc });
    });
  }
  quet(0, 0, W, H);
  var T = Math.round(Math.min(W, H) / 2), st = Math.round(T * 0.7);
  for (var y = 0; y + T <= H + 1; y += st) for (var x = 0; x < W; x += st) { quet(Math.min(x, W - T), Math.min(y, H - T), T, T); if (x + T >= W) break; }
  ds.sort(function (a, b) { return b.s - a.s; });
  var kq = [];
  ds.forEach(function (d) {
    var trung = kq.some(function (k) {
      var ix = Math.max(0, Math.min(d.x + d.w, k.x + k.w) - Math.max(d.x, k.x)), iy = Math.max(0, Math.min(d.y + d.h, k.y + k.h) - Math.max(d.y, k.y));
      return ix * iy > 0.3 * Math.min(d.w * d.h, k.w * k.h);
    });
    if (!trung) kq.push(d);
  });
  return kq;
}
function matCho(id) {
  if (S.mat[id] !== undefined || S.matCho[id]) return;
  S.matCho[id] = 1;
  var lay = S.demo ? Promise.resolve(S.img[id]) :
    lonMay(id).then(function (u) { return u || S.img[id]; });
  Promise.all([boDoMat(), lay]).then(function (x) {
    return new Promise(function (ok, loi) {
      var im = new Image(); im.onload = function () { try { ok(timMat(x[0], im)); } catch (e) { loi(e); } }; im.onerror = function (e) { quenLon(id, x[1]); loi(e); }; im.src = x[1];
    });
  }).then(function (m) { S.mat[id] = m; }).catch(function (e) {
    console.log('[mat]', e); S.matLoi = (S.matLoi || 0) + 1;
    if (S.matLoi < 4) { delete S.matCho[id]; setTimeout(function () { matCho(id); }, 3000); } else S.mat[id] = [];
  })
    .then(function () { if (S.ce && S.ce.id === id && !S.ce.tay) { var c = catTuDong(S.ce.o, id); S.ce.cx = c.cx; S.ce.cy = c.cy; S.ce.z = 1; } if (S.ce) ceVeSau(); else veSau(); });
}

// ---- màn hình chỉnh vị trí ----
// 31/12 (Hào): chạm ô có ảnh là vào thẳng đây, mọi việc với 1 ô nằm một chỗ (kéo, chụm, xoay, lật, đổi, bỏ) nên không còn thanh nút Phóng to cạnh ô
function ceMo(o) {
  if (khoaGui()) return;
  demCA('canh');
  var c = catCua(o), a = S.anh[S.gan[o]];
  S.ce = { o: o, id: a.id, z: c.z, cx: c.cx, cy: c.cy, tay: !!(S.cat[S.khung + '|' + o] && S.cat[S.khung + '|' + o].id === a.id), cu: [S.cat[S.khung + '|' + o], S.xl[S.khung + '|' + o]], luc: Date.now() };
  S.act = o; S.doi = null;
  S.snk = null; ve();
}
function ceDong(luu) {   // luu = Xong; không thì trả ô về như lúc mở
  var c = S.ce, k = S.khung + '|' + c.o, tong = KHUNG[S.khung].o.length;
  function ghi(d, v) { if (v) d[k] = v; else delete d[k]; }
  if (luu) ghi(S.cat, c.tay ? { id: c.id, z: c.z, cx: c.cx, cy: c.cy } : null);
  else { ghi(S.cat, c.cu[0]); ghi(S.xl, c.cu[1]); }
  S.ce = null;
  for (var j = 1; S.b2 && j <= tong; j++) { var t = (c.o + j) % tong; if (S.gan[t] === undefined) { S.act = t; break; } }   // còn ô trống thì trỏ sang ô đó, chạm khay không thay nhầm ảnh vừa chỉnh
  ve();
}
function ceKich() {
  var b = oHop(S.ce.o), A = b[0] / b[1], mw = Math.min(innerWidth - 48, 460), mh = Math.max(160, innerHeight - (S.b2 ? innerHeight < 620 ? 350 : 316 : 300));
  var W = Math.min(mw, mh * A); return [W, W / A];
}
function ceHtml() {
  var o = S.ce.o, r = KHUNG[S.khung].o[o], a = S.anh[S.gan[o]], k = ceKich(), sh = r[4] !== 'r';
  var laO = o === oXoaPhong(), nguoi = laO ? S.tach[a.id] : '', kb = k[0] / r[2], bg = KHUNG[S.khung];   // ô xoá phông: thấy người trên nền khung ngay trong lúc kéo
  var u = S.lon[a.id] || S.img[a.id];
  var mat = (xlO(o, a.id).r || xlO(o, a.id).l ? [] : S.mat[a.id] || []).map(function (f) { return '<i class="mat" style="left:' + f.x * 100 + '%;top:' + f.y * 100 + '%;width:' + f.w * 100 + '%;height:' + f.h * 100 + '%"></i>'; }).join('');
  return '<div class="ce' + (S.bw ? ' bw' : '') + '"><div class="h"><span>' + oTen(o) + ' | ' + T('tam') + esc(a.so) + (r[5] ? T('inNgang') : '') + '</span>' +
    '<button data-k="cedong" aria-label="' + T('dong') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<div class="m" id="cem"><div class="cw" id="cew" style="width:' + k[0] + 'px;height:' + k[1] + 'px">' +
    '<div class="cimg cbg" id="ceb"><img alt="" src="' + u + '">' + mat + '</div>' +
    '<div class="cwin" style="' + (sh ? mask(r[4]) : '') + (nguoi && laTach(o) && !r[5] ? 'background:url(' + bg.bg + ') ' + -r[0] * kb + 'px ' + -r[1] * kb + 'px/' + 576 * kb + 'px ' + 768 * kb + 'px no-repeat' : '') + '"><div class="cimg" id="cef"><img alt="" src="' + (nguoi && laTach(o) ? nguoi : u) + '"></div></div>' +
    (function () {  // chữ trên khung đè lên ảnh: hiện đúng chỗ để khách tránh đè mặt
      var g = '', kk = k[0] / r[2], K = KHUNG[S.khung];
      if (r[5]) {   // ô nằm ngang: xoay lớp in đè theo chiều ảnh đang chỉnh
        var kn = k[0] / r[3], rw = r[2] * kn, rh = r[3] * kn;
        return K.tren ? '<div class="gl" style="z-index:2"><div style="position:absolute;overflow:hidden;left:50%;top:50%;width:' + rw + 'px;height:' + rh + 'px;transform:translate(-50%,-50%) rotate(90deg)">' + trenHtml(K, r[0], r[1], kn) + '</div></div>' : '';
      }
      if (K.chu && o === 0) g += '<img class="gchu" alt="" src="chu_mirafilm.png" style="' + (nguoi ? 'opacity:1;' : '') + 'left:' + (K.chu[0] - r[0]) * kk + 'px;top:' + (K.chu[1] - r[1]) * kk + 'px;width:' + K.chu[2] * kk + 'px;height:' + K.chu[3] * kk + 'px">';
      if (K.chu && nguoi) g += '<div style="position:absolute;inset:0;overflow:hidden"><div class="cimg" id="cet"><img alt="" src="' + nguoi + '"></div></div>';   // Tạp chí: người đè lên chữ MIRAFILM như bản in
      g += chuKhungHtml(o, r[0], r[1], kk) + (K.tren ? '<div style="position:absolute;inset:0;overflow:hidden">' + trenHtml(K, r[0], r[1], kk) + '</div>' : '');
      return g ? '<div class="gl" style="z-index:2">' + g + '</div>' : '';
    })() +
    (sh ? '' : '<div class="cvien"><i style="left:33.3%;top:0;bottom:0;width:1px"></i><i style="left:66.6%;top:0;bottom:0;width:1px"></i><i style="top:33.3%;left:0;right:0;height:1px"></i><i style="top:66.6%;left:0;right:0;height:1px"></i></div>') +
    '</div></div>' + (S.b2 ? '<div class="cexl">' + [['xoay', 'xoayN'], ['lat', 'latN'], ['doi', 'doiN'], ['bo', 'boN']].map(function (n) { return '<button data-k="ce' + n[0] + '">' + ic(n[0]) + '<span>' + T(n[1]) + '</span></button>'; }).join('') + '</div>' : '') + '<div class="f"><span>' + T('ceGoiY') + (KHUNG[S.khung].chu && o === 0 ? '<br><b class="gp">' + T('gChu') + '</b>' : laTach(o) && !nguoi ? '<br><b class="gp">' + T('gTach') + '</b>' : '') + (laO && laTach(o) ? '<br><b class="gp">' + tachChu() + '</b>' : '') + '</span><div class="hai"><button class="btn ghost" data-k="cegiua">' + T('ceGiua') + '</button>' +
    '<button class="btn" data-k="cexong">' + T('xong') + '</button></div></div></div>';
}
function ceApply() {
  var c = kep(S.ce, S.ce.o), k = ceKich(), st = anhSt(c, c.o, k[0], k[1]);
  var xs = xlSt(c.o, c.id, k[0], k[1], c);
  ['ceb', 'cef', 'cet'].forEach(function (id) { var e = $(id); if (e) { e.setAttribute('style', st); var im = e.querySelector('img'); if (im) im.setAttribute('style', xs); } });
}
function ceVeSau() { if (!S.ce) return; if (S.ceKeo) return setTimeout(ceVeSau, 250); ceVe(); }   // đang kéo mà thay ảnh thì iPhone mất ngón tay: đợi thả
function ceVe() { var old = document.querySelector('.ce'); if (old) old.remove(); $('app').insertAdjacentHTML('beforeend', ceHtml()); ceApply(); }
(function () {
  var p = {}, g = null;
  function ds() { return Object.keys(p).map(function (k) { return p[k]; }); }
  function bat() {
    var d = ds(), k = ceKich(), w = cuaSo(S.ce.o, S.ce.id, S.ce.z);
    g = { cx: S.ce.cx, cy: S.ce.cy, z: S.ce.z, DW: k[0] / w[0], DH: k[1] / w[1] };
    if (d.length >= 2) { g.d0 = Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y); g.mx = (d[0].x + d[1].x) / 2; g.my = (d[0].y + d[1].y) / 2; }
    else if (d.length === 1) { g.mx = d[0].x; g.my = d[0].y; }
  }
  document.addEventListener('pointerdown', function (e) {
    if (!S.ce || !e.target.closest('#cem')) return;
    p[e.pointerId] = { x: e.clientX, y: e.clientY }; S.ceKeo = true; bat(); e.preventDefault();
  });
  document.addEventListener('pointermove', function (e) {
    if (!S.ce || !g || !p[e.pointerId]) return;
    p[e.pointerId] = { x: e.clientX, y: e.clientY };
    var d = ds(), mx, my;
    if (d.length >= 2 && g.d0) { S.ce.z = g.z * Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y) / g.d0; mx = (d[0].x + d[1].x) / 2; my = (d[0].y + d[1].y) / 2; }
    else { mx = d[0].x; my = d[0].y; }
    S.ce.cx = g.cx - (mx - g.mx) / (g.DW * S.ce.z / g.z); S.ce.cy = g.cy - (my - g.my) / (g.DH * S.ce.z / g.z);
    S.ce.tay = true; ceApply();
  });
  function tha(e) { if (!p[e.pointerId]) return; delete p[e.pointerId]; S.ceKeo = ds().length > 0; if (S.ce && S.ceKeo) bat(); else g = null; }
  document.addEventListener('pointerup', tha); document.addEventListener('pointercancel', tha);
  document.addEventListener('wheel', function (e) {
    if (!S.ce || !e.target.closest('#cem')) return;
    e.preventDefault(); S.ce.z *= Math.exp(-e.deltaY * 0.0015); S.ce.tay = true; ceApply();
  }, { passive: false });
})();

// ---------- vẽ ----------
function oHtml(r, i, k, on, big) {
  var gi = S.gan[i], sh = r[4] !== 'r';
  var w = r[2] * k, h = r[3] * k;
  var st = 'left:' + r[0] * k + 'px;top:' + r[1] * k + 'px;width:' + w + 'px;height:' + h + 'px;';
  var inner = '', nguoi = gi !== undefined && src(gi) && laTach(i) ? S.tach[S.anh[gi].id] : '';
  if (gi !== undefined && src(gi)) {
    var iw = r[5] ? h : w, ih = r[5] ? w : h;
    inner = '<span class="phw" style="width:' + iw + 'px;height:' + ih + 'px;transform:translate(-50%,-50%)' + (r[5] ? ' rotate(-90deg)' : '') + '">' +
      anhImg(nguoi || src(gi), catCua(i), i, iw, ih, 'ph') + '</span>';
  } else if (gi !== undefined) inner = '#' + S.anh[gi].so;
  else inner = pad(i + 1);
  if (gi !== undefined && src(gi) && (S.khungLon || S.xem) && !big) inner += '<i class="sua"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg></i>';
  var tag = big ? 'div' : 'button';
  return '<' + tag + ' class="slot' + (on ? ' on' : '') + (sh ? ' sh' : '') + (gi !== undefined && S.anh[gi] && S.anh[gi].nho ? ' nho' : '') + '" style="' + st + '"' + (big ? '' : ' data-o="' + i + '" aria-label="Chọn ' + oTen(i) + '"') + '>' +
    '<span class="in' + (sh ? '' : ' r') + '" style="font-size:' + (big ? 11 : 9) + 'px;' + (sh ? mask(r[4], r[5]) : '') + (nguoi ? 'background:transparent;' + (on ? '' : 'border-color:transparent;') : '') + '">' + inner + '</span></' + tag + '>';
}
// Khung có ô chân dung tách nền (tach_nen, vd. Cổ tích; o_tach = số thứ tự ô, thiếu = ô đầu): người đứng thẳng trên nền khung, tách xong mới bỏ phông; tách lỗi thì giữ ảnh thường
function laTach(i) { var K = KHUNG[S.khung]; return i === (K.o_tach || 0) && !!K.tach_nen && !K.chu; }
// 31/12 (Hào): khách thấy xoá phông ngay trên khung, kèm câu báo đây là bản xem thử
function oXoaPhong() { var K = KHUNG[S.khung], o = K.o_tach || 0; return K.tach_nen && S.gan[o] !== undefined && S.anh[S.gan[o]] ? o : -1; }
function tachChu() { var o = oXoaPhong(); if (o < 0) return ''; var t = S.tach[S.anh[S.gan[o]].id]; return T(t === undefined ? 'tDang' : t ? 'tXem' : 'tNV'); }
function tachNote() { return KHUNG[S.khung].tach_nen ? '<div class="tachn" role="status">' + tachChu() + '</div>' : ''; }
// Ảnh người đã tách nền (ô bìa khung Tạp chí) – đặt đúng vị trí/cỡ như ảnh trong ô, nằm trên chữ MIRAFILM
function tachHtml(r, i, k) {
  var gi = S.gan[i], a = S.anh[gi], u = a && S.tach[a.id];
  if (!u || !src(gi)) return '';
  var w = r[2] * k, h = r[3] * k, iw = r[5] ? h : w, ih = r[5] ? w : h;
  return '<div class="slot tachd" style="z-index:2;pointer-events:none;overflow:hidden;left:' + r[0] * k + 'px;top:' + r[1] * k + 'px;width:' + w + 'px;height:' + h + 'px">' +
    '<span class="phw" style="width:' + iw + 'px;height:' + ih + 'px;transform:translate(-50%,-50%)' + (r[5] ? ' rotate(-90deg)' : '') + '">' +
    anhImg(u, catCua(i), i, iw, ih, 'ph') + '</span></div>';
}
// Dải film (khung Tạp chí): nền dải + chữ viền, chừa lỗ đúng các ô ảnh
function phimHtml(K, k) {
  if (!K.phim) return '';
  var W = 576 * k, H = 768 * k, g = '';
  K.phim.forEach(function (d) {
    var p = 'M' + d[0] + ' ' + d[1] + 'h' + d[2] + 'v' + d[3] + 'h' + (-d[2]) + 'z';
    d[6].forEach(function (o) { var r = K.o[o]; p += 'M' + r[0] + ' ' + r[1] + 'h' + r[2] + 'v' + r[3] + 'h' + (-r[2]) + 'z'; });
    g += '<path fill-rule="evenodd" fill="' + d[4] + '" d="' + p + '"/>';
    var y1 = d[1] + 5.6, y2 = d[1] + d[3] - 2.4, x0 = d[0];
    [26, 129, 234].forEach(function (x) { g += '<text x="' + (x0 + x) + '" y="' + y1 + '" fill="' + d[5] + '" font-size="4.6" font-family="Arial,sans-serif" font-weight="700" letter-spacing=".4">FILM NEGATIVE</text>'; });
    ['▷ 13', '▷ 13A', '▷ 14', '▷ 14A'].forEach(function (t, j) { g += '<text x="' + (x0 + 19 + j * 72) + '" y="' + y2 + '" fill="' + d[5] + '" font-size="4.6" font-family="Arial,sans-serif" font-weight="700">' + t + '</text>'; });
  });
  return '<svg class="phim" viewBox="0 0 576 768" width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;z-index:2;pointer-events:none" aria-hidden="true">' + g + '</svg>';
}
function frameHtml(w, big) {
  var K = KHUNG[S.khung], k = w / 576, co0 = K.chu && S.gan[0] !== undefined;
  var h = '<div class="frame' + (S.bw ? ' bw' : '') + '" data-w="' + w + '" data-big="' + (big ? 1 : 0) + '" style="width:' + w + 'px;height:' + w * 4 / 3 + 'px;background-image:url(' + K.bg + ');' + (big ? 'align-self:center' : '') + '">';
  if (co0) { h += '<i style="position:absolute;left:' + 4 * k + 'px;top:' + 3 * k + 'px;width:' + 316 * k + 'px;height:' + 36 * k + 'px;background:#141414"></i>'; tachNen(S.anh[S.gan[0]].id); }
  var ot = K.o_tach || 0; if (laTach(ot) && S.gan[ot] !== undefined) tachNen(S.anh[S.gan[ot]].id);
  K.o.forEach(function (r, i) { h += oHtml(r, i, k, !big && i === S.act, big); });
  h += phimHtml(K, k) + trenHtml(K, 0, 0, k) + (K.tren && !big && K.o[S.act] ? vienChonHtml(K.o[S.act], k) : '');
  // Chữ MIRAFILM nằm TRÊN ảnh bìa, người (đã tách nền) đè lên chữ – giống bản in
  if (co0) h += '<img class="chu" alt="" src="chu_mirafilm.png" style="z-index:2;left:' + K.chu[0] * k + 'px;top:' + K.chu[1] * k + 'px;width:' + K.chu[2] * k + 'px;height:' + K.chu[3] * k + 'px">' + tachHtml(K.o[0], 0, k);
  if (w >= 200) Object.keys(CHU_KHUNG[S.khung] || {}).forEach(function (o) { if (S.gan[o] !== undefined) h += '<div class="gl" style="z-index:3">' + chuKhungHtml(+o, 0, 0, k) + '</div>'; });
  if (K.chu && S.gan[0] === undefined) h += '<img class="chu" alt="" src="chu_mirafilm.png" style="left:' + K.chu[0] * k + 'px;top:' + K.chu[1] * k + 'px;width:' + K.chu[2] * k + 'px;height:' + K.chu[3] * k + 'px">';
  return h + '</div>';
}
function dung() { var n = 0; KHUNG[S.khung].o.forEach(function (_, i) { if (S.gan[i] !== undefined) n++; }); return n; }
function ve() {
  var app = $('app'), K = KHUNG[S.khung], tong = K.o.length, d = dung();
  // giữ nguyên lưới ảnh nếu danh sách ảnh không đổi: chỉ cập nhật nhãn, không tạo lại ảnh (tránh nhấp nháy trên iPhone)
  var sig = S.anh.map(function (a) { return a.id + (a.cho ? '*' : ''); }).join() + '|' + NN + (S.b2 ? '|b2' + S.buoc : ''), oldL = $('list');
  var giu = oldL && oldL.dataset.sig === sig && !(S.het && !S.xong) && !S.xong;
  var old = app.querySelectorAll('.luu,.panel,' + (giu ? '' : '.list,') + '.foot,.msg,.zoom,.klon:not(.nten):not(.nqr),.ce,.thu,.snk,.b2w');
  var top = $('list') ? $('list').scrollTop : 0;
  var manCu = app.querySelector('.b2w'), cuonCu = manCu && { lk: manCu.classList.contains('lk'), y: manCu.scrollTop, khay: S.khayVe, x: (manCu.querySelector('.khay') || {}).scrollLeft || 0 };   // vẽ lại vẫn đứng đúng chỗ đang cuộn
  [].forEach.call(old, function (e) { e.remove(); });
  var lh = '';
  var h = '';
  if (S.het && !S.xong) {
    var xg = coDuGhep();
    h += '<div class="msg"><h2>' + (xg ? T('xongH') : T(S.tong === 1 ? 'duCombo1' : 'duCombo', S.tong)) + '</h2><p>' + (xg ? T(linkAlbum() ? 'alXongP' : 'xongP') : T('duComboP', S.tong)) + '</p>' + theAlbum(true) + ghepHtml() + nutLuu() + '<div class="box">';
    S.lan.forEach(function (l) { h += '<div><span>Combo ' + l.combo + '</span><span style="color:var(--mo)">' + (KHUNG[l.khung] ? tenKhung(l.khung) : l.khung) + ' | ' + (l.bw ? T('td_t') : T('mau_t')) + '</span></div>'; });
    h += '</div></div>';
  } else if (S.xong) {
    var c = S.xong.combo, t = S.tong, con = t ? t - c : 0;
    var xg2 = con <= 0 && coDuGhep();
    h += '<div class="msg"><h2>' + (con > 0 ? T('daGuiC', c, t) : xg2 ? T('xongH') : t ? T(t === 1 ? 'duCombo1' : 'duCombo', t) : T('daGuiL')) + '</h2><p>' + (xg2 ? T(linkAlbum() ? 'alXongP' : 'xongP') : T('khung') + tenKhung(S.khung) + ', ' + (S.bw ? T('td_t') : T('mau_t')) + '. ' +
      (con > 0 ? T('conC', con) : T('inNgay'))) + '</p>' +
      (con > 0 && !xg2 ? '<p>' + T('conK', tenKhung(S.khung)) + '</p>' : '') +   // 21/12 (Hào): gói nhiều combo được chọn lại cùng khung (vd. 2 Tạp chí, ảnh khác nhau)
      (con > 0 ? '<button class="btn" data-k="combo">' + T('chonC') + (c + 1) + '</button>' : '') +
      theAlbum(con <= 0) +
      (con > 0 ? '' : ghepHtml()) + nutLuu();
    if (!xg2) {  // đã có ảnh ghép thật thì không cần bản xem trước và danh sách ô
      h += frameHtml(240, true) + '<div class="box">';
      K.o.forEach(function (_, i) { var a = S.anh[S.gan[i]]; if (a) h += '<div><span>' + oTen(i) + '</span><span style="color:var(--mo)">' + T('tam') + a.so + '</span></div>'; });
      h += '</div>';
    }
    h += (!t ? '<button class="btn ghost" data-k="combo">' + T('chonThem') + '</button>' : '') + '</div>';
  } else if (S.b2 && S.buoc === 2 && S.chonK && luoiKhung() && !theoMayChinh()) {
    h += luoiHtml();
  } else if (S.b2 && S.buoc === 2) {
    h += b2Html(d, tong);
  } else {
    var cur = S.gan[S.act], h0 = h.length;
    h += '<div class="panel"><div class="row"><div class="mini">' + frameHtml(132) +
      '<button class="phong-khung" data-k="khunglon" aria-label="' + T('xemKhung') + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></button></div>' +
      '<div class="side">' + chonKhungHtml() + '<div class="nav">' +
      '<button data-k="truoc" aria-label="' + T('oTruoc') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      (cur !== undefined ? '<button class="c" data-k="chinh"><b>' + oTen(S.act) + '</b><small>' + T('tam') + S.anh[cur].so + ' | <u>' + T('chinh') + '</u></small></button>' :
        '<div class="c"><b>' + oTen(S.act) + '</b><small>' + T('chuaco') + (K.o[S.act][5] ? T('ngang') : '') + '</small></div>') +
      '<button data-k="sau" aria-label="' + T('oSau') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
      '<div class="seg" style="grid-template-columns:1fr 1fr"><button data-k="mau" class="' + (!S.bw ? 'on' : '') + '">' + T('mau') + '</button><button data-k="td" class="' + (S.bw ? 'on' : '') + '">' + T('td') + '</button></div></div></div></div>';
    if (S.b2) h = h.slice(0, h0);   // 2 bước: bước 1 chỉ có lưới ảnh, không có khung nhỏ phía trên
    var lhd = S.b2 ? '<div class="b1h"><b>' + T('b1H') + '</b><span>' + T('b1P') + '</span></div>' : '<div class="lh"><b>' + esc(S.ten) + ' | ' + S.anh.length + T('soTam') + '</b>' + (S.dangLen ? '<span class="dl">' + T('dangLen') + '</span>' : '<span class="lb">' + T('bamXem') + '</span>') + '</div>';
    lh = '<div class="list' + (S.b2 ? ' b1' : '') + '" id="list" data-sig="' + sig + '">' + daiAlbum() + lhd + '<div class="uphd" id="uphd">' + T('upHd') + '</div><div class="grid">' + themHtml();
    var dung_ = {}; Object.keys(S.gan).forEach(function (o) { if (+o < tong) dung_[S.gan[o]] = +o; });
    var thuTu = S.anh.map(function (_, i) { return i; }).sort(function (x, y) { return (S.anh[y].up ? 1 : 0) - (S.anh[x].up ? 1 : 0) || x - y; });
    thuTu.forEach(function (i) {
      var a = S.anh[i], u = dung_[i] !== undefined;
      lh += '<button class="tile' + (u ? ' used' : '') + (a.nho ? ' nho' : '') + (a.cho ? ' cho' : '') + '" data-anh="' + i + '" aria-label="' + T('xemTam') + a.so + '">' + (src(i) ? '<img alt="" loading="lazy" src="' + src(i) + '">' : '') +
        '<span class="n">#' + esc(a.so) + (a.up ? '<em class="dc">' + (a.cho ? T('dangUp') : T('dc')) + '</em>' : '') + (a.nho && !a.cho ? '<em class="dc nho">' + T('dcNho') + '</em>' : '') + '</span>' +
        (u ? '<span class="t">' + oTen(dung_[i]) + '</span>' : '') +
        (a.cho ? '' : '<span class="tim' + (S.tim[a.id] ? ' on' : '') + '" data-tim="' + a.id + '" role="button" aria-label="' + T('tim') + a.so + '"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></span>') + (window.NHOM ? NHOM.timHtml(a.id) : '') + '</button>';
    });
    lh += '</div></div>';
    var nt = dsTim().length;
    if (S.b2) h += '\u0001<div class="foot b1f"><div class="s"><b>' + T('daThich', nt) + '</b><span class="lb">' + (daChon() || !luoiKhung() ? T('canO', tong) : khoangO()) + '</span></div>' +
      '<button class="btn" data-k="b2">' + T(daChon() || !luoiKhung() || theoMayChinh() ? 'ghepKhung' : 'chonKhung') + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>';
    else h += '\u0001<div class="foot">' + (nt ? '<button class="btn ghost taitim" data-k="taitim"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg>' + T('taiTim', nt) + '</button>' : '') + '<div class="s' + (nt ? ' an' : '') + '"><b>' + T('daChon') + d + '/' + tong + '</b><span class="lb">' + (S.tong > 1 ? '<span class="cum">Combo ' + Math.min(S.daGui + 1, S.tong) + '/' + S.tong + '</span> | ' : '') + (d === tong ? T('kiemTra') : '<span class="cum">' + T('con') + (tong - d) + T('oTrong') + '</span>') + '</span></div>' +
      ((window.NHOM && NHOM.footHtml()) || '<button class="btn" data-k="gui"' + (d === tong && !S.dangGui && !S.upCho ? '' : ' disabled') + '>' + (S.dangGui ? T('dangGui') : T('gui')) + '</button>') + '</div>';
    if (S.snk && !S.zoom && !S.khungLon && !S.xem) h += '<div class="snk"><span>' + T('daDat', S.anh[S.gan[S.snk.o]].so, oTen(S.snk.o)) + '</span><button data-k="snkchinh">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg>' + T('chinh') + '</button></div>';
    var coNho = K.o.some(function (_, i) { var a = S.anh[S.gan[i]]; return a && a.nho; });
    if (S.xem) h += xemHtml(coNho);
    if (S.khungLon) h += '<div class="klon"><div class="lb">' + (d ? T('chamCo') : T('chamO')) + oTen(S.act) + T('dangChon') + '</div>' + frameHtml(Math.min(320, innerWidth - 48)) +
      '<button class="btn" data-k="dongkhung" style="min-width:160px;background:var(--the);color:var(--nau)">' + T('xong') + '</button></div>';
    if (S.timMo) h += timHtml();
    if (S.zoom !== null) h += zoomHtml();
    if (S.ce) h += ceHtml();
  }
  var cat = h.split('\u0001');
  if (cat.length > 1 && giu) {
    oldL.insertAdjacentHTML('beforebegin', cat[0]); oldL.insertAdjacentHTML('afterend', cat[1]);
    var lhEl = oldL.querySelector('.lh'); if (lhEl) lhEl.outerHTML = lhd;
    if ($('uphd')) $('uphd').textContent = T('upHd');
    if ($('them')) $('them').outerHTML = themHtml();
    [].forEach.call(oldL.querySelectorAll('[data-tim]'), function (t) { t.classList.toggle('on', !!S.tim[t.dataset.tim]); });
    var dg = {}; Object.keys(S.gan).forEach(function (o) { if (+o < tong) dg[S.gan[o]] = +o; });
    [].forEach.call(oldL.querySelectorAll('.tile'), function (b) {
      var i = +b.dataset.anh, u = dg[i] !== undefined, t = b.querySelector('.t');
      b.classList.toggle('used', u);
      if (u) { if (!t) { t = document.createElement('span'); t.className = 't'; b.appendChild(t); } t.textContent = oTen(dg[i]); } else if (t) t.remove();
      if (!b.querySelector('img') && src(i)) b.insertAdjacentHTML('afterbegin', '<img alt="" loading="lazy" src="' + src(i) + '">');
    });
  } else app.insertAdjacentHTML('beforeend', cat.join(lh));
  var gg = $('ghepg');
  if (gg && gg.children.length > 1) {
    var w = function () { return gg.children[1].offsetLeft - gg.children[0].offsetLeft; };
    gg.scrollLeft = (S.ghepI || 0) * w();
    gg.addEventListener('scroll', function () {
      var i = Math.round(gg.scrollLeft / w());
      if (i !== S.ghepI) { S.ghepI = i; [].forEach.call(gg.nextSibling.children, function (d, k) { d.className = k === i ? 'on' : ''; }); }
    }, { passive: true });
  }
  document.body.classList.toggle('dangghep', !!(S.b2 && S.buoc === 2 && !S.xong && app.querySelector('.b2f')));
  if (S.zoom !== null) zApply();
  if (S.ce) ceApply();
  if ($('list')) $('list').scrollTop = top;
  var manMoi = app.querySelector('.b2w');
  if (manMoi && cuonCu && manMoi.classList.contains('lk') === cuonCu.lk) { manMoi.scrollTop = cuonCu.y; if (cuonCu.khay === S.khay && manMoi.querySelector('.khay')) manMoi.querySelector('.khay').scrollLeft = cuonCu.x; }
  S.khayVe = S.khay;
  // hàng khung vuốt ngang (trên 3 khung): vẽ lại vẫn thấy khung đang chọn
  var kOn = app.querySelector('.seg.nhieu .on');
  if (kOn) kOn.parentNode.scrollLeft = kOn.getBoundingClientRect().left - kOn.parentNode.getBoundingClientRect().left - 24;
  var m = $('main'); if (m) m.remove();
  if (window.NHOM) NHOM.sauVe();
}
function xemHtml(coNho) {
  return '<div class="klon"><h3>' + T('xemH') + '</h3><div class="lb">' + T('xemP') + '</div>' + frameHtml(Math.min(320, innerWidth - 48)) + tachNote() +
    (coNho ? '<div class="luuy">' + T('luuY1') + '</div>' : '') +
    '<div class="hai"><button class="btn ghost" data-k="xemdong">' + T('quayLai') + '</button><button class="btn" data-k="guithat" style="background:var(--the);color:var(--nau)">' + T('gui') + '</button></div></div>';
}
// ---------- 20/12: bước 2 – ghép khung (khung lớn, khay ảnh đã thả tim, xoay / lật / chỉnh từng ô) ----------
var IC = {
  xoay: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',   // rotate-cw
  lat: '<path d="m3 7 5 5-5 5V7"/><path d="m21 7-5 5 5 5V7"/><path d="M12 20v2M12 14v2M12 8v2M12 2v2"/>',   // flip-horizontal
  doi: '<rect x="8" y="3" width="13" height="13" rx="2"/><path d="M16 20.5H5a2 2 0 0 1-2-2V8"/>',   // chồng ảnh
  bo: '<path d="M21 9v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"/><path d="M16 5h6"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',   // image-minus
  luu: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  lui: '<path d="M15 6l-6 6 6 6"/>'
};
function ic(k, n) { return '<svg width="' + (n || 18) + '" height="' + (n || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + '</svg>'; }
function b2Html(d, tong) {
  var K = KHUNG[S.khung], cur = S.gan[S.act], ds = S.khay === 'tim' ? dsTim() : S.anh.filter(function (a) { return !a.cho; });
  if (K.tach_nen && !S.sanTach) { S.sanTach = 1; boTach().catch(function () { S.sanTach = 0; }); }   // tải sẵn bộ xoá phông trong lúc khách chọn ảnh
  var cao = innerHeight >= 780 ? 104 : innerHeight >= 680 ? 92 : 80;   // khay ảnh hiện trọn tấm, khung lớn nhường chỗ
  var bao = KHUNG[S.khung].tach_nen ? 30 : 0;   // chỗ cho câu báo xoá phông dưới khung
  var W = Math.round(Math.min(innerWidth - 32, 460, Math.max(innerHeight - bao < 680 ? bao ? 196 : 216 : 240, (innerHeight - (document.querySelector('#nhom .na') ? 336 : 290) - bao - cao) * 0.75)));
  var h = '<div class="b2w"><div class="b2top"><button class="lui" data-k="b1" aria-label="' + T('veB1') + '">' + ic('lui') + '<span>' + T('veB1') + '</span></button>' + hangKhungHtml() + '</div><div class="b2m"><div class="b2f" style="width:' + W + 'px">' + frameHtml(W) + '</div></div>';
  h += '<div class="b2o"><b>' + oTen(S.act) + '<small>' + (cur !== undefined ? T('tamH') + esc(S.anh[cur].so) : T('chuaco')) + '</small></b><span>' + (cur !== undefined ? S.doi === S.act || theoMayChinh() ? T('doiKhay') : T('chamO1') : T('datVao')) + '</span></div>' + tachNote() + '<div class="b2k"><div class="kh"><div class="seg ks"><button data-k="khaytim" class="' + (S.khay === 'tim' ? 'on' : '') + '">' + T('khayTim', dsTim().length) + '</button><button data-k="khayhet" class="' + (S.khay !== 'tim' ? 'on' : '') + '">' + T('khayHet', S.anh.length) + '</button></div>' +
    '<div class="seg km"><button data-k="mau" class="' + (!S.bw ? 'on' : '') + '">' + T('mau') + '</button><button data-k="td" class="' + (S.bw ? 'on' : '') + '">' + T('td') + '</button></div></div><div class="khay" style="--cao:' + cao + 'px">';
  var dg = {}; Object.keys(S.gan).forEach(function (o) { if (+o < tong) dg[S.gan[o]] = +o; });
  if (!ds.length) h += '<p class="trong">' + T('khayTrong') + '</p>';
  ds.forEach(function (a) {
    var i = S.anh.indexOf(a), u = dg[i] !== undefined;
    h += '<button class="kt' + (u ? ' used' : '') + (a.nho ? ' nho' : '') + '" data-dat="' + i + '" aria-label="' + T('dat') + oTen(S.act) + ' #' + esc(a.so) + '">' + (src(i) ? '<img alt="" src="' + src(i) + '">' : '') +
      '<span class="n">#' + esc(a.so) + '</span>' + (u ? '<span class="t">' + pad(dg[i] + 1) + '</span>' : '') + '</button>';
  });
  h += '</div></div></div>';
  h += '<div class="foot"><div class="s"><b>' + T('daGhep', d, tong) + '</b><span class="lb">' + (S.tong > 1 ? 'Combo ' + Math.min(S.daGui + 1, S.tong) + '/' + S.tong + ' | ' : '') + (d === tong ? T('duO') : T('conO', tong - d)) + '</span></div>' +
    ((window.NHOM && NHOM.footHtml()) || '<button class="btn" data-k="gui"' + (d === tong && !S.dangGui && !S.upCho ? '' : ' disabled') + '>' + (S.dangGui ? T('dangGui') : T('kiemAnh')) + '</button>') + '</div>';
  var coNho = K.o.some(function (_, i) { var a = S.anh[S.gan[i]]; return a && a.nho; });
  if (S.xem) h += xemHtml(coNho);
  if (S.ce) h += ceHtml();
  return h;
}
function ceXoay(lat) {
  demCA('xoay');   // xoay / lật ngay trong màn phóng to
  var o = S.ce.o, id = S.ce.id, k = S.khung + '|' + o, x = xlO(o, id);
  x = { id: id, r: lat ? x.r : (x.r + 90) % 360, l: lat ? (x.l ? 0 : 1) : x.l };
  if (!x.r && !x.l) delete S.xl[k]; else S.xl[k] = x;
  delete S.cat[k];
  var c = catTuDong(o, id); S.ce.cx = c.cx; S.ce.cy = c.cy; S.ce.z = 1; S.ce.tay = false; ceVe();
}
function zoomHtml() {
  var i = S.zoom, a = S.anh[i], act = oTen(S.act), at;
  Object.keys(S.gan).forEach(function (o) { if (S.gan[o] === i && +o < KHUNG[S.khung].o.length) at = +o; });
  var cur = S.gan[S.act];
  var note = at === undefined ? (cur !== undefined ? act + T('dangCo') + S.anh[cur].so + T('seThay') : '') :
    (at === S.act ? T('oDay') + act : T('oDay') + oTen(at) + T('chuyen') + act);
  if (!note) note = T('chum');
  if (a.nho) note = T('nhoCanh') + '\n' + note;
  return '<div class="zoom"><div class="h"><span style="font-size:15px;font-weight:500">' + T('tamH') + esc(a.so) + ' | ' + (i + 1) + '/' + S.anh.length + '</span>' +
    (a.cho ? '' : a.up ? '<button class="tv xoa" data-k="xoaup">' + T('xoaUp') + '</button>' : S.b2 ? '' : '<button class="tv" data-luu="' + esc(a.id) + '">' + esc(nutLuuChu(a.id)) + '</button>') +
    '<button data-k="dong" aria-label="' + T('dong') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<div class="m"><div class="zimg" id="zimg">' + (src(i) || S.zoomGoc === a.id ? '<img alt="" data-k="phong"' + (S.zoomGoc === a.id ? ' class="full"' : '') + ' src="' + (S.zoomGoc === a.id ? gocSrc(a.id) : S.lon[a.id] || src(i)) + '">' : '<div style="width:320px;height:213px"></div>') + '</div>' +
    '<button class="ar" style="left:4px" data-k="ztruoc" aria-label="' + T('tTruoc') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>' +
    '<button class="ar" style="right:4px" data-k="zsau" aria-label="' + T('tSau') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
    (S.b2 ? '<div class="f"><span>' + (a.nho ? T('nhoCanh') + '\n' : '') + T('timGoiY') + '</span><div class="zhai' + (a.up || a.cho ? ' mot' : '') + '">' + (a.up || a.cho ? '' : '<button class="btn ghost zluu" data-luu="' + esc(a.id) + '">' + ic('luu') + '<span>' + esc(nutLuuChu(a.id)) + '</span></button>') + '<button class="btn ztim' + (S.tim[a.id] ? ' on' : '') + '" data-k="ztim"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' + (S.tim[a.id] ? T('boTimZ') : T('timZ')) + '</button></div></div></div>' :
    '<div class="f"><span>' + note + '</span>' + ((window.NHOM && NHOM.nutDat(at, act)) || '<button class="btn" data-k="' + (at === S.act ? 'bo' : 'dat') + '">' + (at === S.act ? T('bo') : T('dat')) + act + '</button>') + '</div></div>');
}

// ---------- thao tác ----------
// 28/12 (Sổ lỗi 2d8074f0): khách gỡ ảnh trong lúc đang gửi → gửi xong trang trắng. Đang gửi thì khoá mọi thao tác sửa khung.
function guiHet() { S.dangGui = false; var t = $('toast'); if (t) t.remove(); }   // gửi xong hoặc lỗi (kể cả mất mạng): mở khoá, gỡ câu "Đang gửi"
function khoaGui() { if (!S.dangGui) return false; toast(T('khoaGui')); return true; }
function dat(i, bo) {
  if (khoaGui()) return;
  if (window.NHOM && NHOM.chan('dat', i, bo)) return;   // máy không giữ nút Gửi in: thành gợi ý cho máy chốt
  var tong = KHUNG[S.khung].o.length;
  Object.keys(S.gan).forEach(function (o) { if (S.gan[o] === i) delete S.gan[o]; });
  S.snk = null;
  if (!bo) {
    S.gan[S.act] = i;
    var o0 = S.act; S.snk = { o: o0 }; clearTimeout(S.snkHen); S.snkHen = setTimeout(function () { if (S.snk && S.snk.o === o0) { S.snk = null; var e = document.querySelector('.snk'); if (e) e.remove(); } }, 6000);
    for (var j = 1; j <= tong; j++) { var t = (S.act + j) % tong; if (S.gan[t] === undefined) { S.act = t; break; } }
  }
  S.zoom = null; S.phong = false; ve();
}
function gui() {
  var K = KHUNG[S.khung];
  // cat = khung cắt [trái, trên, phải, dưới] theo tỉ lệ 0..1 của ảnh gốc: PC admin cắt đúng vậy rồi mới đưa lên Canva
  var chon = K.o.map(function (_, i) {
    var a = S.anh[S.gan[i]], c = catCua(i), w = cuaSo(i, c.id, c.z), r4 = function (v) { return Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000; };
    var x = xlO(i, a.id), d = { o: i + 1, ten: a.ten, id: a.id, cat: [r4(c.cx - w[0] / 2), r4(c.cy - w[1] / 2), r4(c.cx + w[0] / 2), r4(c.cy + w[1] / 2)] };
    if (x.r) d.xoay = x.r; if (x.l) d.lat = 1;   // 20/12: cat tính trên ảnh đã xoay (chiều kim đồng hồ) rồi lật ngang – PC admin làm đúng thứ tự đó trước khi cắt
    return d;
  });
  if (S.demo) { S.daGui++; S.xong = { combo: S.daGui, tong: S.tong }; if (window.NHOM) NHOM.daGui(S.xong); ve(); return; }
  S.dangGui = true; ve();
  var body = { a: 'gui', f: S.f, khung: S.khung, bw: S.bw, chon: chon };
  function thang() { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
  // 17/12 chọn cùng nhóm: gửi qua máy chủ nhóm (chỉ máy giữ nút gửi được); máy chủ nhóm không trả lời thì gửi thẳng như cũ
  (window.NHOM && NHOM.coThat() ? NHOM.guiIn(body).then(function (r) { return r.as || { ok: false, loi: r.err }; }, thang) : thang())
    .then(function (r) { guiHet(); if (!r.ok) throw new Error(r.loi); if (r.tong) S.tong = r.tong; S.daGui = Math.max(S.daGui, r.combo); S.xong = r; S.zoom = null; S.khungLon = S.timMo = false; demGui(); if (window.NHOM) NHOM.daGui(r); ve(); theoDoiGhep(); })
    .catch(function (e) { guiHet(); if (window.NHOM) NHOM.dongBo(); demCA('guiloi'); ve(); alert(T('chuaGui', loiDich(e.message || e))); });
}
// xem lớn: tải bản nét hơn (1600px) cho tấm đang xem
function thoiTai() { clearTimeout(S.gocHen); S.zoomGoc = null; var a = S.anh[S.zoom], o = a && GOC[a.id]; if (o && o.file) { o.bam = o.giu = false; } else if (o && !o.bam) boGoc(a.id); }   // rời tấm đang xem: thôi tải dở nếu khách chưa bấm Lưu
function moZoom(i) {
  if (S.zoom !== i) thoiTai();
  S.zoom = i; Z = { s: 1, x: 0, y: 0 }; ve();
  var a = S.anh[i];
  clearTimeout(S.gocHen); if (IOS && a && !a.up && !a.cho) S.gocHen = setTimeout(function () { if (S.zoom === i) layGoc(a).catch(function () {}); }, 1500);
  if (S.demo || !a || S.lon[a.id]) return;
  // ảnh Drive 1600px (Safari/Chrome mở được; trình duyệt Instagram chặn thì giữ bản 640px)
  var u = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(a.id) + '&sz=w1600';
  var im = new Image();
  im.onload = function () {
    if (im.naturalWidth < 700) return;
    S.lon[a.id] = u;
    if (S.zoom === i) { var im0 = zImg(); if (im0 && S.zoomGoc !== a.id) im0.src = u; }
  };
  im.onerror = function () { // trình duyệt trong app (Instagram...) chặn ảnh Drive -> lấy bản 1200px qua máy chủ
    goi('a=anh&f=' + encodeURIComponent(S.f) + '&s=1200&ids=' + a.id).then(function (r) {
      var b = r.anh && r.anh[a.id]; if (!b) return;
      S.lon[a.id] = b; if (S.zoom === i) { var im0 = zImg(); if (im0 && S.zoomGoc !== a.id) im0.src = b; }
    }).catch(function () {});
  };
  im.src = u;
}
// xem lớn: chụm 2 ngón / chạm đúp để phóng to, kéo khi đang phóng, vuốt ngang khi chưa phóng để đổi tấm
var Z = { s: 1, x: 0, y: 0 };
function zImg() { var z = $('zimg'); return z && z.querySelector('img'); }
function zApply() {
  var im = zImg(); if (!im) return;
  var w = im.offsetWidth, h = im.offsetHeight;
  Z.s = Math.min(5, Math.max(1, Z.s));
  Z.x = Math.min(0, Math.max(w * (1 - Z.s), Z.x));
  Z.y = Math.min(0, Math.max(h * (1 - Z.s), Z.y));
  if (Z.s === 1) { Z.x = 0; Z.y = 0; }
  im.style.transform = 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + Z.s + ')';
  var m = document.querySelector('.zoom .m'); if (m) m.classList.toggle('phong', Z.s > 1);
}
function zLocal(cx, cy) { var r = zImg().getBoundingClientRect(); return { x: cx - r.left + Z.x, y: cy - r.top + Z.y }; }
function zTo(s, cx, cy) { // phóng tới mức s, giữ nguyên điểm dưới (cx, cy)
  var c = zLocal(cx, cy), px = (c.x - Z.x) / Z.s, py = (c.y - Z.y) / Z.s;
  Z.s = s; Z.x = c.x - s * px; Z.y = c.y - s * py; zApply();
}
function phongTo(e) { zTo(Z.s > 1 ? 1 : 2.5, e.clientX, e.clientY); }
(function () {
  var g = null, lastTap = 0;
  function d(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
  function c(t) { return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 }; }
  document.addEventListener('touchstart', function (e) {
    if (!e.target.closest || !e.target.closest('#zimg') || !zImg()) return;
    if (e.touches.length === 1 && Z.s === 1 && zImg().classList.contains('full')) return;   // đang mời nhấn giữ để lưu
    var t = e.touches;
    if (t.length === 2) { var m = c(t), l = zLocal(m.x, m.y); g = { pinch: true, d0: d(t), s0: Z.s, px: (l.x - Z.x) / Z.s, py: (l.y - Z.y) / Z.s, moved: true }; }
    else if (t.length === 1) g = { x0: t[0].clientX, y0: t[0].clientY, zx: Z.x, zy: Z.y, moved: false, t0: Date.now() };
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (!g) return; var t = e.touches; e.preventDefault();
    if (g.pinch && t.length === 2) {
      var m = c(t), l = zLocal(m.x, m.y);
      Z.s = Math.min(5, Math.max(1, g.s0 * d(t) / g.d0));
      Z.x = l.x - Z.s * g.px; Z.y = l.y - Z.s * g.py; zApply();
    } else if (!g.pinch && t.length === 1) {
      var dx = t[0].clientX - g.x0, dy = t[0].clientY - g.y0;
      if (Math.abs(dx) + Math.abs(dy) > 8) g.moved = true;
      if (Z.s > 1) { Z.x = g.zx + dx; Z.y = g.zy + dy; zApply(); }
      else g.dx = dx;
    }
  }, { passive: false });
  document.addEventListener('touchend', function (e) {
    if (!g) return;
    if (e.touches.length) { if (g.pinch) g = null; return; }
    var now = Date.now(), ch = e.changedTouches[0];
    if (!g.pinch && !g.moved) {
      if (now - lastTap < 300) { zTo(Z.s > 1 ? 1 : 2.5, ch.clientX, ch.clientY); lastTap = 0; }
      else lastTap = now;
    } else if (!g.pinch && Z.s === 1 && Math.abs(g.dx || 0) > 50) {
      moZoom((S.zoom + (g.dx < 0 ? 1 : S.anh.length - 1)) % S.anh.length);
    }
    g = null; e.preventDefault();
  }, { passive: false });
})();
document.addEventListener('click', function (e) {
  var tm = e.target.closest('[data-tim]');
  if (tm) { e.preventDefault(); e.stopPropagation(); var id = tm.dataset.tim; S.tim[id] = !S.tim[id]; if (!S.tim[id]) delete S.tim[id]; else demCA('tim'); luuTim(); if (window.NHOM) NHOM.tim(id, S.tim[id]); tm.classList.toggle('on', !!S.tim[id]); return ve(); }
  var b = e.target.closest('button,[data-k="phong"]'); if (!b) return;
  if (b.dataset.luu) return luuAnh(S.anh.filter(function (a) { return a.id === b.dataset.luu; }));
  if (b.dataset.nn) return doiNN(b.dataset.nn, true);
  var tong = KHUNG[S.khung].o.length;
  if (b.dataset.mau) {   // lưới khung: chạm thẻ là vào ghép
    if (Date.now() - S.chonLuc < 400) return;   // chạm đúp nút Chọn khung: lần chạm sau không rơi vào thẻ bên dưới
    if (khoaGui() || window.NHOM && NHOM.chan('sua')) return;
    if (b.dataset.mau !== S.khung) { if (daChon()) demCA('doikhung'); doiKhung(b.dataset.mau); }
    S.daChonK = true; S.chonK = false; S.mauLuc = Date.now(); return ve();
  }
  if (Date.now() - S.mauLuc < 400 && (b.dataset.dat || b.dataset.o || b.dataset.k === 'mau' || b.dataset.k === 'td')) return;   // chạm đúp thẻ khung: lần chạm sau không đặt nhầm ảnh, không đổi màu
  if (b.dataset.khung) {  // đổi khung: giữ lại ảnh đã chọn của từng khung, bấm nhầm quay lại vẫn còn
    if (b.dataset.khung === S.khung) return;
    if (khoaGui() || window.NHOM && NHOM.chan('sua')) return;
    demCA('doikhung');
    doiKhung(b.dataset.khung); return ve();
  }
  if (S.ce && Date.now() - S.ce.luc < 400) return;   // khách quen chạm 2 lần: lần sau không rơi vào nút của màn chỉnh vừa mở
  if (b.dataset.o && S.b2 && S.buoc === 2 && !S.xem) {   // bước 2: ô có ảnh → mở màn chỉnh; ô trống (hoặc máy chỉ được gợi ý) → chọn ô
    var o2 = +b.dataset.o; S.doi = null;
    if (S.gan[o2] !== undefined && !theoMayChinh()) return ceMo(o2);
    S.act = o2; return ve();
  }
  if (b.dataset.o) { S.act = +b.dataset.o; if ((S.khungLon || S.xem) && S.gan[S.act] !== undefined) { if (window.NHOM && NHOM.chan('sua')) return; return ceMo(S.act); } if (S.xem) return ve(); S.khungLon = false; return ve(); }
  if (b.dataset.anh) { moZoom(+b.dataset.anh); return; }
  if (b.dataset.dat) { S.doi = null; dat(+b.dataset.dat); return; }
  switch (b.dataset.k) {
    case 'truoc': S.act = (S.act + tong - 1) % tong; return ve();
    case 'sau': S.act = (S.act + 1) % tong; return ve();
    case 'mau': if (khoaGui() || window.NHOM && NHOM.chan('sua')) return; S.bw = false; return ve();
    case 'td': if (khoaGui() || window.NHOM && NHOM.chan('sua')) return; S.bw = true; demCA('td'); return ve();
    case 'dong': if (S.zoom !== null) thoiTai(); S.zoom = null; S.phong = false; return ve();
    case 'khunglon': S.khungLon = true; return ve();
    case 'dongkhung': S.khungLon = false; return ve();
    case 'phong': return phongTo(e);
    case 'ztruoc': return moZoom((S.zoom + S.anh.length - 1) % S.anh.length);
    case 'zsau': return moZoom((S.zoom + 1) % S.anh.length);
    case 'dat': return dat(S.zoom);
    case 'bo': return dat(S.zoom, true);
    case 'gui': if (window.NHOM && NHOM.chan('sua')) return; if (S.upCho) return toast(T('dangUpCho')); S.xem = true; S.snk = null; demCA('xem'); return ve();
    case 'taitim': if (!dsTim().length) return toast(T('timTrong')); S.timMo = true; return ve();
    case 'timdong': S.timMo = false; return ve();
    case 'taihet': return taiHet();
    case 'xoaup': if (khoaGui()) return; return xoaUp(S.zoom);
    case 'guithat': S.xem = false; return gui();
    case 'xemdong': S.xem = false; return ve();
    case 'snkchinh': if (window.NHOM && NHOM.chan('sua')) return; var so = S.snk.o; S.snk = null; return ceMo(so);
    case 'chinh': if (window.NHOM && NHOM.chan('sua')) return; return ceMo(S.act);
    case 'cedong': return ceDong();
    case 'cegiua': var c0 = catTuDong(S.ce.o, S.ce.id); S.ce.cx = c0.cx; S.ce.cy = c0.cy; S.ce.z = 1; S.ce.tay = false; return ceApply();
    case 'cexong': return ceDong(true);
    case 'luu': return luuLink();
    case 'doikhung': if (khoaGui() || window.NHOM && NHOM.chan('sua')) return; S.chonK = true; S.chonLuc = Date.now(); S.doi = null; S.snk = null; return ve();
    case 'b2': demGhep(); S.buoc = 2; S.chonK = !daChon() && !theoMayChinh(); S.chonLuc = Date.now(); if (!dsTim().length) S.khay = 'het'; S.zoom = null; return ve();
    case 'b1': demCA('lai'); S.buoc = 1; return ve();
    case 'khaytim': S.khay = 'tim'; return ve();
    case 'khayhet': S.khay = 'het'; return ve();
    case 'cexoay': return ceXoay();
    case 'celat': return ceXoay(true);
    case 'cedoi': var od = S.ce.o; ceDong(); S.act = S.doi = od; S.xem = false; return ve();
    case 'cebo': var ob = S.ce.o; ceDong(); S.act = ob; S.xem = false; return dat(S.gan[ob], true);
    case 'ztim': var za = S.anh[S.zoom]; if (!za) return; S.tim[za.id] = !S.tim[za.id]; if (!S.tim[za.id]) delete S.tim[za.id]; else demCA('tim'); luuTim(); if (window.NHOM) NHOM.tim(za.id, S.tim[za.id]); return ve();
    case 'anbar': S.anBar = true; return ve();
    case 'combo': if (window.NHOM && NHOM.chan('sua')) return; S.xong = null; S.gan = {}; S.ganK = {}; S.act = 0; S.chonK = true; S.chonLuc = Date.now(); S.daChonK = false; return ve();
  }
});
batDau();
// 17/12 (Hào): không phóng cả trang (lệch khung, giật). Chụm 2 ngón trên 1 ô ảnh → mở ảnh đó ở màn xem lớn, phóng ngay trong khung.
// 31/12: iPhone vẫn phóng được trang vì vùng cuộn (lưới, khay, khung) không nhận touch-action của html, và lúc đang cuộn thì gesturestart không chặn được.
// Nay touch-action đặt cho từng phần tử (giao-dien.css), chặn thêm touchmove 2 ngón; lỡ phóng rồi (vd. phóng từ trước) thì tự thu về.
['gesturestart', 'gesturechange', 'gestureend'].forEach(function (k) { document.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false }); });
document.addEventListener('touchstart', function (e) {
  if (e.touches.length < 2 || !e.target.closest) return;
  var b = e.target.closest('.tile[data-anh]');
  if (e.cancelable) e.preventDefault();
  if (b && S.zoom == null) moZoom(+b.dataset.anh);
}, { passive: false });
document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', function (e) { e.preventDefault(); });
(function () {
  var v = window.visualViewport, m = document.querySelector('meta[name="viewport"]'), hen; if (!v || !m) return;
  var goc = m.content;
  function thu() {   // ghi lại thẻ viewport thì iPhone đưa trang về đúng cỡ
    if (v.scale < 1.02) return;
    m.content = goc + ', minimum-scale=1, user-scalable=no'; setTimeout(function () { m.content = goc; }, 60);
  }
  v.addEventListener('resize', function () { clearTimeout(hen); hen = setTimeout(thu, 250); });
})();
// 31/12 (Hào): chỉ lưu được ảnh qua nút Lưu ảnh, không nhấn giữ bản xem trước (ảnh .full là bản nét, được giữ)
document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('#app') && !e.target.closest('input,a') && !e.target.classList.contains('full')) e.preventDefault(); });
document.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
