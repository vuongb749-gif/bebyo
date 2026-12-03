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

  var trangThai = { nganh: doc('bebyo-nganh', 'xa-giao'), cheDo: 'chung', tuDoc: doc('bebyo-tu-doc', true) };
  if (!NGANH[trangThai.nganh]) trangThai.nganh = 'xa-giao';
  var bienBan = [];                 // các câu của cuộc nói chuyện đang diễn ra
  var dsLoi = doc('bebyo-loi', []); // các câu người dùng báo dịch sai

  function thongBao(chu) {
    var d = document.createElement('div'); d.className = 'thong-bao'; d.textContent = chu;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }

  /* ===== Màn hình chính ===== */
  var hopNganh = $('chon-nganh');
  Object.keys(NGANH).forEach(function (k) {
    var b = document.createElement('button');
    b.className = 'chip'; b.textContent = NGANH[k].vi; b.dataset.k = k;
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

  $('nut-bat-dau').onclick = function () {
    var cb = $('khong-ho-tro');
    if (trangThai.cheDo === 'rieng') {
      cb.textContent = 'Chế độ "Mỗi người một điện thoại" đang được làm. Bản thử này dùng chế độ chung một điện thoại.';
      cb.classList.remove('an'); return;
    }
    cb.classList.add('an');
    // iPhone chỉ cho đọc to sau khi người dùng bấm: mở khóa ngay tại đây.
    if (coDocTo) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
    batDau();
  };

  function batDau() {
    bienBan = [];
    $('dong-vi').innerHTML = '<p class="trong">' + (NhanGiong ? 'Bấm nút rồi nói tiếng Việt, hoặc bấm ⌨ để gõ.' : 'Máy này chưa nghe được giọng nói. Hãy gõ câu tiếng Việt vào ô bên dưới.') + '<br>Khách sẽ nghe bằng tiếng Anh.</p>';
    $('dong-en').innerHTML = '<p class="trong">' + (NhanGiong ? 'Tap the button and speak English, or tap ⌨ to type.' : 'Please type in English below.') + '<br>Your words will be translated into Vietnamese.</p>';
    $('ten-nganh').textContent = NGANH[trangThai.nganh].vi;
    $('trang-chu').classList.add('an');
    $('noi-chuyen').classList.remove('an');
    ['vi', 'en'].forEach(function (b) { moGo(b, !NhanGiong); });
    datNutDoc();
    datNutMic();
    giuManHinh(true);
  }

  $('nut-ket-thuc').onclick = function () {
    dungNghe();
    if (coDocTo) speechSynthesis.cancel();
    giuManHinh(false);
    $('noi-chuyen').classList.add('an');
    $('trang-chu').classList.remove('an');
    hienNutCu();
    if (bienBan.length) moBienBan();
  };
  $('nut-xoay').onclick = function () { $('noi-chuyen').classList.toggle('khong-xoay'); };
  function datNutDoc() { $('nut-doc').setAttribute('aria-pressed', String(trangThai.tuDoc)); }
  $('nut-doc').onclick = function () {
    trangThai.tuDoc = !trangThai.tuDoc; ghi('bebyo-tu-doc', trangThai.tuDoc); datNutDoc();
    if (!trangThai.tuDoc && coDocTo) speechSynthesis.cancel();
    thongBao(trangThai.tuDoc ? 'Đã bật tự đọc bản dịch' : 'Đã tắt tự đọc, bấm 🔊 ở từng câu để nghe');
  };

  /* Giữ màn hình sáng trong lúc nói chuyện. */
  var khoaManHinh = null;
  function giuManHinh(bat) {
    if (!('wakeLock' in navigator)) return;
    if (bat) { navigator.wakeLock.request('screen').then(function (k) { khoaManHinh = k; }).catch(function () {}); }
    else if (khoaManHinh) { khoaManHinh.release().catch(function () {}); khoaManHinh = null; }
  }
  document.addEventListener('visibilitychange', function () {
    var dangNoi = !$('noi-chuyen').classList.contains('an');
    if (document.visibilityState === 'visible' && dangNoi) giuManHinh(true);
    if (document.visibilityState === 'hidden') dungNghe();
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
      xuLy(ben, cau);
    };
  });

  /* ===== Nghe giọng ===== */
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>';
  var CHU_MIC = { vi: ['Bấm để nói tiếng Việt', 'Đang nghe… bấm để dừng'], en: ['Tap to speak English', 'Listening… tap to stop'] };
  var dangNghe = null; // 'vi' | 'en' | null
  var dangDich = false;
  var bo = null, henGio = null;

  function datNutMic() {
    ['vi', 'en'].forEach(function (b) {
      var nut = $('mic-' + b), nghe = dangNghe === b;
      nut.innerHTML = MIC_SVG + '<span>' + CHU_MIC[b][nghe ? 1 : 0] + '</span>';
      nut.classList.toggle('nghe', nghe);
      nut.disabled = !nghe && (!!dangNghe || dangDich);
    });
  }

  var LOI_MIC = {
    'not-allowed': ['Chưa được phép dùng micro. Hãy cho phép micro trong cài đặt trình duyệt rồi thử lại, hoặc bấm ⌨ để gõ.', 'Microphone is blocked. Allow it in the browser settings, or tap ⌨ to type.'],
    'service-not-allowed': ['Máy chưa bật nhận giọng nói. Hãy bấm ⌨ để gõ.', 'Speech recognition is off on this device. Tap ⌨ to type.'],
    'no-speech': ['Chưa nghe thấy gì, bấm nút và nói lại nhé.', 'Nothing heard, please tap and speak again.'],
    'audio-capture': ['Không tìm thấy micro.', 'No microphone found.'],
    'network': ['Mạng yếu nên chưa nghe được, thử lại hoặc bấm ⌨ để gõ.', 'Weak connection, try again or tap ⌨ to type.']
  };

  function xong() {
    clearTimeout(henGio); henGio = null;
    dangNghe = null; bo = null; datNutMic();
  }

  function nghe(ben) {
    if (dangNghe === ben) { dungNghe(); return; }
    if (dangNghe || dangDich) return;
    if (coDocTo) speechSynthesis.cancel();
    var oNghe = $('nghe-' + ben);
    oNghe.textContent = '';
    var r;
    try { r = new NhanGiong(); } catch (e) { oNghe.textContent = CHU(ben, 'Máy chưa nghe được giọng nói, hãy bấm ⌨ để gõ.', 'Speech is not available, tap ⌨ to type.'); return; }
    bo = r;
    r.lang = LANG[ben];
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    var cuoi = '', tam = '', loi = '';
    r.onresult = function (e) {
      cuoi = ''; tam = '';
      for (var i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) cuoi += e.results[i][0].transcript;
        else tam += e.results[i][0].transcript;
      }
      oNghe.textContent = cuoi + tam;
      // Nói lâu quá thì tự dừng để dịch, tránh treo.
      clearTimeout(henGio); henGio = setTimeout(function () { dungNghe(); }, 20000);
    };
    r.onerror = function (e) { loi = e.error; };
    r.onend = function () {
      if (bo !== r) return;
      var cau = (cuoi || tam).trim();
      xong();
      if (cau) { oNghe.textContent = ''; xuLy(ben, cau); }
      else if (loi && LOI_MIC[loi]) oNghe.textContent = LOI_MIC[loi][ben === 'vi' ? 0 : 1];
      else if (loi !== 'aborted') oNghe.textContent = LOI_MIC['no-speech'][ben === 'vi' ? 0 : 1];
    };
    dangNghe = ben;
    datNutMic();
    try { r.start(); } catch (e) { xong(); return; }
    // Phòng khi trình duyệt không báo kết thúc.
    henGio = setTimeout(function () { dungNghe(); }, 20000);
  }
  function dungNghe() {
    if (!bo) return;
    var r = bo;
    try { r.stop(); } catch (e) {}
    // Nếu sau 3 giây vẫn chưa kết thúc thì bỏ hẳn, để nút không bị kẹt.
    setTimeout(function () { if (bo === r) { try { r.abort(); } catch (e) {} if (bo === r) { xong(); } } }, 3000);
  }
  $('mic-vi').onclick = function () { nghe('vi'); };
  $('mic-en').onclick = function () { nghe('en'); };

  /* ===== Thuật ngữ ===== */
  function chuThuong(s) { return s.toLocaleLowerCase('vi'); }
  function thoat(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function cacThuatNgu() {
    var ds = [];
    NGANH[trangThai.nganh].terms.forEach(function (t) {
      var vis = t[0].split('|');
      vis.forEach(function (vi) { ds.push({ vi: vi, viChinh: vis[0], en: t[1], ghiChu: t[2] }); });
    });
    return ds.sort(function (a, b) { return b.vi.length - a.vi.length; });
  }
  function timThuatNgu(cau, tu) {
    var thap = chuThuong(cau), gap = [], daGap = {};
    cacThuatNgu().forEach(function (t) {
      var khoa = tu === 'vi' ? t.vi : t.en;
      if (!khoa || daGap[t.en]) return;
      var re = new RegExp('(^|[^\\p{L}])' + thoat(chuThuong(khoa)) + '(?=$|[^\\p{L}])', 'u');
      if (re.test(thap)) { gap.push(t); daGap[t.en] = 1; }
    });
    return gap;
  }
  // Thay thuật ngữ bằng cách gọi chuẩn của ngôn ngữ đích trước khi dịch, để máy dịch giữ đúng thuật ngữ.
  function thayThuatNgu(cau, tu, gap) {
    gap.forEach(function (t) {
      var nguon = tu === 'vi' ? t.vi : t.en, dich = tu === 'vi' ? t.en : t.viChinh;
      cau = cau.replace(new RegExp('(^|[^\\p{L}])' + thoat(nguon) + '(?=$|[^\\p{L}])', 'giu'), '$1' + dich);
    });
    return cau;
  }

  /* ===== Dịch (miễn phí) ===== */
  // Nhớ các câu đã dịch để không tốn lượt dịch khi nói lại câu cũ.
  var boNho = doc('bebyo-nho', {});
  function nhoLai(khoa, kq) {
    boNho[khoa] = kq;
    var ks = Object.keys(boNho);
    if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete boNho[k]; });
    ghi('bebyo-nho', boNho);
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

  function dichMyMemory(doan, tu, den) {
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(doan) + '&langpair=' + tu + '|' + den;
    return layCoHen(url, 12000).then(function (r) { return r.json(); }).then(function (j) {
      var kq = j && j.responseData ? String(j.responseData.translatedText || '') : '';
      if (j && j.quotaFinished || /MYMEMORY WARNING|USED ALL AVAILABLE FREE/i.test(kq)) { var e = new Error('het-luot'); e.hetLuot = true; throw e; }
      if (!j || +j.responseStatus !== 200 || !kq) throw new Error('dich');
      var t = document.createElement('textarea'); t.innerHTML = kq; return t.value;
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

  function dichMotDoan(doan, tu, den) {
    // Thử dịch vụ chính hai lần, rồi chuyển sang bộ dịch trên máy nếu có.
    return dichMyMemory(doan, tu, den)
      .catch(function (e) { if (e.hetLuot) throw e; return choGiay(800).then(function () { return dichMyMemory(doan, tu, den); }); })
      .catch(function (e) { return dichTrenMay(doan, tu, den).catch(function () { throw e; }); });
  }

  function dich(cau, tu, den) {
    var khoa = tu + '|' + den + '|' + cau;
    if (boNho[khoa]) return Promise.resolve(boNho[khoa]);
    if (navigator.onLine === false) return dichTrenMay(cau, tu, den).catch(function () { throw new Error('mat-mang'); });
    var doan = chiaDoan(cau, 450), kq = [];
    return doan.reduce(function (p, d) {
      return p.then(function () { return dichMotDoan(d, tu, den).then(function (x) { kq.push(x); }); });
    }, Promise.resolve()).then(function () {
      var x = kq.join(' ').replace(/\s+/g, ' ').trim();
      nhoLai(khoa, x); return x;
    });
  }

  /* ===== Agent kiểm lỗi ===== */
  /* Đọc các con số trong câu ra giá trị thật để so sánh hai bên:
     "2 tỷ 5" = "2,5 tỷ" = "2.5 billion" = 2500000000; "15 nghìn" = "15,000"; "1.500.000" = "1,500,000". */
  var NHAN = { 'tỷ': 1e9, 'tỉ': 1e9, 'billion': 1e9, 'bn': 1e9, 'triệu': 1e6, 'million': 1e6, 'nghìn': 1e3, 'ngàn': 1e3, 'thousand': 1e3 };
  var SO_CHU = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  var DV = 'tỷ|tỉ|triệu|nghìn|ngàn|billion|bn|million|thousand';
  var SAU_DV = '(?!\\d)(?!\\s*(?:' + DV + '|%|m2|m²|mét|năm|tháng|ngày|phòng|căn|tầng|người|lần|giờ|phút))';
  function giaTri(s) {
    s = ' ' + s.toLocaleLowerCase('vi') + ' ';
    s = s.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, function (m) { return SO_CHU[m]; });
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
    var soDich = giaTri(dich);
    var thieu = giaTri(goc).filter(function (n) { return !soDich.some(function (x) { return Math.abs(x - n) <= Math.abs(n) * 1e-9; }); });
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
  function xuLy(tu, goc) {
    var den = KHAC[tu];
    var gap = timThuatNgu(goc, tu);
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: '', loi: [], gap: gap, nganh: trangThai.nganh };
    var o = veTin(muc);
    dangDich = true; datNutMic();
    dich(thayThuatNgu(goc, tu, gap), tu, den).then(function (kq) {
      muc.dich = kq;
      muc.loi = kiemLoi(goc, kq, tu, gap);
      bienBan.push(muc);
      luuCuoc();
      capNhatTin(o, muc);
      if (trangThai.tuDoc) docTo(kq, den);
    }).catch(function (e) {
      capNhatTin(o, muc, e && e.message);
    }).then(function () { dangDich = false; datNutMic(); });
  }

  /* ===== Đọc to ===== */
  var daBaoThieuGiong = {};
  function timGiong(ngonNgu) {
    var ds = coDocTo ? speechSynthesis.getVoices() : [];
    var hop = ds.filter(function (v) { return v.lang && v.lang.replace('_', '-').toLowerCase().indexOf(ngonNgu) === 0; });
    hop.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
    return { co: ds.length > 0, giong: hop[0] || null };
  }
  function docTo(cau, ngonNgu) {
    if (!coDocTo || !cau) return;
    speechSynthesis.cancel();
    var g = timGiong(ngonNgu);
    if (g.co && !g.giong && !daBaoThieuGiong[ngonNgu]) {
      daBaoThieuGiong[ngonNgu] = 1;
      thongBao(ngonNgu === 'vi' ? 'Máy chưa có giọng đọc tiếng Việt. Hãy cài trong Cài đặt > Chuyển văn bản thành giọng nói.' : 'Máy chưa có giọng đọc tiếng Anh.');
    }
    // Chia câu dài để trình duyệt không tự cắt giữa chừng.
    chiaDoan(cau, 180).forEach(function (d) {
      var u = new SpeechSynthesisUtterance(d);
      u.lang = LANG[ngonNgu];
      if (g.giong) u.voice = g.giong;
      u.rate = ngonNgu === 'vi' ? 1 : .95;
      speechSynthesis.speak(u);
    });
    if (speechSynthesis.paused) speechSynthesis.resume();
  }

  /* ===== Hiện câu ===== */
  /* Mỗi câu hiện ở cả hai nửa màn hình: người nói thấy câu gốc nhỏ, người nghe thấy bản dịch lớn. */
  function veTin(muc) {
    var den = KHAC[muc.tu];
    var a = document.createElement('div'); a.className = 'tin cua-minh';
    var b = document.createElement('div'); b.className = 'tin cua-ban';
    a.textContent = muc.goc;
    b.innerHTML = '<span class="ghi">' + CHU(den, 'Đang dịch…', 'Translating…') + '</span>';
    themVao($('dong-' + muc.tu), a);
    themVao($('dong-' + den), b);
    return { minh: a, ban: b };
  }
  function themVao(dong, el) {
    var trong = dong.querySelector('.trong'); if (trong) trong.remove();
    dong.appendChild(el); dong.scrollTop = dong.scrollHeight;
  }
  function nutNho(chu, bam) {
    var n = document.createElement('button'); n.type = 'button'; n.className = 'nut-nho'; n.textContent = chu; n.onclick = bam; return n;
  }
  function suaCau(muc) {
    var o = $('nhap-' + muc.tu);
    moGo(muc.tu, true);
    o.value = muc.goc; o.focus();
  }
  function capNhatTin(o, muc, sai) {
    var den = KHAC[muc.tu];
    if (sai !== undefined) {
      var tb = sai === 'het-luot'
        ? ['Hôm nay đã dùng hết lượt dịch miễn phí. Ngày mai dùng tiếp được.', 'The free translation limit for today has been reached.']
        : sai === 'mat-mang'
          ? ['Mất mạng, hãy kết nối mạng rồi bấm "Thử lại".', 'No internet connection.']
          : ['Chưa dịch được, bấm "Thử lại".', 'Could not translate, tap "Try again".'];
      var thuLai = function () { if (dangDich) return; o.minh.remove(); o.ban.remove(); xuLy(muc.tu, muc.goc); };
      o.ban.innerHTML = '<span class="loi"></span>'; o.ban.firstChild.textContent = tb[den === 'vi' ? 0 : 1];
      o.ban.appendChild(document.createElement('br'));
      o.ban.appendChild(nutNho(CHU(den, 'Thử lại', 'Try again'), thuLai));
      var g = document.createElement('div'); g.className = 'loi'; g.textContent = tb[muc.tu === 'vi' ? 0 : 1];
      o.minh.appendChild(g);
      o.minh.appendChild(nutNho(CHU(muc.tu, 'Thử lại', 'Try again'), thuLai));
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
        c.className = 'loi'; c.textContent = '⚠ ' + l[p[1]]; s.appendChild(c); o[p[0]].appendChild(s);
      });
    });
    o.ban.appendChild(nutNho(CHU(den, '🔊 Nghe lại', '🔊 Play again'), function () { docTo(muc.dich, den); }));
    // Người nói xem bản dịch câu của mình để tự kiểm, có nút sửa câu và báo dịch sai.
    var xem = document.createElement('div'); xem.className = 'ghi';
    xem.textContent = CHU(muc.tu, 'Đã dịch: ', 'Translated: ') + muc.dich;
    o.minh.appendChild(xem);
    o.minh.appendChild(nutNho(CHU(muc.tu, '✎ Sửa câu', '✎ Edit'), function () { suaCau(muc); }));
    var nutSai = nutNho(CHU(muc.tu, 'Dịch sai?', 'Wrong translation?'), function () {
      if (muc.baoSai) return;
      dsLoi.push({ gio: muc.gio.toISOString(), nganh: muc.nganh, tu: muc.tu, goc: muc.goc, dich: muc.dich });
      ghi('bebyo-loi', dsLoi);
      // Câu đã báo sai thì không lấy lại từ bộ nhớ nữa.
      Object.keys(boNho).forEach(function (k) { if (boNho[k] === muc.dich) delete boNho[k]; });
      ghi('bebyo-nho', boNho);
      muc.baoSai = true; luuCuoc();
      nutSai.classList.add('da-bao');
      nutSai.textContent = CHU(muc.tu, 'Đã ghi lại, cảm ơn', 'Reported, thank you');
    });
    o.minh.appendChild(nutSai);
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
    bienBan.forEach(function (m) {
      var d = document.createElement('div'); d.className = 'bb-dong';
      var t = document.createElement('small'); t.textContent = gio(m.gio) + ' · ' + ai(m);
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
  window.__bebyo = { thu: xuLy, batDau: batDau, bienBan: function () { return bienBan; }, kiemLoi: kiemLoi, chiaDoan: chiaDoan };
})();
