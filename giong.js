/* Bebyo · Lưu giọng và học cách phát âm của từng người (chủ dự án yêu cầu 05/12/2026).
   Mỗi người đọc một bài khoảng 30 giây và trả lời hai câu hỏi. Bebyo lưu:
   - tên, ngôn ngữ, giọng vùng miền, lĩnh vực;
   - cách máy nghe giọng người đó: so chữ máy nghe được với bài đọc, chỗ nào máy hay nghe nhầm ("dá" thay cho "giá")
     thì ghi thành một cách sửa, kèm số lần thấy và chữ đứng trước, đứng sau;
   - từ người đó hay dùng, độ chắc của máy nghe khi người đó nói, nhịp ngừng rồi nói tiếp;
   - dấu giọng (256 con số rút ra từ giọng nói, không phải bản ghi âm) để nhận ra người đó.
   Càng dùng càng đúng: mỗi lần người đó sửa một câu, mỗi lần đọc bài kiểm tra, Bebyo học thêm; cách sửa nào gây sai thì tự bỏ.
   Mọi thứ chỉ nằm trong máy (localStorage 'bebyo-giong'). Không giữ âm thanh: đoạn ghi âm để tạo dấu giọng xử lý xong là bỏ.
   Bộ nhận giọng: WeSpeaker ResNet34 (giấy phép CC BY 4.0), bản rút gọn 6,7 MB của onnx-community, chạy trong giong-nhan.js. */
