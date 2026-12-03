/* Bebyo bản thử: nghe giọng, dịch, đọc to, kiểm lỗi, biên bản. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NGANH = window.BEBYO_NGANH;
  var LANG = { vi: 'vi-VN', en: 'en-US' };
  var KHAC = { vi: 'en', en: 'vi' };

  /* Lưu trên máy (có thể bị chặn ở chế độ ẩn danh, nên luôn bọc try). */
  function doc(k, mac) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : mac; } catch (e) { return mac; } }
  function ghi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var trangThai = { nganh: doc('bebyo-nganh', 'xa-giao'), cheDo: 'chung' };
  var bienBan = [];          // các câu của cuộc nói chuyện đang diễn ra
  var dsLoi = doc('bebyo-loi', []); // các câu người dùng báo dịch sai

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
  if (!NGANH[trangThai.nganh]) trangThai.nganh = 'xa-giao';

  document.querySelectorAll('[data-che-do]').forEach(function (b) {
    b.onclick = function () {
      trangThai.cheDo = b.dataset.cheDo;
      document.querySelectorAll('[data-che-do]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    };
  });

  var NhanGiong = window.SpeechRecognition || window.webkitSpeechRecognition;
  var coDocTo = 'speechSynthesis' in window;

  $('nut-bat-dau').onclick = function () {
    var cb = $('khong-ho-tro');
    if (trangThai.cheDo === 'rieng') {
      cb.textContent = 'Chế độ "Mỗi người một điện thoại" đang được làm. Bản thử này dùng chế độ chung một điện thoại.';
      cb.classList.remove('an'); return;
    }
    if (!NhanGiong) {
      cb.textContent = 'Trình duyệt này chưa nghe được giọng nói. Hãy mở Bebyo bằng Chrome (Android, máy tính) hoặc Safari (iPhone).';
      cb.classList.remove('an'); return;
    }
    cb.classList.add('an');
    // iPhone chỉ cho đọc to sau khi người dùng bấm: mở khóa ngay tại đây.
    if (coDocTo) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
    batDau();
  };

  function batDau() {
    bienBan = [];
    $('dong-vi').innerHTML = '<p class="trong">Bấm nút rồi nói tiếng Việt.<br>Khách sẽ nghe bằng tiếng Anh.</p>';
    $('dong-en').innerHTML = '<p class="trong">Tap the button and speak English.<br>Your words will be translated into Vietnamese.</p>';
    $('ten-nganh').textContent = NGANH[trangThai.nganh].vi;
    $('trang-chu').classList.add('an');
    $('noi-chuyen').classList.remove('an');
    datNutMic();
  }

  $('nut-ket-thuc').onclick = function () {
    dungNghe();
    if (bienBan.length) { moBienBan(); }
    $('noi-chuyen').classList.add('an');
    $('trang-chu').classList.remove('an');
  };
  $('nut-xoay').onclick = function () { $('noi-chuyen').classList.toggle('khong-xoay'); };

  /* ===== Nút micro ===== */
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>';
  var CHU_MIC = { vi: ['Bấm để nói tiếng Việt', 'Đang nghe… bấm để dừng'], en: ['Tap to speak English', 'Listening… tap to stop'] };
  var dangNghe = null; // 'vi' | 'en' | null
  var dangDich = false;

  function datNutMic() {
    ['vi', 'en'].forEach(function (b) {
      var nut = $('mic-' + b);
      var nghe = dangNghe === b;
      nut.innerHTML = MIC_SVG + '<span>' + CHU_MIC[b][nghe ? 1 : 0] + '</span>';
      nut.classList.toggle('nghe', nghe);
      nut.disabled = (dangNghe && !nghe) || (dangDich && !nghe);
    });
  }

  var bo = null;
  function nghe(ben) {
    if (dangNghe === ben) { dungNghe(); return; }
    if (dangNghe) return;
    if (coDocTo) speechSynthesis.cancel();
    bo = new NhanGiong();
    bo.lang = LANG[ben];
    bo.interimResults = true;
    bo.continuous = false;
    bo.maxAlternatives = 1;
    var cuoi = '';
    var oNghe = $('nghe-' + ben);
    bo.onresult = function (e) {
      var tam = '';
      cuoi = '';
      for (var i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) cuoi += e.results[i][0].transcript;
        else tam += e.results[i][0].transcript;
      }
      oNghe.textContent = cuoi + tam;
    };
    bo.onerror = function (e) {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        oNghe.textContent = ben === 'vi' ? 'Chưa được phép dùng micro. Hãy cho phép micro rồi thử lại.' : 'Microphone is blocked. Please allow it and try again.';
      } else if (e.error === 'no-speech') {
        oNghe.textContent = ben === 'vi' ? 'Chưa nghe thấy gì, bấm nút và nói lại nhé.' : 'Nothing heard, please tap and speak again.';
      }
    };
    bo.onend = function () {
      var cau = (cuoi || oNghe.textContent || '').trim();
      dangNghe = null; bo = null;
      if (cau && !/^(Chưa|Nothing|Microphone)/.test(cau)) { oNghe.textContent = ''; xuLy(ben, cau); }
      datNutMic();
    };
    dangNghe = ben;
    datNutMic();
    try { bo.start(); } catch (e) { dangNghe = null; datNutMic(); }
  }
  function dungNghe() { if (bo) { try { bo.stop(); } catch (e) {} } }
  $('mic-vi').onclick = function () { nghe('vi'); };
  $('mic-en').onclick = function () { nghe('en'); };

  /* ===== Dịch ===== */
  function chuThuong(s) { return s.toLocaleLowerCase('vi'); }
  function cacThuatNgu() {
    var ds = [];
    NGANH[trangThai.nganh].terms.forEach(function (t) {
      t[0].split('|').forEach(function (vi) { ds.push({ vi: vi, viChinh: t[0].split('|')[0], en: t[1], ghiChu: t[2] }); });
    });
    return ds.sort(function (a, b) { return b.vi.length - a.vi.length; });
  }
  function timThuatNgu(cau, tu) {
    var thap = chuThuong(cau), gap = [], daGap = {};
    cacThuatNgu().forEach(function (t) {
      var khoa = tu === 'vi' ? t.vi : t.en;
      if (!khoa || daGap[t.en]) return;
      var re = new RegExp('(^|[^\\p{L}])' + khoa.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').toLocaleLowerCase('vi') + '(?=$|[^\\p{L}])', 'u');
      if (re.test(thap)) { gap.push(t); daGap[t.en] = 1; }
    });
    return gap;
  }
  // Thay thuật ngữ bằng cách gọi chuẩn của ngôn ngữ đích trước khi dịch, để máy dịch giữ đúng thuật ngữ.
  function thayThuatNgu(cau, tu, gap) {
    gap.forEach(function (t) {
      var nguon = tu === 'vi' ? t.vi : t.en;
      var dich = tu === 'vi' ? t.en : t.viChinh;
      var re = new RegExp(nguon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
      cau = cau.replace(re, dich);
    });
    return cau;
  }

  function dichMay(cau, tu, den) {
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(cau) + '&langpair=' + tu + '|' + den;
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.responseStatus !== 200 || !j.responseData) throw new Error('dich');
      var kq = String(j.responseData.translatedText || '');
      if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(kq)) throw new Error('het-luot');
      var t = document.createElement('textarea'); t.innerHTML = kq; return t.value;
    });
  }

  /* ===== Agent kiểm lỗi ===== */
  function cacSo(s) {
    // Bỏ dấu chấm, phẩy nằm giữa hai chữ số để "1.500.000" và "1,500,000" giống nhau.
    return (s.replace(/(\d)[.,](?=\d)/g, '$1').match(/\d+/g) || []);
  }
  function kiemLoi(goc, dich, tu, gap) {
    var loi = [];
    var soDich = cacSo(dich).join(' ');
    var thieu = cacSo(goc).filter(function (n) { return soDich.indexOf(n) < 0; });
    if (thieu.length) loi.push({ vi: 'Kiểm lại con số: ' + thieu.join(', '), en: 'Please double-check the number: ' + thieu.join(', ') });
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
    var o = veTin(muc, true);
    dangDich = true; datNutMic();
    dichMay(thayThuatNgu(goc, tu, gap), tu, den).then(function (dich) {
      muc.dich = dich;
      muc.loi = kiemLoi(goc, dich, tu, gap);
      bienBan.push(muc);
      capNhatTin(o, muc);
      docTo(dich, den);
    }).catch(function (e) {
      muc.dich = '';
      capNhatTin(o, muc, e && e.message === 'het-luot' ? 'het-luot' : 'mang');
    }).then(function () { dangDich = false; datNutMic(); });
  }

  function docTo(cau, ngonNgu) {
    if (!coDocTo || !cau) return;
    var u = new SpeechSynthesisUtterance(cau);
    u.lang = LANG[ngonNgu];
    var giong = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.replace('_', '-').toLowerCase().indexOf(ngonNgu) === 0; });
    if (giong.length) u.voice = giong[0];
    u.rate = ngonNgu === 'vi' ? 1 : .95;
    speechSynthesis.speak(u);
  }

  /* Mỗi câu hiện ở cả hai nửa màn hình: người nói thấy câu gốc nhỏ, người nghe thấy bản dịch lớn. */
  function veTin(muc) {
    var den = KHAC[muc.tu];
    var a = document.createElement('div'); a.className = 'tin cua-minh';
    var b = document.createElement('div'); b.className = 'tin cua-ban';
    themVao($('dong-' + muc.tu), a);
    themVao($('dong-' + den), b);
    a.textContent = muc.goc;
    b.innerHTML = '<span class="ghi">' + (den === 'vi' ? 'Đang dịch…' : 'Translating…') + '</span>';
    return { minh: a, ban: b };
  }
  function themVao(dong, el) {
    var trong = dong.querySelector('.trong'); if (trong) trong.remove();
    dong.appendChild(el); dong.scrollTop = dong.scrollHeight;
  }
  function capNhatTin(o, muc, sai) {
    var den = KHAC[muc.tu];
    if (sai) {
      var tb = sai === 'het-luot'
        ? { vi: 'Bản thử đã dùng hết lượt dịch miễn phí hôm nay.', en: 'The free translation limit for today has been reached.' }
        : { vi: 'Không dịch được, kiểm tra mạng rồi nói lại.', en: 'Could not translate. Check the connection and try again.' };
      o.ban.innerHTML = '<span class="loi"></span>'; o.ban.firstChild.textContent = tb[den];
      var g = document.createElement('div'); g.className = 'ghi'; g.textContent = tb[muc.tu]; o.minh.appendChild(g);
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
        var s = document.createElement('div'); var c = document.createElement('span');
        c.className = 'loi'; c.textContent = '⚠ ' + l[p[1]]; s.appendChild(c); o[p[0]].appendChild(s);
      });
    });
    // Người nói xem bản dịch của câu mình để tự kiểm, và có nút nghe lại, báo dịch sai.
    var xem = document.createElement('div'); xem.className = 'ghi';
    xem.textContent = (muc.tu === 'vi' ? 'Đã dịch: ' : 'Translated: ') + muc.dich;
    o.minh.appendChild(xem);
    var nutNghe = document.createElement('button'); nutNghe.className = 'nut-nho';
    nutNghe.textContent = den === 'vi' ? '🔊 Nghe lại' : '🔊 Play again';
    nutNghe.onclick = function () { docTo(muc.dich, den); };
    o.ban.appendChild(nutNghe);
    var nutSai = document.createElement('button'); nutSai.className = 'nut-nho';
    nutSai.textContent = muc.tu === 'vi' ? 'Dịch sai?' : 'Wrong translation?';
    nutSai.onclick = function () {
      if (nutSai.classList.contains('da-bao')) return;
      dsLoi.push({ gio: muc.gio.toISOString(), nganh: muc.nganh, tu: muc.tu, goc: muc.goc, dich: muc.dich });
      ghi('bebyo-loi', dsLoi);
      muc.baoSai = true;
      nutSai.classList.add('da-bao');
      nutSai.textContent = muc.tu === 'vi' ? 'Đã ghi lại, cảm ơn' : 'Reported, thank you';
    };
    o.minh.appendChild(nutSai);
  }

  /* ===== Biên bản ===== */
  function gio(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ai(muc) { return muc.tu === 'vi' ? 'Bạn' : 'Khách'; }
  function vanBan() {
    var d = new Date();
    var dau = 'BIÊN BẢN CUỘC NÓI CHUYỆN – BEBYO\nNgày ' + d.toLocaleDateString('vi-VN') + ' · Chủ đề: ' + NGANH[trangThai.nganh].vi + '\n\n';
    return dau + bienBan.map(function (m) {
      return '[' + gio(m.gio) + '] ' + ai(m) + ': ' + m.goc + '\n        → ' + m.dich + (m.loi.length ? '\n        ⚠ ' + m.loi.map(function (l) { return l.vi; }).join('; ') : '');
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
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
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
    taiFile('cau-dich-sai-bebyo-' + ngayFile() + '.json', JSON.stringify(dsLoi, null, 2));
  };

  // Một số máy nạp giọng đọc chậm.
  if (coDocTo) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); }; }

  // Để kiểm thử: gọi window.__bebyo.thu('vi', 'câu') thay cho nói vào micro.
  window.__bebyo = { thu: xuLy, batDau: batDau, bienBan: function () { return bienBan; }, kiemLoi: kiemLoi };
})();
