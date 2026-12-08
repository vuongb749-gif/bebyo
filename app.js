/* Bebyo bản thử miễn phí: nghe giọng, gõ tay, dịch, đọc to, kiểm lỗi, biên bản. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NGANH = window.BEBYO_NGANH;
  var LANG = { vi: 'vi-VN', en: 'en-US' };
  var KHAC = { vi: 'en', en: 'vi' };
  var CHU = function (ben, vi, en) { return ben === 'vi' ? vi : en; };

  /* Lưu trên máy (có thể bị chặn ở chế độ ẩn danh, nên luôn bọc try). */
  function doc(k, mac) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : mac; } catch (e) { return mac; } }
  function ghi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // Bebyo là phần mềm đọc: nói xong là dịch và đọc to ngay (chủ dự án nói rõ 04/12/2026). Bản trước để mặc định "chỉ hiện chữ"
  // là hiểu nhầm, nên đặt lại tự đọc một lần cho mọi máy (vẫn tắt được trong Cài đặt).
  if (!doc('bebyo-doc-to-2', false)) { ghi('bebyo-doc-to', true); ghi('bebyo-doc-to-2', true); }
  var trangThai = { nganh: doc('bebyo-nganh', 'xa-giao'), cheDo: 'chung', tuDoc: doc('bebyo-doc-to', true), giuViet: doc('bebyo-giu-viet', true), cham: doc('bebyo-cham', false), xungHo: doc('bebyo-xung-ho', 'em') };
  if (!NGANH[trangThai.nganh]) trangThai.nganh = 'xa-giao';
  var bienBan = [];                 // các câu của cuộc nói chuyện đang diễn ra
  var dsLoi = doc('bebyo-loi', []); // các câu người dùng báo dịch sai

  function thongBao(chu) {
    var d = document.createElement('div'); d.className = 'thong-bao'; d.textContent = chu;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }

  /* Giọng đã lưu của từng người (giong.js, chủ dự án yêu cầu 05/12/2026): sửa chữ máy nghe theo cách người đó phát âm,
     chọn cách nghe hợp với từ người đó hay dùng, nhớ nhịp nói, ghi tên người nói; học thêm mỗi lần người đó sửa câu. */
  var G = window.BebyoGiong ? window.BebyoGiong({
    dangNoi: function () { return !$('noi-chuyen').classList.contains('an'); },
    nganh: function () { return Object.keys(NGANH).map(function (k) { return { ma: k, vi: NGANH[k].vi }; }); },
    dongCaiDat: function () { $('cai-dat').classList.add('an'); }
  }) : null;

  /* ===== Màn hình chính ===== */
  // Nút VI/EN: đổi chữ trên màn hình chính, nhớ chung với trang giới thiệu (bebyo-ngon-ngu).
  function datNgonNgu(ng) {
    document.documentElement.setAttribute('data-ng', ng);
    try { localStorage.setItem('bebyo-ngon-ngu', ng); } catch (e) {}
    document.querySelectorAll('.doi-ng button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ng === ng)); });
  }
  document.querySelectorAll('.doi-ng button').forEach(function (b) { b.onclick = function () { datNgonNgu(b.dataset.ng); }; });
  datNgonNgu(document.documentElement.getAttribute('data-ng') === 'en' ? 'en' : 'vi');

  // Biểu tượng nét mảnh (thay cho hình mặt cười, 04/12/2026).
  var NET = {
    'xa-giao': '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    'du-lich': '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    'bds': '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-5h6v5M9 10h2M13 10h2"/>',
    'nha-khoa': '<path d="M7 3C4.5 3 3 5 3 7.5c0 2.5 1.2 4 1.8 6.5.5 2.3.9 7 2.7 7 1.6 0 1.6-4.5 3-6 .4-.4.6-.5 1.5-.5s1.1.1 1.5.5c1.4 1.5 1.4 6 3 6 1.8 0 2.2-4.7 2.7-7 .6-2.5 1.8-4 1.8-6.5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>',
    'y-te': '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    loa: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
    to: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    sua: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    chep: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    co: '<path d="M5 21V4h11l-2 4 2 4H5"/>'
  };
  function hinh(ten) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (NET[ten] || NET['xa-giao']) + '</svg>'; }
  var hopNganh = $('chon-nganh');
  Object.keys(NGANH).forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.k = k;
    var mo = NGANH[k].mo || ['', ''];
    b.innerHTML = '<span class="cd-hinh">' + hinh(k) + '</span><span><b><span class="v"></span><span class="e"></span></b><small><span class="v"></span><span class="e"></span></small></span>';
    b.querySelector('b .v').textContent = NGANH[k].vi;
    b.querySelector('b .e').textContent = NGANH[k].en || NGANH[k].vi;
    b.querySelector('small .v').textContent = mo[0];
    b.querySelector('small .e').textContent = mo[1];
    b.setAttribute('aria-pressed', String(k === trangThai.nganh));
    b.onclick = function () {
      trangThai.nganh = k; ghi('bebyo-nganh', k);
      hopNganh.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.k === k)); });
    };
    hopNganh.appendChild(b);
  });
  document.querySelectorAll('[data-che-do]').forEach(function (b) {
    b.onclick = function () {
      trangThai.cheDo = b.dataset.cheDo;
      document.querySelectorAll('[data-che-do]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    };
  });

  var NhanGiong = window.SpeechRecognition || window.webkitSpeechRecognition;
  var coDocTo = 'speechSynthesis' in window;

  // Biên bản cuộc trước được giữ lại khi tải lại trang hay lỡ tay đóng.
  var cuocTruoc = doc('bebyo-cuoc', null);
  function hienNutCu() { $('nut-bb-cu').classList.toggle('an', !(cuocTruoc && cuocTruoc.ds && cuocTruoc.ds.length)); }
  hienNutCu();
  $('nut-bb-cu').onclick = function () {
    bienBan = cuocTruoc.ds.map(function (m) { m.gio = new Date(m.gio); return m; });
    trangThai.nganh = NGANH[cuocTruoc.nganh] ? cuocTruoc.nganh : trangThai.nganh;
    moBienBan();
  };
  function luuCuoc() { ghi('bebyo-cuoc', { nganh: trangThai.nganh, ds: bienBan }); cuocTruoc = { nganh: trangThai.nganh, ds: bienBan }; }

  $('nut-bat-dau').onclick = function () { batDauVoi(cheDoNghe === 'bam' ? 'hai-ben' : cheDoNghe); };
  $('nut-bat-dau-bam').onclick = function () { batDauVoi('bam'); };
  function batDauVoi(cach) {
    doiCachNghe(cach);
    var cb = $('khong-ho-tro');
    if (trangThai.cheDo === 'rieng') {
      cb.innerHTML = '<span class="v">Chế độ "Mỗi người một điện thoại" đang được làm. Bản thử này dùng chế độ chung một điện thoại.</span><span class="e">"One phone each" is still being built. This trial uses one shared phone.</span>';
      cb.classList.remove('an'); return;
    }
    cb.classList.add('an');
    // iPhone chỉ cho đọc to sau khi người dùng bấm: mở khóa ngay tại đây.
    if (coDocTo) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
    batDau();
  }

  function batDau() {
    bienBan = [];
    var gv = !!(NhanGiong && cheDoNghe === 'tu-dong' && trangThai.giuViet);
    $('dong-vi').innerHTML = '<p class="trong">' + (NhanGiong ? (cheDoNghe === 'tu-dong' ? (gv ? 'Máy luôn nghe tiếng Việt. Bạn cứ nói, ngừng khoảng 1 giây là máy dịch' : 'Đặt điện thoại giữa hai người và cứ nói tự nhiên. Ngừng khoảng 1 giây là máy tự dịch') + ' cho khách' + (trangThai.tuDoc ? ' và đọc to.' : ' (hiện chữ, không đọc to).') + (gv ? ' Nghỉ rồi nói tiếp vẫn được.' : '') : 'Bấm nút rồi nói tiếng Việt, bấm lần nữa để dịch.') : 'Máy này chưa nghe được giọng nói. Hãy gõ câu tiếng Việt vào ô bên dưới.') + '<br>' + (gv ? 'Khách muốn nói thì bấm nút English phía khách.' : 'Khách sẽ nghe bằng tiếng Anh.') + '</p>';
    if (cheDoNghe === 'hai-ben' && NhanGiong) {
      $('dong-vi').innerHTML = '<p class="trong"><b>Ai nói thì bấm nút bên mình.</b><br>Bạn bấm nút tiếng Việt rồi nói. Ngừng khoảng 3 giây là máy dịch' + (trangThai.tuDoc ? ' và đọc cho khách' : ' cho khách') + '. Máy vẫn nghe trong lúc dịch, cứ nói tiếp. Bấm lại nút để dừng.</p>';
      $('dong-en').innerHTML = '<p class="trong"><b>Tap your own button to speak.</b><br>Tap English, then speak. Pause for about 3 seconds and it is translated' + (trangThai.tuDoc ? ' and read out' : '') + '. It keeps listening, so just carry on. Tap again to stop.</p>';
    } else
    $('dong-en').innerHTML = '<p class="trong">' + (NhanGiong ? (cheDoNghe === 'tu-dong' ? (gv ? 'To speak, tap the English button below first. Pause for about a second and it will be translated' : 'Just speak English naturally. Pause for about a second and it will be translated') + (trangThai.tuDoc ? ' and read out.' : '.') : 'Tap the button and speak English, tap again to translate.') : 'Please type in English below.') + '<br>Your words will be translated into Vietnamese.</p>';
    $('ten-nganh').textContent = NGANH[trangThai.nganh].vi;
    var luuY = NGANH[trangThai.nganh].luuY;
    if (luuY) ['vi', 'en'].forEach(function (b, i) {
      var p = document.createElement('p'); p.className = 'luu-y'; p.textContent = luuY[i];
      $('dong-' + b).querySelector('.trong').appendChild(p);
    });
    veMoLoi();
    $('trang-chu').classList.add('an');
    $('noi-chuyen').classList.remove('an');
    ['vi', 'en'].forEach(function (b) { moGo(b, !NhanGiong); });
    datNutDoc();
    tuDong = { bat: false, ben: 'vi' };
    hb.ben = null; hb.cho = ''; hb.kq = null; hb.daGui = ''; hb.tt = null; hb.chuoiDoc = Promise.resolve(); hb.chuoiGhi = Promise.resolve(); hb.dangDich = 0; hb.ban = 0; hb.daDoc = [];
    moiCuoc();
    if (G) G.batDauCuoc();
    datNutMic();
    giuManHinh(true);
    // Chế độ tự động: bắt đầu nghe tiếng Việt ngay.
    // Máy tính đã lưu dấu giọng: mở thêm micro song song để ghi tên người nói (điện thoại thì không, để không giành micro).
    if (NhanGiong && cheDoNghe === 'tu-dong') { batTuDong('vi'); if (AI.bat) { aiTaiBoNao(); aiMoMicro(); } else if (G && G.coDau() && !LA_DT) aiMoMicro(); }
    aiBaoTrangThai();
  }

  $('nut-ket-thuc').onclick = function () {
    hbDung(true);
    tuDong.bat = false; tuDong.anTam = false; bam.dung = true; dungNghe(true); dangNghe = null;
    if (G) G.ketThucCuoc();
    moiCuoc();
    aiDongMicro();
    if (coDocTo) speechSynthesis.cancel();
    giuManHinh(false);
    $('noi-chuyen').classList.add('an');
    $('trang-chu').classList.remove('an');
    hienNutCu();
    if (bienBan.length) moBienBan();
  };
  $('nut-xoay').onclick = function () { var khong = $('noi-chuyen').classList.toggle('khong-xoay'); this.setAttribute('aria-pressed', String(!khong)); };
  function datNutDoc() { $('nut-doc').setAttribute('aria-pressed', String(trangThai.tuDoc)); }
  $('nut-doc').onclick = function () {
    trangThai.tuDoc = !trangThai.tuDoc; ghi('bebyo-doc-to', trangThai.tuDoc); datNutDoc();
    if (!trangThai.tuDoc && coDocTo) speechSynthesis.cancel();
    thongBao(trangThai.tuDoc ? 'Đã bật tự đọc bản dịch' : 'Đã tắt tự đọc: máy chỉ hiện chữ, bấm "Nghe lại" ở từng câu nếu cần');
  };

  /* Đọc chậm: cho khách nghe rõ hơn (giống nút đọc chậm của các ứng dụng dịch lớn). */
  function datNutCham() { $('nut-cham').setAttribute('aria-pressed', String(!!trangThai.cham)); }
  datNutCham();
  $('nut-cham').onclick = function () {
    trangThai.cham = !trangThai.cham; ghi('bebyo-cham', trangThai.cham); datNutCham();
    thongBao(trangThai.cham ? 'Đã bật đọc chậm' : 'Đã tắt đọc chậm');
  };

  /* Luôn nghe tiếng Việt, khách bấm để nói (mặc định, 04/12/2026). Chủ dự án: nói xong nghỉ rồi nói tiếp thì máy vẫn phải nghe
     mình, không được tưởng đến lượt khách rồi ghi câu tiếng Việt thành tiếng Anh; khó quá thì chia phần. Nên: máy luôn nghe
     tiếng Việt, không bao giờ tự sang tiếng Anh; khách bấm nút English rồi mới nói; khách nói xong máy đọc cho người Việt rồi
     quay về nghe tiếng Việt. Tắt thì máy tự đoán ai nói như trước (thử nghiệm). */
  function giuViet() { return !!trangThai.giuViet && cheDoNghe === 'tu-dong'; }
  function datNutGiuViet() { $('nut-giu-viet').setAttribute('aria-pressed', String(!!trangThai.giuViet)); }
  datNutGiuViet();
  $('nut-giu-viet').onclick = function () {
    trangThai.giuViet = !trangThai.giuViet; ghi('bebyo-giu-viet', trangThai.giuViet); datNutGiuViet();
    if (giuViet() && tuDong.bat && tuDong.ben === 'en' && !dangDoc) batTuDong('vi'); else datNutMic();
    thongBao(trangThai.giuViet ? 'Luôn nghe tiếng Việt: khách bấm nút English rồi mới nói' : 'Máy tự đoán ai đang nói (thử nghiệm)');
  };

  /* Bảng cài đặt: tự đọc, đọc chậm, cách nghe, AI, xoay màn hình, cách xưng hô (04/12/2026). */
  $('nut-cai-dat').onclick = function () { $('cai-dat').classList.remove('an'); };
  $('dong-cd').onclick = function () { $('cai-dat').classList.add('an'); };
  $('cai-dat').onclick = function (e) { if (e.target === this) this.classList.add('an'); };
  function datXungHo() { document.querySelectorAll('#chon-xung-ho [data-xh]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.xh === trangThai.xungHo)); }); }
  document.querySelectorAll('#chon-xung-ho [data-xh]').forEach(function (x) {
    x.onclick = function () { trangThai.xungHo = x.dataset.xh; ghi('bebyo-xung-ho', trangThai.xungHo); datXungHo(); };
  });
  datXungHo();

  /* Câu nói nhanh theo ngành: đã dịch sẵn, bấm là hiện và đọc, không cần mạng. */
  function noiSan(tu, goc, dich) {
    if (dangDich) return Promise.resolve();
    var den = KHAC[tu];
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: dich, loi: [], gap: [], nganh: trangThai.nganh, san: true };
    var o = veTin(muc);
    bienBan.push(muc); luuCuoc();
    capNhatTin(o, muc);
    if (cheDoNghe === 'tu-dong' && tuDong.bat) hocLuot(tu, goc);
    if (!trangThai.tuDoc) {
      // Tắt tự đọc: bấm câu sẵn xong thì nghe luôn người được đoán sẽ đáp (câu hỏi khách thì nghe khách ngay).
      if (cheDoNghe === 'tu-dong' && tuDong.bat) { var sau = giuViet() ? 'vi' : benDoan(tu); if (sau !== tuDong.ben) { DOAN.tBanGiao = performance.now(); batTuDong(sau); } }
      return Promise.resolve();
    }
    // Câu bấm sẵn: đọc ngay, đọc xong thì nghe người được đoán sẽ đáp.
    if (cheDoNghe === 'tu-dong' && tuDong.bat) { hangDoc = [{ text: dich, den: den, muc: null }]; docHang(); return Promise.resolve(); }
    return docTo(dich, den);
  }
  /* Tự nhận chủ đề (04/12/2026): chưa chọn chủ đề (để "Xã giao") mà hai bên nói chuyện nhà đất, nha khoa, y tế, du lịch
     thì Bebyo nhận ra qua thuật ngữ đã nói (12 câu gần nhất, chủ đề gặp nhiều thuật ngữ nhất), rồi dùng đúng câu gợi ý,
     câu nói nhanh và thuật ngữ của chủ đề đó. Chủ đề đã chọn thì giữ nguyên. */
  var reChuDe = null, nhoChuDe = { ds: null, n: -1, kq: '' };
  function chuDeCuoc() {
    if (trangThai.nganh !== 'xa-giao') return trangThai.nganh;
    if (nhoChuDe.ds === bienBan && nhoChuDe.n === bienBan.length) return nhoChuDe.kq;
    if (!reChuDe) {
      reChuDe = [];
      Object.keys(NGANH).forEach(function (n) {
        if (n === 'xa-giao') return;
        (NGANH[n].terms || []).forEach(function (t) {
          (t[0] + '|' + t[1]).split('|').forEach(function (k) {
            if (!CHI_TRONG_NGANH[chuThuong(k)]) reChuDe.push([n, new RegExp('(^|[^\\p{L}])' + thoat(chuThuong(k)) + '(?=$|[^\\p{L}])', 'u')]);
          });
        });
      });
    }
    var diem = {}, kq = '', max = 0;
    bienBan.slice(-12).forEach(function (m) {
      var s = chuThuong(m.goc || '');
      reChuDe.forEach(function (x) { if (x[1].test(s)) diem[x[0]] = (diem[x[0]] || 0) + 1; });
    });
    Object.keys(diem).forEach(function (n) { if (diem[n] > max) { max = diem[n]; kq = n; } });
    nhoChuDe = { ds: bienBan, n: bienBan.length, kq: kq };
    return kq;
  }
  // Hiện chủ đề tự nhận trên đầu nửa màn hình người Việt ("Tự nhận: Bất động sản").
  function hienChuDe() {
    if (trangThai.nganh !== 'xa-giao') return;
    var n = chuDeCuoc();
    $('ten-nganh').textContent = n ? 'Tự nhận: ' + NGANH[n].vi : NGANH['xa-giao'].vi;
  }

  /* Gợi ý trả lời (04/12/2026): khách vừa nói gì, bên người Việt hiện 2 đến 3 câu trả lời mềm mại đã dịch sẵn (goi-y.js).
     Bấm là khách thấy bản tiếng Anh ngay, không cần mạng, không sợ dịch sai: câu chuyện trôi, không bị khựng, không bí lời xã giao. */
  var GOI_Y = window.BEBYO_GOI_Y || null;
  function dsGoiY(y) { var n = chuDeCuoc(); return GOI_Y ? ((n && GOI_Y[n]) || {})[y] || [] : []; }
  function cacGoiY(cau) {
    if (!GOI_Y) return [];
    var nhom = [];
    GOI_Y.y.forEach(function (y) { if (y[1].test(cau)) { var d = dsGoiY(y[0]).concat((GOI_Y.chung || {})[y[0]] || []); if (d.length) nhom.push(d); } });
    // Không rõ chuyện gì: khách hỏi thì câu nối ("câu hỏi rất hay..."), khách kể chuyện (từ 4 chữ) thì câu đáp lại.
    if (!nhom.length) {
      if (tinHieuLuot(cau, 'en') === 'trao') nhom.push(GOI_Y.hoi || []);
      else if (String(cau).trim().split(/\s+/).length >= 4) nhom.push(GOI_Y.nghe || []);
    }
    // Khách nói nhiều chuyện một lúc ("Hi, how much is it?"): lấy xen kẽ mỗi chuyện một câu.
    var ra = [], da = {};
    for (var i = 0; i < 4 && ra.length < 3; i++) nhom.forEach(function (d) { var p = d[i]; if (p && ra.length < 3 && !da[p[0]]) { da[p[0]] = 1; ra.push(p); } });
    return ra;
  }
  // Câu gợi ý viết theo cách xưng "em, anh chị"; chọn xưng "tôi, bạn" thì đổi khi hiện. Chọn "anh, chị – em" cũng đổi sang
  // "tôi, bạn" vì không biết người dùng là anh hay chị.
  function theoXungHo(s) {
    if (trangThai.xungHo !== 'toi' && trangThai.xungHo !== 'anh-chi') return s;
    s = s.replace(/^Dạ\s+/, '').replace(/\s+ạ(?=[.?!,]|$)/g, '')
      .replace(/(^|[^\p{L}])anh chị(?=$|[^\p{L}])/gu, '$1bạn').replace(/(^|[^\p{L}])Anh chị(?=$|[^\p{L}])/gu, '$1Bạn')
      .replace(/(^|[^\p{L}])em(?=$|[^\p{L}])/gu, '$1tôi').replace(/(^|[^\p{L}])Em(?=$|[^\p{L}])/gu, '$1Tôi');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function nutGoiY(p) {
    var b = document.createElement('button'), vi = theoXungHo(p[0]);
    b.type = 'button'; b.textContent = vi; b.title = p[1];
    b.onclick = function () { if (dangDich) return; document.querySelectorAll('.goi-y').forEach(function (x) { x.remove(); }); noiSan('vi', vi, p[1]); };
    return b;
  }
  function khoiGoiY(nhan, ds, lop) {
    var k = document.createElement('div'); k.className = 'goi-y' + (lop ? ' ' + lop : '');
    var n = document.createElement('span'); n.className = 'goi-y-nhan'; n.textContent = nhan; k.appendChild(n);
    var h = document.createElement('div'); h.className = 'goi-y-ds'; k.appendChild(h);
    ds.forEach(function (p) { h.appendChild(nutGoiY(p)); });
    return k;
  }
  function veGoiY(o, cau) {
    var ds = cacGoiY(cau);
    if (!ds.length) return;
    o.appendChild(khoiGoiY('Gợi ý trả lời, bấm là khách thấy ngay:', ds));
    // Gợi ý gắn vào sau khi câu đã hiện: cuộn cho thấy hàng gợi ý, nhưng không đẩy đầu câu dịch ra khỏi khung.
    var d = o.parentNode; if (!d) return;
    var dau = d.scrollTop + o.getBoundingClientRect().top - d.getBoundingClientRect().top - 6;
    d.scrollTop = Math.max(0, Math.min(d.scrollHeight - d.clientHeight, dau));
  }
  // Câu mở lời khi vừa bắt đầu: chào, mời khách cứ nói tự nhiên, câu hỏi mở chuyện theo chủ đề.
  function veMoLoi() {
    var trong = $('dong-vi').querySelector('.trong'), c = (GOI_Y && GOI_Y.chung && GOI_Y.chung.mo) || [];
    if (!trong || !c.length) return;
    var ds = c.slice(0, 2).concat(dsGoiY('mo'), c.slice(2)).slice(0, 3);
    trong.appendChild(khoiGoiY('Mở lời nhanh, bấm là khách thấy ngay:', ds, 'goi-y-mo'));
  }
  function moCauNhanh() {
    var ds = $('cn-ds'); ds.innerHTML = '';
    // Câu nói nhanh theo chủ đề đã chọn, chưa chọn thì theo chủ đề Bebyo tự nhận ra.
    var ng = chuDeCuoc() || 'xa-giao';
    var cau = (NGANH[ng].cau || []).concat(ng === 'xa-giao' ? [] : (NGANH['xa-giao'].cau || []));
    cau.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button';
      var v = document.createElement('b'); v.textContent = p[0];
      var e = document.createElement('span'); e.textContent = p[1]; e.lang = 'en';
      b.appendChild(v); b.appendChild(e);
      b.onclick = function () { $('cau-nhanh').classList.add('an'); noiSan('vi', p[0], p[1]); };
      ds.appendChild(b);
    });
    $('cau-nhanh').classList.remove('an');
  }
  $('nut-cau-nhanh').onclick = moCauNhanh;
  $('dong-cn').onclick = function () { $('cau-nhanh').classList.add('an'); };
  $('cau-nhanh').onclick = function (e) { if (e.target === this) this.classList.add('an'); };

  /* Phóng to bản dịch cho người nghe xem, quay đúng về phía người đó. */
  function phongTo(chu, ngonNgu) {
    $('pt-chu').textContent = chu; $('pt-chu').lang = ngonNgu;
    $('pt-ghi').textContent = CHU(ngonNgu, 'Chạm vào màn hình để đóng', 'Tap anywhere to close');
    var nguoiNgheOTren = ngonNgu === 'en' && !$('noi-chuyen').classList.contains('khong-xoay');
    $('phong-to').classList.toggle('xoay', nguoiNgheOTren);
    $('phong-to').classList.remove('an');
  }
  $('phong-to').onclick = function () { this.classList.add('an'); };

  /* Giữ màn hình sáng trong lúc nói chuyện. */
  var khoaManHinh = null;
  function giuManHinh(bat) {
    if (!('wakeLock' in navigator)) return;
    if (bat) { navigator.wakeLock.request('screen').then(function (k) { khoaManHinh = k; }).catch(function () {}); }
    else if (khoaManHinh) { khoaManHinh.release().catch(function () {}); khoaManHinh = null; }
  }
  // Tắt màn hình hay chuyển sang ứng dụng khác: tạm ngừng nghe. Quay lại thì tự nghe tiếp, không phải bấm (04/12/2026).
  document.addEventListener('visibilitychange', function () {
    var dangNoi = !$('noi-chuyen').classList.contains('an');
    if (document.visibilityState === 'hidden') {
      if (tuDong.bat || dangNghe) { tuDong.anTam = tuDong.bat; tuDong.bat = false; bam.dung = true; dungNghe(true); datNutMic(); }
      return;
    }
    if (!dangNoi) return;
    giuManHinh(true);
    if (tuDong.anTam && cheDoNghe === 'tu-dong') { tuDong.anTam = false; batTuDong(tuDong.ben); }
  });

  /* ===== Gõ chữ thủ công ===== */
  function moGo(ben, mo) {
    $('form-' + ben).classList.toggle('an', !mo);
    $('go-' + ben).setAttribute('aria-pressed', String(mo));
    if (!NhanGiong) { $('mic-' + ben).classList.add('an'); $('go-' + ben).classList.add('an'); }
  }
  ['vi', 'en'].forEach(function (ben) {
    $('go-' + ben).onclick = function () {
      var mo = $('form-' + ben).classList.contains('an');
      moGo(ben, mo);
      if (mo) $('nhap-' + ben).focus();
    };
    $('form-' + ben).onsubmit = function (e) {
      e.preventDefault();
      var o = $('nhap-' + ben), cau = o.value.trim();
      if (!cau || dangDich) return;
      o.value = '';
      // Sửa câu máy nghe sai: Bebyo học cách người này phát âm (chỉ khi sửa vài chữ, không phải gõ câu khác).
      if (G && choSua && choSua.tu === ben && G.hocSua(ben, choSua.goc, cau)) thongBao(ben === 'vi' ? 'Bebyo đã nhớ cách bạn phát âm chữ này, lần sau tự sửa' : 'Bebyo learned this word, it will fix it next time');
      choSua = null;
      xuLy(ben, cau, false, { go: true });
    };
  });

  /* ===== Nghe giọng ===== */
  /* Hai cách nghe:
     - 'tu-dong': điện thoại đặt giữa, nghe liên tục, mỗi câu nói xong là tự dịch và đọc, rồi chờ người kia đáp.
     - 'bam': bấm để nói, nói bao lâu cũng được, bấm dừng thì dịch trọn đoạn vừa nói. */
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>';
  // Từ 08/12/2026 chỉ còn cách 'hai-ben' (xem hbBam). Hai cách cũ giữ lại cho bài thử (đặt 'bebyo-cach-nghe-2'), người dùng không thấy.
  var cheDoNghe = doc('bebyo-cach-nghe-2', 'hai-ben');
  var dangNghe = null;   // 'vi' | 'en' | null: bên đang được nghe
  var dangDich = false;
  var dangDoc = false;   // máy đang đọc to (lúc này không nghe, để máy không tự nghe giọng của mình)
  var bo = null;         // bộ nghe đang chạy
  var tuDong = { bat: false, ben: 'vi' };
  var bam = { doan: '', dung: false, batDauLuc: 0 };

  var LOI_MIC = {
    'not-allowed': ['Chưa được phép dùng micro. Hãy cho phép micro trong cài đặt trình duyệt rồi thử lại, hoặc bấm ⌨ để gõ.', 'Microphone is blocked. Allow it in the browser settings, or tap ⌨ to type.'],
    'service-not-allowed': ['Máy chưa bật nhận giọng nói. Hãy bấm ⌨ để gõ.', 'Speech recognition is off on this device. Tap ⌨ to type.'],
    'no-speech': ['Chưa nghe thấy gì, bấm nút và nói lại nhé.', 'Nothing heard, please tap and speak again.'],
    'audio-capture': ['Không tìm thấy micro.', 'No microphone found.'],
    'network': ['Mạng yếu nên chưa nghe được, thử lại hoặc bấm ⌨ để gõ.', 'Weak connection, try again or tap ⌨ to type.']
  };
  function loiNang(loi) { return loi === 'not-allowed' || loi === 'service-not-allowed' || loi === 'audio-capture'; }

  function datNutMic() {
    ['vi', 'en'].forEach(function (b) {
      var nut = $('mic-' + b), chu, nghe = false, khoa = false;
      if (cheDoNghe === 'hai-ben') {
        nghe = hb.ben === b;
        chu = nghe ? CHU(b, 'Đang nghe tiếng Việt<small>Ngừng 3 giây là dịch · bấm để dừng</small>', 'Listening<small>Pause 3 s to translate · tap to stop</small>')
          : CHU(b, 'Bấm rồi nói tiếng Việt', 'Tap, then speak English');
        var nuaHB = nut.closest('.nua');
        if (nuaHB) { nuaHB.classList.toggle('luot', nghe); nuaHB.classList.toggle('dang-doc', dangDoc && hb.docBen === b); }
        nut.innerHTML = (nghe ? '<i class="song" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : MIC_SVG) + '<span>' + chu + '</span>';
        nut.classList.toggle('nghe', nghe); nut.classList.remove('dich', 'doc', 'moi');
        nut.setAttribute('aria-pressed', String(nghe));
        nut.disabled = false;
        return;
      }
      if (cheDoNghe === 'tu-dong') {
        var laBen = tuDong.bat && tuDong.ben === b;
        // Sóng xanh chỉ hiện khi máy nghe đã thật sự nghe (Android mở lại mất khoảng nửa giây sau mỗi câu, có tiếng bíp).
        nghe = laBen && dangNghe === b && !!(bo && bo.daNghe);
        if (!tuDong.bat) chu = CHU(b, 'Đã tạm dừng · chạm để nghe tiếp', 'Paused · tap to resume');
        else if (dangDich || tuDong.docNgay) chu = CHU(b, 'Đang dịch…', 'Translating…');
        else if (dangDoc) chu = CHU(b, 'Đang đọc cho người kia…', 'Reading it out…');
        else if (!laBen) chu = giuViet() ? CHU(b, 'Chạm để nói tiếng Việt', 'Tap to speak English') : CHU(b, 'Cứ nói tiếng Việt, máy tự nghe', 'Just speak English');
        else chu = giuViet() && b === 'en' ? 'Listening… speak now' : CHU(b, 'Đang nghe tiếng Việt…', 'Listening for English…');
      } else {
        nghe = dangNghe === b;
        chu = nghe ? CHU(b, 'Đang nghe… bấm để dừng và dịch', 'Listening… tap to stop and translate') : CHU(b, 'Bấm để nói tiếng Việt', 'Tap to speak English');
        khoa = !nghe && (!!dangNghe || dangDich);
      }
      var trangThaiNut = nghe ? 'nghe' : (cheDoNghe === 'tu-dong' && tuDong.bat && tuDong.ben === b && (dangDich || tuDong.docNgay)) ? 'dich' : (cheDoNghe === 'tu-dong' && tuDong.bat && tuDong.ben === b && dangDoc) ? 'doc' : '';
      var hinh = trangThaiNut === 'nghe' ? '<i class="song" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : MIC_SVG;
      nut.innerHTML = hinh + '<span>' + chu + '</span>';
      nut.classList.toggle('nghe', nghe);
      nut.classList.toggle('dich', trangThaiNut === 'dich');
      nut.classList.toggle('doc', trangThaiNut === 'doc');
      // Người Việt vừa hỏi khách, hay máy nghe ra chữ vô nghĩa: nút English phía khách nhấp nháy mời khách bấm.
      nut.classList.toggle('moi', b === 'en' && giuViet() && !!tuDong.moiKhach && !(tuDong.bat && tuDong.ben === 'en'));
      var nua = nut.closest('.nua');
      if (nua) nua.classList.toggle('luot', cheDoNghe === 'tu-dong' ? (tuDong.bat && tuDong.ben === b) : nghe);
      nut.disabled = khoa;
    });
    $('noi-chuyen').classList.toggle('tu-dong', cheDoNghe === 'tu-dong');
    $('noi-chuyen').classList.toggle('hai-ben', cheDoNghe === 'hai-ben');
    $('noi-chuyen').classList.toggle('giu-viet', giuViet());
    datThanhNghe();
    var c = $('nut-cach-nghe');
    if (c) c.querySelector('.gt').textContent = cheDoNghe === 'tu-dong' ? 'Tự động' : 'Bấm để nói';
  }

  /* Thanh nghe chung: một thanh cho cả cuộc nói chuyện, cho biết máy đang nghe tiếng nào, đang dịch hay đang đọc. */
  function datThanhNghe() {
    var tn = $('thanh-nghe'); if (!tn) return;
    var b = tuDong.ben, nghe = cheDoNghe === 'tu-dong' && tuDong.bat && dangNghe === b && !!(bo && bo.daNghe);
    var tt = !tuDong.bat ? 'dung' : (dangDich || tuDong.docNgay) ? 'dich' : dangDoc ? 'doc' : nghe ? 'nghe' : 'cho';
    var chu, phu;
    if (tt === 'dung') { chu = 'Đã tạm dừng · Paused'; phu = 'Chạm để nghe tiếp · Tap to resume'; }
    else if (tt === 'dich') { chu = 'Đang dịch… · Translating…'; phu = ''; }
    else if (tt === 'doc') { chu = b === 'vi' ? 'Đang đọc cho khách…' : 'Đang đọc tiếng Việt…'; phu = 'Reading it out'; }
    else if (b === 'vi') { chu = 'Đang nghe tiếng Việt…'; phu = giuViet() ? 'Khách bấm nút English để nói' : AI.bat && AI.trangThai === 'san' ? 'AI tự nhận khi khách nói tiếng Anh · Just speak English' : 'Khách nói: chạm EN hoặc phía khách · Guest: tap EN'; }
    else { chu = 'Listening for English…'; phu = giuViet() ? 'Khách nói xong là về tiếng Việt' : AI.bat && AI.trangThai === 'san' ? 'AI tự nhận khi bạn nói tiếng Việt' : 'Bạn nói tiếng Việt: chạm VI hoặc phía mình'; }
    tn.className = 'thanh-nghe ' + tt + ' ben-' + b;
    $('tn-hinh').innerHTML = tt === 'nghe' ? '<i class="song" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : MIC_SVG;
    $('tn-chu').textContent = chu;
    $('tn-phu').textContent = phu;
    tn.querySelectorAll('[data-nghe]').forEach(function (x) { x.setAttribute('aria-pressed', String(tuDong.bat && x.dataset.nghe === b)); });
  }

  /* Ghép kết quả: trên Android, chế độ nghe dài hay trả về câu sau đã chứa câu trước, nên chỉ giữ câu dài hơn. */
  function ghepKetQua(e, ben) {
    var cuoi = [], tam = '', tinCay = 1;
    for (var i = 0; i < e.results.length; i++) {
      var t = e.results[i][0].transcript.trim();
      if (!t) continue;
      if (e.results[i].isFinal) {
        var c = e.results[i][0].confidence;
        if (c > 0 && c < tinCay) tinCay = c;
        // Giọng đã lưu: sửa chữ theo cách người này phát âm, chọn trong các cách máy nghe cách hợp với từ người đó hay dùng.
        if (G && ben) { var cach = []; for (var k = 0; k < e.results[i].length; k++) cach.push({ t: String(e.results[i][k].transcript || '').trim(), c: e.results[i][k].confidence }); t = G.chon(cach, ben) || t; }
        var truoc = cuoi[cuoi.length - 1];
        if (truoc && t.toLowerCase().indexOf(truoc.toLowerCase()) === 0) cuoi[cuoi.length - 1] = t;
        else if (!truoc || truoc.toLowerCase().indexOf(t.toLowerCase()) !== 0) cuoi.push(t);
      } else tam += (tam ? ' ' : '') + (G && ben ? G.sua(t, ben) : t);
    }
    return { cuoi: cuoi.join(' '), ds: cuoi, tam: tam, tinCay: tinCay };
  }

  /* Mở một lần nghe. xong(cauNgheDuoc, loi) được gọi đúng một lần. */
  function moBo(ben, lienTuc, hienTam, xong, choChot, khiNgung) {
    var r;
    try { r = new NhanGiong(); } catch (e) { setTimeout(function () { xong('', 'service-not-allowed'); }, 0); return null; }
    r.lang = LANG[ben];
    r.interimResults = true;
    r.continuous = lienTuc;
    // Người đã lưu giọng (đủ từ hay dùng): xin máy nghe 3 cách nghe để chọn cách hợp với người đó.
    r.maxAlternatives = G && G.nhieuCachNghe(ben) ? 3 : 1;
    var kq = { cuoi: '', ds: [], tam: '', tinCay: 1 }, loi = '', daXong = false, cho = null;
    function ket() {
      if (daXong) return; daXong = true;
      clearTimeout(cho); clearTimeout(chot); clearTimeout(ngung);
      if (bo === r) bo = null;
      xong(r.boQua ? '' : (kq.cuoi + ' ' + kq.tam).trim(), r.boQua ? 'aborted' : loi, kq.tinCay, kq, r.tCuoi || performance.now());
    }
    var chot = null, ngung = null;
    // Máy nghe thật sự bắt đầu nghe (Android mở lại mất khoảng nửa giây, có tiếng bíp).
    r.onstart = function () { r.tMo = performance.now(); r.daNghe = true; if (bo === r) datNutMic(); if (bo === r && tuDong.choMo) { tuDong.choMo = false; henDocTo(); } };
    // Có tiếng người mà chưa ra chữ: lùi giờ đọc bản dịch đang chờ, chờ xem có phải người vừa nói đang nói tiếp.
    r.onspeechstart = function () { r.coTieng = true; if (bo === r && henDoc) { clearTimeout(henDoc); henDoc = setTimeout(docSauNhip, 1500); } };
    r.onresult = function (e) {
      r.coTieng = true;
      r.tCuoi = performance.now();
      kq = ghepKetQua(e, ben); hienTam((kq.cuoi + ' ' + kq.tam).trim(), kq);
      // Ngừng nói: câu đã chốt thì gửi sau 0,8 giây, câu còn đang nghe dở thì sau 1,2 giây (chủ dự án muốn có tiếng đọc trong khoảng 3 giây, 03/12/2026).
      // Gửi ngay bằng chữ đang có, tắt máy nghe luôn, không chờ trình duyệt báo xong (có máy chờ thêm cả giây).
      if (choChot) {
        clearTimeout(chot); clearTimeout(ngung);
        chot = setTimeout(function () { if (bo === r && (kq.cuoi || kq.tam)) { try { r.abort(); } catch (e) {} loi = ''; ket(); } }, kq.tam ? choChot : Math.min(choChot, 800));
        // Ngừng ngắn 0,5 giây: dịch trước và cho AI nghe trước, để lúc gửi là có ngay.
        if (khiNgung) ngung = setTimeout(function () { if (bo === r && !daXong) khiNgung((kq.cuoi + ' ' + kq.tam).trim(), kq); }, 500);
      }
    };
    r.onerror = function (e) { loi = e.error; };
    r.onend = ket;
    r.dung = function (boQua) {
      if (boQua) r.boQua = true;
      try { boQua ? r.abort() : r.stop(); } catch (e) {}
      // Phòng khi trình duyệt không báo kết thúc: sau 3 giây tự kết thúc.
      clearTimeout(cho); cho = setTimeout(ket, 3000);
    };
    // Một lần nghe không kéo quá 60 giây.
    cho = setTimeout(function () { r.dung(false); }, 60000);
    bo = r;
    try { r.start(); } catch (e) { ket(); return null; }
    // Trình duyệt không báo "đã bắt đầu nghe": 1 giây sau vẫn hiện sóng.
    setTimeout(function () { if (!r.daNghe) { r.daNghe = true; if (bo === r) datNutMic(); } }, 1000);
    return r;
  }
  function dungNghe(boQua) { if (bo) bo.dung(boQua); }

  /* Đoán lại ngôn ngữ theo từng chữ (04/12/2026).
     Người Việt hay chen chữ tiếng Anh ("Hello anh, em chào anh", "ok được rồi"): câu đó vẫn là tiếng Việt.
     Máy nghe tiếng Việt gặp khách nói tiếng Anh thì thường ra chữ tiếng Anh không dấu: chấm điểm từng chữ,
     chữ có dấu là tiếng Việt, chữ có đuôi tiếng Anh (-s, -d, -ing, có f, j, w, z...) là tiếng Anh, chữ mượn quen thuộc (ok, Zalo, view) không tính. */
  var CO_DAU = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;
  function boTu(s) { var o = {}; s.split(' ').forEach(function (w) { o[w] = 1; }); return o; }
  var VI_TU = boTu('anh em cho xem con ba hai ai sao mua nha khi hay mai xe cao xa sang trong chi tranh nam tam sau bay');
  var EN_TU = boTu("the a an is are am was were be been i i'm im you your you're he she it it's we they my me our us this that these those what which who how when where why can could would should will do does did don't dont have has had not no yes and or but if so of in on at for with from by about to up out there here please thank thanks good great nice meet looking want need like buy much many long price see unit tomorrow morning included include fee schedule payment foreigners apartment bedroom bathroom two three one four five six seven eight nine ten how's that's let's get go going make take know think just very really also any some more most time year years month day week help sure fine sorry excuse");
  var TRUNG_TINH = boTu('ok okay hello hi bye zalo wifi facebook email sale view booking check deal cafe show app link online video file team vip villa studio penthouse condotel shophouse resort spa gym vat usd grab taxi menu');
  function laChuAnh(w) {
    if (TRUNG_TINH[w]) return 0;
    if (EN_TU[w]) return 1;
    if (/[fjwz]/.test(w) || /ing$/.test(w)) return 1;
    if (/(?:[bdgklqrsvx]|th|sh|ck)$/.test(w) && !/ng$/.test(w)) return 1;
    if (/ee|oo|ea|ou|ie/.test(w)) return 0.5;
    return 0;
  }
  function doanNgonNgu(cau, ben) {
    var ds = cau.toLocaleLowerCase('vi').match(/[\p{L}']+/gu) || [];
    if (!ds.length) return ben;
    var vi = 0, en = 0;
    ds.forEach(function (w) { if (CO_DAU.test(w)) vi += 2; else if (VI_TU[w]) vi += 1; else en += laChuAnh(w); });
    if (ben === 'vi') return ds.length >= 2 && en >= 2 && en > vi * 2 && en >= ds.length * 0.4 ? 'en' : 'vi';
    return vi >= 4 && vi > en ? 'vi' : 'en';
  }

  /* Chữ tiếng Anh bị máy nghe tiếng Việt ghi theo cách đọc ("ô kê", "hê lô"): đổi về chữ gốc trước khi dịch. */
  function reTu(nguon) { return new RegExp('(^|[^\\p{L}])(' + nguon + ')(?=$|[^\\p{L}])', 'giu'); }
  var PHAT_AM = [
    [reTu('ô kê|ô kế|ô kề|ô kệ|ôkê|oke|okê|okela|oke la|okie'), 'OK'],
    [reTu('hê lô|hế lô|hé lô|he lô|hê lồ'), 'hello'],
    [reTu('thanh kiu|thank kiu|thăng kiu|thẳng kiu|sanh kiu|thanks kiu'), 'thank you'],
    [reTu('bai bai|bái bai'), 'bye bye'],
    [reTu('sô ri|xô ri'), 'sorry'],
    // Chữ mượn hay gặp khi tư vấn (04/12/2026): "căn này viu biển" thành "căn này view biển", "gửi qua da lô" thành "gửi qua Zalo".
    [reTu('viu'), 'view'],
    [reTu('sốp hao|sóp hao|sốp hau|sóp hau|shop hao|shop hau'), 'shophouse'],
    [reTu('pen hao|pen hau|pen thao|pen thau|pen hau xờ'), 'penthouse'],
    [reTu('con đô ten|con đô tel|côn đô ten'), 'condotel'],
    [reTu('im pờ lăng|im pờ lan|im pơ lăng|im pơ lan|im plan|im pờ lanh'), 'implant'],
    [reTu('vê nia|vi nia|ve nia|vê ni a'), 'veneer'],
    [reTu('bút kinh|búc kinh|búc king|bút king'), 'booking'],
    [reTu('chéc in|chéc kin|chẹc in'), 'check in'],
    [reTu('chéc ao|chéc kao|chẹc ao'), 'check out'],
    [reTu('phun nội thất|phun nột thất'), 'full nội thất'],
    [reTu('hôm stay|hôm stây|hôm xtây|hôm xtay'), 'homestay'],
    [reTu('gờ ráp|gờ rắp|gráp'), 'Grab'],
    [reTu('da lô|za lô|da lồ|gia lô'), 'Zalo'],
    [reTu('oắt sáp|oát sáp|goát sáp|quát sáp|oát xáp|oắt xáp|ốt sáp'), 'WhatsApp'],
    [reTu('phây búc|phây bút|phê búc|phây bốc'), 'Facebook'],
    [reTu('mét xen giơ|mét sen giơ|mét xen giờ'), 'Messenger'],
    [reTu('sờ pa|xờ pa|xì pa'), 'spa'],
    [reTu('ríp sọt|ri sọt|rì sọt|ri dọt'), 'resort']
  ];
  function chuanHoaNghe(cau, tu) {
    if (tu !== 'vi') return cau;
    PHAT_AM.forEach(function (p) { cau = cau.replace(p[0], '$1' + p[1]); });
    return cau;
  }

  /* Xưng hô khi dịch sang tiếng Anh (04/12/2026).
     Người bán hàng, lễ tân, nha sĩ thường xưng "em", gọi khách "anh/chị". Máy dịch hay hiểu "anh" là anh trai hay "anh ấy"
     ("Anh đặt cọc 50 triệu" thành "He deposited 50 million"). Trước khi dịch, đổi về "tôi / bạn / chúng tôi", bỏ "dạ, ạ, nhé"
     và tiếng gọi "anh ơi", để bản tiếng Anh gọn, đúng kiểu nói chuyên nghiệp. Chọn cách xưng hô trong Cài đặt. */
  var KHONG_PHAI_NGOI = '(?!\\s+(?:ấy|ta|kia|đó|nọ|trai|gái|họ|ruột|rể|dâu|cả|út|bé|chồng|vợ)(?=$|[^\\p{L}]))';
  function reNgoi(nguon) { return new RegExp('(^|[^\\p{L}])(' + nguon + ')' + KHONG_PHAI_NGOI + '(?=$|[^\\p{L}])', 'giu'); }
  var CAM_THAN = 'ok|okay|vâng|dạ vâng|được|được rồi|chưa|không|có|rồi|đúng rồi|dạ đúng|xin lỗi|cảm ơn|thank you|thanks|sorry|không có gì|không sao|tất nhiên|chắc chắn rồi|hello|hi|bye bye|bye' +
    // Từ hỏi ở cuối câu: "Anh thấy sao anh" thì chữ "anh" cuối là tiếng gọi.
    '|sao|nào|gì|đâu|nhỉ|hả|à|ư|chứ|bao nhiêu|mấy|thế nào|ra sao';
  // Chữ đứng trước "anh/chị/em" ở cuối câu mà là động từ, giới từ hay danh từ chỉ đồ của ai: "anh/chị/em" là người nhận
  // hay người sở hữu ("gửi anh nhé", "nhà anh nhé"), không phải tiếng gọi, nên giữ lại.
  var TRUOC_NGOI = 'cho|với|của|gửi|giúp|gặp|hỏi|báo|đón|đưa|gọi|mời|chờ|đợi|tặng|bán|nói|nhắn|chỉ|dẫn|chúc|hẹn|thăm|chuyển|trả|nhờ|hộ|giùm|tiễn|ơn|lỗi|vấn|trợ|hệ|thiệu|hiểu|biết|yêu|nhớ|kể|theo|cùng|về|vì|tại|như|bằng|thấy|nghe|tin|làm|nhà|vợ|chồng|con|xe|bố|mẹ|ba|má|tên|số|phòng|căn|đình|bạn|khách';
  var XH_CHUNG = [
    // Cả câu chỉ là lời dạ vâng ("Dạ", "Dạ vâng anh", "Vâng ạ"): dịch là "Vâng".
    [/^\s*(?:dạ vâng|vâng|dạ)\s*,?\s*(?:anh chị|anh|chị|em)?\s*(?:ạ)?\s*([.!?]?)\s*$/iu, 'Vâng$1'],
    [/(^|[.!?]\s*)(dạ vâng|vâng ạ|dạ(?!\s+(?:dày|con|hội|quang|yến)(?=$|[^\p{L}])))\s*,?\s*/giu, '$1'],
    // Tiếng gọi ở cuối câu trước "nhé, ạ, nha": "Gia hạn 50 năm anh nhé" thành "Gia hạn 50 năm nhé".
    [new RegExp('(^|[^\\p{L}])(?!(?:' + TRUOC_NGOI + ')\\s)(\\p{L}+)\\s+(?:anh chị|anh|chị|em)(?=\\s+(?:ạ|nhé|nha|nhá|nhen|nghen|ha)\\s*(?:[.,!?]|$))', 'giu'), '$1$2'],
    [/(^|[^\p{L}])(ạ|nhé|nha|nhá|nhen|nghen)(?=\s*(?:[.,!?]|$))/giu, '$1'],
    [/(^|[^\p{L}])(cảm ơn|thank you|thanks)\s+(?:anh chị|anh|chị|em)\s+(?:rất nhiều|nhiều lắm|nhiều)(?=$|[^\p{L}])/giu, '$1$2 rất nhiều'],
    [/(^|[^\p{L}])((?:(?:em|tôi|anh|chị)\s+)?(?:xin\s+)?chào)\s+(?:anh chị|anh|chị|em|bạn|quý khách)(?=$|[^\p{L}])/giu, '$1Xin chào'],
    // "chị Lan", "anh Tuấn": tiếng gọi đứng trước tên người thì bỏ, chỉ giữ tên.
    [/(^|[^\p{L}])(?:[aA]nh|[cC]hị|[eE]m)\s+(?=\p{Lu}\p{Ll})/gu, '$1'],
    [new RegExp('(^|[^\\p{L}])(' + CAM_THAN + ')\\s+(?:anh chị|anh|chị|em)(?=\\s*(?:[,.!?]|$))', 'giu'), '$1$2'],
    [/\s*,\s*(?:anh chị|anh|chị|em)\s*(?=[.!?]|$)/giu, ''],
    [/(^|[^\p{L}])(anh|chị|em)\s+ơi\s*,?\s*/giu, '$1'],
    [/(^|[^\p{L}])(?:hello|hi)\s*,?\s*(?=xin chào)/giu, '$1'],
    [reTu('các anh chị|các anh|các chị'), '$1các bạn']
  ];
  // Mỗi dòng: [chữ cần đổi, đổi thành, có phải đại từ (giữ nguyên nếu là tên riêng như "Lan Anh")].
  var XH = {
    em: [[reTu('bên em|phía em'), 'bên chúng tôi'], [reTu('chúng em'), 'chúng tôi'], [reTu('công ty em'), 'công ty chúng tôi'],
      [reNgoi('anh chị'), 'bạn', 1], [reNgoi('em'), 'tôi', 1], [reNgoi('anh|chị'), 'bạn', 1], [reTu('mình'), 'chúng ta']],
    'anh-chi': [[reTu('bên anh|bên chị|phía anh|phía chị'), 'bên chúng tôi'], [reNgoi('anh|chị'), 'tôi', 1], [reNgoi('em'), 'bạn', 1], [reTu('mình'), 'chúng ta']],
    toi: [[reNgoi('anh chị'), 'bạn', 1], [reNgoi('anh|chị|em'), 'bạn', 1], [reTu('mình'), 'chúng ta']]
  };
  function thayChu(cau, re, moi, laNgoi) {
    return cau.replace(re, function (m, a, b, off) {
      var truoc = cau.slice(0, off + a.length);
      if (laNgoi && /^\p{Lu}/u.test(b) && /\p{Lu}\p{Ll}*\s+$/u.test(truoc)) return m;
      return a + moi;
    });
  }
  function chuanXungHo(cau) {
    var kieu = trangThai.xungHo;
    if (!XH[kieu]) return cau;
    var cho = [];
    cau = cau.replace(/(^|[^\p{L}])(một mình|tự mình|bản thân mình)(?=$|[^\p{L}])/giu, function (m, a, b) { cho.push(b); return a + '\u0001' + (cho.length - 1) + '\u0001'; });
    XH_CHUNG.forEach(function (p) { cau = cau.replace(p[0], p[1]); });
    XH[kieu].forEach(function (p) { cau = thayChu(cau, p[0], p[1], p[2]); });
    cau = cau.replace(/\u0001(\d+)\u0001/g, function (m, i) { return cho[+i]; }).replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.]+/, '').replace(/\s{2,}/g, ' ').trim();
    return cau.charAt(0).toLocaleUpperCase('vi') + cau.slice(1);
  }
  // Sau khi dịch: bỏ tiếng gọi "brother/sister" còn sót, nếu câu gốc không nói về anh chị em ruột.
  var CO_ANH_EM = /(anh|chị|em) (trai|gái|ruột|họ|rể|dâu)|anh chị em/i;
  function suaXungHoEn(goc, x) {
    if (CO_ANH_EM.test(goc)) return x;
    return x.replace(/,?\s*\b(?:my\s+)?(?:older |elder |big |younger |little )?(?:brother|sister|bro|sis)\b(?=\s*(?:[.!?,]|$))/gi, '')
      .replace(/^(?:older |elder |big |younger |little )?(?:brother|sister)\s*,\s*/i, '').trim();
  }

  /* ===== AI trên máy: lọc âm thanh và nhận ra tiếng Việt hay tiếng Anh (03/12/2026) =====
     Micro được lọc ồn, khử tiếng vọng, tự cân âm lượng, cắt tiếng ù thấp; giữ 30 giây gần nhất ngay trên máy.
     Mỗi câu máy nghe của trình duyệt ghi được, AI (ai-nghe.js) nghe lại đoạn âm thanh đó để biết đúng là tiếng nào.
     Âm thanh không gửi đi đâu, không lưu lại sau khi tắt trang. */
  var LA_DT = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  var AI = { bat: !LA_DT && doc('bebyo-ai', false), trangThai: 'tat', phan: 0, tho: null, cho: {}, so: 0, ngu: null, mau: null, viTriGhi: 0, daBao: false };
  var MAU_GIU = 16000 * 30;
  function aiBaoTrangThai() {
    var n = $('nut-ai'), t = $('ai-trang-thai');
    var chu = AI.trangThai === 'san' ? 'Đã bật · On' : AI.trangThai === 'tai' ? 'Đang tải · Loading ' + AI.phan + '%' : AI.trangThai === 'dien-thoai' ? 'Điện thoại chỉ cho một bên nghe micro nên AI chưa dùng được trên điện thoại; hãy dùng trên máy tính · Computer only for now' : AI.trangThai === 'cham' ? 'Máy này chưa chạy AI nhanh được (cần trình duyệt có chip đồ họa hỗ trợ) · Not supported on this device' : AI.trangThai === 'loi' ? 'Chưa tải được, chạm để thử lại · Tap to retry' : 'Đang tắt · Off';
    if (t) t.textContent = chu;
    if (n) { n.querySelector('.gt-ai').textContent = AI.trangThai === 'san' ? 'Đang bật' : AI.trangThai === 'tai' ? 'Đang tải ' + AI.phan + '%' : AI.trangThai === 'loi' ? 'Chưa tải được, chạm để thử lại' : 'Đang tắt'; n.setAttribute('aria-pressed', String(AI.bat)); }
    var o = $('nut-ai-chinh'); if (o) { o.setAttribute('aria-pressed', String(AI.bat)); o.classList.toggle('tinh', LA_DT); }
    if (n) n.classList.toggle('an', LA_DT);
    datThanhNghe();
  }
  function aiTaiBoNao() {
    if (AI.tho) return;
    try { AI.tho = new Worker('ai-nghe.js', { type: 'module' }); } catch (e) { AI.trangThai = 'loi'; aiBaoTrangThai(); return; }
    AI.trangThai = 'tai'; AI.phan = 0; aiBaoTrangThai();
    AI.tho.onmessage = function (e) {
      var m = e.data;
      if (m.lenh === 'tien-do') { AI.phan = m.phan; aiBaoTrangThai(); }
      else if (m.lenh === 'san') { AI.trangThai = 'san'; aiBaoTrangThai(); }
      else if (m.lenh === 'loi') { AI.trangThai = m.loi === 'cham' ? 'cham' : 'loi'; AI.tho.terminate(); AI.tho = null; aiBaoTrangThai(); }
      else if (m.lenh === 'kq' && AI.cho[m.id]) { AI.cho[m.id](m); delete AI.cho[m.id]; }
    };
    AI.tho.onerror = function () { AI.trangThai = 'loi'; if (AI.tho) AI.tho.terminate(); AI.tho = null; aiBaoTrangThai(); };
    AI.tho.postMessage({ lenh: 'tai' });
  }
  // Mở micro có lọc: chạy song song với máy nghe của trình duyệt, chỉ giữ âm thanh trong bộ nhớ.
  function aiMoMicro() {
    if (AI.ngu || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve();
    AI.ngu = 'dang-mo';
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).then(function (luong) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx; try { ctx = new Ctx({ sampleRate: 16000 }); } catch (e) { ctx = new Ctx(); }
      var nguon = ctx.createMediaStreamSource(luong);
      var loc = ctx.createBiquadFilter(); loc.type = 'highpass'; loc.frequency.value = 85; // cắt tiếng ù của quạt, điều hòa, xe
      var xl = ctx.createScriptProcessor(4096, 1, 1), tiLe = ctx.sampleRate / 16000;
      AI.mau = new Float32Array(MAU_GIU); AI.viTriGhi = 0;
      xl.onaudioprocess = function (ev) {
        var d = ev.inputBuffer.getChannelData(0);
        for (var i = 0; i < d.length / tiLe; i++) { AI.mau[AI.viTriGhi % MAU_GIU] = d[Math.floor(i * tiLe)]; AI.viTriGhi++; }
      };
      nguon.connect(loc); loc.connect(xl); xl.connect(ctx.destination);
      AI.ngu = { luong: luong, ctx: ctx };
    }).catch(function () { AI.ngu = null; });
  }
  function aiDongMicro() {
    if (AI.ngu && AI.ngu.luong) { AI.ngu.luong.getTracks().forEach(function (t) { t.stop(); }); try { AI.ngu.ctx.close(); } catch (e) {} }
    AI.ngu = null; AI.mau = null;
  }
  function aiViTri() { return AI.mau ? AI.viTriGhi : -1; }
  // Cắt đoạn âm thanh từ lúc bắt đầu nghe tới giờ, bỏ khoảng lặng hai đầu.
  function aiLayDoan(tu) {
    if (!AI.mau || tu < 0) return null;
    var cuoi = AI.viTriGhi, dau = Math.max(tu, cuoi - MAU_GIU + 1, cuoi - 16000 * 28);
    if (cuoi - dau < 16000 * 0.5) return null;
    var am = new Float32Array(cuoi - dau);
    for (var i = 0; i < am.length; i++) am[i] = AI.mau[(dau + i) % MAU_GIU];
    var khung = 320, nl = [], i2;
    for (i2 = 0; i2 + khung <= am.length; i2 += khung) { var t = 0; for (var j = 0; j < khung; j++) t += am[i2 + j] * am[i2 + j]; nl.push(Math.sqrt(t / khung)); }
    var xep = nl.slice().sort(function (a, b) { return a - b; }), nen = xep[Math.floor(xep.length * 0.2)] || 0, dinh = xep[xep.length - 1] || 0;
    // Micro không thu được gì (một số điện thoại không cho hai bên cùng nghe): báo một lần, AI không làm được việc.
    if (dinh < 0.003) { if (!AI.daBao) { AI.daBao = true; thongBao('Máy này chưa cho AI nghe cùng lúc, Bebyo dùng cách nghe thường'); } return null; }
    var nguong = Math.max(nen * 3, dinh * 0.08), a = 0, b = nl.length - 1;
    while (a < b && nl[a] < nguong) a++;
    while (b > a && nl[b] < nguong) b--;
    a = Math.max(0, a * khung - 4800); b = Math.min(am.length, (b + 1) * khung + 4800);
    return am.slice(a, b);
  }
  function aiKiem(am, nghe) {
    if (!AI.tho || AI.trangThai !== 'san' || !am) return Promise.resolve(null);
    var id = ++AI.so;
    return new Promise(function (xong) {
      AI.cho[id] = function (m) { if (m.loi) AI.loiCuoi = m.loi; xong(m.loi ? null : m); };
      AI.tho.postMessage({ lenh: 'kiem', id: id, am: am, nghe: nghe });
      setTimeout(function () { if (AI.cho[id]) { delete AI.cho[id]; AI.loiCuoi = 'qua-lau'; xong(null); } }, 12000);
    });
  }
  function aiBat(bat) {
    if (LA_DT) { AI.bat = false; AI.trangThai = 'dien-thoai'; aiBaoTrangThai(); return; }
    AI.bat = bat; ghi('bebyo-ai', bat);
    if (bat) { aiTaiBoNao(); if (!$('noi-chuyen').classList.contains('an') && cheDoNghe === 'tu-dong') aiMoMicro(); }
    else { if (AI.tho) AI.tho.terminate(); AI.tho = null; AI.trangThai = 'tat'; aiDongMicro(); }
    aiBaoTrangThai();
  }

  /* --- Cách 1: tự động nghe liên tục ---
     Một thanh nghe chung cho cả cuộc nói chuyện (chủ dự án yêu cầu 03/12/2026):
     - nói xong, ngừng suy nghĩ rồi nói tiếp vẫn nghe đúng người đó, không tự nhảy sang người kia;
     - máy tự lọc câu tiếng Việt và câu tiếng Anh, chỉ đổi ngôn ngữ khi thật sự nghe thấy ngôn ngữ kia.
     Sửa lớn sau khi chạy thử dài tự động (04/12/2026, công cụ chay-dai.mjs):
     - Nói xong là dịch và hiện ngay, máy vẫn nghe tiếp người vừa nói thêm một nhịp. Người đó nói tiếp thì chưa đọc,
       nói xong hẳn mới đọc cả đoạn (trước đây đọc ngay nên phần nói tiếp bị mất).
     - Đoán người nói tiếp: Bebyo học ngay trong cuộc nói chuyện xem hai người nói lần lượt thế nào. Chưa chắc thì nghe
       tiếng Việt, vì máy nghe tiếng Việt vẫn bắt được chữ tiếng Anh, còn máy nghe tiếng Anh gặp tiếng Việt chỉ ra chữ vô nghĩa
       (trước đây giữ tiếng của người vừa nói, nên gần như mỗi lần đổi người là phải nói lại).
     - Tắt màn hình hay chuyển ứng dụng rồi quay lại: tự nghe tiếp. */
  var loiLienTiep = 0;
  var DOAN, hangDoc = [], henDoc = null, henDoi = null;
  function moiCuoc() {
    // Giọng đã lưu: nhịp ngừng rồi nói tiếp của người dùng máy được nhớ qua các cuộc, cuộc mới bắt đầu từ thói quen đó.
    if (G && DOAN) G.luuNhip(DOAN.noiTiep, DOAN.hat);
    var hat = G ? G.nhipBanDau() : null;
    // Số đếm ban đầu: sau câu tiếng Việt, khoảng 7/10 lần là khách đáp; sau câu tiếng Anh, khoảng 3/4 lần là người Việt đáp.
    // tBanGiao: lúc lượt nói được trao cho người kia (bắt đầu đọc bản dịch, hoặc đổi bên khi không đọc to).
    DOAN = { sau: { vi: { tiep: 1, doi: 2.5 }, en: { tiep: 1, doi: 3 } }, noiTiep: hat ? { co: hat.co, khong: hat.khong } : { co: 1, khong: 3 }, hat: hat, cuoi: null, tCuoi: 0, tBanGiao: 0, boQua: false };
    hangDoc = []; clearTimeout(henDoc); clearTimeout(henDoi); henDoc = henDoi = null; tuDong.choMo = false; tuDong.docNgay = false; clearTimeout(tuDong.henNghe);
  }
  moiCuoc();
  function hocLuot(tieng, cau) {
    var bay = performance.now();
    DOAN.cauCuoi = cau || '';
    // Cùng người nói tiếp trong nhịp chờ (chưa đọc, chưa đổi bên) vẫn là lượt cũ: không tính là "nói tiếp sau lượt của mình",
    // nếu không Bebyo sẽ tưởng người hay ngừng suy nghĩ là người hay nói hai lượt liền, rồi nghe nhầm bên sau khi đọc.
    var noiTiep = tieng === DOAN.cuoi && DOAN.tBanGiao < DOAN.tCuoi && bay - DOAN.tCuoi < 6000;
    if (DOAN.boQua) DOAN.boQua = false;
    else if (!noiTiep && DOAN.cuoi && bay - DOAN.tCuoi < 120000) DOAN.sau[DOAN.cuoi][tieng === DOAN.cuoi ? 'tiep' : 'doi']++;
    DOAN.cuoi = tieng; DOAN.tCuoi = bay;
  }
  function xacSuatKhach(sau) { var s = DOAN.sau[sau], p = s.tiep / (s.tiep + s.doi); return sau === 'en' ? p : 1 - p; }
  // Nghe nhầm tiếng Việt bằng máy nghe tiếng Anh hại gấp đôi chiều ngược lại, nên chỉ nghe tiếng Anh khi khá chắc là khách sẽ nói.
  function benSau(sau) { return xacSuatKhach(sau) > 0.66 ? 'en' : 'vi'; }
  /* Đoán lượt theo nội dung câu vừa nói (04/12/2026, chủ dự án: tự nhận diện là phần quan trọng nhất).
     - Câu hỏi ("căn này còn không ạ", "giá bao nhiêu", "How much is it?"): người kia sẽ đáp, trao lượt sớm.
     - Câu bỏ lửng ("... và", "... thì", "thứ nhất là", "and", "because"): người đó còn nói tiếp, giữ lượt lâu hơn.
     - Câu thường: đoán theo nhịp hai người đã nói với nhau trong cuộc (như cũ).
     Máy nghe của trình duyệt thường không có dấu câu, nên dựa vào chữ ở cuối câu, có dấu "?" thì càng chắc. */
  var VI_HOI = /(?:^|\s)(?:không|chưa|sao|gì|nào|bao nhiêu|mấy|bao giờ|thế nào|ra sao|hả|hở|nhỉ|ai|ở đâu|đi đâu|chỗ nào|từ đâu|phải không|đúng không|được không|hay không|có phải|à)(?:\s+(?:ạ|anh|chị|em|bạn|ông|bà|cô|chú|nhé|nha|vậy|thế|đấy|đó|hả|à|nhỉ|ha|hen|hông|vậy ạ|thế ạ))*$/;
  var VI_KHONG_HOI = /(?:^|\s)(?:không có gì|chẳng có gì|không sao|có gì đâu|gì cũng được|sao cũng được|nào cũng được)(?:\s+\S+){0,2}$|^(?:dạ|vâng|ừ|ok|ô kê|có|không|chưa|rồi)(?:\s+(?:ạ|anh|chị|em|bạn|ông|bà|cô|chú|nhé|nha|rồi|chưa|không))*$/;
  // Từ hỏi giữa câu ("giá bao nhiêu một mét vuông", "căn mấy phòng ngủ") và câu hỏi chọn ("để ở hay để đầu tư ạ").
  var VI_HOI_GIUA = /(?:^|\s)(?:bao nhiêu|khi nào|bao giờ|thế nào|ở đâu|tại sao|vì sao|làm sao)(?!\s+cũng)|\smấy (?:giờ|phòng|tầng|người|tháng|năm|ngày|căn|tỷ|triệu|mét)(?!\s+(?:này|đó|kia|ấy|cũng))/;
  var VI_PHU_DINH = /(?:không|chẳng|chả)(?:\s+\S+)?\s+(?:bao nhiêu|mấy)|(?:^|\s)(?:không|chẳng|chả)\s.*\sđâu(?:\s+(?:ạ|anh|chị|em|bạn|nhé|nha))*$/;
  var VI_CHON = /\shay(?: là)?\s(?!lắm|quá|thật|ghê|nhỉ).*\s(?:ạ|anh|chị|em|bạn|vậy|nhỉ|ha)$/;
  var VI_LUNG = /(?:^|\s)(?:và|với|thì|là|mà|nhưng|còn|nên|vì|để|hoặc|hay là|như|gồm|bao gồm|của|ở|cho|tại|bởi vì|nếu|khi|sau đó|ngoài ra|thêm nữa|ví dụ|tức là|nghĩa là|cụ thể là|chẳng hạn|rồi thì)$/;
  var VI_DEM = /^(?:dạ\s+)?(?:thứ nhất|đầu tiên|trước tiên|một là|thứ hai)(?:\s|$)/;
  var EN_HOI = /^(?:what|how|when|where|why|who|whose|which|is|are|am|was|were|can|could|do|does|did|will|would|should|shall|may|might|have|has|isn't|aren't|don't|doesn't|didn't|won't|wouldn't|can't|couldn't)\b|\b(?:right|correct|isn't it|is it|ok|okay)$/;
  var EN_LUNG = /\b(?:and|but|so|because|or|if|the|a|an|to|of|with|for|um|uh|like|then|also|which|that|my|your|our|this|in|on|at|about|from|plus)$/;
  function tinHieuLuot(cau, tieng) {
    var s = chuThuong(String(cau || '')).replace(/\s+/g, ' ').trim();
    if (!s) return '';
    if (/,$/.test(s)) return 'tiep';
    var hoi = /\?$/.test(s);
    s = s.replace(/[.!?;:…]+$/, '').trim();
    if (tieng === 'vi') {
      if (VI_LUNG.test(s) || VI_DEM.test(s)) return 'tiep';
      if (VI_KHONG_HOI.test(s)) return '';
      return hoi || VI_HOI.test(s) || (VI_HOI_GIUA.test(s) && !VI_PHU_DINH.test(s)) || VI_CHON.test(s) ? 'trao' : '';
    }
    if (EN_LUNG.test(s)) return 'tiep';
    return hoi || EN_HOI.test(s) ? 'trao' : '';
  }
  function tinHieuCuoi() { return DOAN.cuoi ? tinHieuLuot(DOAN.cauCuoi, DOAN.cuoi) : ''; }
  // Người nói tiếp theo, có xét nội dung câu vừa nói: câu hỏi thì chắc chắn là người kia.
  function benDoan(sau) { return DOAN.cuoi === sau && tinHieuCuoi() === 'trao' ? KHAC[sau] : benSau(sau); }
  // Nhịp chờ trước khi đọc: người hay ngừng rồi nói tiếp thì Bebyo chờ lâu hơn một chút; câu hỏi thì đọc sớm, câu bỏ lửng chờ lâu.
  function nhipHoc() { var n = DOAN.noiTiep, p = n.co / (n.co + n.khong); return Math.round(Math.max(500, Math.min(1400, 350 + 1400 * p))); }
  function nhipCho() { var ms = nhipHoc(), th = tinHieuCuoi(); return th === 'trao' ? Math.min(ms, 600) : th === 'tiep' ? Math.max(ms, 1800) : ms; }
  // Không đọc to: chờ bao lâu thì trao lượt. Câu bỏ lửng: chờ 3 giây cho người đó nói tiếp. Câu thường: theo nhịp đã học.
  // (Đã thử chờ 1,6 giây cho mọi câu thường, 04/12/2026: khách bắt đầu đáp trước khi kịp đổi máy nghe, mất chữ đầu và phải nói lại nhiều hơn.)
  // Khách hỏi xong thì không vội đổi: người Việt còn phải đọc bản dịch, còn khách hay hỏi liền câu thứ hai ("And can I get a loan?").
  function choDoiBen() { var th = tinHieuCuoi(); return th === 'tiep' ? 3000 : th === 'trao' && DOAN.cuoi === 'vi' ? Math.min(nhipHoc(), 600) : nhipHoc(); }
  // Đọc các bản dịch đang chờ (cùng một người nghe), đọc xong thì nghe người được đoán sẽ nói tiếp.
  function docHang() {
    clearTimeout(henDoc); henDoc = null;
    if (!hangDoc.length) return;
    var den = hangDoc[hangDoc.length - 1].den, ds = hangDoc.filter(function (x) { return x.den === den; });
    hangDoc = []; DOAN.tBanGiao = performance.now();
    tuDong.benSauDoc = giuViet() ? 'vi' : benDoan(KHAC[den]);
    if (giuViet() && den === 'en' && DOAN.cuoi === 'vi' && tinHieuCuoi() === 'trao') tuDong.moiKhach = true;
    if (ds[0].muc) mucDoc = ds[0].muc;
    if (!coDocTo) { tuDong.ben = tuDong.benSauDoc; tuDong.benSauDoc = null; datNutMic(); return; }
    docTo(ds.map(function (x) { return x.text; }).join(' '), den);
  }
  // Thôi chờ đọc ngay (dịch lỗi, hay vừa tắt tự đọc): mở lại máy nghe.
  function thaDocNgay() { if (!tuDong.docNgay) return; tuDong.docNgay = false; clearTimeout(tuDong.henNghe); setTimeout(chayTuDong, 0); }
  function docSauNhip() { henDoc = null; tuDong.choMo = false; DOAN.noiTiep.khong++; docHang(); }
  function henDocTo() {
    clearTimeout(henDoc); henDoc = null; tuDong.choMo = false;
    if (!hangDoc.length) return;
    if (!tuDong.bat || cheDoNghe !== 'tu-dong') { docHang(); return; }
    // Đọc ngay (máy nghe chưa mở lại): dịch xong là đọc, không chờ nhịp.
    if (tuDong.docNgay && !bo) { tuDong.docNgay = false; clearTimeout(tuDong.henNghe); docHang(); return; }
    // Người vừa nói đang nói tiếp: chờ nói xong hẳn rồi đọc cả đoạn.
    if (bo && tuDong.coTieng) return;
    // Máy nghe đang mở lại: chưa tính nhịp, chờ máy nghe thật sự nghe (phòng khi máy không mở được thì 2,5 giây sau vẫn đọc).
    if (!bo || !bo.tMo) { tuDong.choMo = true; henDoc = setTimeout(docSauNhip, 2500); return; }
    // Nhịp chờ tính từ lúc người kia ngừng nói (không cộng thêm thời gian dịch), và máy nghe phải đã nghe được ít nhất 0,45 giây,
    // để người ngừng suy nghĩ rồi nói tiếp không bị giọng đọc chen ngang (04/12/2026).
    var bay = performance.now();
    henDoc = setTimeout(docSauNhip, Math.max(0, DOAN.tCuoi + nhipCho() - bay, bo.tMo + 450 - bay));
  }
  // Nhận một câu đã nghe được: học lượt nói, nghe tiếp ngay người vừa nói (trong lúc dịch), dịch, hiện, rồi xếp hàng đọc.
  function nhanCau(that, cau, aiNghe, tc) {
    hocLuot(that, cau);
    // Khách vừa bấm nút English lần nữa (nói xong): dịch, đọc ngay rồi về nghe tiếng Việt.
    var xongK = !!tuDong.veViet && that === 'en'; tuDong.veViet = false;
    if (tuDong.moiKhach) { tuDong.moiKhach = false; $('nghe-en').textContent = ''; }
    // Người lẽ ra đang nghe bản dịch lại lên tiếng trước: bỏ bản dịch cũ, không đọc nữa.
    if (hangDoc.length && hangDoc[hangDoc.length - 1].den === that) { hangDoc = []; clearTimeout(henDoc); henDoc = null; }
    tuDong.ben = that; tuDong.tay = 0;
    // Không đọc to mà câu vừa nói là câu hỏi rõ ràng: nghe luôn người kia, không mở lại máy nghe người vừa hỏi rồi mới đổi
    // (đỡ một lần mở máy nghe: trên Android là một tiếng "bíp" và gần một giây không nghe được, dễ mất chữ đầu câu trả lời).
    // Chỉ khi người Việt hỏi khách (khách hỏi thì hay hỏi liền câu thứ hai, giữ nghe khách thêm một nhịp).
    if (!giuViet() && !trangThai.tuDoc && cheDoNghe === 'tu-dong' && tuDong.bat && that === 'vi' && tinHieuCuoi() === 'trao') { tuDong.ben = 'en'; DOAN.tBanGiao = performance.now(); }
    // Tự đọc (mặc định; 04/12/2026, chủ dự án: nói xong là dịch và đọc luôn, xử lý thật nhanh): câu hỏi, hay câu trọn của người
    // ít khi nói nhiều câu liền, thì không mở lại máy nghe ở giữa (đỡ một tiếng "bíp" trên Android), dịch xong là đọc ngay.
    // Câu bỏ lửng ("... và", "... thì"), hay người hay nói tiếp sau khi máy đọc, thì vẫn nghe tiếp người đó một nhịp rồi mới đọc.
    var thL = tinHieuCuoi(), sL = DOAN.sau[that];
    clearTimeout(tuDong.henNghe);
    // Luôn nghe tiếng Việt: câu nào nói xong cũng đọc ngay (trừ câu bỏ lửng), không cần đoán ai nói tiếp vì máy luôn về tiếng Việt.
    tuDong.docNgay = !!(trangThai.tuDoc && coDocTo && cheDoNghe === 'tu-dong' && tuDong.bat && (xongK || (thL !== 'tiep' && (giuViet() || thL === 'trao' || sL.tiep / (sL.tiep + sL.doi) < 0.5))));
    // Phòng khi bản dịch chậm quá (mạng yếu): 3 giây sau vẫn mở lại máy nghe, bản dịch đến sau thì đọc như cũ.
    if (tuDong.docNgay) tuDong.henNghe = setTimeout(function () { if (tuDong.docNgay) { tuDong.docNgay = false; chayTuDong(); } }, 3000);
    if (xongK && giuViet() && !tuDong.docNgay) tuDong.ben = 'vi';
    datNutMic();
    setTimeout(chayTuDong, 0);
    return xuLy(that, cau, aiNghe, tc);
  }
  // Độ chắc tối thiểu của máy nghe: người đã lưu giọng mà máy hay báo độ chắc thấp (đo khi đọc bài) thì hạ xuống một chút.
  function nguongTinCay(ben) { var md = ben === 'en' ? 0.5 : 0.4; return G ? G.nguongTinCay(ben, md) : md; }
  function chayTuDong() {
    if (!tuDong.bat || dangDoc || dangDich || bo || tuDong.docNgay || cheDoNghe !== 'tu-dong') return;
    if ($('noi-chuyen').classList.contains('an')) return;
    var bay = performance.now();
    // Đang chờ khách nói tiếng Anh mà im lâu: quay về nghe tiếng Việt (người bán hàng thường lên tiếng trước).
    if (tuDong.ben === 'en' && !tuDong.tay && DOAN.tCuoi && bay - DOAN.tCuoi > 9000) tuDong.ben = 'vi';
    // Luôn nghe tiếng Việt: khách bấm nút English mà 15 giây không nói gì thì quay về nghe tiếng Việt.
    if (giuViet() && tuDong.ben === 'en' && tuDong.tay && bay - tuDong.tay > 15000) { tuDong.ben = 'vi'; tuDong.tay = 0; }
    tuDong.veViet = false;
    var ben = tuDong.ben, oNghe = $('nghe-' + ben);
    dangNghe = ben; tuDong.coTieng = false; datNutMic();
    var mauDau = aiViTri(), truoc = null, cum = {}, cumXong = {}, phuDe = null;
    // Dịch cuốn chiếu: trình duyệt chốt cụm nào là dịch ngay cụm đó, không chờ hết câu (03/12/2026).
    function dichCum(p, th) {
      var k = th + '|' + p;
      if (!cum[k]) {
        cum[k] = dichCau(p, th).then(function (x) {
          cumXong[k] = x; vePhuDe(); return x;
        });
        cum[k].catch(function () {});
      }
      return cum[k];
    }
    var kqMoi = null;
    // Phụ đề trực tiếp: người nghe thấy bản dịch hiện dần trong lúc người kia còn đang nói.
    function vePhuDe() {
      if (!kqMoi || !tuDong.bat) return;
      var th = doanNgonNgu((kqMoi.cuoi + ' ' + kqMoi.tam).trim(), ben), den = KHAC[th];
      var dich1 = kqMoi.ds.map(function (p) { return cumXong[th + '|' + p] || ''; }).filter(Boolean).join(' ');
      if (!phuDe) { phuDe = document.createElement('div'); phuDe.className = 'tin cua-ban phu-de'; phuDe.setAttribute('aria-live', 'polite'); themVao($('dong-' + den), phuDe); }
      phuDe.innerHTML = '<span class="pd-dich"></span><span class="pd-goc"></span>';
      phuDe.firstChild.textContent = dich1 ? dich1 + ' …' : CHU(den, 'Đang nghe…', 'Listening…');
      phuDe.lastChild.textContent = kqMoi.tam || '';
    }
    function boPhuDe() { if (phuDe) { phuDe.remove(); phuDe = null; } }
    function lamTruoc(t, k) {
      if (!t) return;
      var th = doanNgonNgu(t, ben);
      if (k && k.tam) dichCum(k.tam, th);
      // Câu nhiều cụm: dịch luôn cả câu để bản cuối liền mạch, đúng ngữ pháp hơn ghép từng cụm.
      if (k && (k.ds.length + (k.tam ? 1 : 0)) > 1) dichCum(t, th);
      if (AI.bat && AI.trangThai === 'san') {
        var a = AI.doanThu ? AI.doanThu(ben) : aiLayDoan(mauDau);
        if (a) truoc = aiKiem(a, ben);
      }
    }
    var r = moBo(ben, true, function (t, k) {
      // Có tiếng nói: không đổi bên, chưa đọc bản dịch đang chờ (người vừa nói đang nói tiếp).
      if (!tuDong.coTieng) {
        tuDong.coTieng = true;
        if (henDoi) { clearTimeout(henDoi); henDoi = null; if (DOAN.cuoi === ben) tuDong.noiTiepCho = true; }
        if (henDoc || tuDong.choMo) { clearTimeout(henDoc); henDoc = null; tuDong.choMo = false; tuDong.noiTiepCho = true; }
      }
      oNghe.textContent = t; nhipSong(ben);
      kqMoi = k;
      var th = doanNgonNgu(t, ben);
      (k.ds || []).forEach(function (p) { dichCum(p, th); });
      vePhuDe();
    }, function (cau, loi, tinCay, kqCuoi, tNgung) {
      clearTimeout(henDoi);
      dangNghe = null; oNghe.textContent = ''; kqMoi = null; boPhuDe();
      var daNoiTiep = tuDong.noiTiepCho; tuDong.noiTiepCho = false;
      // Bản dịch ghép từ các cụm đã dịch sẵn: gửi là có ngay.
      function dichSan(th) {
        var ps = ((kqCuoi && kqCuoi.ds) || []).slice();
        if (kqCuoi && kqCuoi.tam) ps.push(kqCuoi.tam);
        if (!ps.length || ps.join(' ').trim() !== cau) return null;
        if (ps.length === 1) return dichCum(cau, th);
        var ghep = function () { return Promise.all(ps.map(function (p) { return dichCum(p, th); })).then(function (a) { return a.join(' ').replace(/\s+/g, ' ').trim(); }); };
        // Ưu tiên bản dịch cả câu (đã gửi đi từ lúc ngừng 0,5 giây), liền mạch hơn; quá 0,6 giây chưa có thì dùng bản ghép từng cụm.
        var ca = dichCum(cau, th);
        return Promise.race([ca, new Promise(function (x) { setTimeout(x, 600); }).then(ghep)]).catch(ghep);
      }
      if (!tuDong.bat) { datNutMic(); return; }
      // Nghe nhầm tiếng (người kia nói): mời nói lại bằng đúng máy nghe. Ghi nhận ai thật sự nói để lần sau đoán đúng hơn.
      function moiNoiLai(moi) {
        // Luôn nghe tiếng Việt: không tự chuyển sang nghe tiếng Anh, nhắc khách bấm nút English rồi nói lại.
        if (giuViet() && moi === 'en') { nhacKhachBam(); datNutMic(); setTimeout(chayTuDong, 150); return; }
        hocLuot(moi); DOAN.boQua = true;
        if (hangDoc.length && hangDoc[hangDoc.length - 1].den === moi) { hangDoc = []; clearTimeout(henDoc); henDoc = null; }
        tuDong.ben = moi; tuDong.tay = 0;
        $('nghe-' + moi).textContent = CHU(moi, 'Máy chuyển sang nghe tiếng Việt, mời nói lại câu vừa rồi.', 'Now listening for English. Please say that again.');
        datNutMic(); setTimeout(chayTuDong, 250);
      }
      // Máy nghe rất không chắc: thường là người nói ngôn ngữ kia. Không dịch bừa.
      if (cau && tinCay < nguongTinCay(ben) && doanNgonNgu(cau, ben) === ben && !(AI.bat && AI.trangThai === 'san')) { moiNoiLai(KHAC[ben]); return; }
      if (loiNang(loi)) {
        tuDong.bat = false; datNutMic();
        oNghe.textContent = LOI_MIC[loi][ben === 'vi' ? 0 : 1];
        return;
      }
      if (cau) {
        loiLienTiep = 0;
        var that = doanNgonNgu(cau, ben);
        // Người vừa nói nói tiếp trong nhịp chờ: lần sau chờ lâu hơn một chút.
        if (daNoiTiep && that === DOAN.cuoi && DOAN.tBanGiao < DOAN.tCuoi) DOAN.noiTiep.co++;
        var am = truoc ? true : AI.bat ? (AI.doanThu ? AI.doanThu(ben) : aiLayDoan(mauDau)) : null;
        // Đã lưu dấu giọng (máy tính có micro mở song song): giữ đoạn vừa nói để ghi tên người nói lên câu.
        var amG = G && G.coDau() ? (AI.doanThu ? AI.doanThu(ben) : AI.ngu && AI.ngu.luong ? aiLayDoan(mauDau) : null) : null;
        if (!am || AI.trangThai !== 'san') { nhanCau(that, cau, false, { dichSan: dichSan(that), tNgung: tNgung, amG: amG }); return; }
        // Có AI: dịch trước trong lúc AI nghe lại, để không phải chờ thêm.
        var san = dichSan(that); if (san) san.catch(function () {});
        dangDich = true; datNutMic();
        (truoc || aiKiem(am, ben)).then(function (kq) {
          dangDich = false;
          if (!tuDong.bat) { datNutMic(); return; }
          if (kq && kq.tieng !== ben && Math.abs(kq.diem) >= 1.5) {
            // Máy của trình duyệt nghe nhầm tiếng: AI nghe ra tiếng Anh thì dùng luôn chữ của AI, tiếng Việt thì mời nói lại.
            if (kq.tieng === 'en' && kq.chu) { nhanCau('en', kq.chu, true, { tNgung: tNgung, amG: amG }); return; }
            moiNoiLai(kq.tieng);
            return;
          }
          nhanCau(that, cau, false, { dichSan: san, tNgung: tNgung, amG: amG });
        });
        return;
      }
      // Im lặng hoặc lỗi nhẹ: nghe tiếp. Lỗi liên tiếp thì chờ lâu hơn. Có bản dịch đang chờ đọc thì đọc.
      loiLienTiep = loi && loi !== 'no-speech' && loi !== 'aborted' ? loiLienTiep + 1 : 0;
      datNutMic();
      if (hangDoc.length && !henDoc) henDocTo();
      setTimeout(chayTuDong, loiLienTiep ? Math.min(8000, 800 * loiLienTiep) : 150);
    }, 1200, lamTruoc);
    if (!r) return;
    // Im lặng thì đổi bên: không đọc to mà người vừa nói im một lúc, chuyển sang nghe người kia (nếu đoán là người kia sẽ đáp);
    // đang chờ khách mà im lâu thì quay về nghe tiếng Việt.
    // Không đọc to: người vừa nói im hết một nhịp chờ (tính từ lúc ngừng nói) thì trao lượt cho người kia.
    var sang = null, cho = 0;
    // Luôn nghe tiếng Việt: không bao giờ tự sang tiếng Anh. Đang nghe khách mà khách im thì quay về tiếng Việt:
    // khách vừa nói xong thì sau một nhịp (khách nói bỏ lửng thì 3 giây), khách bấm nút mà chưa nói thì sau 15 giây.
    if (giuViet()) { if (ben === 'en') { sang = 'vi'; cho = tuDong.tay ? 15000 - (bay - tuDong.tay) : DOAN.cuoi === 'en' && DOAN.tBanGiao < DOAN.tCuoi ? choDoiBen() - (bay - DOAN.tCuoi) : 9000 - (bay - Math.max(DOAN.tCuoi, DOAN.tBanGiao)); } }
    else if (!tuDong.tay && !trangThai.tuDoc && DOAN.cuoi === ben && DOAN.tBanGiao < DOAN.tCuoi && bay - DOAN.tCuoi < 15000 && benDoan(ben) !== ben) { sang = benDoan(ben); cho = choDoiBen() - (bay - DOAN.tCuoi); }
    // Khách nói bỏ lửng ("..., and") mà im hơn 3,5 giây: quay về nghe tiếng Việt (thay vì chờ 9 giây).
    else if (!tuDong.tay && ben === 'en' && DOAN.tCuoi) { sang = 'vi'; cho = (DOAN.cuoi === 'en' && DOAN.tBanGiao < DOAN.tCuoi && tinHieuCuoi() === 'tiep' ? 3500 : 9000) - (bay - DOAN.tCuoi); }
    clearTimeout(henDoi); henDoi = null;
    function doiBen() {
      henDoi = null;
      if (bo !== r || tuDong.coTieng || !tuDong.bat || tuDong.ben !== ben || (tuDong.tay && !giuViet())) return;
      // Máy nghe vừa mở lại chưa nghe đủ 0,45 giây: chờ thêm, để không bỏ sót người đang nói tiếp.
      var conLai = r.tMo ? 450 - (performance.now() - r.tMo) : 450;
      if (conLai > 0) { henDoi = setTimeout(doiBen, conLai); return; }
      if (DOAN.cuoi === ben && sang !== ben) { DOAN.tBanGiao = performance.now(); DOAN.noiTiep.khong++; }
      tuDong.ben = sang; tuDong.tay = 0; dungNghe(true);
    }
    if (sang) henDoi = setTimeout(doiBen, Math.max(200, cho));
  }
  /* Rung nhẹ báo có bản dịch (máy Android). */
  function rung(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  /* Sóng âm trên nút nhảy theo lời nói. */
  var hNhip = {};
  function nhipSong(ben) {
    var tn = $('thanh-nghe'); if (tn) { tn.classList.add('co-tieng'); clearTimeout(hNhip.tn); hNhip.tn = setTimeout(function () { tn.classList.remove('co-tieng'); }, 350); }
    var n = $('mic-' + ben); if (!n) return;
    n.classList.add('co-tieng'); clearTimeout(hNhip[ben]);
    hNhip[ben] = setTimeout(function () { n.classList.remove('co-tieng'); }, 350);
  }
  // tay: người dùng tự chọn tiếng (chạm phía mình, nút VI/EN): giữ đúng tiếng đó, không tự đổi cho tới câu tiếp theo.
  function batTuDong(ben, tay) {
    tuDong.ben = ben; tuDong.bat = true; tuDong.tay = tay ? performance.now() : 0; tuDong.docNgay = false; clearTimeout(tuDong.henNghe);
    if (ben === 'en' && tuDong.moiKhach) { tuDong.moiKhach = false; $('nghe-en').textContent = ''; }
    if (bo && dangNghe !== ben) dungNghe(true);
    datNutMic(); chayTuDong();
  }
  function tatTuDong() { tuDong.bat = false; clearTimeout(henDoi); dungNghe(true); datNutMic(); }
  // Luôn nghe tiếng Việt: khách bấm nút English lần nữa là đã nói xong: dịch phần vừa nói (nếu có) rồi về nghe tiếng Việt.
  function xongKhach() {
    tuDong.tay = 0;
    if (bo && dangNghe === 'en' && tuDong.coTieng) { tuDong.ben = 'vi'; tuDong.veViet = true; dungNghe(false); datNutMic(); }
    else batTuDong('vi');
  }
  // Luôn nghe tiếng Việt mà máy nghe ra chữ vô nghĩa (thường là khách nói tiếng Anh mà chưa bấm nút): không tự đổi bên,
  // nhắc khách bấm nút English rồi nói lại; nếu là người Việt nói chưa rõ thì nói lại là được.
  function nhacKhachBam() {
    tuDong.moiKhach = true;
    $('nghe-vi').textContent = 'Chưa nghe rõ, mời nói lại. Khách nói tiếng Anh thì bấm nút English trước.';
    $('nghe-en').textContent = 'Speaking English? Tap the English button, then say that again.';
  }

  /* --- Cách 2: bấm để nói, bấm dừng thì dịch trọn đoạn --- */
  function bamNghe(ben) {
    if (dangNghe === ben) { bam.dung = true; dungNghe(false); return; }
    if (dangNghe || dangDich) return;
    if (coDocTo) speechSynthesis.cancel();
    var oNghe = $('nghe-' + ben);
    bam = { doan: '', dung: false, batDauLuc: Date.now() };
    dangNghe = ben; datNutMic();
    (function chay() {
      moBo(ben, true, function (t) { oNghe.textContent = (bam.doan + ' ' + t).trim(); }, function (cau, loi) {
        if (cau) bam.doan = (bam.doan + ' ' + cau).trim();
        // Trình duyệt tự ngắt khi người nói ngừng lâu: nếu chưa bấm dừng thì nghe tiếp, giữ phần đã nghe.
        var quaLau = Date.now() - bam.batDauLuc > 5 * 60000;
        if (!bam.dung && !loiNang(loi) && !quaLau && dangNghe === ben) { setTimeout(chay, loi === 'network' ? 800 : 0); return; }
        var doan = bam.doan;
        dangNghe = null; datNutMic();
        oNghe.textContent = '';
        if (doan) xuLy(ben, doan);
        else if (loi && LOI_MIC[loi]) oNghe.textContent = LOI_MIC[loi][ben === 'vi' ? 0 : 1];
        else oNghe.textContent = LOI_MIC['no-speech'][ben === 'vi' ? 0 : 1];
      });
    })();
  }

  /* --- Hai bên tách biệt (MẶC ĐỊNH từ 08/12/2026) ---
     Chủ dự án: không cần máy đoán ai nói nữa; ai nói thì bấm nút bên mình (người Việt nút tiếng Việt, khách nút English).
     Nói xong ngừng 3 giây là tự dịch và đọc đoạn vừa nói. Máy VẪN NGHE trong lúc dịch và đọc: nói tiếp thì đoạn sau được giữ,
     ngừng 3 giây nữa là dịch tiếp, đọc nối sau đoạn trước, đúng thứ tự. Bấm lại nút bên mình là dừng (dịch luôn phần vừa nói),
     bấm nút bên kia là chuyển sang nghe người kia.
     Máy nghe trong lúc máy đọc nên có thể nghe lại tiếng đọc: đoạn nghe được trong lúc đọc mà trùng chữ với câu vừa đọc,
     hoặc máy nghe báo rất không chắc, thì bỏ (hbLaTiengVong). */
  var HB_NGUNG = 3000;
  var hb = { ban: 0, ben: null, cho: '', daGui: '', kq: null, tt: null, hen: null, chuoiDoc: Promise.resolve(), chuoiGhi: Promise.resolve(), dangDich: 0, daDoc: [], docBen: null, docXong: -1e9, tNoiCuoi: 0 };
  // Phần mới của lần nghe hiện tại, chưa gửi dịch.
  function hbPhanMoi() {
    var k = hb.kq; if (!k) return '';
    var du = (k.cuoi + ' ' + k.tam).replace(/\s+/g, ' ').trim(), da = hb.daGui;
    if (!da) return du;
    if (du.toLowerCase().indexOf(da.toLowerCase()) === 0) return du.slice(da.length).trim();
    // Máy nghe sửa lại vài chữ của phần đã gửi: bỏ đúng số chữ đã gửi.
    var w = du.split(' '), n = da.split(' ').length;
    return w.length > n ? w.slice(n).join(' ') : '';
  }
  function hbDangCho() { return (hb.cho + ' ' + hbPhanMoi()).replace(/\s+/g, ' ').trim(); }
  function boDauChu(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/gi, 'd').toLowerCase(); }
  function hbLaTiengVong(doan, tt) {
    if (!tt || !tt.trongDoc) return false;
    var tu = boDauChu(doan).match(/[a-z0-9']+/g) || [];
    if (!tu.length) return true;
    var da = {};
    hb.daDoc.forEach(function (x) { (boDauChu(x).match(/[a-z0-9']+/g) || []).forEach(function (w) { da[w] = 1; }); });
    var trung = tu.filter(function (w) { return da[w]; }).length;
    return trung >= Math.max(1, tu.length * 0.5) || (tt.tinCay > 0 && tt.tinCay < 0.6);
  }
  function hbKetQua(ben, k) {
    if (hb.ben !== ben) return;
    var truoc = hbDangCho();
    hb.kq = k;
    var nay = hbDangCho();
    $('nghe-' + ben).textContent = nay;
    if (nay === truoc || !nay) return;
    var bayGio = performance.now(), trongDoc = dangDoc || bayGio - hb.docXong < 800;
    if (!hb.tt) hb.tt = { trongDoc: trongDoc, tinCay: 1 };
    else if (!trongDoc) hb.tt.trongDoc = false;
    hb.tt.tCuoi = bayGio;
    if (k.tinCay > 0 && k.tinCay < hb.tt.tinCay) hb.tt.tinCay = k.tinCay;
    hb.tNoiCuoi = Date.now();
    nhipSong(ben);
    clearTimeout(hb.hen);
    // Ngừng 3 giây: gửi nếu không có phiên nào đang chạy. Đang có phiên dịch và đọc thì chờ phiên đó xong (hbKhiRanh) rồi gửi hết một lần.
    hb.hen = setTimeout(function () { if (hb.ben === ben && !hb.ban) hbGuiDoan(ben); }, HB_NGUNG);
  }
  // Gửi đoạn đang chờ đi dịch (ngừng 3 giây, bấm dừng hay đổi bên). Máy vẫn nghe tiếp.
  function hbGuiDoan(ben) {
    clearTimeout(hb.hen); hb.hen = null;
    var doan = hbDangCho(), k = hb.kq, tt = hb.tt;
    hb.cho = ''; hb.tt = null;
    hb.daGui = k ? (k.cuoi + ' ' + k.tam).replace(/\s+/g, ' ').trim() : '';
    $('nghe-' + ben).textContent = '';
    if (!doan) return;
    if (hbLaTiengVong(doan, tt)) return;
    hbGui(ben, doan, { tNgung: tt && tt.tCuoi });
  }
  // Dịch một đoạn: các đoạn dịch song song, nhưng ghi biên bản và đọc to đúng thứ tự đã nói.
  function hbGui(tu, goc, tc) {
    tc = tc || {};
    var den = KHAC[tu];
    goc = chuanHoaNghe(goc, tu);
    var gap = timThuatNgu(goc, tu);
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: '', loi: [], gap: gap, nganh: trangThai.nganh };
    var o = veTin(muc);
    if (G && !tc.go) G.ghiCau(tu, goc);
    hb.dangDich++; hb.ban++;
    var dich = dichCau(goc, tu, gap).then(function (kq) {
      if (tc.tNgung) { muc.treDich = Math.round(performance.now() - tc.tNgung); muc.tNgung = tc.tNgung; }
      muc.dich = kq; muc.loi = kiemLoi(goc, kq, tu, gap);
      capNhatTin(o, muc);
      rung(15);
      return kq;
    }, function (e) { capNhatTin(o, muc, e && e.message); return ''; });
    var xong = hb.chuoiGhi = hb.chuoiGhi.then(function () { return dich; }).then(function (kq) {
      hb.dangDich--;
      if (kq) { bienBan.push(muc); luuCuoc(); }
      return kq;
    });
    hb.chuoiDoc = hb.chuoiDoc.then(function () { return xong; }).then(function (kq) {
      if (!kq || !trangThai.tuDoc || $('noi-chuyen').classList.contains('an')) return;
      mucDoc = muc; hb.docBen = den;
      hb.daDoc.push(kq); if (hb.daDoc.length > 4) hb.daDoc.shift();
      return docTo(kq, den).then(function () { hb.docXong = performance.now(); hb.docBen = null; datNutMic(); });
    }).catch(function () {}).then(function () { hb.ban--; hbKhiRanh(); });
    return xong;
  }
  // Một phiên vừa xong (dịch và đọc xong): lời nhận được trong lúc đó gửi hết một lần, thành phiên tiếp theo.
  // Người đó vẫn đang nói (chưa ngừng đủ 3 giây) thì chờ ngừng đủ 3 giây rồi gửi hết, không cắt giữa câu.
  function hbKhiRanh() {
    if (hb.ban || !hb.ben || !hbDangCho()) return;
    if (Date.now() - hb.tNoiCuoi >= HB_NGUNG - 50) hbGuiDoan(hb.ben);
  }
  function hbNghe(ben, tre) {
    hb.ben = ben; hb.cho = ''; hb.kq = null; hb.daGui = ''; hb.tt = null; hb.tNoiCuoi = Date.now();
    dangNghe = ben; datNutMic();
    function chay() {
      if (hb.ben !== ben) return;
      hb.kq = null; hb.daGui = '';
      moBo(ben, true, function (t, k) { hbKetQua(ben, k); }, function (cau, loi, tinCay, k) {
        if (hb.ben !== ben) return;   // đã dừng hay đổi bên: phần còn lại đã gửi lúc bấm
        if (k) hb.kq = k;
        var con = hbPhanMoi(); if (con) hb.cho = (hb.cho + ' ' + con).trim();
        hb.kq = null; hb.daGui = '';
        if (loiNang(loi)) { hbDung(true); $('nghe-' + ben).textContent = LOI_MIC[loi][ben === 'vi' ? 0 : 1]; return; }
        // Hai phút không ai nói: tự dừng cho đỡ tốn pin.
        if (Date.now() - hb.tNoiCuoi > 120000) { hbDung(true); return; }
        // Trình duyệt tự ngắt (Android ngắt sau mỗi câu, máy tính ngắt khi im lâu): mở lại ngay, giữ phần đang chờ.
        setTimeout(chay, loi === 'network' ? 800 : 0);
      });
    }
    // Vừa tắt máy nghe bên kia: chờ một chút để máy nhả micro rồi mới nghe bên này.
    setTimeout(chay, tre || 0);
  }
  function hbDung(gui) {
    var ben = hb.ben; if (!ben) return;
    if (gui) hbGuiDoan(ben); else clearTimeout(hb.hen);
    hb.ben = null; hb.cho = ''; hb.kq = null; hb.tt = null;
    if (dangNghe === ben) dangNghe = null;
    dungNghe(true);
    $('nghe-' + ben).textContent = '';
    datNutMic();
  }
  function hbBam(b) {
    if (hb.ben === b) { hbDung(true); return; }
    var doi = !!hb.ben;
    if (doi) hbDung(true);
    hbNghe(b, doi ? 250 : 0);
  }

  ['vi', 'en'].forEach(function (b) {
    $('mic-' + b).onclick = function () {
      if (cheDoNghe === 'hai-ben') { hbBam(b); return; }
      if (cheDoNghe === 'bam') { bamNghe(b); return; }
      if (giuViet() && b === 'en' && tuDong.bat && tuDong.ben === 'en') { xongKhach(); return; }
      if (tuDong.bat && tuDong.ben === b) tatTuDong();
      else { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(b, true); }
    };
  });

  $('tn-chinh').onclick = function () {
    if (tuDong.bat) tatTuDong();
    else { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(tuDong.ben); }
  };
  document.querySelectorAll('#thanh-nghe [data-nghe]').forEach(function (x) {
    x.onclick = function () { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(x.dataset.nghe, true); };
  });

  // Chạm vào phía của mình (nửa màn hình hoặc cột trên máy tính) để máy nghe đúng tiếng của mình.
  // Máy nghe miễn phí mỗi lúc chỉ nghe một thứ tiếng: nghe nhầm tiếng thì ra câu vô nghĩa mà vẫn báo chắc chắn,
  // nên cần cách chọn nhanh, chọn một lần là giữ cho tới khi đổi (03/12/2026).
  document.querySelectorAll('#noi-chuyen .nua').forEach(function (n) {
    n.addEventListener('click', function (e) {
      if (cheDoNghe !== 'tu-dong' || e.target.closest('button, input, form, a')) return;
      var b = n.classList.contains('tren') ? 'en' : 'vi';
      if (tuDong.bat && tuDong.ben === b) return;
      if (coDocTo && !dangDoc) speechSynthesis.cancel();
      batTuDong(b, true);
    });
  });

  $('nut-ai').onclick = function () {
    if (AI.trangThai === 'loi') { aiBat(true); return; }
    aiBat(!AI.bat);
    thongBao(AI.bat ? 'Bật AI trên máy: lần đầu tải khoảng 150 MB' : 'Đã tắt AI trên máy');
  };
  $('nut-ai-chinh').onclick = function () { aiBat(AI.trangThai === 'loi' ? true : !AI.bat); };
  $('nut-bo-may').onclick = function () {
    if (BM.trangThai === 'san') { thongBao('Bộ dịch trên máy đang sẵn sàng: mất mạng thì tự dùng'); return; }
    if (BM.trangThai === 'loi') BM.hong = 0;
    thongBao(BM.trangThai === 'tai' ? 'Đang tải bộ dịch trên máy ' + BM.phan + '%' : 'Đang tải bộ dịch trên máy (một lần, khoảng ' + BM.mb + ' MB). Xong là dịch không giới hạn.');
    ghi('bebyo-bm-cho-tai', true);
    bmTai().catch(function () { thongBao('Máy này chưa chạy được bộ dịch trên máy'); });
  };

  function doiCachNghe(moi) {
    if (moi === cheDoNghe) return;
    tuDong.bat = false; bam.dung = true; dungNghe(true); dangNghe = null;
    cheDoNghe = moi; ghi('bebyo-cach-nghe-2', moi);
    document.querySelectorAll('[data-cach-nghe]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.cachNghe === moi)); });
    datNutMic();
  }
  document.querySelectorAll('[data-cach-nghe]').forEach(function (b) {
    b.setAttribute('aria-pressed', String(b.dataset.cachNghe === cheDoNghe));
    b.onclick = function () { doiCachNghe(b.dataset.cachNghe); };
  });
  $('nut-cach-nghe').onclick = function () {
    var moi = cheDoNghe === 'tu-dong' ? 'bam' : 'tu-dong';
    doiCachNghe(moi);
    if (moi === 'tu-dong' && NhanGiong) batTuDong('vi');
    thongBao(moi === 'tu-dong' ? 'Tự động nghe liên tục: cứ nói, máy tự dịch' : 'Bấm để nói, bấm lần nữa để dừng và dịch');
  };

  /* ===== Thuật ngữ ===== */
  function chuThuong(s) { return s.toLocaleLowerCase('vi'); }
  function thoat(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // Mỗi thuật ngữ có thể có nhiều cách nói ở cả hai thứ tiếng (cách nhau bằng |), cách đầu tiên là cách gọi chuẩn khi dịch.
  var boThuatNgu = {};
  // Cách nói chỉ mang nghĩa thuật ngữ khi đã chọn đúng chủ đề ("giỏ hàng" nhà đất là danh sách căn còn bán, đi chợ là giỏ đựng hàng;
  // "sau khi ăn trưa" không phải "after meals"; "đi hướng đông nam" không phải "south-east facing").
  var CHI_TRONG_NGANH = { 'giỏ hàng': 1, 'hóa đơn': 1, 'chụp phim': 1, 'sau ăn': 1, 'sau khi ăn': 1, 'trước ăn': 1, 'trước khi ăn': 1, 'hướng đông nam': 1, 'hướng đông bắc': 1, 'hướng tây nam': 1, 'hướng tây bắc': 1 };
  function cacThuatNgu(tu) {
    // Chưa chọn chủ đề mà Bebyo đã tự nhận ra chủ đề cuộc nói chuyện: dùng cả các cách nói chỉ đúng trong chủ đề đó.
    var tuNhan = tu === 'vi' && trangThai.nganh === 'xa-giao' ? chuDeCuoc() : '';
    var k = tu + '|' + trangThai.nganh + '|' + tuNhan;
    if (boThuatNgu[k]) return boThuatNgu[k];
    var nguon = [];
    // Tiếng Anh sang tiếng Việt: thuật ngữ tiếng Anh ít nhầm nghĩa nên dò cả mọi ngành (khách hỏi "pink book" ở chủ đề nào cũng phải ra "sổ hồng").
    if (tu === 'en') Object.keys(NGANH).forEach(function (n) { nguon = nguon.concat(NGANH[n].terms || []); });
    // Chưa chọn chủ đề (để "Xã giao", mặc định): dò thuật ngữ tiếng Việt của mọi chủ đề, trừ vài cách nói chỉ là thuật ngữ
    // trong đúng chủ đề của nó. 04/12/2026: trước đây chưa chọn chủ đề thì "nhà mẫu" bị dịch "sample house" thay vì "show unit".
    else if (trangThai.nganh === 'xa-giao') Object.keys(NGANH).forEach(function (n) {
      (NGANH[n].terms || []).forEach(function (t) {
        var vi = t[0].split('|').filter(function (x) { return n === 'xa-giao' || n === tuNhan || !CHI_TRONG_NGANH[chuThuong(x)]; }).join('|');
        if (vi) nguon.push([vi, t[1], t[2]]);
      });
    });
    else nguon = (NGANH[trangThai.nganh].terms || []).concat(NGANH['xa-giao'].terms || []);
    var ds = [];
    nguon.forEach(function (t) {
      var vis = t[0].split('|'), ens = t[1].split('|');
      (tu === 'vi' ? vis : ens).forEach(function (khoa) {
        ds.push({ khoa: khoa, re: new RegExp('(^|[^\\p{L}])' + thoat(chuThuong(khoa)) + '(?=$|[^\\p{L}])', 'u'), viChinh: vis[0], en: ens[0], vis: vis, ens: ens, ghiChu: t[2] });
      });
    });
    ds.sort(function (a, b) { return b.khoa.length - a.khoa.length; });
    return (boThuatNgu[k] = ds);
  }
  function timThuatNgu(cau, tu) {
    var thap = chuThuong(cau), gap = [], daGap = {};
    cacThuatNgu(tu).forEach(function (t) {
      if (daGap[t.en] || !t.re.test(thap)) return;
      // Chữ đã nằm trong một thuật ngữ dài hơn vừa gặp thì thôi ("nhổ răng khôn" đã gặp thì không tính riêng "răng khôn").
      var ngan = chuThuong(t.khoa);
      if (gap.some(function (g) { return chuThuong(g.khoa).indexOf(ngan) >= 0; })) return;
      gap.push(t); daGap[t.en] = 1;
    });
    return gap;
  }
  // Thay thuật ngữ bằng cách gọi chuẩn của ngôn ngữ đích trước khi dịch, để máy dịch giữ đúng thuật ngữ.
  function thayThuatNgu(cau, tu, gap) {
    gap.forEach(function (t) {
      var dich = tu === 'vi' ? t.en : t.viChinh;
      cau = cau.replace(new RegExp('(^|[^\\p{L}])' + thoat(t.khoa) + '(?=$|[^\\p{L}])', 'giu'), '$1' + dich);
    });
    return cau;
  }
  /* Giữ đúng số tiền, tên riêng, thuật ngữ khi dịch bằng bộ dịch trên máy (04/12/2026).
     Bộ dịch trên máy hay đổi sai: "50 triệu" thành "$50,000", "Zalo" thành "Kik". Trước khi dịch, thay các chỗ đó bằng [1], [2]...
     (đã thử: bộ dịch giữ nguyên các dấu này), dịch xong mới trả lại giá trị viết sẵn bằng ngôn ngữ đích. */
  var SO_VB = '(\\d{1,3}(?:[.,]\\d{3})+(?![.,]?\\d)|\\d+(?:[.,]\\d+)?)';
  var BAC_VI = { 'tỷ': 1e9, 'tỉ': 1e9, 'triệu': 1e6, 'nghìn': 1e3, 'ngàn': 1e3 };
  var BAC_EN = { billion: 1e9, bn: 1e9, million: 1e6, mn: 1e6, m: 1e6, thousand: 1e3, k: 1e3 };
  var KHONG_TIEN = '(?!\\s*(?:%|phần trăm|m2|m²|mét|km|năm|tháng|ngày|tuần|phòng|căn|tầng|người|lần|lượt|giờ|phút|tuổi|khách|hộ|lô|bệnh nhân|ca)(?![\\p{L}]))';
  var DUOI_VND = '(?:\\s*(?:đồng|vnđ|vnd|đ)(?![\\p{L}]))?';
  var TEN_RIENG = /(^|[^\p{L}])(Zalo ?Pay|Zalo|WhatsApp|Viber|Facebook|Messenger|Telegram|WeChat|Kakao ?Talk|Instagram|TikTok|YouTube|Gmail|Google Maps|Grab|Gojek|MoMo|VNPay|Shopee|Lazada|Tiki|Agoda|Airbnb|Bebyo)(?=$|[^\p{L}])/giu;
  function docSo(s) { return /^\d{1,3}(?:[.,]\d{3})+$/.test(s) ? +s.replace(/[.,]/g, '') : +s.replace(',', '.'); }
  function soGon(n, ng) { var s = String(Math.round(n * 1000) / 1000); return ng === 'vi' ? s.replace('.', ',') : s; }
  function soNhom(n, ng) {
    var p = String(Math.round(n * 100) / 100).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ng === 'vi' ? '.' : ',');
    return p.length > 1 ? p[0] + (ng === 'vi' ? ',' : '.') + p[1] : p[0];
  }
  function soCoBac(v, ng) {
    if (ng === 'en') return v >= 1e9 ? soGon(v / 1e9, 'en') + ' billion' : v >= 1e6 ? soGon(v / 1e6, 'en') + ' million' : soNhom(v, 'en');
    return v >= 1e9 ? soGon(v / 1e9, 'vi') + ' tỷ' : v >= 1e6 ? soGon(v / 1e6, 'vi') + ' triệu' : soNhom(v, 'vi');
  }
  function tienVND(v, ng) { return soCoBac(v, ng) + (ng === 'en' ? ' VND' : ' đồng'); }
  function tienUSD(v, ng) { return ng === 'en' ? '$' + (v >= 1e6 ? soCoBac(v, 'en') : soNhom(v, 'en')) : soCoBac(v, 'vi') + ' đô la'; }
  function baoVe(cau, tu) {
    var giu = [], den = KHAC[tu], s = cau;
    function dat(gt) { giu.push(gt); return '' + String.fromCharCode(0xE100 + giu.length - 1); }
    function thay(nguon, lam) { s = s.replace(new RegExp(nguon, 'giu'), lam); }
    if (tu === 'vi') {
      thay(SO_VB + '\\s*(tỷ|tỉ|triệu|nghìn|ngàn)?\\s*(?:đô la mỹ|đô la|đô|usd)(?![\\p{L}])', function (m, a, b) { return dat(tienUSD(docSo(a) * (b ? BAC_VI[b.toLowerCase()] : 1), den)); });
      thay('\\$\\s?' + SO_VB + '(?:\\s*(tỷ|tỉ|triệu|nghìn|ngàn)(?![\\p{L}]))?', function (m, a, b) { return dat(tienUSD(docSo(a) * (b ? BAC_VI[b.toLowerCase()] : 1), den)); });
      // "2 tỷ 500 triệu", "15 triệu 500 nghìn"
      thay(SO_VB + '\\s*(tỷ|tỉ|triệu)\\s*' + SO_VB + '\\s*(triệu|nghìn|ngàn)(?![\\p{L}])' + DUOI_VND, function (m, a, u, b, v) {
        var U = BAC_VI[u.toLowerCase()], V = BAC_VI[v.toLowerCase()];
        return V < U ? dat(tienVND(docSo(a) * U + docSo(b) * V, den)) : m;
      });
      // "2 tỷ 5" = 2,5 tỷ; "15 triệu 5" = 15,5 triệu
      thay(SO_VB + '\\s*(tỷ|tỉ|triệu|nghìn|ngàn)\\s*(\\d{1,3})(?!\\d|[.,]\\d)' + KHONG_TIEN + DUOI_VND, function (m, a, u, b) { return dat(tienVND((docSo(a) + +b / Math.pow(10, b.length)) * BAC_VI[u.toLowerCase()], den)); });
      // "3 tỷ", "3,2 tỷ đồng", "50 triệu", "15 nghìn" (không phải "3 triệu người")
      thay(SO_VB + '\\s*(tỷ|tỉ|triệu|nghìn|ngàn)(?![\\p{L}])' + KHONG_TIEN + DUOI_VND, function (m, a, u) { return dat(tienVND(docSo(a) * BAC_VI[u.toLowerCase()], den)); });
      thay(SO_VB + '\\s*(?:đồng|vnđ|vnd|đ)(?![\\p{L}])', function (m, a) { return dat(tienVND(docSo(a), den)); });
    } else {
      thay('\\$\\s?' + SO_VB + '(?:\\s*(billion|million|thousand|bn|mn|k|m)(?![\\p{L}]))?', function (m, a, b) { return dat(tienUSD(docSo(a) * (b ? BAC_EN[b.toLowerCase()] : 1), den)); });
      thay(SO_VB + '\\s*(billion|million|thousand|k)?\\s*(?:us dollars|dollars?|usd|bucks)(?![\\p{L}])', function (m, a, b) { return dat(tienUSD(docSo(a) * (b ? BAC_EN[b.toLowerCase()] : 1), den)); });
      thay(SO_VB + '\\s*(billion|million|thousand|k)?\\s*(?:vnd|vnđ|dong|đồng)(?![\\p{L}])', function (m, a, b) { return dat(tienVND(docSo(a) * (b ? BAC_EN[b.toLowerCase()] : 1), den)); });
      thay(SO_VB + '\\s*(billion|million|thousand)(?![\\p{L}])', function (m, a, b) { return dat(soCoBac(docSo(a) * BAC_EN[b.toLowerCase()], den)); });
    }
    // Thư điện tử, đường dẫn, số điện thoại: giữ nguyên.
    s = s.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/\S+|(?:\+?\d[\d .-]{7,}\d)/g, function (m) { return dat(m); });
    s = s.replace(TEN_RIENG, function (m, a, b) { return a + dat(b); });
    // Thuật ngữ: không giữ chỗ (đã thử 04/12/2026: giữ chỗ làm câu dịch cứng, sai ngữ pháp, như "Một trồng răng implant là bao nhiêu?").
    // Câu tiếng Việt để nguyên thuật ngữ tiếng Anh mà thayThuatNgu đã thay vào, bộ dịch tự ghép câu ("corner unit, sea view").
    // Câu tiếng Anh thì đổi thuật ngữ tiếng Việt đã thay vào trở lại tiếng Anh: bộ dịch hiểu câu tiếng Anh nguyên vẹn tốt hơn
    // ("Is the phí quản lý included" từng ra "Quản lý chi phí"); suaThuatNguVi sửa lại cách gọi chuẩn sau khi dịch.
    if (tu === 'en') {
      var daDoi = {};
      cacThuatNgu('en').forEach(function (t) {
        if (daDoi[t.viChinh]) return; daDoi[t.viChinh] = 1;
        s = s.replace(new RegExp('(^|[^\\p{L}])' + thoat(t.viChinh) + '(?=$|[^\\p{L}])', 'giu'), function (m, a) { return a + t.en; });
      });
    }
    s = s.replace(/([-])/g, function (m, c) { return '[' + (c.charCodeAt(0) - 0xE100 + 1) + ']'; });
    return { cau: s, giu: giu };
  }
  function traLai(kq, giu) {
    var gap = {};
    var ra = kq.replace(/(?:US\$|\$)\s*(\[\s*\d{1,2}\s*\])/g, '$1').replace(/\[\s*(\d{1,2})\s*\]/g, function (m, n) {
      var v = giu[+n - 1]; if (v === undefined) return m; gap[n] = 1; return v;
    });
    if (Object.keys(gap).length !== giu.length) return null;
    return ra.replace(/(VND|đồng|đô la|dollars?)(?:\s+\1)+(?![\p{L}])/giu, '$1').replace(/(VND|đồng)\s+(?:dollars?|đô la)(?![\p{L}])/giu, '$1').replace(/\s+/g, ' ').trim();
  }
  // Dịch một câu hay một cụm: đổi cách đọc, xưng hô, thuật ngữ trước khi dịch, sửa thuật ngữ và tiếng gọi sau khi dịch.
  function dichCau(cau, tu, gap) {
    var goc = chuanHoaNghe(cau, tu), den = KHAC[tu];
    gap = gap || timThuatNgu(goc, tu);
    var nen = tu === 'vi' ? themDauHoi(truocDichVi(chuanXungHo(goc)), goc) : goc;
    var ngan = tu === 'vi' ? dapNgan(nen) : '';
    if (ngan) return Promise.resolve(ngan);
    var sau = function (x) { return tu === 'en' ? lamMuotVi(suaThuatNguVi(goc, x)) : suaEn(goc, suaXungHoEn(goc, x)); };
    var sach = dich(nen, tu, den).then(sau);
    if (!gap.length) return sach;
    /* 05/12/2026: chấm dịch thật, chèn thuật ngữ tiếng đích vào giữa câu làm máy dịch rối ("How much is the đặt cọc" ra
       "Số tiền đặt pố"). Dịch câu sạch và câu có chèn thuật ngữ cùng lúc (nhanh như nhau), lấy bản giữ đúng nhiều thuật ngữ hơn;
       bằng nhau thì lấy câu sạch, đọc lên tự nhiên hơn. */
    var chen = thayThuatNgu(nen, tu, gap);
    if (chen === nen) return sach;
    var co = dich(chen, tu, den).then(sau);
    return Promise.all([sach.catch(function () { return null; }), co.catch(function () { return null; })]).then(function (r) {
      if (r[0] === null && r[1] === null) return sach;
      if (r[1] === null) return r[0];
      if (r[0] === null) return r[1];
      return diemThuatNgu(r[0], gap, den) >= diemThuatNgu(r[1], gap, den) ? r[0] : r[1];
    });
  }
  // Viết lại vài cách nói tiếng Việt mà máy dịch hay hiểu sai (chấm thật 05/12/2026):
  // "căn hộ mấy phòng ngủ" ra "which bedroom apartment"; "ngân hàng hỗ trợ vay" ra "the bank supports the loan".
  var TRUOC_VI = [
    [/(^|[^\p{L}])(căn hộ|căn)\s+mấy\s+phòng ngủ(?=$|[^\p{L}])/giu, '$1$2 có mấy phòng ngủ'],
    [/(^|[^\p{L}])ngân hàng hỗ trợ (?:cho )?vay(?=$|[^\p{L}])/giu, '$1ngân hàng cho vay'],
    [/(^|[^\p{L}])uống nước gì(?=$|[^\p{L}])/giu, '$1uống gì']
  ];
  function truocDichVi(x) { TRUOC_VI.forEach(function (p) { x = x.replace(p[0], p[1]); }); return x; }
  /* Câu hỏi có/không, câu hỏi đuôi ("căn này còn trống không em"): bỏ chữ xưng hô ở cuối rồi thì máy dịch hiểu thành câu kể
     ("This apartment is still empty", chấm thật 05/12/2026). Câu gốc có chữ hỏi ở cuối thì thêm dấu "?" trước khi dịch.
     Chỉ chiều Việt sang Anh: câu tiếng Anh thêm "?" lại dịch kém hơn ("có thể mua một căn hộ ở đây?" thay vì "... không"). */
  var VI_KHONG_PHAI_HOI = /(?:bất cứ|bất kỳ|bất kì)\s+(?:\S+\s+)?(?:gì|nào|ai|đâu)(?:\s+\S+)?$|(?:không|chẳng|chả)\s+(?:có\s+)?(?:\S+\s+)?(?:gì|ai|nào)$/;
  function laCauHoiVi(goc) {
    var s = chuThuong(String(goc || '')).replace(/\s+/g, ' ').trim();
    if (/\?$/.test(s)) return true;
    s = s.replace(/[.!;:…]+$/, '').trim();
    return VI_HOI.test(s) && !VI_KHONG_HOI.test(s) && !VI_PHU_DINH.test(s) && !VI_KHONG_PHAI_HOI.test(s) && !VI_LUNG.test(s);
  }
  function themDauHoi(nen, goc) { return /[.!?…;:,]\s*$/.test(nen) || !laCauHoiVi(goc) ? nen : nen.replace(/\s*$/, '?'); }
  /* Câu đáp ngắn: máy dịch dịch từng chữ ("dạ không ạ" còn "Không" ra "Are not", "Có" ra "Have", "Không có" ra "Do not have",
     chấm thật 05/12/2026). Bỏ "dạ", "ạ", tiếng gọi rồi mà chỉ còn câu đáp ngắn thì dùng bản dịch sẵn, đúng trong mọi tình huống. */
  var DAP_NGAN = { 'không': 'No.', 'không có': 'No.', 'không phải': 'No.', 'có': 'Yes.', 'có chứ': 'Yes, of course.', 'vâng': 'Yes.', 'dạ': 'Yes.',
    'dạ vâng': 'Yes.', 'vâng ạ': 'Yes.', 'ừ': 'Yes.', 'được': 'Okay.', 'được rồi': 'Okay.', 'rồi': 'Yes, already.', 'có rồi': 'Yes, already.',
    'xong rồi': "It's done.", 'chưa': 'Not yet.', 'chưa có': 'Not yet.', 'đúng': "That's right.", 'đúng rồi': "That's right.", 'đúng vậy': "That's right.",
    'không sao': 'No problem.', 'không sao đâu': 'No problem.', 'không có gì': "It's nothing.", 'không có gì đâu': "It's nothing." };
  function dapNgan(nen) {
    var s = chuThuong(String(nen || '')).replace(/[.!?…,]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (DAP_NGAN[s]) return DAP_NGAN[s];
    // Chọn "Giữ nguyên" cách xưng hô thì "dạ", "ạ", tiếng gọi còn nguyên: bỏ đi rồi tra lại ("dạ không ạ", "rồi anh").
    s = s.replace(/(?:\s+(?:ạ|nhé|nha|ha|anh|chị|em|bạn|ông|bà|cô|chú|quý khách))+$/, '').replace(/^(?:dạ|thưa(?:\s+(?:anh|chị|em|bạn|ông|bà|cô|chú|quý khách))?)\s+(?=\S)/, '');
    return DAP_NGAN[s] || '';
  }
  // Sửa bản tiếng Anh theo câu gốc: "nhà mẫu" luôn là "show unit".
  var SUA_VI_EN = [
    [/nhà mẫu|căn hộ mẫu|căn mẫu/i, /\b(?:model house|model apartment|sample house|sample apartment|unit show|show house)\b/gi, 'show unit'],
    [/cho thuê/i, /\bIf you rent,/g, 'If you rent it out,']
  ];
  function suaEn(goc, x) { SUA_VI_EN.forEach(function (p) { if (p[0].test(goc)) x = x.replace(p[1], p[2]); }); return x; }
  // Cách viết khác vẫn đúng nghĩa của thuật ngữ ở bản dịch (để không chê nhầm câu sạch).
  var DONG_NGHIA = { handover: ['hand over', 'handed over', 'hand-over'], apartment: ['flat', 'unit'], 'parking space': ['parking', 'car park'],
    'show unit': ['show flat', 'model unit', 'model apartment', 'sample apartment'], 'basic furnishings': ['basic furniture'],
    'căn hộ': ['căn'], 'nhà mẫu': ['căn hộ mẫu'], 'tiến độ thanh toán': ['lịch thanh toán'], 'chỗ đậu xe': ['chỗ đỗ xe', 'bãi đỗ xe', 'chỗ để xe'] };
  function diemThuatNgu(x, gap, den) {
    var thap = chuThuong(x), d = 0;
    gap.forEach(function (t) {
      var ds = (den === 'en' ? t.ens : t.vis) || [den === 'en' ? t.en : t.viChinh];
      ds = ds.concat.apply(ds, ds.map(function (k) { return DONG_NGHIA[chuThuong(k)] || []; }));
      if (ds.some(function (k) { return thap.indexOf(chuThuong(k)) >= 0; })) d++;
    });
    // Câu dịch còn sót chữ của tiếng nguồn (máy dịch không hiểu chữ đã chèn) thì trừ điểm.
    if (den === 'vi' && /\b(?:the|is|and|of|for|with)\b/i.test(x)) d -= 2;
    return d;
  }
  /* Làm mượt câu tiếng Việt dịch từ tiếng Anh (05/12/2026): máy dịch hay dịch từng chữ, đọc lên nghe "Tây".
     Khách nói "you" là nói với người bán: người bán xưng "em" (Cài đặt mặc định) thì gọi là "em" cho tự nhiên. */
  var MUOT_VI = [
    [/^Hãy để tôi\b/u, 'Để tôi'], [/(^|[^\p{L}])quay lại với (bạn|anh|chị|em)(?=$|[^\p{L}])/gu, '$1báo lại $2'],
    [/(^|[^\p{L}])liên lạc lại với (bạn|anh|chị|em)(?=$|[^\p{L}])/gu, '$1báo lại $2'],
    [/có được bao gồm trong/gu, 'có bao gồm trong'], [/được bao gồm trong/gu, 'đã gồm trong'],
    [/(^|[^\p{L}])nói chuyện với vợ tôi(?=$|[^\p{L}])/gu, '$1bàn với vợ'], [/(^|[^\p{L}])nói chuyện với chồng tôi(?=$|[^\p{L}])/gu, '$1bàn với chồng'],
    [/(^|[^\p{L}])vào ngày mai(?=$|[^\p{L}])/gu, '$1ngày mai'], [/(^|[^\p{L}])vào chiều nay(?=$|[^\p{L}])/gu, '$1chiều nay'],
    [/(^|[^\p{L}])vào sáng nay(?=$|[^\p{L}])/gu, '$1sáng nay'], [/(^|[^\p{L}])vào tối nay(?=$|[^\p{L}])/gu, '$1tối nay'],
    [/(^|[^\p{L}])Điều đó nghe có vẻ tuyệt vời(?=$|[^\p{L}])/gu, '$1Nghe hay quá'], [/(^|[^\p{L}])Nghe có vẻ tuyệt vời(?=$|[^\p{L}])/gu, '$1Nghe hay quá'],
    [/(^|[^\p{L}])số tiền đặt cọc(?=$|[^\p{L}])/giu, '$1tiền đặt cọc'],
    [/(^|[^\p{L}])(nhưng|mà) nó (hơi|rất|khá|quá)(?=$|[^\p{L}])/gu, '$1$2 $3'],
    [/(^|[^\p{L}])suy nghĩ về nó(?=$|[^\p{L}])/gu, '$1suy nghĩ thêm'],
    [/^Điều gì (?:sẽ )?xảy ra nếu (.+?)\?$/u, 'Nếu $1 thì sao?']
  ];
  function lamMuotVi(x) {
    MUOT_VI.forEach(function (p) { x = x.replace(p[0], p[1]); });
    if (trangThai.xungHo === 'em') x = x.replace(/(^|[^\p{L}])(bạn|Bạn)(?!\s+(?:bè|gái|trai|thân|học|cùng|đời|bạn|của tôi|tôi)(?=$|[^\p{L}]))(?=$|[^\p{L}])/gu, function (m, a, b) {
      // "các bạn" (nói với nhiều người) giữ nguyên.
      if (/các\s*$/u.test(a)) return m;
      return a + (b === 'Bạn' ? 'Em' : 'em');
    }).replace(/(^|[^\p{L}])các em(?=$|[^\p{L}])/gu, '$1các bạn');
    x = x.replace(/\s{2,}/g, ' ').trim();
    return x.charAt(0).toLocaleUpperCase('vi') + x.slice(1);
  }

  /* ===== Dịch (miễn phí) ===== */
  // Nhớ các câu đã dịch để không tốn lượt dịch khi nói lại câu cũ.
  var boNho = doc('bebyo-nho2', {});
  function nhoLai(khoa, kq) {
    boNho[khoa] = kq;
    var ks = Object.keys(boNho);
    if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete boNho[k]; });
    ghi('bebyo-nho2', boNho);
  }

  // Chia câu dài thành các đoạn ngắn (dịch vụ miễn phí chỉ nhận đoạn ngắn).
  function chiaDoan(cau, toiDa) {
    if (cau.length <= toiDa) return [cau];
    var manh = cau.match(/[^.!?。;]+[.!?。;]*\s*/g) || [cau], doan = [], hien = '';
    manh.forEach(function (m) {
      if (m.length > toiDa) {
        (m.match(/[^,]+,?\s*/g) || [m]).forEach(function (p) {
          while (p.length > toiDa) { doan.push(p.slice(0, toiDa)); p = p.slice(toiDa); }
          if ((hien + p).length > toiDa) { if (hien) doan.push(hien); hien = p; } else hien += p;
        });
      } else if ((hien + m).length > toiDa) { if (hien) doan.push(hien); hien = m; }
      else hien += m;
    });
    if (hien) doan.push(hien);
    return doan.map(function (d) { return d.trim(); }).filter(Boolean);
  }

  function choGiay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function layCoHen(url, ms) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var h = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { clearTimeout(h); return r; }, function (e) { clearTimeout(h); throw e; });
  }

  // Chỉ lấy máy dịch (mt=1&onlyprivate=1), không lấy câu người khác góp vào kho chung vì hay sai hẳn nghĩa
  // (ví dụ "Xin chào anh" từng ra "Mr. Steven Richard?"). Máy dịch không trả lời thì mới dùng kho chung.
  function dichMyMemory(doan, tu, den) {
    return dichMyMemory0(doan, tu, den, '&mt=1&onlyprivate=1').catch(function (e) {
      if (e.hetLuot || e.message !== 'trong') throw e;
      return dichMyMemory0(doan, tu, den, '');
    });
  }
  function dichMyMemory0(doan, tu, den, them) {
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(doan) + '&langpair=' + tu + '|' + den + them, t0 = performance.now();
    return layCoHen(url, henCho('mm', 6000, 2500)).then(function (r) { return r.json(); }).then(function (j) {
      ghiToc('mm', performance.now() - t0);
      var kq = j && j.responseData ? String(j.responseData.translatedText || '') : '';
      if (j && j.quotaFinished || /MYMEMORY WARNING|USED ALL AVAILABLE FREE/i.test(kq)) { var e = new Error('het-luot'); e.hetLuot = true; throw e; }
      if (j && +j.responseStatus === 200 && !kq) throw new Error('trong');
      if (!j || +j.responseStatus !== 200 || !kq) throw new Error('dich');
      demChuMM(doan.length);
      var t = document.createElement('textarea'); t.innerHTML = kq; return t.value;
    });
  }

  /* Dịch chính (04/12/2026): Google dịch qua mạng, trả lời khoảng 0,2 giây (MyMemory khoảng 1,1–1,4 giây).
     Chủ dự án: thanh "Đang dịch…" còn quá chậm, cần mạng cũng được. */
  // Google hỏng gần đây (có mạng chặn kiểu kết nối nhanh của Google): một phút sau đó hỏi Google và MyMemory cùng lúc.
  var ggHong = 0;
  // Google dịch sai cách nói gọn số tiền ("3 tỷ 2" ra "3 billion 2", "50 triệu" ra "50 million" thiếu VND): viết lại cho rõ trước khi gửi.
  function tienRoVi(s) {
    return s.replace(new RegExp(SO_VB + '\\s*(tỷ|tỉ|triệu)\\s*(\\d{1,3})(?!\\d|[.,]\\d)(?!\\s*(?:tỷ|tỉ|triệu|nghìn|ngàn|trăm)(?![\\p{L}]))' + KHONG_TIEN, 'giu'), function (m, a, u, b) { return a + ',' + b + ' ' + u; })
      .replace(new RegExp(SO_VB + '\\s*(tỷ|tỉ|triệu)(?![\\p{L}])' + KHONG_TIEN + '(?!\\s*(?:\\d|đồng|vnđ|vnd|đ|đô|usd)(?![\\p{L}]))', 'giu'), function (m) { return m + ' đồng'; });
  }
  function dichGoogle(doan, tu, den) {
    if (tu === 'vi') doan = tienRoVi(doan);
    var url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + tu + '&tl=' + den + '&q=' + encodeURIComponent(doan), t0 = performance.now();
    return layCoHen(url, henCho('gg', 4000, 1500)).then(function (r) {
      if (!r.ok) throw new Error('gg-' + r.status);
      return r.json();
    }).catch(function (e) { ggHong = Date.now(); throw e; }).then(function (j) {
      var kq = j && Array.isArray(j[0]) ? j[0].map(function (x) { return x && x[0] || ''; }).join('') : '';
      if (!kq.trim()) throw new Error('trong');
      ghiToc('gg', performance.now() - t0);
      return kq.trim();
    });
  }

  // Dự phòng: bộ dịch có sẵn trong Chrome máy tính (chạy ngay trên máy, miễn phí, không cần mạng).
  var boDichMay = {};
  function voiHen(p, ms) {
    return Promise.race([p, new Promise(function (_, loi) { setTimeout(function () { loi(new Error('qua-lau')); }, ms); })]);
  }
  function dichTrenMay(doan, tu, den) {
    return voiHen(dichTrenMay0(doan, tu, den), 6000).catch(function (e) { delete boDichMay[tu + den]; throw e; });
  }
  function dichTrenMay0(doan, tu, den) {
    if (!('Translator' in self)) return Promise.reject(new Error('khong-co'));
    var k = tu + den;
    var p = boDichMay[k] || (boDichMay[k] = self.Translator.availability({ sourceLanguage: tu, targetLanguage: den }).then(function (a) {
      if (a !== 'available') throw new Error('khong-co');
      return self.Translator.create({ sourceLanguage: tu, targetLanguage: den });
    }));
    return p.then(function (t) { return t.translate(doan); }, function (e) { delete boDichMay[k]; throw e; });
  }

  /* ===== Bộ dịch trên máy, không giới hạn lượt (04/12/2026, chủ dự án: phải dùng thoải mái mới trải nghiệm được) =====
     Hết lượt dịch miễn phí qua mạng thì tự chuyển sang bộ dịch chạy ngay trên máy (dich-may.js, envit5 của VietAI):
     tải một lần khoảng 320 MB, sau đó dịch không giới hạn, mất mạng vẫn dịch, câu nói không gửi đi đâu.
     Tự tải trước khi đã dùng quá nửa lượt trong ngày (nếu không dùng dữ liệu di động), hoặc ngay khi hết lượt (mọi mạng). */
  var BM = { trangThai: 'chua', phan: 0, mb: 320, tho: null, cho: {}, so: 0, hua: null, hong: 0 };
  function bmBao() {
    var n = $('nut-bo-may');
    if (n) {
      n.querySelector('.gt').textContent = BM.trangThai === 'san' ? 'Sẵn sàng' : BM.trangThai === 'tai' ? 'Đang tải ' + BM.phan + '%' : BM.trangThai === 'loi' ? 'Chưa chạy được' : 'Bấm để tải';
      n.setAttribute('aria-pressed', String(BM.trangThai === 'san'));
    }
    if (BM.trangThai === 'tai') document.querySelectorAll('.dang-dich').forEach(function (x) {
      x.textContent = x.getAttribute('data-ng') === 'en' ? 'Loading the on-device translator ' + BM.phan + '%…' : 'Đang tải bộ dịch trên máy ' + BM.phan + '% (chỉ một lần)…';
    });
  }
  function bmTai() {
    if (BM.hua) return BM.hua;
    if (BM.hong >= 2) return Promise.reject(new Error('bo-may'));
    BM.trangThai = 'tai'; BM.phan = 0; bmBao();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    var p = BM.hua = new Promise(function (ok, hong) {
      try { BM.tho = new Worker('dich-may.js', { type: 'module' }); } catch (e) { hong(e); return; }
      BM.tho.onmessage = function (ev) {
        var m = ev.data || {};
        if (m.lenh === 'tien-do') { BM.phan = m.phan; if (m.mb) BM.mb = m.mb; bmBao(); }
        else if (m.lenh === 'san') { BM.trangThai = 'san'; ghi('bebyo-bm-da-tai', true); bmBao(); ok(); thongBao('Bộ dịch trên máy đã sẵn sàng: dịch không giới hạn, mất mạng vẫn dịch'); }
        else if (m.lenh === 'loi') hong(new Error(m.loi));
        else if (m.lenh === 'xong') {
          var c = BM.cho[m.id]; if (!c) return; delete BM.cho[m.id];
          if (m.loi) c[1](new Error(m.loi)); else c[0](m.kq);
        }
      };
      BM.tho.onerror = function () { hong(new Error('bo-may')); };
      BM.tho.postMessage({ lenh: 'tai' });
    });
    p.catch(function () {
      if (BM.hua !== p) return;
      BM.hong++; BM.trangThai = 'loi'; BM.hua = null;
      if (BM.tho) { BM.tho.terminate(); BM.tho = null; }
      Object.keys(BM.cho).forEach(function (k) { BM.cho[k][1](new Error('bo-may')); delete BM.cho[k]; });
      bmBao();
    });
    return p;
  }
  function bmGoi(cau, tu) {
    return bmTai().then(function () {
      return new Promise(function (ok, hong) { var id = ++BM.so; BM.cho[id] = [ok, hong]; BM.tho.postMessage({ lenh: 'dich', id: id, cau: cau, tu: tu }); });
    });
  }
  function dichBoMay(doan, tu, den) {
    var bv = baoVe(doan, tu);
    return bmGoi(bv.cau, tu).then(function (kq) {
      var ra = bv.giu.length ? traLai(kq, bv.giu) : kq;
      if (ra) return gonBoMay(ra, den);
      // Bộ dịch làm mất chỗ giữ: dịch lại, lần này viết thẳng số tiền, tên riêng (đã ở ngôn ngữ đích) vào câu,
      // không dịch lại câu gốc vì câu gốc hay bị đổi sai ("Zalo" thành "Kik"). Agent kiểm lỗi vẫn so con số sau đó.
      var thang = bv.cau.replace(/\[(\d{1,2})\]/g, function (m, n) { return bv.giu[+n - 1] || m; });
      return bmGoi(thang, tu).then(function (x) { return gonBoMay(x, den); });
    });
  }
  // Bộ dịch trên máy hay viết "two - bedroom", "9: 00": gộp lại cho gọn.
  function gonBoMay(s, den) {
    s = s.replace(/(\d): (\d{2})(?!\d)/g, '$1:$2');
    if (den === 'en') s = s.replace(/([\p{L}\d]) - (?=[\p{L}\d])/gu, '$1-');
    return s;
  }
  // Dịch không cần mạng: bộ dịch có sẵn trong Chrome máy tính, rồi tới bộ dịch trên máy của Bebyo.
  // choTai: được phép tải bộ dịch trên máy nếu chưa có (hết lượt thì được; mạng chập chờn thì chỉ dùng khi đã tải sẵn).
  function dichNoiBo(doan, tu, den, choTai) {
    return dichTrenMay(doan, tu, den).catch(function (e) {
      if (BM.trangThai === 'san' || (choTai && BM.trangThai !== 'loi')) return dichBoMay(doan, tu, den);
      throw e;
    });
  }
  function mangThoaiMai() { var c = navigator.connection; return !c || (!c.saveData && c.type !== 'cellular'); }
  // Chỉ dùng bộ dịch trên máy khi người dùng đã tự bấm tải trong Cài đặt (04/12/2026: Bebyo dịch qua mạng, không tự tải 320 MB nữa,
  // tải ngầm làm nghẽn mạng đúng lúc cần dịch nhanh).
  function duocTaiBoMay() { return BM.trangThai !== 'loi' && (BM.trangThai !== 'chua' || doc('bebyo-bm-da-tai', false) || doc('bebyo-bm-cho-tai', false)); }
  function demChuMM(n) {
    var d = doc('bebyo-mm-chu', {}); if (d.ngay !== homNay()) d = { ngay: homNay(), chu: 0 };
    d.chu += n; ghi('bebyo-mm-chu', d);
  }

  // Dịch chính: Microsoft Azure Translator qua máy chủ nhỏ của Bebyo trên Cloudflare (chìa khóa nằm trên máy chủ,
  // mã ở may-chu-dich/worker.js). Gói miễn phí 2 triệu chữ mỗi tháng, hết thì tự dừng, không trừ tiền (03/12/2026).
  // Chưa có địa chỉ máy chủ thì dùng thẳng dịch miễn phí.
  var MAY_CHU_DICH = '';
  function diaChiMayChu() { return doc('bebyo-may-chu-dich', '') || MAY_CHU_DICH; }
  function dichAzure(doan, tu, den) {
    var url = diaChiMayChu();
    if (!url) return Promise.reject(new Error('khong-co'));
    var ctl = 'AbortController' in window ? new AbortController() : null, t0 = performance.now();
    var h = setTimeout(function () { if (ctl) ctl.abort(); }, henCho('azure', 5000, 2500));
    // Gửi dạng chữ thường để trình duyệt không phải hỏi trước máy chủ (nhanh hơn một lượt).
    return fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ q: doan, from: tu, to: den }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().then(function (j) { clearTimeout(h); if (!r.ok || !j || !j.text) throw new Error(j && j.loi || 'may-chu'); ghiToc('azure', performance.now() - t0); return j.text; }); }, function (e) { clearTimeout(h); throw e; });
  }
  // MyMemory hết lượt trong ngày thì nhớ lại, không hỏi nữa cho tới hôm sau.
  function homNay() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function mmHetLuot() { return doc('bebyo-het-luot', '') === homNay(); }
  function loiHetLuot() { var e = new Error('het-luot'); e.hetLuot = true; return e; }

  /* Tự thích ứng với mạng (04/12/2026): đo thời gian trả lời của từng nơi dịch ngay trên máy người dùng.
     - Thời gian chờ tối đa tự co giãn theo mạng (mạng tốt thì bỏ cuộc sớm, hỏi lại; mạng chậm thì chờ lâu hơn).
     - Một lần hỏi chậm bất thường thì hỏi thêm nơi dự phòng cùng lúc, nơi nào trả lời trước dùng nơi đó
       (cách các hãng lớn làm để không bị một lần mạng nghẽn kéo chậm cả cuộc nói chuyện). */
  var TOC = {};
  // Giữ 15 lần đo gần nhất. Giờ hỏi lại tính theo lần đo ở giữa (trung vị), nên vài lần nghẽn mạng không kéo giờ hỏi lại lên cao
  // (trước đây tính trung bình: mạng chập chờn thì cứ chờ gần 2,5 giây mới hỏi lại). Mạng chậm thật lâu dài thì số đo tăng theo.
  function ghiToc(noi, ms) { var a = TOC[noi] || (TOC[noi] = []); a.push(ms); if (a.length > 15) a.shift(); }
  function phanVi(noi, p) { var a = (TOC[noi] || []).slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0; }
  function henCho(noi, macDinh, toiThieu) { var a = TOC[noi]; return a && a.length >= 3 ? Math.round(Math.max(toiThieu, Math.min(macDinh, phanVi(noi, 0.9) * 2 + 500))) : macDinh; }
  function henHoiThem(noi, macDinh) { var a = TOC[noi]; return a && a.length >= 3 ? Math.round(Math.max(500, Math.min(3000, phanVi(noi, 0.5) * 1.6 + 200))) : macDinh; }
  // Chạy a; quá "doi" mili giây chưa xong (hoặc a lỗi) thì chạy thêm b; lấy kết quả đến trước, cả hai lỗi mới báo lỗi.
  function chayDua(a, b, doi) {
    return new Promise(function (ok, hong) {
      var xong = false, dangChay = 1, daChayB = false, loi = null, h;
      function chayB() { if (xong || daChayB) return; daChayB = true; clearTimeout(h); dangChay++; b().then(thanh, that); }
      function thanh(x) { if (!xong) { xong = true; clearTimeout(h); ok(x); } }
      function that(e) {
        if (!loi || (e && e.hetLuot)) loi = e;
        dangChay--;
        if (!daChayB) chayB();
        else if (dangChay === 0 && !xong) { xong = true; hong(loi); }
      }
      h = setTimeout(chayB, doi);
      a().then(thanh, that);
    });
  }
  function dichMotDoan(doan, tu, den) {
    if (!diaChiMayChu()) return dichMienPhi(doan, tu, den);
    return chayDua(function () { return dichAzure(doan, tu, den); }, function () { return dichMienPhi(doan, tu, den); }, henHoiThem('azure', 1500));
  }
  function dichMienPhi(doan, tu, den) {
    var mm = function () {
      if (mmHetLuot()) return Promise.reject(loiHetLuot());
      return dichMyMemory(doan, tu, den).catch(function (e) { if (e.hetLuot) ghi('bebyo-het-luot', homNay()); throw e; });
    };
    var gg = function () { return dichGoogle(doan, tu, den); };
    // Hỏi Google trước; quá chậm so với thường lệ hay lỗi thì hỏi thêm MyMemory, bên nào trả lời trước dùng bên đó.
    // Cả hai không được thì hỏi lại Google một lần, rồi mới tới bộ dịch trên máy (chỉ khi có sẵn).
    return chayDua(gg, mm, Date.now() - ggHong < 60000 ? 0 : henHoiThem('gg', 900))
      .catch(function (e) { return choGiay(200).then(gg).catch(function () { throw e; }); })
      .catch(function (e) { return dichNoiBo(doan, tu, den, duocTaiBoMay()).catch(function () { throw e; }); });
  }

  var dangDichDo = {};
  function dich(cau, tu, den) {
    cau = cau.replace(/\s+/g, ' ').trim();
    var khoa = tu + '|' + den + '|' + cau;
    if (boNho[khoa]) return Promise.resolve(boNho[khoa]);
    if (dangDichDo[khoa]) return dangDichDo[khoa];
    var p = dich0(cau, tu, den, khoa);
    dangDichDo[khoa] = p;
    p.then(function () { delete dangDichDo[khoa]; }, function () { delete dangDichDo[khoa]; });
    return p;
  }
  function dich0(cau, tu, den, khoa) {
    if (navigator.onLine === false) return dichNoiBo(cau, tu, den, false).catch(function () { throw new Error('mat-mang'); });
    // Câu dài: dịch các đoạn cùng lúc (trước đây lần lượt từng đoạn).
    return Promise.all(chiaDoan(cau, 450).map(function (d) { return dichMotDoan(d, tu, den); })).then(function (kq) {
      var x = kq.join(' ').replace(/\s+/g, ' ').trim();
      nhoLai(khoa, x); return x;
    });
  }

  // Máy dịch đôi khi dịch từng chữ thuật ngữ tiếng Anh ("pink book" thành "cuốn sách màu hồng"): sửa về cách gọi chuẩn.
  var SUA_EN_VI = [
    [/pink book/i, /(cuốn |quyển )?(sách|sổ) (màu )?hồng/gi, 'sổ hồng'],
    [/red book/i, /(cuốn |quyển )?(sách|sổ) (màu )?đỏ/gi, 'sổ đỏ'],
    [/floor ?plans?/i, /sơ đồ (sàn|tầng)( nhà)?/gi, 'mặt bằng'],
    [/dental implants?/i, /cấy ghép nha khoa/gi, 'trồng răng implant'],
    [/mortgage/i, /thế chấp ngân hàng/gi, 'vay ngân hàng'],
    [/\bgym\b/i, /phòng tập thể dục/gi, 'phòng gym'],
    [/floor ?plans?/i, /mặt bằng tầng(?!\s*\d)/gi, 'mặt bằng'],
    [/payment (?:schedule|plan)/i, /lịch(?: trình)? thanh toán/gi, 'tiến độ thanh toán'],
    [/pay(?:ing)? in full/i, /thanh toán đầy đủ/gi, 'thanh toán một lần']
  ];
  function suaThuatNguVi(goc, kq) {
    SUA_EN_VI.forEach(function (x) { if (x[0].test(goc)) kq = kq.replace(x[1], function (m) { return /^[A-ZĐ]/.test(m) ? x[2].charAt(0).toUpperCase() + x[2].slice(1) : x[2]; }); });
    return kq;
  }

  /* ===== Agent kiểm lỗi ===== */
  /* Đọc các con số trong câu ra giá trị thật để so sánh hai bên:
     "2 tỷ 5" = "2,5 tỷ" = "2.5 billion" = 2500000000; "15 nghìn" = "15,000"; "1.500.000" = "1,500,000". */
  var NHAN = { 'tỷ': 1e9, 'tỉ': 1e9, 'billion': 1e9, 'bn': 1e9, 'triệu': 1e6, 'million': 1e6, 'nghìn': 1e3, 'ngàn': 1e3, 'thousand': 1e3 };
  var SO_CHU = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  var DV = 'tỷ|tỉ|triệu|nghìn|ngàn|billion|bn|million|thousand';
  var SAU_DV = '(?!\\d)(?!\\s*(?:' + DV + '|%|m2|m²|mét|năm|tháng|ngày|phòng|căn|tầng|người|lần|giờ|phút))';
  /* Bản dịch tiếng Việt hay viết số nhỏ bằng chữ ("two bedroom" thành "hai phòng ngủ", "three billion" thành "ba tỷ").
     Chỉ đọc ở bản dịch (thêm số ở bản dịch chỉ bớt cảnh báo, không gây báo nhầm), và chỉ khi đứng trước từ chỉ đơn vị đếm
     ("năm nay", "ba mẹ" không phải số). */
  var SO_VI = { 'mười một': 11, 'mười hai': 12, 'mười ba': 13, 'mười bốn': 14, 'mười lăm': 15, 'mười sáu': 16, 'mười bảy': 17, 'mười tám': 18, 'mười chín': 19, 'mười': 10, 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'năm': 5, 'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9 };
  var CHU_SO_VI = 'mười một|mười hai|mười ba|mười bốn|mười lăm|mười sáu|mười bảy|mười tám|mười chín|mười|một|hai|ba|bốn|năm|sáu|bảy|tám|chín';
  var RE_SO_VI_SAU = new RegExp('(^|[^\\p{L}])(tầng|lầu|phòng|số|lô|tòa|block|khu|tháp|căn)\\s+(' + CHU_SO_VI + ')(?![\\p{L}])', 'gu');
  var RE_SO_VI = new RegExp('(^|[^\\p{L}])(' + CHU_SO_VI + ')(?=\\s+(?:tỷ|tỉ|triệu|nghìn|ngàn|trăm|phòng|căn|tầng|người|lần|ngày|tháng|năm|giờ|tiếng|phút|tuần|đêm|buổi|chiếc|cái|lô|tòa|mét|suất|chỗ|xe|vé|món|ly|cốc|chai|viên|liều|đợt|kỳ|bước|phần|mặt|hướng|bên|loại|mẫu|gói|răng|lượt|bé|trẻ|con)(?![\\p{L}]))', 'gu');
  /* "one" hay là đại từ ("which one", "this one", "one of them"): ở câu gốc chỉ coi là số khi đứng trước từ chỉ số lượng, đơn vị. */
  var RE_ONE = /\bone(?=[\s-]+(?:billion|bn|million|thousand|hundred|bed(?:room)?s?|rooms?|units?|apartments?|flats?|villas?|houses?|floors?|stor(?:ey|y|ies)|levels?|years?|months?|weeks?|days?|nights?|hours?|minutes?|people|persons?|adults?|child(?:ren)?|kids?|times?|teeth|tooth|implants?|crowns?|tablets?|pills?|doses?|tickets?|cars?|bathrooms?|baths?|parking|lots?|plots?|blocks?|towers?|buildings?|installments?|instalments?|payments?|percent|square|sq|m2|meters?|metres?|km|dollars?|usd|dong|vnd)\b)/g;
  function giaTri(s, laBanDich) {
    s = ' ' + s.toLocaleLowerCase('vi') + ' ';
    if (laBanDich) s = s.replace(RE_SO_VI, function (m, a, b) { return a + SO_VI[b]; }).replace(RE_SO_VI_SAU, function (m, a, t, b) { return a + t + ' ' + SO_VI[b]; });
    s = s.replace(laBanDich ? /\bone\b/g : RE_ONE, '1');
    s = s.replace(/\b(zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, function (m) { return SO_CHU[m]; });
    // Dấu ngăn hàng nghìn (đứng trước đúng 3 chữ số) thì bỏ, dấu còn lại là dấu thập phân.
    s = s.replace(/(\d)[.,](?=\d{3}(?!\d))/g, '$1').replace(/(\d)[.,](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.');
    var ds = [];
    function lay(re, tinh) { s = s.replace(re, function () { ds.push(tinh.apply(null, arguments)); return ' '; }); }
    // "2 tỷ 500 triệu", "3 billion 200 million", "15 triệu 500 nghìn"
    s = s.replace(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + DV + ')\\s*(?:and\\s+|,\\s*)?(\\d+(?:\\.\\d+)?)\\s*(' + DV + ')(?![\\p{L}])', 'gu'), function (m, a, u, b, v) {
      if (NHAN[u] > NHAN[v]) ds.push(+a * NHAN[u] + +b * NHAN[v]); else ds.push(+a * NHAN[u], +b * NHAN[v]);
      return ' ';
    });
    // "2 tỷ 5", "15 triệu 500"
    lay(new RegExp('(\\d+)\\s*(tỷ|tỉ|triệu|nghìn|ngàn)\\s*(\\d{1,3})' + SAU_DV, 'g'), function (m, a, u, b) { return (+a + +b / Math.pow(10, b.length)) * NHAN[u]; });
    // "3 tỷ", "2.5 billion"
    lay(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + DV + ')(?![\\p{L}])', 'gu'), function (m, a, u) { return +a * NHAN[u]; });
    lay(/\d+(?:\.\d+)?/g, function (m) { return +m; });
    return ds;
  }
  function hienSo(n) { return (n >= 1e9 ? (n / 1e9) + ' tỷ' : n >= 1e6 ? (n / 1e6) + ' triệu' : String(n)).replace('.', ','); }
  var DON_VI = [
    { vi: /phần trăm|%/i, en: /percent|per cent|%/i, ten: ['phần trăm', 'percent'] },
    { vi: /mét vuông|m2|m²/i, en: /square met|sq\.? ?m|m2|m²/i, ten: ['mét vuông', 'square metres'] },
    { vi: /(^|[^\p{L}])(đô la|đô|usd)(?=$|[^\p{L}])|\$/iu, en: /dollar|usd|\$/i, ten: ['đô la', 'dollars'] }
  ];
  function kiemLoi(goc, dich, tu, gap) {
    var loi = [];
    var soDich = giaTri(dich, true);
    var thieu = giaTri(goc).filter(function (n) { return n !== 0 && !soDich.some(function (x) { return Math.abs(x - n) <= Math.abs(n) * 1e-9; }); });
    if (thieu.length) {
      var ds = thieu.map(hienSo).join(', ');
      loi.push({ vi: 'Kiểm lại con số: ' + ds, en: 'Please double-check the number: ' + ds });
    }
    // Đơn vị diện tích, phần trăm, tiền đô phải giữ nguyên.
    DON_VI.forEach(function (d) {
      var coGoc = (tu === 'vi' ? d.vi : d.en).test(goc), coDich = (tu === 'vi' ? d.en : d.vi).test(dich);
      if (coGoc && !coDich) loi.push({ vi: 'Kiểm lại đơn vị "' + d.ten[0] + '"', en: 'Please double-check the unit "' + d.ten[1] + '"' });
    });
    var dichThap = chuThuong(dich);
    gap.forEach(function (t) {
      var can = tu === 'vi' ? t.en : t.viChinh;
      if (dichThap.indexOf(chuThuong(can)) < 0) loi.push({ vi: 'Thuật ngữ "' + t.viChinh + '" có thể chưa dịch đúng (' + t.en + ')', en: 'The term "' + t.en + '" may not be translated correctly' });
    });
    if (dich.trim().toLowerCase() === goc.trim().toLowerCase()) loi.push({ vi: 'Máy chưa dịch được câu này, hãy nói lại cách khác', en: 'This sentence was not translated, please rephrase' });
    return loi;
  }

  /* ===== Xử lý một câu ===== */
  var mucDoc = null;
  function xuLy(tu, goc, aiNghe, tc) {
    tc = tc || {};
    if (cheDoNghe === 'hai-ben') return hbGui(tu, goc, tc);
    var den = KHAC[tu];
    goc = chuanHoaNghe(goc, tu);
    var gap = timThuatNgu(goc, tu);
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: '', loi: [], gap: gap, nganh: trangThai.nganh };
    if (aiNghe) muc.ai = true;
    var o = veTin(muc);
    if (G && !tc.go) { G.ghiCau(tu, goc); if (tc.amG) G.ganTen(o.minh, tu, tc.amG); }
    // Chế độ tự động: không khóa máy nghe trong lúc dịch, máy nghe tiếp ngay để bắt người vừa nói nói tiếp (04/12/2026).
    var tuDongNghe = cheDoNghe === 'tu-dong', khoa = !tuDongNghe;
    if (khoa) { dangDich = true; datNutMic(); }
    var hua = tc.dichSan || dichCau(goc, tu, gap);
    return hua.then(function (kq) {
      // Đo: từ lúc người nói ngừng tới lúc có bản dịch (chỉ lưu số đo, không lưu giọng nói).
      if (tc.tNgung) { muc.treDich = Math.round(performance.now() - tc.tNgung); muc.tNgung = tc.tNgung; }
      muc.dich = kq;
      muc.loi = kiemLoi(goc, kq, tu, gap);
      bienBan.push(muc);
      luuCuoc();
      capNhatTin(o, muc);
      if (khoa) { dangDich = false; datNutMic(); }
      if (tuDongNghe && tuDong.bat) rung(15);
      if (!trangThai.tuDoc) { thaDocNgay(); return; }
      // Tự động: xếp hàng đọc, chờ một nhịp xem người vừa nói có nói tiếp không rồi mới đọc cả đoạn.
      if (tuDongNghe && tuDong.bat) { hangDoc.push({ text: kq, den: den, muc: muc }); henDocTo(); return; }
      mucDoc = muc; return docTo(kq, den);
    }).catch(function (e) {
      if (khoa) { dangDich = false; datNutMic(); }
      capNhatTin(o, muc, e && e.message);
      thaDocNgay();
    });
  }

  /* ===== Đọc to ===== */
  var daBaoThieuGiong = {};
  function timGiong(ngonNgu) {
    var ds = coDocTo ? speechSynthesis.getVoices() : [];
    var hop = ds.filter(function (v) { return v.lang && v.lang.replace('_', '-').toLowerCase().indexOf(ngonNgu) === 0; });
    hop.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
    return { co: ds.length > 0, giong: hop[0] || null };
  }
  var lanDoc = 0, giuDoc = [];
  function docTo(cau, ngonNgu) {
    if (!coDocTo || !cau) return Promise.resolve();
    // Đang bấm nói thì không đọc, để không lẫn vào phần đang nghe.
    if (cheDoNghe === 'bam' && dangNghe) { thongBao('Đang nghe, hãy dừng rồi bấm Nghe lại'); return Promise.resolve(); }
    // Chế độ tự động: tạm ngừng nghe trong lúc đọc, để máy không nghe lại chính giọng đọc của mình.
    // Hai bên tách biệt: vẫn nghe trong lúc đọc (chủ dự án muốn nói tiếp được), tiếng vọng lọc ở hbLaTiengVong.
    if (bo && cheDoNghe !== 'hai-ben') dungNghe(true);
    speechSynthesis.cancel();
    var so = ++lanDoc;
    dangDoc = true; datNutMic();
    var g = timGiong(ngonNgu);
    if (g.co && !g.giong && !daBaoThieuGiong[ngonNgu]) {
      daBaoThieuGiong[ngonNgu] = 1;
      thongBao(ngonNgu === 'vi' ? 'Máy chưa có giọng đọc tiếng Việt. Hãy cài trong Cài đặt > Chuyển văn bản thành giọng nói.' : 'Máy chưa có giọng đọc tiếng Anh.');
    }
    return new Promise(function (xong) {
      var daXong = false, tBatDau = performance.now(), imLang = 0, daDoc = false;
      function ket() {
        if (daXong) return; daXong = true;
        clearTimeout(cho); clearInterval(dem);
        if (so !== lanDoc) { xong(); return; } // đã có lần đọc mới thay thế
        giuDoc = [];
        dangDoc = false;
        // Đọc xong: nghe người được đoán sẽ nói tiếp (trừ khi người dùng vừa tự chọn bên).
        if (tuDong.benSauDoc) { if (!tuDong.tay) tuDong.ben = tuDong.benSauDoc; tuDong.benSauDoc = null; }
        datNutMic();
        // Chờ một chút cho hết tiếng vọng rồi mới nghe tiếp.
        setTimeout(function () { xong(); setTimeout(chayTuDong, 0); }, 200);
      }
      // Phòng khi máy không báo đọc xong: tính thời gian theo độ dài câu.
      var cho = setTimeout(ket, Math.min(60000, 2500 + cau.length * (trangThai.cham ? 135 : 95)));
      // Tự dò lúc đọc xong (04/12/2026): máy báo đã thôi đọc hai lần liền nhau là xong, không chờ sự kiện "đọc xong"
      // (Chrome có lúc không gửi, trước đây máy đứng chờ tới 8 giây và người nói câu sau bị mất cả câu).
      var dem = setInterval(function () {
        if (speechSynthesis.speaking || speechSynthesis.pending) { daDoc = true; imLang = 0; return; }
        if ((daDoc || performance.now() - tBatDau > 1500) && ++imLang >= 2) ket();
      }, 250);
      // Chia câu dài để trình duyệt không tự cắt giữa chừng (Chrome máy tính cắt câu đọc dài quá khoảng 15 giây).
      var ds = chiaDoan(cau, 160);
      giuDoc = [];
      ds.forEach(function (d, i) {
        var u = new SpeechSynthesisUtterance(d);
        giuDoc.push(u); // giữ lại câu đang đọc: Chrome có lỗi tự dọn mất thì không báo "đọc xong"
        u.lang = LANG[ngonNgu];
        if (g.giong) u.voice = g.giong;
        u.rate = (ngonNgu === 'vi' ? 1 : .95) * (trangThai.cham ? .72 : 1);
        if (i === 0 && mucDoc && mucDoc.tNgung) {
          var mo = mucDoc; mucDoc = null;
          u.onstart = function () { mo.treDoc = Math.round(performance.now() - mo.tNgung); delete mo.tNgung; luuCuoc(); };
        }
        if (i === ds.length - 1) { u.onend = ket; u.onerror = ket; }
        speechSynthesis.speak(u);
      });
      if (speechSynthesis.paused) speechSynthesis.resume();
    });
  }

  /* ===== Hiện câu ===== */
  /* Mỗi câu hiện ở cả hai nửa màn hình: người nói thấy câu gốc nhỏ, người nghe thấy bản dịch lớn. */
  function veTin(muc) {
    var den = KHAC[muc.tu];
    var a = document.createElement('div'); a.className = 'tin cua-minh';
    var b = document.createElement('div'); b.className = 'tin cua-ban';
    a.textContent = muc.goc;
    b.innerHTML = '<span class="ghi dang-dich" data-ng="' + den + '">' + CHU(den, 'Đang dịch…', 'Translating…') + '</span>';
    if (BM.trangThai === 'tai') bmBao();
    themVao($('dong-' + muc.tu), a);
    themVao($('dong-' + den), b);
    return { minh: a, ban: b };
  }
  function themVao(dong, el) {
    var trong = dong.querySelector('.trong'); if (trong) trong.remove();
    dong.appendChild(el); dong.scrollTop = dong.scrollHeight;
  }
  function hangNut(o) { var h = o.querySelector(':scope > .nut-hang'); if (!h) { h = document.createElement('div'); h.className = 'nut-hang'; o.appendChild(h); } return h; }
  function nutNho(chu, bam, ten) {
    var n = document.createElement('button'); n.type = 'button'; n.className = 'nut-nho';
    if (ten) n.innerHTML = hinh(ten);
    n.appendChild(document.createTextNode(chu)); n.onclick = bam; return n;
  }
  var choSua = null;
  function suaCau(muc) {
    var o = $('nhap-' + muc.tu);
    moGo(muc.tu, true);
    o.value = muc.goc; o.focus();
    choSua = { tu: muc.tu, goc: muc.goc };
  }
  function capNhatTin(o, muc, sai) {
    var den = KHAC[muc.tu];
    if (sai !== undefined) {
      var chuaTai = sai === 'het-luot' && BM.trangThai === 'chua';
      var tb = chuaTai
        ? ['Hết lượt dịch qua mạng hôm nay. Bấm "Tải bộ dịch trên máy" để dịch không giới hạn (một lần, khoảng 320 MB, nên dùng Wi-Fi).', 'The free online limit was reached. Tap "Download translator" for unlimited translation on this device.']
        : sai === 'het-luot'
        ? ['Hết lượt dịch qua mạng hôm nay và máy này chưa chạy được bộ dịch trên máy. Bấm "Thử lại".', 'The online translation limit was reached and the on-device translator could not start. Tap "Try again".']
        : sai === 'mat-mang'
          ? ['Mất mạng, hãy kết nối mạng rồi bấm "Thử lại".', 'No internet connection.']
          : ['Chưa dịch được, bấm "Thử lại".', 'Could not translate, tap "Try again".'];
      var thuLai = function () { if (dangDich) return; if (BM.trangThai === 'loi') BM.hong = 0; if (chuaTai) ghi('bebyo-bm-cho-tai', true); o.minh.remove(); o.ban.remove(); xuLy(muc.tu, muc.goc); };
      o.ban.innerHTML = '<span class="loi"></span>'; o.ban.firstChild.textContent = tb[den === 'vi' ? 0 : 1];
      o.ban.appendChild(document.createElement('br'));
      o.ban.appendChild(nutNho(chuaTai ? CHU(den, 'Tải bộ dịch trên máy', 'Download translator') : CHU(den, 'Thử lại', 'Try again'), thuLai));
      var g = document.createElement('div'); g.className = 'loi'; g.textContent = tb[muc.tu === 'vi' ? 0 : 1];
      o.minh.appendChild(g);
      o.minh.appendChild(nutNho(chuaTai ? CHU(muc.tu, 'Tải bộ dịch trên máy', 'Download translator') : CHU(muc.tu, 'Thử lại', 'Try again'), thuLai));
      return;
    }
    o.ban.textContent = muc.dich;
    // Giải thích thuật ngữ cho người nghe.
    muc.gap.filter(function (t) { return t.ghiChu; }).forEach(function (t) {
      var g = document.createElement('div'); g.className = 'ghi';
      g.textContent = den === 'en' ? t.en + ' = ' + t.ghiChu : t.viChinh + ' = ' + t.en;
      o.ban.appendChild(g);
    });
    muc.loi.forEach(function (l) {
      [['ban', den], ['minh', muc.tu]].forEach(function (p) {
        var s = document.createElement('div'), c = document.createElement('span');
        c.className = 'loi'; c.textContent = l[p[1]]; s.appendChild(c); o[p[0]].appendChild(s);
      });
    });
    hangNut(o.ban).appendChild(nutNho(CHU(den, 'Nghe lại', 'Play again'), function () { docTo(muc.dich, den); }, 'loa'));
    hangNut(o.ban).appendChild(nutNho(CHU(den, 'Phóng to', 'Enlarge'), function () { phongTo(muc.dich, den); }, 'to'));
    if (muc.tu === 'en') veGoiY(o.ban, muc.goc);
    hienChuDe();
    // Người nói xem bản dịch câu của mình để tự kiểm, có nút sửa câu và báo dịch sai.
    var xem = document.createElement('div'); xem.className = 'ghi';
    xem.textContent = CHU(muc.tu, 'Đã dịch: ', 'Translated: ') + muc.dich;
    o.minh.appendChild(xem);
    if (!muc.san) hangNut(o.minh).appendChild(nutNho(CHU(muc.tu, 'Sửa câu', 'Edit'), function () { suaCau(muc); }, 'sua'));
    hangNut(o.minh).appendChild(nutNho(CHU(muc.tu, 'Chép', 'Copy'), function () {
      var xong = function () { thongBao(CHU(muc.tu, 'Đã chép bản dịch', 'Translation copied')); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(muc.dich).then(xong, function () { thongBao(CHU(muc.tu, 'Máy không cho chép', 'Copy not allowed')); });
    }, 'chep'));
    var nutSai = nutNho(CHU(muc.tu, 'Dịch sai?', 'Wrong translation?'), function () {
      if (muc.baoSai) return;
      dsLoi.push({ gio: muc.gio.toISOString(), nganh: muc.nganh, tu: muc.tu, goc: muc.goc, dich: muc.dich });
      ghi('bebyo-loi', dsLoi);
      // Câu đã báo sai thì không lấy lại từ bộ nhớ nữa.
      Object.keys(boNho).forEach(function (k) { if (boNho[k] === muc.dich) delete boNho[k]; });
      ghi('bebyo-nho2', boNho);
      muc.baoSai = true; luuCuoc();
      nutSai.classList.add('da-bao');
      nutSai.textContent = CHU(muc.tu, 'Đã ghi lại, cảm ơn', 'Reported, thank you');
    });
    hangNut(o.minh).appendChild(nutSai);
  }

  /* ===== Biên bản ===== */
  function gio(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ai(muc) { return muc.tu === 'vi' ? 'Bạn' : 'Khách'; }
  function vanBan() {
    var d = bienBan.length ? bienBan[0].gio : new Date();
    var dau = 'BIÊN BẢN CUỘC NÓI CHUYỆN – BEBYO\nNgày ' + d.toLocaleDateString('vi-VN') + ' · Chủ đề: ' + NGANH[trangThai.nganh].vi + '\n\n';
    return dau + bienBan.map(function (m) {
      return '[' + gio(m.gio) + '] ' + ai(m) + ': ' + m.goc + '\n        → ' + m.dich +
        (m.loi && m.loi.length ? '\n        ⚠ ' + m.loi.map(function (l) { return l.vi; }).join('; ') : '') +
        (m.baoSai ? '\n        (đã báo dịch sai)' : '');
    }).join('\n\n') + '\n\nBản dịch do máy thực hiện, hãy kiểm tra lại con số và điều khoản quan trọng.';
  }
  function moBienBan() {
    var hop = $('bb-noi-dung');
    hop.innerHTML = '';
    if (!bienBan.length) hop.innerHTML = '<p class="bb-dong">Chưa có câu nào.</p>';
    var tb = function (k) { var a = bienBan.filter(function (m) { return m[k] > 0; }).map(function (m) { return m[k]; }); return a.length ? (a.reduce(function (x, y) { return x + y; }, 0) / a.length / 1000).toFixed(1).replace('.', ',') + ' giây (' + a.length + ' câu)' : ''; };
    if (tb('treDich')) {
      var so = document.createElement('p'); so.className = 'bb-dong bb-so';
      so.textContent = 'Trung bình từ lúc ngừng nói: có bản dịch sau ' + tb('treDich') + (tb('treDoc') ? ', có tiếng đọc sau ' + tb('treDoc') : '');
      hop.appendChild(so);
    }
    bienBan.forEach(function (m) {
      var d = document.createElement('div'); d.className = 'bb-dong';
      var t = document.createElement('small'); t.textContent = gio(m.gio) + ' · ' + ai(m) + (m.treDich ? ' · dịch ' + (m.treDich / 1000).toFixed(1).replace('.', ',') + ' giây' : '') + (m.treDoc ? ', đọc ' + (m.treDoc / 1000).toFixed(1).replace('.', ',') + ' giây' : '');
      var g = document.createElement('div'); g.textContent = m.goc;
      var x = document.createElement('div'); x.className = 'dich'; x.textContent = '→ ' + m.dich;
      d.appendChild(t); d.appendChild(g); d.appendChild(x);
      hop.appendChild(d);
    });
    $('bb-loi').textContent = 'Tải danh sách câu dịch sai (' + dsLoi.length + ')';
    $('bien-ban').classList.remove('an');
  }
  function taiFile(ten, noiDung) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + noiDung], { type: 'text/plain;charset=utf-8' }));
    a.download = ten; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function ngayFile() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  $('nut-bien-ban').onclick = moBienBan;
  $('dong-bb').onclick = function () { $('bien-ban').classList.add('an'); };
  $('bien-ban').onclick = function (e) { if (e.target === this) this.classList.add('an'); };
  $('bb-tai').onclick = function () { taiFile('bien-ban-bebyo-' + ngayFile() + '.txt', vanBan()); };
  if (navigator.share) {
    $('bb-chia-se').classList.remove('an');
    $('bb-chia-se').onclick = function () { navigator.share({ title: 'Biên bản cuộc nói chuyện Bebyo ' + ngayFile(), text: vanBan() }).catch(function () {}); };
  }
  $('bb-email').onclick = function () {
    var than = vanBan();
    if (than.length > 1800) than = than.slice(0, 1800) + '\n…(Biên bản dài, hãy dùng nút Tải file để có bản đầy đủ)';
    location.href = 'mailto:?subject=' + encodeURIComponent('Biên bản cuộc nói chuyện Bebyo ' + ngayFile()) + '&body=' + encodeURIComponent(than);
  };
  $('bb-loi').onclick = function () {
    if (!dsLoi.length) { thongBao('Chưa có câu nào bị báo dịch sai'); return; }
    taiFile('cau-dich-sai-bebyo-' + ngayFile() + '.json', JSON.stringify(dsLoi, null, 2));
  };

  // Một số máy nạp giọng đọc chậm.
  if (coDocTo) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); }; }
  window.addEventListener('offline', function () { if (!$('noi-chuyen').classList.contains('an')) thongBao('Mất mạng: chưa dịch được cho tới khi có mạng lại'); });

  // Để kiểm thử: gọi window.__bebyo.thu('vi', 'câu') thay cho nói vào micro.
  aiBaoTrangThai();
  if (AI.bat) aiTaiBoNao();
  bmBao();
  // Máy này đã tải bộ dịch trên máy (người dùng tự bấm trong Cài đặt): mở lại sẵn để dự phòng khi mất mạng.
  if (doc('bebyo-bm-da-tai', false) && duocTaiBoMay()) bmTai().catch(function () {});
  // Cài ra màn hình chính điện thoại như một ứng dụng.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    // Vừa có bản mới (máy đã có bản cũ): đang ở trang đầu, không mở hộp nào, thì tải lại một lần để chạy ngay bản mới
    // (chủ dự án thử ngay sau khi đẩy lên mà vẫn gặp bản cũ, 04/12/2026). Đang nói chuyện thì để lần mở sau.
    var coBanCu = !!navigator.serviceWorker.controller, daTaiLai = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!coBanCu || daTaiLai || !$('noi-chuyen').classList.contains('an') || document.querySelector('.lop:not(.an)')) return;
      daTaiLai = true; location.reload();
    });
  }
  (function () {
    var ua = navigator.userAgent, trongApp = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(ua);
    if (!trongApp && NhanGiong) return;
    var cb = $('mo-trinh-duyet'); if (!cb) return;
    var iphone = /iPhone|iPad|iPod/i.test(ua);
    cb.innerHTML = '<b><span class="v">Máy chưa nghe được giọng nói ở đây</span><span class="e">Voice does not work here</span></b>' +
      '<span class="v">' + (trongApp ? 'Bạn đang mở Bebyo bên trong ứng dụng (Zalo, Facebook...). Hãy bấm dấu ba chấm rồi chọn "Mở bằng trình duyệt", hoặc chép đường dẫn dán vào ' : 'Trình duyệt này chưa có tính năng nghe giọng nói. Hãy mở bằng ') + (iphone ? 'Safari' : 'Chrome') + '.</span>' +
      '<span class="e">' + (trongApp ? 'You opened Bebyo inside another app. Open it in ' : 'This browser cannot listen. Please open it in ') + (iphone ? 'Safari' : 'Chrome') + '.</span>' +
      '<button type="button" id="chep-link"><span class="v">Chép đường dẫn</span><span class="e">Copy link</span></button>';
    cb.classList.remove('an');
    $('chep-link').onclick = function () {
      var l = location.href.split('#')[0];
      (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () { thongBao('Đã chép đường dẫn'); }, function () { prompt('Chép đường dẫn này:', l); });
    };
  })();
  window.__bebyo = { suaCau: suaCau, giong: function () { return G; }, goiY: cacGoiY, chuDe: chuDeCuoc, aiKiem: aiKiem, aiBat: aiBat, aiTrangThai: function () { return AI.trangThai; }, aiLoi: function () { return AI.loiCuoi; }, aiDoanThu: function (fn) { AI.doanThu = fn; }, thu: xuLy, batDau: batDau, bienBan: function () { return bienBan; }, kiemLoi: kiemLoi, chiaDoan: chiaDoan, noiSan: noiSan, nghe: function () { return { ben: tuDong.ben, bat: tuDong.bat, dang: dangNghe, docNgay: !!tuDong.docNgay }; },
    boMay: { tai: bmTai, dich: dichBoMay, baoVe: baoVe, traLai: traLai, trangThai: function () { return BM.trangThai; }, phan: function () { return BM.phan; } } };
})();