(function () {
  'use strict';

  var KHOA = 'bebyo-giong', PHIEN_BAN = 1;
  function $(id) { return document.getElementById(id); }
  function bay() { return Date.now(); }
  function napKho() {
    try { var x = JSON.parse(localStorage.getItem(KHOA)); if (x && x.phienBan === PHIEN_BAN && Array.isArray(x.ds)) { x.dang = x.dang || { vi: null, en: null }; return x; } } catch (e) {}
    return { phienBan: PHIEN_BAN, dang: { vi: null, en: null }, ds: [] };
  }
  var KHO = napKho();
  function luu() { try { localStorage.setItem(KHOA, JSON.stringify(KHO)); } catch (e) {} }
  function timHoSo(id) { for (var i = 0; i < KHO.ds.length; i++) if (KHO.ds[i].id === id) return KHO.ds[i]; return null; }
  function hoSo(ben) { var p = timHoSo(KHO.dang[ben]); return p && p.ng === ben ? p : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function vb(vi, en) { return '<span class="v">' + vi + '</span><span class="e">' + en + '</span>'; }
  function theoNg(ng, vi, en) { return ng === 'en' ? en : vi; }
  function ngay(t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function luc(t, en) { var d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? (en ? 'today ' : 'hôm nay ') + ngay(t).slice(6) : ngay(t); }
  function phanTram(x) { return Math.round(x * 100) + '%'; }

  /* ===== Bài đọc và câu hỏi =====
     Bài 1 dùng để học (tình huống tư vấn thật, có số tiền, hướng, tên riêng). Bài 2 để kiểm tra: chuyện thường ngày,
     máy chưa từng nghe người đó đọc, nên đo được Bebyo có thật sự nghe đúng hơn không. Đọc chậm rãi khoảng 30 giây. */
  var BAI = {
    vi: [
      'Xin chào, tôi là {ten}. Hôm nay tôi giới thiệu căn hộ hai phòng ngủ ở tầng mười hai, hướng Đông Nam, ban công nhìn ra sông Hàn. Giá khoảng ba tỷ hai, đã gồm thuế và phí bảo trì. Anh chị thanh toán trước ba mươi phần trăm, ngân hàng cho vay phần còn lại. Dự án có hồ bơi, phòng gym, chỗ đậu xe dưới tầng hầm và sổ hồng lâu dài. Căn góc rộng rãi, thoáng mát, buổi sáng có nắng nhẹ, rất hợp với gia đình trẻ. Nếu cần, tôi gửi mặt bằng và bảng giá qua Zalo ngay chiều nay.',
      'Chào buổi sáng. Hôm nay trời đẹp, đường phố khá đông xe. Tôi thường uống một ly cà phê sữa đá trước khi làm việc. Buổi trưa tôi ăn cơm với đồng nghiệp ở quán gần văn phòng. Cuối tuần, gia đình tôi hay đi biển Mỹ Khê hoặc lên Bà Nà ngắm cảnh. Nếu có khách nước ngoài, tôi sẵn sàng giúp họ tìm hiểu văn hóa và món ăn Việt Nam. Bebyo giúp chúng tôi nói chuyện dễ dàng hơn.'
    ],
    en: [
      'Hello, my name is {ten}. I am visiting Da Nang this week and I am looking for a two bedroom apartment with a river view. My budget is around three billion dong. Could you tell me the price per square meter, the monthly management fee, and when the project will be handed over? Can foreigners own an apartment here, and for how long? Please send me the floor plan and the payment schedule by email or WhatsApp. Thank you very much.',
      'Good morning. The weather is lovely today, and the beach looks beautiful. I usually start my day with a cup of coffee and a short walk. Later, I like to try local food, especially noodle soup and fresh spring rolls. Next weekend, my family and I are planning a trip to Hoi An. We would love to learn more about Vietnamese culture.'
    ]
  };
  var CAU_HOI = {
    vi: ['Bạn hãy tự giới thiệu: tên, quê ở đâu, làm nghề gì.', 'Khi gặp khách, bạn thường nói câu gì đầu tiên?'],
    en: ['Please introduce yourself: your name and where you are from.', 'What would you like to ask about today?']
  };
  var MIEN = { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam', khac: 'Khác' };

  /* ===== Tách chữ để so =====
     Chữ thường, bỏ dấu câu; số viết bằng chữ số đổi ra chữ ("12" thành "mười hai", "30%" thành "ba mươi phần trăm")
     vì bài đọc viết bằng chữ còn máy nghe hay ghi bằng số. Chữ đổi từ số được đánh dấu để không học thành cách sửa. */
  var SO_VI = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function soViet(n) {
    if (n < 10) return SO_VI[n];
    if (n < 20) return 'mười' + (n % 10 ? ' ' + (n % 10 === 5 ? 'lăm' : SO_VI[n % 10]) : '');
    if (n < 100) { var dv = n % 10; return SO_VI[Math.floor(n / 10)] + ' mươi' + (dv ? ' ' + (dv === 1 ? 'mốt' : dv === 5 ? 'lăm' : SO_VI[dv]) : ''); }
    if (n < 1000) { var du = n % 100; return SO_VI[Math.floor(n / 100)] + ' trăm' + (du ? (du < 10 ? ' lẻ ' + SO_VI[du] : ' ' + soViet(du)) : ''); }
    if (n < 1000000) { var dn = n % 1000; return soViet(Math.floor(n / 1000)) + ' nghìn' + (dn ? ' ' + (dn < 100 ? 'không trăm ' + (dn < 10 ? 'lẻ ' + SO_VI[dn] : soViet(dn)) : soViet(dn)) : ''); }
    return String(n);
  }
  var SO_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var CHUC_EN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function soAnh(n) {
    if (n < 20) return SO_EN[n];
    if (n < 100) return CHUC_EN[Math.floor(n / 10)] + (n % 10 ? ' ' + SO_EN[n % 10] : '');
    if (n < 1000) return SO_EN[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + soAnh(n % 100) : '');
    if (n < 1000000) return soAnh(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + soAnh(n % 1000) : '');
    return String(n);
  }
  function chuThuong(s, ng) { return String(s || '').normalize('NFC').replace(/[’‘`]/g, "'").toLocaleLowerCase(ng === 'en' ? 'en' : 'vi'); }
  // Trả về danh sách chữ: { w: chữ để so, goc: chữ như trong câu, so: đổi từ chữ số, ten: thuộc tên người }.
  function tachTu(cau, ng, ten) {
    var s = String(cau || '').normalize('NFC').replace(/[’‘`]/g, "'");
    // "3,2 tỷ" đọc là "ba tỷ hai"; "30%" là "ba mươi phần trăm".
    s = s.replace(/(\d+)[,.](\d+)\s*(tỷ|tỉ|triệu|billion|million)/gi, '$1 $3 $2').replace(/%/g, ng === 'en' ? ' percent' : ' phần trăm');
    var tenTu = {}; (chuThuong(ten, ng).match(/[\p{L}']+/gu) || []).forEach(function (w) { tenTu[w] = 1; });
    var ra = [], m, re = /[\p{L}\p{N}']+/gu, cuoiTruoc = 0, dauCau = true;
    while ((m = re.exec(s))) {
      // Chữ đầu câu (sau dấu chấm, chấm hỏi): viết hoa vì đứng đầu câu, không phải tên riêng.
      var khe = s.slice(cuoiTruoc, m.index);
      if (/[.!?…:]/.test(khe)) dauCau = true;
      // Có dấu câu ngay trước chữ này: chữ đứng trước không phải ngữ cảnh của nó ("sông Hàn. Giá": "Hàn" không đi cùng "giá").
      var ngat = /[.,;!?…:]/.test(khe);
      cuoiTruoc = m.index + m[0].length;
      var g = m[0].replace(/^'+|'+$/g, ''); if (!g) continue;
      if (/^\d+$/.test(g)) {
        var n = parseInt(g, 10), chu = (ng === 'en' ? soAnh(n) : soViet(n)).split(' ');
        chu.forEach(function (c, x) { ra.push({ w: c, goc: g, so: true, ngat: ngat && !x }); });
        dauCau = false; continue;
      }
      var w = chuThuong(g, ng);
      ra.push({ w: w, goc: dauCau && !(ng === 'en' && w === 'i') ? w : g, ten: !!tenTu[w], ngat: ngat });
      dauCau = false;
    }
    return ra;
  }

  /* ===== So bài đọc với chữ máy nghe được (căn từng chữ, kiểu Levenshtein) ===== */
  function canChinh(a, b) {
    var n = a.length, m = b.length, d = new Array(n + 1), i, j;
    for (i = 0; i <= n; i++) { d[i] = new Int32Array(m + 1); d[i][0] = i; }
    for (j = 0; j <= m; j++) d[0][j] = j;
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      var c = a[i - 1].w === b[j - 1].w ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j - 1] + c, d[i - 1][j] + 1, d[i][j - 1] + 1);
    }
    var ops = []; i = n; j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1].w === b[j - 1].w ? 0 : 1)) { ops.push({ k: a[i - 1].w === b[j - 1].w ? '=' : 's', r: a[i - 1], h: b[j - 1], ri: i - 1 }); i--; j--; }
      else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ k: 'd', r: a[i - 1], h: null, ri: i - 1 }); i--; }
      else { ops.push({ k: 'i', r: null, h: b[j - 1], ri: i }); j--; }
    }
    return ops.reverse();
  }
  // Chỉ so phần đã đọc tới: bỏ các chữ cuối bài chưa đọc (đọc dở giữa chừng không bị tính là sai).
  function catPhanChuaDoc(ops) {
    var cuoi = -1; for (var i = 0; i < ops.length; i++) if (ops[i].k === '=') cuoi = i;
    var ra = []; for (i = 0; i < ops.length; i++) { if (i > cuoi && ops[i].k === 'd') continue; ra.push(ops[i]); }
    return ra;
  }
  function diemDung(ops) {
    var tong = 0, dung = 0;
    ops.forEach(function (o) { if (o.r) { tong++; if (o.k === '=') dung++; } else tong += 0.5; });
    return tong ? Math.max(0, dung / tong) : 0;
  }
  // Các đoạn máy nghe nhầm: 1 đến 3 chữ bị thay bằng 1 đến 3 chữ khác, kèm chữ đứng trước và sau.
  function cacChoNham(ops) {
    var ra = [], i = 0;
    function them(doan, truoc, sau) {
      var r = [], h = [], boQua = false;
      doan.forEach(function (o) { if (o.r) { r.push(o.r); if (o.r.so || o.r.ten) boQua = true; } if (o.h) { h.push(o.h); if (o.h.so || o.h.ten) boQua = true; } });
      ra.push({ r: r, h: h, truoc: truoc, sau: sau, hoc: !boQua && r.length >= 1 && r.length <= 3 && h.length >= 1 && h.length <= 3 });
    }
    while (i < ops.length) {
      if (ops[i].k === '=') { i++; continue; }
      var j = i; while (j < ops.length && ops[j].k !== '=') j++;
      var doan = ops.slice(i, j), dauR = null;
      doan.forEach(function (o) { if (o.r && !dauR) dauR = o.r; });
      // Ngữ cảnh là chữ đứng sát bên, nhưng không tính qua dấu câu.
      var truoc = i > 0 && !(dauR && dauR.ngat) ? ops[i - 1].r.w : '', sau = j < ops.length && !ops[j].r.ngat ? ops[j].r.w : '';
      // Nhiều chữ liền nhau, chữ nào cũng bị thay một đổi một ("sông hàng dá" thay cho "sông Hàn. Giá"): học từng chữ riêng,
      // chữ bên cạnh làm ngữ cảnh, để lần sau gặp riêng từng chữ vẫn sửa được.
      if (doan.length > 1 && doan.every(function (o) { return o.k === 's'; })) {
        doan.forEach(function (o, x) { them([o], x ? (o.r.ngat ? '' : doan[x - 1].r.w) : truoc, x < doan.length - 1 ? (doan[x + 1].r.ngat ? '' : doan[x + 1].r.w) : sau); });
      } else them(doan, truoc, sau);
      i = j;
    }
    return ra;
  }
  /* Bộ chữ thường gặp (lấy từ câu mẫu, gợi ý và bài đọc có sẵn trong Bebyo): chữ "nghe nhầm" mà là chữ thật hay gặp
     ("hàng" trong "ngân hàng") thì không sửa ở mọi câu, chỉ sửa khi đúng ngữ cảnh lúc học. */
  var TU_CHUNG = null;
  function laTuChung(w) {
    if (!TU_CHUNG) {
      TU_CHUNG = {};
      var s = ''; try { s = JSON.stringify(window.BEBYO_NGANH || {}) + JSON.stringify(window.BEBYO_GOI_Y || {}) + JSON.stringify(BAI); } catch (e) {}
      (chuThuong(s, 'vi').match(/[\p{L}']+/gu) || []).forEach(function (x) { TU_CHUNG[x] = 1; });
    }
    return !!TU_CHUNG[w];
  }

  /* ===== Nhận xét giọng: máy hay nhầm kiểu gì (để người dùng hiểu, không dùng để tự sửa chữ khác) ===== */
  var DAU_THANH = /[̣̀́̃̉]/g;
  function boThanh(w) { return w.normalize('NFD').replace(DAU_THANH, '').normalize('NFC'); }
  function boDau(w) { return w.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  var AM_DAU = /^(ngh|nh|ng|gh|gi|kh|ph|th|tr|ch|qu|[bcdđghklmnpqrstvx])?/;
  function kieuNham(h, r) {
    if (h === r) return '';
    if (boThanh(h) === boThanh(r)) return 'thanh';
    var a = boThanh(h).match(AM_DAU)[0] || '', b = boThanh(r).match(AM_DAU)[0] || '';
    if (a !== b && boThanh(h).slice(a.length) === boThanh(r).slice(b.length)) return 'dau:' + [a || '∅', b || '∅'].sort().join('/');
    var c = boThanh(h).match(/(ng|nh|ch|[nmtcp])$/), e = boThanh(r).match(/(ng|nh|ch|[nmtcp])$/);
    if (c && e && c[0] !== e[0] && boThanh(h).slice(0, -c[0].length) === boThanh(r).slice(0, -e[0].length)) return 'cuoi:' + [c[0], e[0]].sort().join('/');
    if (boDau(h) === boDau(r)) return 'dau-phu';
    return '';
  }
  var TEN_KIEU = { thanh: ['dấu thanh (hỏi, ngã, sắc, nặng)', 'tones'], 'dau-phu': ['dấu chữ (ă, â, ơ, ư...)', 'accent marks'] };
  function tenKieu(k, ng) {
    if (TEN_KIEU[k]) return TEN_KIEU[k][ng === 'en' ? 1 : 0];
    var p = k.split(':');
    return (p[0] === 'dau' ? (ng === 'en' ? 'first sound ' : 'âm đầu ') : (ng === 'en' ? 'ending ' : 'âm cuối ')) + p[1];
  }

  /* ===== Cách sửa đã học =====
     p.hoc['nghe>đúng'] = { tu: 'dá', den: 'giá', n: số lần thấy, sai: số lần sửa nhầm, ngu: ['trước|sau'], dung: số lần đã tự sửa }.
     Thấy 2 lần trở lên (và ít khi sai) thì sửa ở mọi câu; mới thấy 1 lần thì chỉ sửa khi chữ đứng cạnh giống lúc học. */
  function hocMot(p, cho, nguon) {
    var tu = cho.h.map(function (x) { return x.w; }).join(' '), den = cho.r.map(function (x) { return x.goc; }).join(' ');
    var denW = cho.r.map(function (x) { return x.w; }).join(' ');
    if (!tu || tu === denW) return null;
    var k = tu + '>' + denW, l = p.hoc[k];
    if (!l) l = p.hoc[k] = { tu: tu, den: den, n: 0, sai: 0, ngu: [], dung: 0, nguon: nguon, tao: bay(), gan: ganGiong(tu, denW) };
    l.n++; l.cuoi = bay();
    var ng = cho.truoc + '|' + cho.sau;
    if (l.ngu.indexOf(ng) < 0) { l.ngu.push(ng); if (l.ngu.length > 6) l.ngu.shift(); }
    return l;
  }
  // Chữ máy nghe đúng ở chỗ khác trong bài mà trùng với chữ "nghe nhầm" của một cách sửa: cách sửa đó có thể sửa nhầm câu đúng.
  function phatHienSuaNham(p, ops) {
    var dungTu = {}; ops.forEach(function (o) { if (o.k === '=') dungTu[o.r.w] = (dungTu[o.r.w] || 0) + 1; });
    Object.keys(p.hoc).forEach(function (k) { var l = p.hoc[k]; if (l.tu.indexOf(' ') < 0 && dungTu[l.tu]) l.sai += dungTu[l.tu]; });
  }
  /* Sửa ở mọi câu khi: thấy từ 2 lần, hoặc mới thấy 1 lần nhưng hai chữ nghe gần giống nhau (đúng kiểu nghe nhầm vì giọng:
     "dá" với "giá", "hàng" với "hàn"); ít khi sai; và chữ "nghe nhầm" không phải chữ người đó vẫn hay nói đúng
     (học được "hồ" thành "hộ" trong "căn hộ" thì không được đổi "hồ bơi": chữ quen chỉ sửa khi đúng ngữ cảnh).
     Còn lại chỉ sửa khi chữ đứng cạnh giống lúc học. */
  function luatManh(l, p) {
    if (l.sai * 2 >= l.n) return false;
    if (l.tu.indexOf(' ') < 0 && ((p && (p.tu[l.tu] || 0) >= 2) || laTuChung(l.tu))) return false;
    return l.n >= 2 || (!!l.gan && l.sai === 0);
  }
  // Sửa khi đúng ngữ cảnh: chưa bị chứng minh sai nhiều hơn số lần thấy.
  function luatYeu(l) { return l.n >= 1 && l.sai <= l.n; }
  function khoangCach(a, b) {
    var d = [], i, j; for (j = 0; j <= b.length; j++) d[j] = j;
    for (i = 1; i <= a.length; i++) { var tr = d[0]; d[0] = i; for (j = 1; j <= b.length; j++) { var t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, tr + (a[i - 1] === b[j - 1] ? 0 : 1)); tr = t; } }
    return d[b.length];
  }
  function ganGiong(a, b) { var x = boDau(a), y = boDau(b); return khoangCach(x, y) <= Math.max(1, Math.floor(Math.max(x.length, y.length) * 0.4)); }
  var BO_LUAT = {};
  function chiMuc(p) {
    var c = BO_LUAT[p.id];
    if (c && c.sua === p.suaLuat) return c.idx;
    var idx = {};
    Object.keys(p.hoc).forEach(function (k) {
      var l = p.hoc[k]; if (!luatYeu(l) && !luatManh(l, p)) return;
      var dau = l.tu.split(' ')[0]; (idx[dau] = idx[dau] || []).push(l);
    });
    Object.keys(idx).forEach(function (d) { idx[d].sort(function (a, b) { return b.tu.split(' ').length - a.tu.split(' ').length || b.n - a.n; }); });
    BO_LUAT[p.id] = { sua: p.suaLuat, idx: idx };
    return idx;
  }
  // Bộ từ đổi (đếm thêm từ) cũng làm đổi luật nào được sửa ở mọi câu: tính lại chỉ mục sau mỗi 20 câu.
  function doiLuat(p) { p.suaLuat = (p.suaLuat || 0) + 1; }
  var VUA_DUNG = { vi: {}, en: {} };
  // Sửa câu máy vừa nghe theo cách phát âm của người đang dùng bên đó.
  function sua(cau, ben) { return suaVoi(hoSo(ben), cau); }
  function suaVoi(p, cau) {
    if (!p || !cau) return cau;
    var ben = p.ng, idx = chiMuc(p), co = false, k;
    for (k in idx) { co = true; break; }
    if (!co) return cau;
    var s = String(cau).normalize('NFC'), re = /[\p{L}\p{N}']+/gu, m, tk = [];
    while ((m = re.exec(s))) tk.push({ a: m.index, b: m.index + m[0].length, w: chuThuong(m[0], p.ng), g: m[0] });
    var ra = '', viTri = 0, i = 0;
    while (i < tk.length) {
      var ds = idx[tk[i].w], khop = null;
      if (ds) for (var x = 0; x < ds.length && !khop; x++) {
        var l = ds[x], ch = l.tu.split(' '), ok = true;
        for (var y = 0; y < ch.length; y++) if (!tk[i + y] || tk[i + y].w !== ch[y]) { ok = false; break; }
        if (!ok) continue;
        if (!luatManh(l, p)) {
          var truoc = i > 0 ? tk[i - 1].w : '', sau = tk[i + ch.length] ? tk[i + ch.length].w : '';
          ok = l.ngu.some(function (g) { var q = g.split('|'); return (q[0] && q[0] === truoc) || (q[1] && q[1] === sau); });
        }
        if (ok) khop = { l: l, dai: ch.length };
      }
      if (!khop) { i++; continue; }
      var den = khop.l.den, dau = tk[i].g.charAt(0);
      // Giữ chữ hoa đầu câu như máy nghe đã ghi.
      if (dau !== dau.toLowerCase() && den.charAt(0) === den.charAt(0).toLowerCase()) den = den.charAt(0).toUpperCase() + den.slice(1);
      ra += s.slice(viTri, tk[i].a) + den; viTri = tk[i + khop.dai - 1].b;
      VUA_DUNG[ben][khop.l.tu + '>' + chuThuong(khop.l.den, p.ng)] = 1;
      i += khop.dai;
    }
    return ra + s.slice(viTri);
  }
  /* Máy nghe đưa ra vài cách nghe (ds: [{t, c}]): sửa từng cách theo người dùng, rồi chọn cách có nhiều chữ người đó hay dùng hơn.
     Chỉ đổi khỏi cách thứ nhất khi chênh rõ (ít nhất một chữ lạ được thay bằng chữ quen), để không làm hỏng câu đúng. */
  function chon(ds, ben) {
    if (!ds || !ds.length) return '';
    var p = hoSo(ben), dau = sua(ds[0].t, ben);
    if (!p || ds.length < 2 || !p.soTu) return dau;
    function diem(t) {
      var d = 0; (chuThuong(t, p.ng).match(/[\p{L}']+/gu) || []).forEach(function (w) { if (w.length < 2) return; d += p.tu[w] ? 1 : -1; });
      return d;
    }
    var tot = dau, dTot = diem(dau), nDau = (dau.match(/[\p{L}\p{N}']+/gu) || []).length;
    for (var i = 1; i < ds.length; i++) {
      var t = sua(ds[i].t, ben), n = (t.match(/[\p{L}\p{N}']+/gu) || []).length;
      if (Math.abs(n - nDau) > 1) continue;
      var d = diem(t); if (d >= dTot + 2) { tot = t; dTot = d; }
    }
    if (tot !== dau) ghiNhatKy(p, 'chon', theoNg(p.ng, 'Chọn cách nghe hợp với từ bạn hay dùng: "' + tot + '"', 'Picked the reading that matches your words: "' + tot + '"'), true);
    return tot;
  }

  /* ===== Từ hay dùng, độ chắc của máy nghe, nhật ký ===== */
  function demTu(p, cau, so) {
    (chuThuong(cau, p.ng).match(/[\p{L}']+/gu) || []).forEach(function (w) { if (w.length > 1) p.tu[w] = (p.tu[w] || 0) + (so || 1); });
    var ks = Object.keys(p.tu); p.soTu = ks.length;
    if (ks.length > 3500) { ks.sort(function (a, b) { return p.tu[b] - p.tu[a]; }); ks.slice(3000).forEach(function (w) { delete p.tu[w]; }); p.soTu = 3000; }
  }
  function ghiNhatKy(p, loai, noi, im) {
    var cuoi = p.nhatKy[p.nhatKy.length - 1];
    if (im && cuoi && cuoi.loai === loai && bay() - cuoi.t < 60000) return;
    p.nhatKy.push({ t: bay(), loai: loai, noi: noi }); if (p.nhatKy.length > 80) p.nhatKy.splice(0, p.nhatKy.length - 80);
  }

  /* ===== Tạo người mới ===== */
  function taoHoSo(tt) {
    var p = { id: 'g' + bay().toString(36) + Math.floor(Math.random() * 1e4).toString(36), ten: tt.ten, ng: tt.ng, mien: tt.mien || '', nganh: tt.nganh || '', tao: bay(), sua: bay(),
      hoc: {}, tu: {}, soTu: 0, tk: { cau: 0, suaTay: 0, tuSua: 0, tc: [], noiTiep: null, nhamKieu: {} }, bai: [], nhatKy: [], dau: null, dauSo: 0 };
    KHO.ds.push(p);
    if (!hoSo(p.ng)) KHO.dang[p.ng] = p.id;
    ghiNhatKy(p, 'tao', theoNg(p.ng, 'Bắt đầu lưu giọng của ' + p.ten, 'Started saving the voice of ' + p.ten));
    luu(); return p;
  }

  /* Học từ một lần đọc bài: so chữ máy nghe với bài, ghi các chỗ nghe nhầm, đo độ đúng trước và sau khi Bebyo tự sửa. */
  function hocBaiDoc(p, soBai, chuNghe, tcs) {
    var bai = BAI[p.ng][soBai].replace('{ten}', p.ten);
    var a = tachTu(bai, p.ng, p.ten), b = tachTu(chuNghe, p.ng, p.ten);
    var ops = catPhanChuaDoc(canChinh(a, b)), daDoc = 0;
    ops.forEach(function (o) { if (o.r) daDoc = Math.max(daDoc, o.ri + 1); });
    // Độ đúng nếu dùng các cách sửa đã có từ trước (chưa học bài này).
    var b2 = tachTu(suaVoi(p, chuNghe), p.ng, p.ten), ops2 = catPhanChuaDoc(canChinh(a, b2));
    VUA_DUNG[p.ng] = {};
    var kq = { t: bay(), bai: soBai, dung: diemDung(ops), sauSua: diemDung(ops2), doc: daDoc / a.length, moi: [], kho: [] };
    var nham = cacChoNham(ops);
    nham.forEach(function (c) {
      if (c.hoc) {
        var l = hocMot(p, c, 'doc');
        if (l && l.n === 1) kq.moi.push({ tu: l.tu, den: l.den });
        if (c.h.length === 1 && c.r.length === 1 && p.ng === 'vi') { var kn = kieuNham(c.h[0].w, c.r[0].w); if (kn) p.tk.nhamKieu[kn] = (p.tk.nhamKieu[kn] || 0) + 1; }
      } else if (c.r.length) kq.kho.push(c.r.map(function (x) { return x.goc; }).join(' '));
    });
    phatHienSuaNham(p, ops);
    doiLuat(p);
    // Từ trong bài là từ người đó sẽ nói: thêm vào bộ từ (chỉ phần đã đọc).
    demTu(p, a.slice(0, daDoc).map(function (x) { return x.w; }).join(' '));
    (tcs || []).forEach(function (c) { if (c > 0) p.tk.tc.push(Math.round(c * 1000) / 1000); });
    if (p.tk.tc.length > 120) p.tk.tc.splice(0, p.tk.tc.length - 120);
    p.bai.push({ t: kq.t, bai: soBai, dung: Math.round(kq.dung * 1000) / 1000, sauSua: Math.round(kq.sauSua * 1000) / 1000, doc: Math.round(kq.doc * 100) / 100, moi: kq.moi.length });
    if (p.bai.length > 30) p.bai.shift();
    p.sua = bay();
    ghiNhatKy(p, 'doc', theoNg(p.ng,
      (soBai ? 'Đọc bài kiểm tra' : 'Đọc bài') + ': máy nghe đúng ' + phanTram(kq.dung) + (kq.sauSua > kq.dung + 0.005 ? ', Bebyo tự sửa lên ' + phanTram(kq.sauSua) : '') + (kq.moi.length ? '. Học thêm ' + kq.moi.length + ' cách phát âm' : ''),
      (soBai ? 'Check reading' : 'Reading') + ': heard ' + phanTram(kq.dung) + ' right' + (kq.sauSua > kq.dung + 0.005 ? ', ' + phanTram(kq.sauSua) + ' after Bebyo\'s fixes' : '') + (kq.moi.length ? '. Learned ' + kq.moi.length + ' new patterns' : '')));
    luu();
    return kq;
  }

  /* Học từ câu người dùng tự sửa: chỉ học khi sửa ít chữ (sửa vài chữ máy nghe sai, không phải gõ câu khác hẳn). */
  function hocSua(ben, cu, moi) {
    var p = hoSo(ben); if (!p || !cu || !moi || cu === moi) return 0;
    var a = tachTu(moi, p.ng), b = tachTu(cu, p.ng);
    if (!a.length || !b.length) return 0;
    var ops = canChinh(a, b), khac = ops.filter(function (o) { return o.k !== '='; }).length;
    if (khac === 0 || khac > Math.max(2, Math.ceil(a.length * 0.4))) return 0;
    var hoc = 0;
    cacChoNham(ops).forEach(function (c) {
      if (!c.hoc) return;
      // Người dùng đổi ngược lại một cách sửa của Bebyo: cách sửa đó sai, giảm tin cậy.
      var denW = c.h.map(function (x) { return x.w; }).join(' '), tuW = c.r.map(function (x) { return x.w; }).join(' ');
      var nguoc = p.hoc[tuW + '>' + denW];
      if (nguoc) { nguoc.sai += 2; ghiNhatKy(p, 'bo', theoNg(p.ng, 'Bạn đổi lại "' + nguoc.den + '" thành "' + nguoc.tu + '": Bebyo bớt tin cách sửa này', 'You changed "' + nguoc.den + '" back to "' + nguoc.tu + '": Bebyo trusts this fix less')); return; }
      var l = hocMot(p, c, 'sua'); if (!l) return;
      l.n++; // người dùng tự sửa là bằng chứng mạnh: tính như hai lần thấy
      hoc++;
      ghiNhatKy(p, 'sua', theoNg(p.ng, 'Bạn sửa "' + l.tu + '" thành "' + l.den + '": từ nay Bebyo tự sửa', 'You corrected "' + l.tu + '" to "' + l.den + '": Bebyo will fix it from now on'));
    });
    p.tk.suaTay++; demTu(p, moi); doiLuat(p); p.sua = bay(); luu();
    return hoc;
  }

  /* Mỗi câu người đó nói xong (đã nhận): đếm từ, ghi các cách sửa vừa dùng. */
  function ghiCau(ben, cau) {
    var p = hoSo(ben); if (!p) return;
    p.tk.cau++; p.dungLuc = bay(); demTu(p, cau);
    if (p.tk.cau % 20 === 0) doiLuat(p);
    var vd = VUA_DUNG[ben], n = 0;
    Object.keys(vd).forEach(function (k) { if (p.hoc[k]) { p.hoc[k].dung++; n++; } });
    VUA_DUNG[ben] = {};
    p.tk.tuSua += n;
    if (p.tk.cau % 5 === 0 || n) luu();
  }

  /* Độ chắc tối thiểu: máy nghe báo độ chắc thấp hơn mức này thì Bebyo tưởng là người kia nói (mời nói lại).
     Người có giọng mà máy hay báo độ chắc thấp (đo khi đọc bài) thì hạ mức này xuống, để không bị mời nói lại oan.
     Chỉ hạ, không nâng; tiếng Việt không dưới 0,3, tiếng Anh không dưới 0,35. */
  function nguongTinCay(ben, macDinh) {
    var p = hoSo(ben); if (!p || p.tk.tc.length < 12) return macDinh;
    var x = p.tk.tc.slice().sort(function (a, b) { return a - b; }), p10 = x[Math.floor(x.length * 0.1)];
    return Math.max(ben === 'vi' ? 0.3 : 0.35, Math.min(macDinh, p10 - 0.05));
  }
  function nhieuCachNghe(ben) { var p = hoSo(ben); return !!(p && p.soTu >= 40); }

  /* Nhịp ngừng rồi nói tiếp: mỗi cuộc nói chuyện mới bắt đầu từ thói quen đã học của người dùng máy (thay vì đoán lại từ đầu). */
  function nhipBanDau() {
    var p = hoSo('vi'); if (!p || !p.tk.noiTiep) return null;
    var n = p.tk.noiTiep, tong = n.co + n.khong; if (tong < 4) return null;
    var tl = n.co / tong; return { co: Math.round((0.5 + 5 * tl) * 100) / 100, khong: Math.round((0.5 + 5 * (1 - tl)) * 100) / 100 };
  }
  function luuNhip(noiTiep, hat) {
    var p = hoSo('vi'); if (!p || !noiTiep) return;
    var co = noiTiep.co - (hat ? hat.co : 1), khong = noiTiep.khong - (hat ? hat.khong : 3);
    if (co + khong < 2) return;
    var n = p.tk.noiTiep || { co: 0, khong: 0 };
    p.tk.noiTiep = { co: Math.round((n.co * 0.85 + co) * 100) / 100, khong: Math.round((n.khong * 0.85 + khong) * 100) / 100 };
    luu();
  }
  /* Kết thúc một cuộc nói chuyện: ghi nhật ký những gì Bebyo đã làm theo giọng người dùng. */
  var DAU_CUOC = null;
  function batDauCuoc() { var p = hoSo('vi'); DAU_CUOC = p ? { cau: p.tk.cau, tuSua: p.tk.tuSua, suaTay: p.tk.suaTay } : null; }
  function ketThucCuoc() {
    var p = hoSo('vi'); if (!p || !DAU_CUOC) return;
    var cau = p.tk.cau - DAU_CUOC.cau, ts = p.tk.tuSua - DAU_CUOC.tuSua, st = p.tk.suaTay - DAU_CUOC.suaTay;
    DAU_CUOC = null;
    if (cau < 1) return;
    p.tk.cuoc = soCuoc(p) + 1;
    ghiNhatKy(p, 'cuoc', 'Cuộc nói chuyện: ' + cau + ' câu của bạn' + (ts ? ', Bebyo tự sửa ' + ts + ' chỗ theo cách bạn phát âm' : '') + (st ? ', bạn sửa tay ' + st + ' câu' : ''));
    luu(); capNhatNgoai();
  }
  /* Dọn dẹp: bỏ cách sửa đã bị chứng minh là sai nhiều lần. */
  function donDep() {
    KHO.ds.forEach(function (p) {
      Object.keys(p.hoc).forEach(function (k) {
        var l = p.hoc[k];
        if (l.sai >= l.n + 2) { delete p.hoc[k]; doiLuat(p); ghiNhatKy(p, 'bo', theoNg(p.ng, 'Bỏ cách sửa "' + l.tu + '" thành "' + l.den + '" vì hay sửa nhầm', 'Dropped the fix "' + l.tu + '" → "' + l.den + '" (often wrong)')); }
      });
    });
  }
  donDep();

  /* ===== Dấu giọng (bộ nhận giọng chạy trong giong-nhan.js) ===== */
  var NHAN = { tho: null, trangThai: 'chua', phan: 0, so: 0, cho: {}, khiDoi: null };
  function nhanBao() { if (NHAN.khiDoi) NHAN.khiDoi(); }
  function nhanTai() {
    if (NHAN.tho) return;
    try { NHAN.tho = new Worker('giong-nhan.js', { type: 'module' }); } catch (e) { NHAN.trangThai = 'loi'; nhanBao(); return; }
    NHAN.trangThai = 'tai'; NHAN.phan = 0; nhanBao();
    NHAN.tho.onmessage = function (e) {
      var m = e.data;
      if (m.lenh === 'tien-do') { NHAN.phan = m.phan; nhanBao(); }
      else if (m.lenh === 'san') { NHAN.trangThai = 'san'; nhanBao(); }
      else if (m.lenh === 'loi') { NHAN.trangThai = 'loi'; NHAN.loi = m.loi; nhanBao(); Object.keys(NHAN.cho).forEach(function (id) { NHAN.cho[id](null); delete NHAN.cho[id]; }); try { NHAN.tho.terminate(); } catch (x) {} NHAN.tho = null; }
      else if (m.lenh === 'dau' && NHAN.cho[m.id]) { NHAN.cho[m.id](m.loi ? null : m.v); delete NHAN.cho[m.id]; }
    };
    NHAN.tho.onerror = function () { NHAN.trangThai = 'loi'; nhanBao(); Object.keys(NHAN.cho).forEach(function (id) { NHAN.cho[id](null); delete NHAN.cho[id]; }); if (NHAN.tho) NHAN.tho.terminate(); NHAN.tho = null; };
    NHAN.tho.postMessage({ lenh: 'tai' });
  }
  function chuanHoa(v) { var s = 0, i; for (i = 0; i < v.length; i++) s += v[i] * v[i]; s = Math.sqrt(s) || 1; var r = new Array(v.length); for (i = 0; i < v.length; i++) r[i] = v[i] / s; return r; }
  function giong(a, b) { if (!a || !b || a.length !== b.length) return -1; var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  // Rút dấu giọng từ một đoạn âm thanh 16 kHz. Trả về null nếu không làm được.
  function layDau(am) {
    if (!am || am.length < 16000 * 1.2) return Promise.resolve(null);
    nhanTai();
    var id = ++NHAN.so;
    return new Promise(function (xong) {
      NHAN.cho[id] = function (v) { xong(v ? chuanHoa(v) : null); };
      var gui = function () { if (NHAN.tho) NHAN.tho.postMessage({ lenh: 'dau', id: id, am: am }); else if (NHAN.cho[id]) { delete NHAN.cho[id]; xong(null); } };
      gui();
      setTimeout(function () { if (NHAN.cho[id]) { delete NHAN.cho[id]; xong(null); } }, 240000);
    });
  }
  function ganDau(p, v, heSo) {
    if (!v) return;
    if (!p.dau) { p.dau = v.map(function (x) { return Math.round(x * 1e4) / 1e4; }); p.dauSo = 1; return; }
    var k = Math.min(p.dauSo, heSo || 20), moi = p.dau.map(function (x, i) { return (x * k + v[i]) / (k + 1); });
    p.dau = chuanHoa(moi).map(function (x) { return Math.round(x * 1e4) / 1e4; }); p.dauSo++;
  }
  // Ngưỡng nhận ra người. Đo 05/12/2026 (thu-dau.mjs): giọng máy đọc Windows Zira, David và một người thật đọc hai giọng vùng.
  // Cùng người 0,75 đến 0,91 (câu ngắn 1,3 đến 3 giây so với dấu giọng đã lưu: thấp nhất 0,62); khác người cao nhất 0,24.
  // Mọi ngưỡng từ 0,35 đến 0,6 đều tách đúng hết; lấy 0,45 ở giữa để chừa chỗ cho tiếng ồn và micro khác nhau.
  var NGUONG_GIONG = 0.45;
  function nhanNguoi(v, chiNg) {
    var tot = null, d = -1;
    KHO.ds.forEach(function (p) { if (!p.dau || (chiNg && p.ng !== chiNg)) return; var g = giong(v, p.dau); if (g > d) { d = g; tot = p; } });
    return { p: d >= NGUONG_GIONG ? tot : null, gan: tot, diem: d };
  }

  /* Ghi âm ngắn bằng micro (chỉ khi máy nghe chữ đã tắt, để không giành micro trên điện thoại). Âm thanh chỉ ở trong bộ nhớ. */
  function ghiAm(giayToiDa, khiMuc) {
    var thu = window.__giongThuAm;
    if (thu) return new Promise(function (xong) { var a = thu(); var t0 = performance.now(); var h = setInterval(function () { if (khiMuc) khiMuc(0.4 + Math.random() * 0.3, (performance.now() - t0) / 1000); }, 120); setTimeout(function () { clearInterval(h); xong(a); }, Math.min(1500, giayToiDa * 1000)); });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('khong-micro'));
    var dung = null;
    var hua = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).then(function (luong) {
      return new Promise(function (xong) {
        var Ctx = window.AudioContext || window.webkitAudioContext, ctx;
        try { ctx = new Ctx({ sampleRate: 16000 }); } catch (e) { ctx = new Ctx(); }
        var nguon = ctx.createMediaStreamSource(luong), loc = ctx.createBiquadFilter(); loc.type = 'highpass'; loc.frequency.value = 85;
        var xl = ctx.createScriptProcessor(4096, 1, 1), tiLe = ctx.sampleRate / 16000, khuc = [], tong = 0, t0 = performance.now(), daXong = false;
        xl.onaudioprocess = function (ev) {
          var d = ev.inputBuffer.getChannelData(0), n = Math.floor(d.length / tiLe), o = new Float32Array(n), e2 = 0;
          for (var i = 0; i < n; i++) { var v = 0, a = Math.floor(i * tiLe), b = Math.max(a + 1, Math.floor((i + 1) * tiLe)); for (var j = a; j < b; j++) v += d[j]; o[i] = v / (b - a); e2 += o[i] * o[i]; }
          khuc.push(o); tong += n;
          if (khiMuc) khiMuc(Math.min(1, Math.sqrt(e2 / Math.max(1, n)) * 8), (performance.now() - t0) / 1000);
          if (tong >= 16000 * giayToiDa) ket();
        };
        function ket() {
          if (daXong) return; daXong = true;
          try { xl.disconnect(); nguon.disconnect(); } catch (e) {}
          luong.getTracks().forEach(function (t) { t.stop(); });
          try { ctx.close(); } catch (e) {}
          var am = new Float32Array(tong), vt = 0; khuc.forEach(function (k) { am.set(k, vt); vt += k.length; });
          xong(am);
        }
        dung = ket;
        nguon.connect(loc); loc.connect(xl); xl.connect(ctx.destination);
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      });
    });
    hua.dung = function () { if (dung) dung(); };
    return hua;
  }
  // Bỏ khoảng lặng hai đầu; trả về đoạn có tiếng nói (hoặc null nếu gần như không có tiếng).
  function catLang(am) {
    if (!am) return null;
    var khung = 320, nl = [], i;
    for (i = 0; i + khung <= am.length; i += khung) { var t = 0; for (var j = 0; j < khung; j++) t += am[i + j] * am[i + j]; nl.push(Math.sqrt(t / khung)); }
    if (!nl.length) return null;
    var xep = nl.slice().sort(function (a, b) { return a - b; }), nen = xep[Math.floor(xep.length * 0.2)] || 0, dinh = xep[xep.length - 1] || 0;
    if (dinh < 0.004) return null;
    var nguong = Math.max(nen * 3, dinh * 0.08), coTieng = nl.filter(function (x) { return x >= nguong; }).length;
    if (coTieng * khung < 16000 * 1.2) return null;
    var a = 0, b = nl.length - 1; while (a < b && nl[a] < nguong) a++; while (b > a && nl[b] < nguong) b--;
    return am.slice(Math.max(0, a * khung - 3200), Math.min(am.length, (b + 1) * khung + 3200));
  }

  /* ===== Máy nghe chữ riêng cho bài đọc (không đụng tới cuộc nói chuyện) =====
     Android tự tắt máy nghe sau mỗi câu: tự mở lại cho tới khi đọc xong. */
  function ngheBai(ng, khiChu, khiTat) {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return null;
    var tong = [], tcs = [], tcPhien = [], dung = false, r = null, phien = [], tam = '', loiNang = '', lanLoi = 0;
    function chu() { return (tong.concat(phien).join(' ') + ' ' + tam).replace(/\s+/g, ' ').trim(); }
    function mo() {
      if (dung) return;
      phien = []; tam = ''; tcPhien = [];
      try { r = new R(); } catch (e) { loiNang = 'khong-ho-tro'; ket(); return; }
      r.lang = ng === 'en' ? 'en-US' : 'vi-VN'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = function (e) {
        var cuoi = [], t2 = '', tcP = [];
        for (var i = 0; i < e.results.length; i++) {
          var x = e.results[i][0], t = (x.transcript || '').trim(); if (!t) continue;
          if (e.results[i].isFinal) {
            var truoc = cuoi[cuoi.length - 1];
            if (truoc && t.toLowerCase().indexOf(truoc.toLowerCase()) === 0) { cuoi[cuoi.length - 1] = t; tcP[tcP.length - 1] = x.confidence; }
            else if (!truoc || truoc.toLowerCase().indexOf(t.toLowerCase()) !== 0) { cuoi.push(t); tcP.push(x.confidence); }
          } else t2 += (t2 ? ' ' : '') + t;
        }
        phien = cuoi; tam = t2; tcPhien = tcP; lanLoi = 0;
        khiChu(chu());
      };
      r.onerror = function (e) { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') loiNang = e.error; else if (e.error !== 'no-speech' && e.error !== 'aborted') lanLoi++; };
      r.onend = function () {
        tong = tong.concat(phien); if (tam) tong.push(tam); phien = []; tam = '';
        tcPhien.forEach(function (c) { if (c > 0) tcs.push(c); }); tcPhien = [];
        if (loiNang || lanLoi > 4) { dung = true; ket(); return; }
        if (!dung) setTimeout(mo, 120); else ket();
      };
      try { r.start(); } catch (e) { setTimeout(mo, 300); }
    }
    var daKet = false;
    function ket() { if (daKet) return; daKet = true; khiTat(chu(), tcs, loiNang); }
    mo();
    return { dung: function () { if (dung && daKet) return; dung = true; try { r && r.stop(); } catch (e) {} setTimeout(ket, 2500); }, huy: function () { dung = true; daKet = true; try { r && r.abort(); } catch (e) {} } };
  }

  /* ===== Giao diện ===== */
  var API = {};
  var HINH_GIONG = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17.5 8.2v3.6M20.5 6.5v7M14.5 9.4v1.2"/></svg>';
  var DONG = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var lop = null, dangNghe = null, dangGhi = null;
  function moLop(html, nhan) {
    if (!lop) {
      lop = document.createElement('div'); lop.id = 'luu-giong'; lop.className = 'lop gi an'; lop.setAttribute('role', 'dialog'); lop.setAttribute('aria-modal', 'true');
      document.body.appendChild(lop);
      lop.addEventListener('click', function (e) { if (e.target === lop) dongLop(); });
    }
    lop.setAttribute('aria-label', nhan || 'Giọng nói');
    // Sang bước mới thì chỉ thay nội dung, giữ nguyên khung: khung không nháy, không trượt lại mỗi bước.
    // Mở lại sau khi đóng thì khung tự hiện dần như các bảng khác (hết ẩn là hiệu ứng chạy lại).
    var hop = lop.querySelector('.hop');
    if (!hop) { hop = document.createElement('div'); hop.className = 'hop'; lop.appendChild(hop); }
    hop.innerHTML = html;
    lop.classList.remove('an');
    var d = lop.querySelector('[data-dong]'); if (d) d.onclick = dongLop;
    return lop;
  }
  function dongLop() {
    if (dangNghe) { dangNghe.huy(); dangNghe = null; }
    if (dangGhi && dangGhi.dung) { dangGhi.huy = true; dangGhi.dung(); dangGhi = null; }
    if (lop) lop.classList.add('an');
    capNhatNgoai();
  }
  // Cuộn khung nội dung của bảng (không cuộn trang phía sau) khi phần tử xuống dưới mức "sau" của khung, đưa nó lên mức "len".
  function cuonToi(el, sau, len) {
    var k = el && el.closest('.hop-than'); if (!k) return;
    var rk = k.getBoundingClientRect(), re = el.getBoundingClientRect();
    if (re.bottom > rk.top + rk.height * sau || re.top < rk.top) {
      var dich = k.scrollTop + (re.top - rk.top) - rk.height * len;
      try { k.scrollTo({ top: dich, behavior: 'smooth' }); } catch (e) { k.scrollTop = dich; }
    }
  }
  function dau(tieuDe) { return '<div class="hop-dau"><b>' + HINH_GIONG + tieuDe + '</b><button type="button" data-dong aria-label="Đóng · Close">' + DONG + '</button></div>'; }
  function khongDuoc() { return API.dangNoi && API.dangNoi(); }

  // Bước 1: hỏi tên, ngôn ngữ, giọng vùng, lĩnh vực, xin đồng ý.
  function moTao(ngMacDinh) {
    var ng = ngMacDinh || 'vi', nganh = API.nganh ? API.nganh() : [];
    var html = dau(vb('Lưu giọng của bạn', 'Save your voice')) +
      '<div class="hop-than gi-than">' +
      '<ol class="gi-buoc"><li class="dang">' + vb('Vài câu hỏi', 'About you') + '</li><li>' + vb('Đọc 30 giây', 'Read 30 s') + '</li><li>' + vb('Trả lời 2 câu', 'Answer 2') + '</li></ol>' +
      '<p class="gi-ghi">' + vb('Bebyo sẽ nhớ tên, giọng và cách bạn phát âm để nghe bạn đúng hơn. Càng dùng, Bebyo càng quen giọng bạn.', 'Bebyo will remember your name, voice and the way you pronounce words, so it hears you better. The more you use it, the better it gets.') + '</p>' +
      '<label class="gi-nhan" for="gi-ten">' + vb('Tên của bạn', 'Your name') + '</label>' +
      '<input id="gi-ten" class="gi-o" maxlength="40" autocomplete="name" placeholder="' + (ng === 'en' ? 'e.g. Anna' : 'Ví dụ: Lan') + '">' +
      '<p class="gi-nhan">' + vb('Bạn nói tiếng gì?', 'Which language do you speak?') + '</p>' +
      '<div class="gi-chon" id="gi-ng"><button type="button" data-v="vi" aria-pressed="' + (ng === 'vi') + '"><b>Tiếng Việt</b><span>' + vb('Người dùng máy', 'Host') + '</span></button><button type="button" data-v="en" aria-pressed="' + (ng === 'en') + '"><b>English</b><span>' + vb('Khách quen', 'Regular guest') + '</span></button></div>' +
      '<div id="gi-mien-hop"><p class="gi-nhan">' + vb('Giọng của bạn', 'Your accent') + '</p>' +
      '<div class="gi-chon bon" id="gi-mien">' + Object.keys(MIEN).map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="false"><b>' + MIEN[k] + '</b></button>'; }).join('') + '</div></div>' +
      (nganh.length ? '<p class="gi-nhan">' + vb('Bạn hay nói chuyện về', 'You usually talk about') + '</p><div class="gi-chon" id="gi-nganh">' + nganh.map(function (x) { return '<button type="button" data-v="' + esc(x.ma) + '" aria-pressed="false"><b>' + esc(x.vi) + '</b></button>'; }).join('') + '</div>' : '') +
      '<label class="gi-dong-y"><input type="checkbox" id="gi-dong-y"><span>' + vb('Tôi đồng ý cho Bebyo lưu tên, dấu giọng và cách phát âm của tôi trên máy này. Không gửi đi đâu, xóa được bất cứ lúc nào. Chữ máy nghe được khi đọc bài do máy nghe của trình duyệt xử lý, như khi nói chuyện.', 'I agree that Bebyo saves my name, voiceprint and pronunciation on this device only. Nothing is uploaded and I can delete it at any time. Speech-to-text while reading is done by the browser, as in a normal conversation.') + ' <a href="chinh-sach.html" target="_blank" rel="noopener">' + vb('Chi tiết', 'Details') + '</a></span></label>' +
      '<p class="gi-loi an" id="gi-loi"></p>' +
      '</div><div class="hop-chan"><button type="button" data-dong>' + vb('Để sau', 'Later') + '</button><button type="button" class="chinh" id="gi-tiep">' + vb('Tiếp tục', 'Continue') + '</button></div>';
    var l = moLop(html, 'Lưu giọng');
    var chonMot = function (id, khi) {
      var o = $(id); if (!o) return;
      o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; o.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); if (khi) khi(b.dataset.v); });
    };
    chonMot('gi-ng', function (v) { ng = v; $('gi-mien-hop').classList.toggle('an', v === 'en'); $('gi-ten').placeholder = v === 'en' ? 'e.g. Anna' : 'Ví dụ: Lan'; });
    chonMot('gi-mien'); chonMot('gi-nganh');
    $('gi-mien-hop').classList.toggle('an', ng === 'en');
    var bt = l.querySelectorAll('[data-dong]'); bt.forEach(function (b) { b.onclick = dongLop; });
    setTimeout(function () { var o = $('gi-ten'); if (o) o.focus(); }, 60);
    $('gi-tiep').onclick = function () {
      var ten = $('gi-ten').value.trim().replace(/\s+/g, ' '), loi = $('gi-loi');
      var bao = function (vi, en) { loi.innerHTML = vb(vi, en); loi.classList.remove('an'); };
      if (!ten) { bao('Bạn nhập tên giúp Bebyo nhé.', 'Please enter your name.'); $('gi-ten').focus(); return; }
      if (!$('gi-dong-y').checked) { bao('Bạn đánh dấu ô đồng ý để Bebyo được lưu giọng.', 'Please tick the box to agree.'); return; }
      if (khongDuoc()) { bao('Hãy kết thúc cuộc nói chuyện trước, rồi lưu giọng ở màn hình chính.', 'Please end the conversation first.'); return; }
      var m = l.querySelector('#gi-mien [aria-pressed="true"]'), nn = l.querySelector('#gi-nganh [aria-pressed="true"]');
      var p = taoHoSo({ ten: ten, ng: ng, mien: ng === 'vi' && m ? m.dataset.v : '', nganh: nn ? nn.dataset.v : '' });
      moDoc(p, 0, true);
    };
  }

  // Bước 2: đọc bài. Chữ trong bài sáng dần theo những gì máy nghe được.
  function moDoc(p, soBai, laTao) {
    var bai = BAI[p.ng][soBai].replace('{ten}', p.ten), a = tachTu(bai, p.ng, p.ten), en = p.ng === 'en';
    // Bài hiện từng chữ để tô màu: giữ dấu câu đi kèm.
    var phan = [], re = /(\S+)/g, m, vt = 0;
    while ((m = re.exec(bai))) phan.push(m[1]);
    // Mỗi chữ hiển thị ứng với bao nhiêu chữ để so (chữ số "12" ứng với "mười hai").
    var anh = [], dem = 0;
    phan.forEach(function (x) { var n = tachTu(x, p.ng, p.ten).length; anh.push([dem, dem + n]); dem += n; });
    var html = dau(laTao ? vb('Lưu giọng của bạn', 'Save your voice') : theoNg(p.ng, 'Đọc bài kiểm tra', 'Check reading')) +
      '<div class="hop-than gi-than">' +
      (laTao ? '<ol class="gi-buoc"><li class="xong">' + vb('Vài câu hỏi', 'About you') + '</li><li class="dang">' + vb('Đọc 30 giây', 'Read 30 s') + '</li><li>' + vb('Trả lời 2 câu', 'Answer 2') + '</li></ol>' : '') +
      '<p class="gi-ghi">' + theoNg(p.ng, 'Bấm "Bắt đầu đọc" rồi đọc to, rõ, bình thường như khi nói chuyện với khách. Chữ máy nghe đúng sẽ chuyển màu xanh. Đọc sai cứ đọc tiếp, không cần đọc lại.', 'Tap "Start reading" and read aloud at your normal pace. Words Bebyo hears correctly turn green. If you slip, just keep going.') + '</p>' +
      '<div class="gi-bai" id="gi-bai" lang="' + p.ng + '">' + phan.map(function (x, i) { return '<span data-i="' + i + '">' + esc(x) + '</span>'; }).join(' ') + '</div>' +
      '<div class="gi-dang" id="gi-dang"><span class="gi-dh" id="gi-dh">0:00</span><span class="gi-nghe" id="gi-nghe"></span></div>' +
      '<p class="gi-loi an" id="gi-loi"></p>' +
      '</div><div class="hop-chan"><button type="button" data-dong>' + theoNg(p.ng, 'Hủy', 'Cancel') + '</button><button type="button" class="chinh" id="gi-doc">' + theoNg(p.ng, 'Bắt đầu đọc', 'Start reading') + '</button></div>';
    moLop(html, 'Đọc bài');
    var nut = $('gi-doc'), t0 = 0, hDh = null, chuCuoi = '', xongDoc = false;
    function to(chuNghe) {
      var b = tachTu(chuNghe, p.ng, p.ten), ops = canChinh(a, b), tt = new Array(a.length), cuoi = -1, cuoiSpan = null;
      ops.forEach(function (o) { if (o.r) tt[o.ri] = o.k; if (o.k === '=') cuoi = Math.max(cuoi, o.ri); });
      var spans = $('gi-bai').children;
      for (var i = 0; i < phan.length; i++) {
        var k = anh[i], st = '';
        if (k[0] <= cuoi) { var tot = true; for (var j = k[0]; j < k[1]; j++) if (tt[j] !== '=') tot = false; st = tot ? 'dung' : 'nham'; }
        spans[i].className = st;
        if (st) cuoiSpan = spans[i];
      }
      if (cuoiSpan) cuonToi(cuoiSpan, 0.6, 0.3);
      return cuoi >= a.length - 2;
    }
    function batDau() {
      if (khongDuoc()) return;
      $('gi-loi').classList.add('an');
      nut.textContent = theoNg(p.ng, 'Đọc xong', 'Done'); nut.classList.add('dang-doc');
      t0 = performance.now(); hDh = setInterval(function () { var s = Math.floor((performance.now() - t0) / 1000); $('gi-dh').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (s >= 120 && dangNghe) dangNghe.dung(); }, 250);
      $('gi-dang').classList.add('bat');
      // Bắt đầu đọc: đưa đầu bài lên gần mép trên để thấy được nhiều chữ nhất.
      cuonToi($('gi-bai'), 0, 0.02);
      var hetHan = null;
      dangNghe = ngheBai(p.ng, function (chu) {
        chuCuoi = chu; $('gi-nghe').textContent = chu.split(' ').slice(-8).join(' ');
        // Đọc tới cuối bài: tự dừng sau 1,5 giây không nói thêm.
        clearTimeout(hetHan);
        if (to(chu)) hetHan = setTimeout(function () { if (dangNghe) dangNghe.dung(); }, 1500);
      }, function (chu, tcs, loi) {
        clearInterval(hDh); clearTimeout(hetHan); dangNghe = null; $('gi-dang').classList.remove('bat');
        nut.classList.remove('dang-doc');
        if (xongDoc) return;
        if (loi && !chu) {
          nut.textContent = theoNg(p.ng, 'Thử lại', 'Try again');
          $('gi-loi').innerHTML = theoNg(p.ng, loi === 'not-allowed' || loi === 'service-not-allowed' ? 'Bebyo chưa được dùng micro. Hãy cho phép micro rồi bấm "Thử lại".' : 'Máy này chưa nghe được giọng nói. Hãy thử bằng Chrome.', loi === 'not-allowed' || loi === 'service-not-allowed' ? 'Bebyo cannot use the microphone. Allow it, then tap "Try again".' : 'Speech recognition is not available here. Please try Chrome.');
          $('gi-loi').classList.remove('an'); return;
        }
        var b = tachTu(chu, p.ng, p.ten), daDoc = 0; canChinh(a, b).forEach(function (o) { if (o.k === '=') daDoc = Math.max(daDoc, o.ri + 1); });
        if (daDoc < a.length * 0.35) {
          nut.textContent = theoNg(p.ng, 'Đọc lại', 'Read again');
          $('gi-loi').innerHTML = theoNg(p.ng, 'Bebyo mới nghe được một ít. Bạn đọc to hơn và đọc hết bài giúp nhé.', 'Bebyo heard only a little. Please read louder and finish the text.');
          $('gi-loi').classList.remove('an'); return;
        }
        xongDoc = true;
        var kq = hocBaiDoc(p, soBai, chu, tcs);
        if (laTao) moHoi(p, 0, kq); else moKetQua(p, kq, false);
      });
      if (!dangNghe) { clearInterval(hDh); nut.textContent = theoNg(p.ng, 'Bắt đầu đọc', 'Start reading'); $('gi-loi').innerHTML = theoNg(p.ng, 'Máy này chưa nghe được giọng nói. Hãy thử bằng Chrome.', 'Speech recognition is not available here. Please try Chrome.'); $('gi-loi').classList.remove('an'); }
    }
    nut.onclick = function () { if (dangNghe) { nut.disabled = true; dangNghe.dung(); setTimeout(function () { nut.disabled = false; }, 2600); } else batDau(); };
    lop.querySelectorAll('[data-dong]').forEach(function (b) { b.onclick = dongLop; });
  }

  // Bước 3: hai câu hỏi trả lời bằng giọng nói, để tạo dấu giọng.
  function moHoi(p, so, kqDoc, ds) {
    ds = ds || [];
    var cau = CAU_HOI[p.ng][so], en = p.ng === 'en';
    var html = dau(vb('Lưu giọng của bạn', 'Save your voice')) +
      '<div class="hop-than gi-than">' +
      '<ol class="gi-buoc"><li class="xong">' + vb('Vài câu hỏi', 'About you') + '</li><li class="xong">' + vb('Đọc 30 giây', 'Read 30 s') + '</li><li class="dang">' + vb('Trả lời 2 câu', 'Answer 2') + '</li></ol>' +
      '<p class="gi-ghi">' + theoNg(p.ng, 'Câu ' + (so + 1) + '/2. Bấm nút rồi trả lời tự nhiên khoảng 8 giây. Bebyo dùng giọng này để nhận ra bạn.', 'Question ' + (so + 1) + '/2. Tap the button and answer naturally for about 8 seconds. Bebyo uses this to recognise your voice.') + '</p>' +
      '<p class="gi-hoi" lang="' + p.ng + '">' + esc(cau) + '</p>' +
      '<div class="gi-muc" id="gi-muc"><i></i></div><p class="gi-dh2" id="gi-dh2"></p>' +
      '<p class="gi-loi an" id="gi-loi"></p>' +
      '</div><div class="hop-chan"><button type="button" id="gi-bo">' + theoNg(p.ng, 'Bỏ qua bước này', 'Skip this step') + '</button><button type="button" class="chinh" id="gi-ghi">' + theoNg(p.ng, 'Bấm để trả lời', 'Tap to answer') + '</button></div>';
    moLop(html, 'Trả lời câu hỏi');
    var nut = $('gi-ghi');
    $('gi-bo').onclick = function () {
      if (dangGhi) { dangGhi.huy = true; if (dangGhi.dung) dangGhi.dung(); dangGhi = null; }
      if (ds.length) { moKetQua(p, kqDoc, true, 'dang-tao'); taoDau(p, ds); } else moKetQua(p, kqDoc, true, 'bo');
    };
    nut.onclick = function () {
      if (dangGhi) { if (dangGhi.dung) dangGhi.dung(); return; }
      if (khongDuoc()) return;
      $('gi-loi').classList.add('an');
      nut.textContent = theoNg(p.ng, 'Trả lời xong', 'Done'); nut.classList.add('dang-doc');
      var muc = $('gi-muc').firstChild;
      var h = ghiAm(10, function (m, s) { muc.style.width = Math.round(m * 100) + '%'; $('gi-dh2').textContent = theoNg(p.ng, 'Đang nghe ', 'Listening ') + Math.floor(s) + 's'; });
      dangGhi = h;
      h.then(function (am) {
        var huy = h.huy; dangGhi = null; nut.classList.remove('dang-doc'); muc.style.width = '0';
        if (huy) return;
        var doan = catLang(am);
        if (!doan) { nut.textContent = theoNg(p.ng, 'Trả lời lại', 'Answer again'); $('gi-dh2').textContent = ''; $('gi-loi').textContent = theoNg(p.ng, 'Bebyo chưa nghe rõ. Bạn nói to và lâu hơn một chút nhé (ít nhất 3 giây).', 'Bebyo could not hear enough. Please speak a little longer (at least 3 seconds).'); $('gi-loi').classList.remove('an'); return; }
        ds.push(doan);
        nhanTai();
        if (so === 0) moHoi(p, 1, kqDoc, ds);
        else { moKetQua(p, kqDoc, true, 'dang-tao'); taoDau(p, ds); }
      }, function () {
        dangGhi = null; nut.classList.remove('dang-doc'); nut.textContent = theoNg(p.ng, 'Thử lại', 'Try again');
        $('gi-loi').textContent = theoNg(p.ng, 'Bebyo chưa được dùng micro. Hãy cho phép micro rồi thử lại, hoặc bỏ qua bước này.', 'Bebyo cannot use the microphone. Allow it and try again, or skip this step.'); $('gi-loi').classList.remove('an');
      });
    };
  }
  function taoDau(p, ds) {
    var tong = 0; ds.forEach(function (x) { tong += x.length; });
    var am = new Float32Array(tong), vt = 0; ds.forEach(function (x) { am.set(x, vt); vt += x.length; });
    API.dauDangTao = layDau(am).then(function (v) {
      var o = $('gi-dau-tt');
      if (v) { ganDau(p, v); ghiNhatKy(p, 'dau', theoNg(p.ng, 'Đã lưu dấu giọng', 'Voiceprint saved')); luu(); }
      if (o) o.innerHTML = v ? '<b class="tot">' + theoNg(p.ng, 'Đã lưu dấu giọng.', 'Voiceprint saved.') + '</b> ' + theoNg(p.ng, 'Bebyo nhận ra được giọng ' + esc(p.ten) + '.', 'Bebyo can now recognise ' + esc(p.ten) + '.') : theoNg(p.ng, 'Chưa tạo được dấu giọng (cần mạng để tải bộ nhận giọng lần đầu). Bạn có thể làm lại sau trong mục Giọng của bạn.', 'Could not create the voiceprint (the first time needs the internet). You can retry later.');
      capNhatNgoai();
      return v;
    });
    return API.dauDangTao;
  }

  // Kết quả sau khi đọc bài.
  // Những chữ đi kèm mà cách sửa cần có (cách sửa chỉ dùng theo ngữ cảnh); rỗng nếu sửa ở mọi câu.
  function chuKem(l, p) {
    if (!l || !l.ngu || luatManh(l, p)) return [];
    var ds = [];
    l.ngu.forEach(function (g) { g.split('|').forEach(function (w) { if (w && ds.indexOf(w) < 0) ds.push(w); }); });
    return ds.slice(0, 3);
  }
  function timLuat(p, tu, den) { for (var k in p.hoc) if (p.hoc[k].tu === tu && p.hoc[k].den === den) return p.hoc[k]; return null; }
  function ghiKem(l, p, ng) {
    var w = chuKem(l, p); if (!w.length) return '';
    var ds = w.map(function (x) { return '"' + esc(x) + '"'; }).join(', ');
    return theoNg(ng, 'chỉ sửa khi đi cùng ' + ds, 'only next to ' + ds);
  }
  function moKetQua(p, kq, laTao, dauTT) {
    var en = p.ng === 'en';
    var moi = kq.moi.slice(0, 8).map(function (x) { var g = ghiKem(timLuat(p, x.tu, x.den), p, p.ng); return '<li><s>' + esc(x.tu) + '</s> → <b>' + esc(x.den) + '</b>' + (g ? ' <span>' + g + '</span>' : '') + '</li>'; }).join('');
    var kieu = Object.keys(p.tk.nhamKieu || {}).sort(function (a, b) { return p.tk.nhamKieu[b] - p.tk.nhamKieu[a]; }).slice(0, 2);
    var html = dau(laTao ? theoNg(p.ng, 'Đã lưu giọng ' + esc(p.ten), 'Saved ' + esc(p.ten) + '\'s voice') : theoNg(p.ng, 'Kết quả đọc bài', 'Reading result')) +
      '<div class="hop-than gi-than">' +
      '<div class="gi-so"><div><b>' + phanTram(kq.dung) + '</b><span>' + theoNg(p.ng, 'máy nghe đúng', 'heard right') + '</span></div>' +
      (kq.sauSua > kq.dung + 0.005 ? '<div><b>' + phanTram(kq.sauSua) + '</b><span>' + theoNg(p.ng, 'sau khi Bebyo tự sửa', 'after Bebyo\'s fixes') + '</span></div>' : '') +
      '<div><b>' + Object.keys(p.hoc).length + '</b><span>' + theoNg(p.ng, 'cách phát âm đã học', 'patterns learned') + '</span></div></div>' +
      (moi ? '<p class="gi-nhan">' + theoNg(p.ng, 'Máy nghe nhầm, từ nay Bebyo tự sửa:', 'Misheard words Bebyo will now fix:') + '</p><ul class="gi-ds">' + moi + '</ul>' : '<p class="gi-ghi">' + theoNg(p.ng, 'Máy nghe bạn rất rõ, chưa có chữ nào cần sửa.', 'Bebyo heard you clearly. Nothing to fix.') + '</p>') +
      (kieu.length && !en ? '<p class="gi-ghi">Máy hay nghe nhầm ở: ' + kieu.map(function (k) { return tenKieu(k, 'vi'); }).join(', ') + '. Nói chậm và rõ chỗ này thì máy nghe đúng hơn.</p>' : '') +
      (kq.kho.length ? '<p class="gi-ghi">' + theoNg(p.ng, 'Đoạn máy chưa nghe được: ', 'Parts Bebyo missed: ') + kq.kho.slice(0, 3).map(function (x) { return '"' + esc(x) + '"'; }).join(', ') + '.</p>' : '') +
      (laTao ? '<p class="gi-ghi" id="gi-dau-tt">' + (dauTT === 'dang-tao' ? theoNg(p.ng, 'Đang tạo dấu giọng... (lần đầu tải bộ nhận giọng khoảng 12 MB, mạng chậm có thể mất một phút)', 'Creating the voiceprint... (first time downloads about 12 MB, up to a minute on a slow network)') : dauTT === 'bo' ? theoNg(p.ng, 'Bạn đã bỏ qua bước dấu giọng. Có thể làm sau trong mục Giọng của bạn.', 'Voiceprint skipped. You can add it later.') : '') + '</p>' : '') +
      '<p class="gi-ghi">' + theoNg(p.ng, 'Từ giờ, mỗi khi bạn sửa một câu máy nghe sai, Bebyo học thêm. Đọc bài kiểm tra để xem Bebyo đã nghe bạn đúng hơn chưa.', 'From now on, every time you correct a misheard sentence, Bebyo learns. Do the check reading to see how much better it hears you.') + '</p>' +
      '</div><div class="hop-chan"><button type="button" id="gi-kt">' + theoNg(p.ng, soBaiKiem(kq) ? 'Đọc lại bài này' : 'Đọc bài kiểm tra', soBaiKiem(kq) ? 'Read it again' : 'Check reading') + '</button><button type="button" class="chinh" data-dong>' + theoNg(p.ng, 'Xong', 'Done') + '</button></div>';
    moLop(html, 'Kết quả');
    lop.querySelectorAll('[data-dong]').forEach(function (b) { b.onclick = dongLop; });
    $('gi-kt').onclick = function () { moDoc(p, 1, false); };
    capNhatNgoai();
  }
  function soBaiKiem(kq) { return kq.bai === 1; }

  /* Bảng trạng thái từng giọng (chủ dự án 08/12/2026: phải thấy rõ phần giọng đang chạy ổn định, không phải hiện cho có).
     Mọi dòng đều đo từ dữ liệu thật trên máy, không ghi điều chưa xảy ra. */
  var MUC_QUEN = [['Mới lưu', 'Saved'], ['Đã đọc bài', 'Read once'], ['Đang học khi nói', 'Learning'], ['Đã quen giọng', 'Knows your voice']];
  function tot(p) { var c = p.bai[p.bai.length - 1]; return c ? Math.max(c.dung, c.sauSua) : 0; }
  function mucQuen(p) {
    if (!p.bai.length) return 0;
    if (p.tk.cau < 20) return 1;
    if (p.bai.length < 2 || p.tk.cau < 100 || tot(p) < 0.9) return 2;
    return 3;
  }
  function viecTiep(p, m) {
    if (m === 0) return vb('Việc nên làm: đọc bài kiểm tra khoảng 30 giây để Bebyo bắt đầu học giọng ' + esc(p.ten) + '.', 'Next: read the check text (about 30 seconds) so Bebyo starts learning.');
    if (m === 1) return vb('Việc nên làm: nói chuyện thêm khoảng ' + (20 - p.tk.cau) + ' câu bằng nút ' + (p.ng === 'vi' ? 'tiếng Việt' : 'tiếng Anh') + ', Bebyo học tiếp từ những câu đó.', 'Next: speak about ' + (20 - p.tk.cau) + ' more sentences in conversations.');
    if (m === 2) {
      var vi = [], en = [];
      if (p.bai.length < 2) { vi.push('đọc thêm 1 bài kiểm tra'); en.push('read the check text once more'); }
      if (p.tk.cau < 100) { vi.push('nói thêm khoảng ' + (100 - p.tk.cau) + ' câu'); en.push('speak about ' + (100 - p.tk.cau) + ' more sentences'); }
      if (tot(p) < 0.9) { vi.push('lần đọc gần nhất đạt từ 90%'); en.push('reach 90% on a check reading'); }
      return vb('Để lên "Đã quen giọng": ' + vi.join(', ') + '.', 'To reach "Knows your voice": ' + en.join(', ') + '.');
    }
    return vb('Bebyo tiếp tục học mỗi lần bạn nói chuyện. Thỉnh thoảng đọc bài kiểm tra để xem độ nghe đúng.', 'Bebyo keeps learning in every conversation. Read the check text now and then to see accuracy.');
  }
  function soCuoc(p) { return p.tk.cuoc != null ? p.tk.cuoc : p.nhatKy.filter(function (n) { return n.loai === 'cuoc'; }).length; }
  // Đọc lại hồ sơ từ bộ nhớ máy để chắc chắn đã lưu đủ (không chỉ nằm tạm trong trang).
  function daLuuDu(p) {
    try {
      var x = JSON.parse(localStorage.getItem(KHOA)), q = null;
      (x && x.ds || []).forEach(function (y) { if (y.id === p.id) q = y; });
      return !!q && q.ten === p.ten && Object.keys(q.hoc).length === Object.keys(p.hoc).length && q.bai.length === p.bai.length;
    } catch (e) { return false; }
  }
  function dong(loai, vi, en) { return '<li class="' + loai + '"><i aria-hidden="true">' + (loai === 'tot' ? '✓' : loai === 'can' ? '!' : '–') + '</i><span>' + vb(vi, en) + '</span></li>'; }
  function bangTrangThai(p, dang) {
    var ben = p.ng === 'vi' ? ['tiếng Việt', 'Vietnamese'] : ['tiếng Anh', 'English'];
    var luat = Object.keys(p.hoc).map(function (k) { return p.hoc[k]; }), bat = luat.filter(function (l) { return luatYeu(l) || luatManh(l, p); }).length, tat = luat.length - bat;
    var daLuu = daLuuDu(p), cuoc = soCuoc(p), m = mucQuen(p);
    var h = '<p class="gi-nhan">' + vb('Kiểm tra hoạt động', 'Health check') + ' <small>' + vb('lúc ' + ngay(bay()).slice(6), 'at ' + ngay(bay()).slice(6)) + '</small></p><ul class="gi-tt">';
    h += dang ? dong('tot', 'Đang dùng: mỗi lần bấm nút ' + ben[0] + ', Bebyo nghe và sửa chữ theo cách ' + esc(p.ten) + ' phát âm.', 'In use whenever the ' + ben[1] + ' button is pressed.')
      : dong('can', 'Chưa dùng. Bấm "Dùng giọng này" để Bebyo nghe theo giọng ' + esc(p.ten) + '.', 'Not in use. Tap "Use this voice".');
    h += daLuu ? dong('tot', 'Đã lưu đủ trên máy này (đọc lại khớp), cập nhật ' + luc(p.sua || p.tao) + '.', 'Saved on this device and verified, updated ' + ngay(p.sua || p.tao) + '.')
      : dong('can', 'Chưa lưu được vào máy (bộ nhớ trình duyệt đầy hoặc đang mở ẩn danh). Dữ liệu sẽ mất khi tắt trang.', 'Could not save on this device (storage full or private mode).');
    h += bat ? dong('tot', bat + ' cách sửa phát âm đang bật' + (tat ? ', ' + tat + ' tạm tắt vì có lúc sửa nhầm' : '') + '.', bat + ' pronunciation fixes active' + (tat ? ', ' + tat + ' paused' : '') + '.')
      : dong('chua', p.bai.length ? 'Chưa có cách sửa nào: lần đọc vừa rồi máy nghe chưa nhầm chữ nào cần sửa.' : 'Chưa có cách sửa nào: hãy đọc bài kiểm tra.', 'No fixes yet.');
    h += p.dungLuc ? dong('tot', 'Lần dùng gần nhất ' + luc(p.dungLuc) + (cuoc ? ', đã dùng trong ' + cuoc + ' cuộc nói chuyện' : '') + '.', 'Last used ' + luc(p.dungLuc, 1) + (cuoc ? ', in ' + cuoc + ' conversations' : '') + '.')
      : cuoc ? dong('tot', 'Đã dùng trong ' + cuoc + ' cuộc nói chuyện.', 'Used in ' + cuoc + ' conversations.')
      : dong('chua', 'Chưa dùng trong cuộc nói chuyện nào.', 'Not used in a conversation yet.');
    h += p.dau ? dong('tot', 'Đã có dấu giọng' + (p.dauSo > 1 ? ', cập nhật ' + p.dauSo + ' lần' : '') + (NHAN.trangThai === 'san' ? ', bộ nhận giọng sẵn sàng' : '') + '.', 'Voiceprint saved' + (NHAN.trangThai === 'san' ? ', recogniser ready' : '') + '.')
      : dong('chua', 'Chưa có dấu giọng (không bắt buộc, chỉ dùng để ghi tên người nói trên máy tính).', 'No voiceprint (optional).');
    h += '</ul>';
    // Mức quen giọng: 4 bậc, kèm việc nên làm tiếp.
    h += '<p class="gi-nhan">' + vb('Mức quen giọng', 'How well Bebyo knows this voice') + '</p><ol class="gi-buoc gi-quen">' +
      MUC_QUEN.map(function (t, i) { return '<li class="' + (i < m ? 'xong' : i === m ? 'dang' : '') + '">' + vb(t[0], t[1]) + '</li>'; }).join('') + '</ol><p class="gi-ghi">' + viecTiep(p, m) + '</p>';
    // Số liệu.
    h += '<div class="gi-so"><div><b>' + bat + '</b><span>' + vb('cách sửa đang bật', 'active fixes') + '</span></div><div><b>' + p.tk.cau + '</b><span>' + vb('câu đã nghe', 'sentences heard') + '</span></div><div><b>' + p.tk.tuSua + '</b><span>' + vb('lần Bebyo tự sửa', 'auto fixes') + '</span></div><div><b>' + p.tk.suaTay + '</b><span>' + vb('câu bạn sửa tay', 'manual fixes') + '</span></div></div>';
    // Độ nghe đúng qua các lần đọc bài.
    var bai = p.bai.slice(-8);
    if (bai.length) {
      var dauX = Math.max(bai[0].dung, bai[0].sauSua), cuoi = tot(p);
      h += '<p class="gi-nhan">' + vb('Độ nghe đúng qua các lần đọc', 'Accuracy per reading') + '</p><div class="gi-xh">' +
        bai.map(function (b) { var x = Math.max(b.dung, b.sauSua); return '<div><span>' + phanTram(x) + '</span><i style="height:' + Math.max(6, Math.round(x * 56)) + 'px"></i><time>' + ngay(b.t).slice(0, 5) + '</time></div>'; }).join('') + '</div>' +
        '<p class="gi-ghi">' + (bai.length > 1 ? vb('Lần đầu ' + phanTram(dauX) + ', gần nhất ' + phanTram(cuoi) + (cuoi > dauX + 0.005 ? ': đang tốt lên.' : cuoi < dauX - 0.005 ? ': thấp hơn, có thể do chỗ ồn, hãy đọc lại ở chỗ yên tĩnh.' : ': giữ ổn định.'), 'First ' + phanTram(dauX) + ', latest ' + phanTram(cuoi) + '.')
          : vb('Mới có 1 lần đọc. Đọc thêm bài kiểm tra để xem độ nghe đúng có tốt lên không.', 'Only one reading so far.')) + '</p>';
    }
    // Hoạt động gần đây.
    var nk = p.nhatKy.slice(-3).reverse();
    if (nk.length) h += '<p class="gi-nhan">' + vb('Hoạt động gần đây', 'Recent activity') + '</p><ul class="gi-nk">' + nk.map(function (n) { return '<li><time>' + ngay(n.t) + '</time> ' + esc(n.noi) + '</li>'; }).join('') + '</ul>';
    return h;
  }

  // Danh sách người đã lưu giọng, nhật ký Bebyo học được gì.
  function moHoSo() {
    if (!KHO.ds.length) { moTao(); return; }
    var html = dau(vb('Giọng nói đã lưu', 'Saved voices')) + '<div class="hop-than gi-than">' +
      KHO.ds.map(function (p) {
        var dang = KHO.dang[p.ng] === p.id;
        return '<div class="gi-nguoi" data-id="' + p.id + '">' +
          '<div class="gi-nguoi-dau"><b>' + esc(p.ten) + '</b><span class="gi-the">' + (p.ng === 'vi' ? 'Tiếng Việt' : 'English') + (p.mien && MIEN[p.mien] ? ' · ' + MIEN[p.mien] : '') + '</span>' + (dang ? '<span class="gi-the dang">' + vb('Đang dùng', 'In use') + '</span>' : '') + '</div>' +
          bangTrangThai(p, dang) +
          '<div class="gi-nut">' +
          '<button type="button" data-lam="kiem">' + vb('Đọc bài kiểm tra', 'Check reading') + '</button>' +
          '<button type="button" data-lam="dau">' + (p.dau ? vb('Thử nhận giọng', 'Test recognition') : vb('Tạo dấu giọng', 'Add voiceprint')) + '</button>' +
          (dang ? '' : '<button type="button" data-lam="dung">' + vb('Dùng giọng này', 'Use this voice') + '</button>') +
          '<button type="button" data-lam="xem">' + vb('Bebyo đã học gì', 'What Bebyo learned') + '</button>' +
          '<button type="button" data-lam="xoa" class="xoa">' + vb('Xóa', 'Delete') + '</button>' +
          '</div><div class="gi-xem an"></div></div>';
      }).join('') +
      '<p class="gi-loi an" id="gi-loi"></p><p class="gi-ghi" id="gi-thu"></p>' +
      '</div><div class="hop-chan"><button type="button" id="gi-them">' + vb('Thêm người', 'Add a person') + '</button><button type="button" class="chinh" data-dong>' + vb('Xong', 'Done') + '</button></div>';
    moLop(html, 'Giọng nói đã lưu');
    lop.querySelectorAll('[data-dong]').forEach(function (b) { b.onclick = dongLop; });
    $('gi-them').onclick = function () { moTao(); };
    lop.querySelectorAll('.gi-nguoi').forEach(function (o) {
      var p = timHoSo(o.dataset.id);
      o.querySelector('.gi-nut').onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var lam = b.dataset.lam, loi = $('gi-loi');
        if ((lam === 'kiem' || lam === 'dau') && khongDuoc()) { loi.innerHTML = vb('Hãy kết thúc cuộc nói chuyện trước.', 'Please end the conversation first.'); loi.classList.remove('an'); return; }
        if (lam === 'kiem') moDoc(p, 1, false);
        else if (lam === 'dung') { KHO.dang[p.ng] = p.id; luu(); moHoSo(); capNhatNgoai(); }
        else if (lam === 'xoa') {
          if (b.dataset.chac !== '1') { b.dataset.chac = '1'; b.innerHTML = vb('Bấm lần nữa để xóa hẳn', 'Tap again to delete'); return; }
          KHO.ds = KHO.ds.filter(function (x) { return x.id !== p.id; });
          if (KHO.dang[p.ng] === p.id) { var khac = KHO.ds.filter(function (x) { return x.ng === p.ng; })[0]; KHO.dang[p.ng] = khac ? khac.id : null; }
          luu(); capNhatNgoai(); if (KHO.ds.length) moHoSo(); else dongLop();
        } else if (lam === 'xem') {
          var x = o.querySelector('.gi-xem');
          if (!x.classList.contains('an')) { x.classList.add('an'); return; }
          var luat = Object.keys(p.hoc).map(function (k) { return p.hoc[k]; }).sort(function (a, c) { return c.n - a.n; });
          x.innerHTML = (luat.length ? '<ul class="gi-ds">' + luat.slice(0, 30).map(function (l) { var tat = !luatYeu(l) && !luatManh(l, p), manh = luatManh(l, p); return '<li><s>' + esc(l.tu) + '</s> → <b>' + esc(l.den) + '</b> <span>' + vb('thấy ' + l.n + ' lần' + (l.dung ? ', đã sửa ' + l.dung + ' lần' : '') + (tat ? ', đang tạm tắt vì có lúc sửa nhầm' : manh ? '' : ', ' + (ghiKem(l, p, 'vi') || 'chỉ sửa khi đúng ngữ cảnh')), 'seen ' + l.n + 'x' + (l.dung ? ', used ' + l.dung + 'x' : '') + (tat ? ', paused (sometimes wrong)' : manh ? '' : ', ' + (ghiKem(l, p, 'en') || 'context only'))) + '</span></li>'; }).join('') + '</ul>' : '<p class="gi-ghi">' + vb('Chưa có cách sửa nào.', 'Nothing learned yet.') + '</p>') +
            '<p class="gi-nhan">' + vb('Nhật ký', 'Journal') + '</p><ul class="gi-nk">' + p.nhatKy.slice(-12).reverse().map(function (n) { return '<li><time>' + ngay(n.t) + '</time> ' + esc(n.noi) + '</li>'; }).join('') + '</ul>';
          x.classList.remove('an');
        } else if (lam === 'dau') thuNhan(p, b);
      };
    });
  }
  // Thử nhận giọng: nói 5 giây, Bebyo đoán là ai. Chưa có dấu giọng thì tạo mới.
  function thuNhan(p, nut) {
    var o = $('gi-thu'), loi = $('gi-loi');
    if (dangGhi) { if (dangGhi.dung) dangGhi.dung(); return; }
    loi.classList.add('an');
    nut.classList.add('dang-doc');
    o.innerHTML = vb('Bạn nói một câu bất kỳ trong khoảng 5 giây...', 'Say anything for about 5 seconds...');
    nhanTai();
    var h = ghiAm(p.dau ? 6 : 10, function (m, s) { o.innerHTML = vb('Đang nghe ', 'Listening ') + Math.floor(s) + 's ' + '<i class="gi-cham" style="width:' + Math.round(m * 60) + 'px"></i>'; });
    dangGhi = h;
    h.then(function (am) {
      dangGhi = null; nut.classList.remove('dang-doc');
      var doan = catLang(am);
      if (!doan) { o.innerHTML = vb('Bebyo chưa nghe rõ, bạn thử lại và nói lâu hơn một chút nhé.', 'Not enough speech, please try again.'); return; }
      o.innerHTML = vb('Đang so giọng...', 'Comparing...') + (NHAN.trangThai === 'tai' ? ' ' + NHAN.phan + '%' : '');
      layDau(doan).then(function (v) {
        if (!v) { o.innerHTML = vb('Chưa tải được bộ nhận giọng (cần mạng lần đầu). Bạn thử lại sau nhé.', 'Could not load the voice model (needs the internet the first time).'); return; }
        if (!p.dau) { ganDau(p, v); ghiNhatKy(p, 'dau', theoNg(p.ng, 'Đã lưu dấu giọng', 'Voiceprint saved')); luu(); o.innerHTML = '<b class="tot">' + vb('Đã lưu dấu giọng của ' + esc(p.ten) + '.', 'Saved ' + esc(p.ten) + '\'s voiceprint.') + '</b>'; moHoSoSau(); return; }
        var kq = nhanNguoi(v);
        if (kq.p) {
          o.innerHTML = '<b class="tot">' + vb('Đây là giọng của ' + esc(kq.p.ten), 'This is ' + esc(kq.p.ten)) + '</b> ' + vb('(giống ' + phanTram(Math.max(0, kq.diem)) + ')', '(' + phanTram(Math.max(0, kq.diem)) + ' match)');
          // Nhận ra chắc chắn: cập nhật dấu giọng một chút để quen giọng theo thời gian (giọng lúc mệt, lúc ồn...).
          if (kq.diem >= 0.6) { ganDau(kq.p, v); ghiNhatKy(kq.p, 'nhan', theoNg(kq.p.ng, 'Nhận ra giọng (giống ' + phanTram(kq.diem) + '), cập nhật dấu giọng', 'Recognised (' + phanTram(kq.diem) + ' match), voiceprint updated')); luu(); }
        } else o.innerHTML = vb('Bebyo chưa nhận ra giọng này' + (kq.gan ? ' (gần nhất là ' + esc(kq.gan.ten) + ', giống ' + phanTram(Math.max(0, kq.diem)) + ')' : '') + '. Nếu đúng là ' + esc(p.ten) + ', hãy nói ở chỗ yên tĩnh hơn.', 'Bebyo did not recognise this voice' + (kq.gan ? ' (closest: ' + esc(kq.gan.ten) + ', ' + phanTram(Math.max(0, kq.diem)) + ')' : '') + '.');
      });
    }, function () { dangGhi = null; nut.classList.remove('dang-doc'); loi.innerHTML = vb('Bebyo chưa được dùng micro. Hãy cho phép micro rồi thử lại.', 'Bebyo cannot use the microphone.'); loi.classList.remove('an'); o.textContent = ''; });
  }
  function moHoSoSau() { setTimeout(function () { if (lop && !lop.classList.contains('an')) { var t = $('gi-thu') ? $('gi-thu').innerHTML : ''; moHoSo(); if ($('gi-thu')) $('gi-thu').innerHTML = t; } }, 900); }

  // Dòng trạng thái trên thẻ ở màn hình chính: đang dùng hay chưa, mức quen giọng, lần dùng gần nhất.
  function ngoaiTT(p) {
    var dang = KHO.dang[p.ng] === p.id, m = MUC_QUEN[mucQuen(p)];
    return '<span class="gi-ngoai' + (dang ? ' bat' : '') + '"><i aria-hidden="true"></i>' + (dang
      ? vb('Đang dùng · ' + m[0], 'In use · ' + m[1])
      : vb('Chưa bật: mở ra và bấm Dùng giọng này', 'Not in use: open and tap Use this voice')) + '</span>';
  }
  // Cập nhật thẻ "Giọng của bạn" ở màn hình chính, mục trong Cài đặt và tên trên hai nửa màn hình.
  function capNhatNgoai() {
    var p = hoSo('vi') || KHO.ds[0], k = hoSo('en');
    var o = $('giong-mo');
    if (o) {
      if (!p) o.innerHTML = vb('Đọc một đoạn khoảng 30 giây để Bebyo nhớ tên, giọng và cách bạn phát âm, nghe bạn đúng hơn mỗi lần dùng.', 'Read for about 30 seconds so Bebyo learns your name, voice and pronunciation, and hears you better each time.');
      else { var cuoi = p.bai[p.bai.length - 1], nl = Object.keys(p.hoc).length; o.innerHTML = vb('Bebyo đã nhớ giọng ' + esc(p.ten) + (cuoi ? ', nghe đúng ' + phanTram(Math.max(cuoi.dung, cuoi.sauSua)) : '') + ', ' + nl + ' cách phát âm đã học.', 'Bebyo knows ' + esc(p.ten) + '\'s voice' + (cuoi ? ', ' + phanTram(Math.max(cuoi.dung, cuoi.sauSua)) + ' heard right' : '') + ', ' + nl + ' patterns learned.') + ngoaiTT(p); }
    }
    var g = $('gt-giong'); if (g) g.textContent = p ? p.ten : 'Chưa lưu';
    var tb = $('ten-ban'); if (tb) tb.textContent = hoSo('vi') ? hoSo('vi').ten : 'Bạn';
    var tk = $('ten-khach'); if (tk) tk.textContent = k ? k.ten : 'Guest';
  }

  /* Gắn tên người nói vào câu vừa nghe (máy tính có micro AI đang bật): so dấu giọng đoạn vừa nói với các giọng đã lưu. */
  function ganTen(o, ben, am) {
    if (!o || !am || !KHO.ds.some(function (p) { return p.dau; })) return;
    var doan = catLang(am); if (!doan) return;
    layDau(doan).then(function (v) {
      if (!v) return;
      var kq = nhanNguoi(v); if (!kq.p) return;
      var t = document.createElement('span'); t.className = 'gi-ten-noi'; t.textContent = kq.p.ten;
      o.insertBefore(t, o.firstChild);
      if (kq.diem >= 0.7 && kq.p.ng === ben) { ganDau(kq.p, v, 40); luu(); }
    });
  }

  window.BebyoGiong = function (api) {
    API = api || {};
    capNhatNgoai();
    var n = $('nut-giong'); if (n) n.onclick = function () { KHO.ds.length ? moHoSo() : moTao(); };
    var c = $('nut-giong-cd'); if (c) c.onclick = function () { if (API.dongCaiDat) API.dongCaiDat(); KHO.ds.length ? moHoSo() : moTao(); };
    return {
      sua: sua, chon: chon, ghiCau: ghiCau, hocSua: hocSua, nguongTinCay: nguongTinCay, nhieuCachNghe: nhieuCachNghe,
      nhipBanDau: nhipBanDau, luuNhip: luuNhip, batDauCuoc: batDauCuoc, ketThucCuoc: ketThucCuoc, ganTen: ganTen,
      coDau: function () { return KHO.ds.some(function (p) { return p.dau; }); }, ten: function (ben) { var p = hoSo(ben); return p ? p.ten : ''; },
      capNhat: capNhatNgoai
    };
  };
  // Cho bộ kiểm tra tự động.
  window.__giong = { kho: function () { return KHO; }, tachTu: tachTu, canChinh: canChinh, hocBaiDoc: hocBaiDoc, sua: sua, chon: chon, hocSua: hocSua, layDau: layDau, nhanNguoi: nhanNguoi, giong: giong, nguong: NGUONG_GIONG, catLang: catLang, taoHoSo: taoHoSo, nhan: function () { return NHAN.trangThai; }, BAI: BAI, xoaHet: function () { KHO = { phienBan: PHIEN_BAN, dang: { vi: null, en: null }, ds: [] }; luu(); capNhatNgoai(); } };
})();
