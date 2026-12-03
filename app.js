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

  var trangThai = { nganh: doc('bebyo-nganh', 'xa-giao'), cheDo: 'chung', tuDoc: doc('bebyo-tu-doc', true), cham: doc('bebyo-cham', false) };
  if (!NGANH[trangThai.nganh]) trangThai.nganh = 'xa-giao';
  var bienBan = [];                 // các câu của cuộc nói chuyện đang diễn ra
  var dsLoi = doc('bebyo-loi', []); // các câu người dùng báo dịch sai

  function thongBao(chu) {
    var d = document.createElement('div'); d.className = 'thong-bao'; d.textContent = chu;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }

  /* ===== Màn hình chính ===== */
  // Nút VI/EN: đổi chữ trên màn hình chính, nhớ chung với trang giới thiệu (bebyo-ngon-ngu).
  function datNgonNgu(ng) {
    document.documentElement.setAttribute('data-ng', ng);
    try { localStorage.setItem('bebyo-ngon-ngu', ng); } catch (e) {}
    document.querySelectorAll('.doi-ng button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ng === ng)); });
  }
  document.querySelectorAll('.doi-ng button').forEach(function (b) { b.onclick = function () { datNgonNgu(b.dataset.ng); }; });
  datNgonNgu(document.documentElement.getAttribute('data-ng') === 'en' ? 'en' : 'vi');

  var hopNganh = $('chon-nganh');
  Object.keys(NGANH).forEach(function (k) {
    var b = document.createElement('button');
    b.className = 'chip'; b.dataset.k = k;
    var cv = document.createElement('span'); cv.className = 'v'; cv.textContent = NGANH[k].vi;
    var ce = document.createElement('span'); ce.className = 'e'; ce.textContent = NGANH[k].en || NGANH[k].vi;
    b.appendChild(cv); b.appendChild(ce);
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

  $('nut-bat-dau').onclick = function () { batDauVoi('tu-dong'); };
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
    $('dong-vi').innerHTML = '<p class="trong">' + (NhanGiong ? (cheDoNghe === 'tu-dong' ? 'Đặt điện thoại giữa hai người và cứ nói tự nhiên. Ngừng khoảng 1 giây là máy tự dịch và đọc cho khách.' : 'Bấm nút rồi nói tiếng Việt, bấm lần nữa để dịch.') : 'Máy này chưa nghe được giọng nói. Hãy gõ câu tiếng Việt vào ô bên dưới.') + '<br>Khách sẽ nghe bằng tiếng Anh.</p>';
    $('dong-en').innerHTML = '<p class="trong">' + (NhanGiong ? (cheDoNghe === 'tu-dong' ? 'Just speak English naturally. Pause for about a second and it will be translated and read out.' : 'Tap the button and speak English, tap again to translate.') : 'Please type in English below.') + '<br>Your words will be translated into Vietnamese.</p>';
    $('ten-nganh').textContent = NGANH[trangThai.nganh].vi;
    $('trang-chu').classList.add('an');
    $('noi-chuyen').classList.remove('an');
    ['vi', 'en'].forEach(function (b) { moGo(b, !NhanGiong); });
    datNutDoc();
    tuDong = { bat: false, ben: 'vi' };
    datNutMic();
    giuManHinh(true);
    // Chế độ tự động: bắt đầu nghe tiếng Việt ngay.
    if (NhanGiong && cheDoNghe === 'tu-dong') { batTuDong('vi'); if (AI.bat) { aiTaiBoNao(); aiMoMicro(); } }
    aiBaoTrangThai();
  }

  $('nut-ket-thuc').onclick = function () {
    tuDong.bat = false; bam.dung = true; dungNghe(true); dangNghe = null;
    aiDongMicro();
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

  /* Đọc chậm: cho khách nghe rõ hơn (giống nút đọc chậm của các ứng dụng dịch lớn). */
  function datNutCham() { $('nut-cham').setAttribute('aria-pressed', String(!!trangThai.cham)); }
  datNutCham();
  $('nut-cham').onclick = function () {
    trangThai.cham = !trangThai.cham; ghi('bebyo-cham', trangThai.cham); datNutCham();
    thongBao(trangThai.cham ? 'Đã bật đọc chậm' : 'Đã tắt đọc chậm');
  };

  /* Câu nói nhanh theo ngành: đã dịch sẵn, bấm là hiện và đọc, không cần mạng. */
  function noiSan(tu, goc, dich) {
    if (dangDich) return Promise.resolve();
    var den = KHAC[tu];
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: dich, loi: [], gap: [], nganh: trangThai.nganh, san: true };
    var o = veTin(muc);
    bienBan.push(muc); luuCuoc();
    capNhatTin(o, muc);
    if (trangThai.tuDoc) return docTo(dich, den);
    return Promise.resolve();
  }
  function moCauNhanh() {
    var ds = $('cn-ds'); ds.innerHTML = '';
    var cau = (NGANH[trangThai.nganh].cau || []).concat(trangThai.nganh === 'xa-giao' ? [] : (NGANH['xa-giao'].cau || []));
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
  document.addEventListener('visibilitychange', function () {
    var dangNoi = !$('noi-chuyen').classList.contains('an');
    if (document.visibilityState === 'visible' && dangNoi) giuManHinh(true);
    if (document.visibilityState === 'hidden' && (tuDong.bat || dangNghe)) { tuDong.bat = false; bam.dung = true; dungNghe(true); datNutMic(); }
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
  /* Hai cách nghe:
     - 'tu-dong': điện thoại đặt giữa, nghe liên tục, mỗi câu nói xong là tự dịch và đọc, rồi chờ người kia đáp.
     - 'bam': bấm để nói, nói bao lâu cũng được, bấm dừng thì dịch trọn đoạn vừa nói. */
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>';
  var cheDoNghe = doc('bebyo-cach-nghe', 'tu-dong');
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
      if (cheDoNghe === 'tu-dong') {
        var laBen = tuDong.bat && tuDong.ben === b;
        nghe = laBen && dangNghe === b;
        if (!tuDong.bat) chu = CHU(b, 'Đã tạm dừng · chạm để nghe tiếp', 'Paused · tap to resume');
        else if (dangDich) chu = CHU(b, 'Đang dịch…', 'Translating…');
        else if (dangDoc) chu = CHU(b, 'Đang đọc cho người kia…', 'Reading it out…');
        else if (!laBen) chu = CHU(b, 'Cứ nói tiếng Việt, máy tự nghe', 'Just speak English');
        else chu = CHU(b, 'Đang nghe tiếng Việt…', 'Listening for English…');
      } else {
        nghe = dangNghe === b;
        chu = nghe ? CHU(b, 'Đang nghe… bấm để dừng và dịch', 'Listening… tap to stop and translate') : CHU(b, 'Bấm để nói tiếng Việt', 'Tap to speak English');
        khoa = !nghe && (!!dangNghe || dangDich);
      }
      var trangThaiNut = nghe ? 'nghe' : (cheDoNghe === 'tu-dong' && tuDong.bat && tuDong.ben === b && dangDich) ? 'dich' : (cheDoNghe === 'tu-dong' && tuDong.bat && tuDong.ben === b && dangDoc) ? 'doc' : '';
      var hinh = trangThaiNut === 'nghe' ? '<i class="song" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : MIC_SVG;
      nut.innerHTML = hinh + '<span>' + chu + '</span>';
      nut.classList.toggle('nghe', nghe);
      nut.classList.toggle('dich', trangThaiNut === 'dich');
      nut.classList.toggle('doc', trangThaiNut === 'doc');
      var nua = nut.closest('.nua');
      if (nua) nua.classList.toggle('luot', cheDoNghe === 'tu-dong' ? (tuDong.bat && tuDong.ben === b) : nghe);
      nut.disabled = khoa;
    });
    $('noi-chuyen').classList.toggle('tu-dong', cheDoNghe === 'tu-dong');
    datThanhNghe();
    var c = $('nut-cach-nghe');
    if (c) c.textContent = cheDoNghe === 'tu-dong' ? '🎙 Tự động' : '🎙 Bấm nói';
  }

  /* Thanh nghe chung: một thanh cho cả cuộc nói chuyện, cho biết máy đang nghe tiếng nào, đang dịch hay đang đọc. */
  function datThanhNghe() {
    var tn = $('thanh-nghe'); if (!tn) return;
    var b = tuDong.ben, nghe = cheDoNghe === 'tu-dong' && tuDong.bat && dangNghe === b;
    var tt = !tuDong.bat ? 'dung' : dangDich ? 'dich' : dangDoc ? 'doc' : nghe ? 'nghe' : 'cho';
    var chu, phu;
    if (tt === 'dung') { chu = 'Đã tạm dừng · Paused'; phu = 'Chạm để nghe tiếp · Tap to resume'; }
    else if (tt === 'dich') { chu = 'Đang dịch… · Translating…'; phu = ''; }
    else if (tt === 'doc') { chu = b === 'vi' ? 'Đang đọc cho khách…' : 'Đang đọc tiếng Việt…'; phu = 'Reading it out'; }
    else if (b === 'vi') { chu = 'Đang nghe tiếng Việt…'; phu = AI.bat && AI.trangThai === 'san' ? '🧠 AI tự nhận khi khách nói tiếng Anh · Just speak English' : 'Khách nói: chạm EN hoặc phía khách · Guest: tap EN'; }
    else { chu = 'Listening for English…'; phu = AI.bat && AI.trangThai === 'san' ? '🧠 AI tự nhận khi bạn nói tiếng Việt' : 'Bạn nói tiếng Việt: chạm VI hoặc phía mình'; }
    tn.className = 'thanh-nghe ' + tt + ' ben-' + b;
    $('tn-hinh').innerHTML = tt === 'nghe' ? '<i class="song" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : MIC_SVG;
    $('tn-chu').textContent = chu;
    $('tn-phu').textContent = phu;
    tn.querySelectorAll('[data-nghe]').forEach(function (x) { x.setAttribute('aria-pressed', String(tuDong.bat && x.dataset.nghe === b)); });
  }

  /* Ghép kết quả: trên Android, chế độ nghe dài hay trả về câu sau đã chứa câu trước, nên chỉ giữ câu dài hơn. */
  function ghepKetQua(e) {
    var cuoi = [], tam = '', tinCay = 1;
    for (var i = 0; i < e.results.length; i++) {
      var t = e.results[i][0].transcript.trim();
      if (!t) continue;
      if (e.results[i].isFinal) {
        var c = e.results[i][0].confidence;
        if (c > 0 && c < tinCay) tinCay = c;
        var truoc = cuoi[cuoi.length - 1];
        if (truoc && t.toLowerCase().indexOf(truoc.toLowerCase()) === 0) cuoi[cuoi.length - 1] = t;
        else if (!truoc || truoc.toLowerCase().indexOf(t.toLowerCase()) !== 0) cuoi.push(t);
      } else tam += (tam ? ' ' : '') + t;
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
    r.maxAlternatives = 1;
    var kq = { cuoi: '', ds: [], tam: '', tinCay: 1 }, loi = '', daXong = false, cho = null;
    function ket() {
      if (daXong) return; daXong = true;
      clearTimeout(cho); clearTimeout(chot); clearTimeout(ngung);
      if (bo === r) bo = null;
      xong(r.boQua ? '' : (kq.cuoi + ' ' + kq.tam).trim(), r.boQua ? 'aborted' : loi, kq.tinCay, kq, r.tCuoi || performance.now());
    }
    var chot = null, ngung = null;
    r.onspeechstart = function () { r.coTieng = true; };
    r.onresult = function (e) {
      r.coTieng = true;
      r.tCuoi = performance.now();
      kq = ghepKetQua(e); hienTam((kq.cuoi + ' ' + kq.tam).trim(), kq);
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
    return r;
  }
  function dungNghe(boQua) { if (bo) bo.dung(boQua); }

  /* Đoán lại ngôn ngữ: đang chờ tiếng Việt mà nghe ra câu tiếng Anh không dấu thì coi là khách nói. */
  var CO_DAU = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;
  var TU_ANH = /\b(the|is|are|you|i|i'm|what|how|can|could|do|does|it|this|that|yes|no|hello|hi|thank|thanks|please|my|your|we|have|want|price|where|when|much|okay|ok)\b/i;
  function doanNgonNgu(cau, ben) {
    if (ben === 'vi' && !CO_DAU.test(cau) && cau.split(/\s+/).length >= 2 && TU_ANH.test(cau)) return 'en';
    if (ben === 'en' && CO_DAU.test(cau)) return 'vi';
    return ben;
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
    if (n) { n.textContent = '🧠 AI ' + (AI.trangThai === 'san' ? 'bật' : AI.trangThai === 'tai' ? AI.phan + '%' : 'tắt'); n.setAttribute('aria-pressed', String(AI.bat)); }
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
     - máy tự lọc câu tiếng Việt và câu tiếng Anh, chỉ đổi ngôn ngữ khi thật sự nghe thấy ngôn ngữ kia. */
  var loiLienTiep = 0;
  function chayTuDong() {
    if (!tuDong.bat || dangDoc || dangDich || bo || cheDoNghe !== 'tu-dong') return;
    if ($('noi-chuyen').classList.contains('an')) return;
    var ben = tuDong.ben, oNghe = $('nghe-' + ben);
    dangNghe = ben; datNutMic();
    var mauDau = aiViTri(), truoc = null, cum = {}, cumXong = {}, phuDe = null;
    // Dịch cuốn chiếu: trình duyệt chốt cụm nào là dịch ngay cụm đó, không chờ hết câu (03/12/2026).
    function dichCum(p, th) {
      var k = th + '|' + p;
      if (!cum[k]) {
        cum[k] = dich(thayThuatNgu(p, th, timThuatNgu(p, th)), th, KHAC[th]).then(function (x) {
          if (th === 'en') x = suaThuatNguVi(p, x);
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
    moBo(ben, true, function (t, k) {
      oNghe.textContent = t; nhipSong(ben);
      kqMoi = k;
      var th = doanNgonNgu(t, ben);
      (k.ds || []).forEach(function (p) { dichCum(p, th); });
      vePhuDe();
    }, function (cau, loi, tinCay, kqCuoi, tNgung) {
      dangNghe = null; oNghe.textContent = ''; kqMoi = null; boPhuDe();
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
      // Máy nghe rất không chắc: thường là người nói ngôn ngữ kia. Không dịch bừa, chuyển sang nghe ngôn ngữ kia và mời nói lại.
      if (cau && tinCay < 0.4 && doanNgonNgu(cau, ben) === ben && !(AI.bat && AI.trangThai === 'san')) {
        var moi = KHAC[ben];
        tuDong.ben = moi;
        $('nghe-' + moi).textContent = CHU(moi, 'Máy chuyển sang nghe tiếng Việt, mời nói lại câu vừa rồi.', 'Now listening for English. Please say that again.');
        datNutMic(); setTimeout(chayTuDong, 250);
        return;
      }
      if (loiNang(loi)) {
        tuDong.bat = false; datNutMic();
        oNghe.textContent = LOI_MIC[loi][ben === 'vi' ? 0 : 1];
        return;
      }
      if (cau) {
        loiLienTiep = 0;
        var that = doanNgonNgu(cau, ben);
        // Không đọc to thì nghe lại ngay, không chờ dịch xong (Android tự tắt máy nghe sau mỗi cụm, chờ là mất chữ đầu câu sau).
        var tiep = function (p) { if (!trangThai.tuDoc) setTimeout(chayTuDong, 0); p.then(function () { rung(15); datNutMic(); chayTuDong(); }); };
        var am = truoc ? true : AI.bat ? (AI.doanThu ? AI.doanThu(ben) : aiLayDoan(mauDau)) : null;
        if (!am || AI.trangThai !== 'san') {
          // Giữ đúng người vừa nói: lần nghe tiếp theo vẫn nghe ngôn ngữ của câu vừa rồi.
          tuDong.ben = that; tiep(xuLy(that, cau, false, { dichSan: dichSan(that), tNgung: tNgung })); datNutMic();
          return;
        }
        // Có AI: dịch trước trong lúc AI nghe lại, để không phải chờ thêm.
        var san = dichSan(that); if (san) san.catch(function () {});
        dangDich = true; datNutMic();
        (truoc || aiKiem(am, ben)).then(function (kq) {
          dangDich = false;
          if (!tuDong.bat) { datNutMic(); return; }
          if (kq && kq.tieng !== ben && Math.abs(kq.diem) >= 1.5) {
            // Máy của trình duyệt nghe nhầm tiếng: chuyển sang nghe đúng tiếng của người vừa nói và giữ ở đó.
            tuDong.ben = kq.tieng;
            if (kq.tieng === 'en' && kq.chu) { tiep(xuLy('en', kq.chu, true, { tNgung: tNgung })); datNutMic(); return; }
            $('nghe-' + kq.tieng).textContent = CHU(kq.tieng, 'Máy chuyển sang nghe tiếng Việt, mời nói lại câu vừa rồi.', 'Now listening for English. Please say that again.');
            datNutMic(); setTimeout(chayTuDong, 250);
            return;
          }
          tuDong.ben = that; tiep(xuLy(that, cau, false, { dichSan: san, tNgung: tNgung })); datNutMic();
        });
        return;
      }
      // Im lặng hoặc lỗi nhẹ: nghe tiếp đúng ngôn ngữ đang nghe. Lỗi liên tiếp thì chờ lâu hơn.
      loiLienTiep = loi && loi !== 'no-speech' && loi !== 'aborted' ? loiLienTiep + 1 : 0;
      datNutMic();
      setTimeout(chayTuDong, loiLienTiep ? Math.min(8000, 800 * loiLienTiep) : 150);
    }, 1200, lamTruoc);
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
  function batTuDong(ben) {
    tuDong.ben = ben; tuDong.bat = true;
    if (bo && dangNghe !== ben) dungNghe(true);
    datNutMic(); chayTuDong();
  }
  function tatTuDong() { tuDong.bat = false; dungNghe(true); datNutMic(); }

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

  ['vi', 'en'].forEach(function (b) {
    $('mic-' + b).onclick = function () {
      if (cheDoNghe === 'bam') { bamNghe(b); return; }
      if (tuDong.bat && tuDong.ben === b) tatTuDong();
      else { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(b); }
    };
  });

  $('tn-chinh').onclick = function () {
    if (tuDong.bat) tatTuDong();
    else { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(tuDong.ben); }
  };
  document.querySelectorAll('#thanh-nghe [data-nghe]').forEach(function (x) {
    x.onclick = function () { if (coDocTo && !dangDoc) speechSynthesis.cancel(); batTuDong(x.dataset.nghe); };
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
      batTuDong(b);
    });
  });

  $('nut-ai').onclick = function () {
    if (AI.trangThai === 'loi') { aiBat(true); return; }
    aiBat(!AI.bat);
    thongBao(AI.bat ? 'Bật AI trên máy: lần đầu tải khoảng 150 MB' : 'Đã tắt AI trên máy');
  };
  $('nut-ai-chinh').onclick = function () { aiBat(AI.trangThai === 'loi' ? true : !AI.bat); };

  function doiCachNghe(moi) {
    if (moi === cheDoNghe) return;
    tuDong.bat = false; bam.dung = true; dungNghe(true); dangNghe = null;
    cheDoNghe = moi; ghi('bebyo-cach-nghe', moi);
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
  function cacThuatNgu(tatCa) {
    var ds = [], nguon = [];
    // Tiếng Anh sang tiếng Việt: thuật ngữ tiếng Anh ít nhầm nghĩa nên dò cả mọi ngành (khách hỏi "pink book" ở chủ đề nào cũng phải ra "sổ hồng").
    if (tatCa) Object.keys(NGANH).forEach(function (k) { nguon = nguon.concat(NGANH[k].terms || []); });
    else nguon = NGANH[trangThai.nganh].terms;
    nguon.forEach(function (t) {
      var vis = t[0].split('|');
      vis.forEach(function (vi) { ds.push({ vi: vi, viChinh: vis[0], en: t[1], ghiChu: t[2] }); });
    });
    return ds.sort(function (a, b) { return b.vi.length - a.vi.length; });
  }
  function timThuatNgu(cau, tu) {
    var thap = chuThuong(cau), gap = [], daGap = {};
    cacThuatNgu(tu === 'en').forEach(function (t) {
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
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(doan) + '&langpair=' + tu + '|' + den + them;
    return layCoHen(url, 6000).then(function (r) { return r.json(); }).then(function (j) {
      var kq = j && j.responseData ? String(j.responseData.translatedText || '') : '';
      if (j && j.quotaFinished || /MYMEMORY WARNING|USED ALL AVAILABLE FREE/i.test(kq)) { var e = new Error('het-luot'); e.hetLuot = true; throw e; }
      if (j && +j.responseStatus === 200 && !kq) throw new Error('trong');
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

  // Dịch chính: Microsoft Azure Translator qua máy chủ nhỏ của Bebyo trên Cloudflare (chìa khóa nằm trên máy chủ,
  // mã ở may-chu-dich/worker.js). Gói miễn phí 2 triệu chữ mỗi tháng, hết thì tự dừng, không trừ tiền (03/12/2026).
  // Chưa có địa chỉ máy chủ thì dùng thẳng dịch miễn phí.
  var MAY_CHU_DICH = '';
  function diaChiMayChu() { return doc('bebyo-may-chu-dich', '') || MAY_CHU_DICH; }
  function dichAzure(doan, tu, den) {
    var url = diaChiMayChu();
    if (!url) return Promise.reject(new Error('khong-co'));
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var h = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    // Gửi dạng chữ thường để trình duyệt không phải hỏi trước máy chủ (nhanh hơn một lượt).
    return fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ q: doan, from: tu, to: den }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().then(function (j) { clearTimeout(h); if (!r.ok || !j || !j.text) throw new Error(j && j.loi || 'may-chu'); return j.text; }); }, function (e) { clearTimeout(h); throw e; });
  }
  // MyMemory hết lượt trong ngày thì nhớ lại, không hỏi nữa cho tới hôm sau.
  function homNay() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function mmHetLuot() { return doc('bebyo-het-luot', '') === homNay(); }
  function dichMotDoan(doan, tu, den) {
    return dichAzure(doan, tu, den).catch(function () { return dichMienPhi(doan, tu, den); });
  }
  function dichMienPhi(doan, tu, den) {
    if (mmHetLuot()) return dichTrenMay(doan, tu, den).catch(function () { var e = new Error('het-luot'); e.hetLuot = true; throw e; });
    // Thử dịch vụ miễn phí hai lần, rồi chuyển sang bộ dịch trên máy nếu có.
    return dichMyMemory(doan, tu, den)
      .catch(function (e) { if (e.hetLuot) ghi('bebyo-het-luot', homNay()); throw e; })
      .catch(function (e) { if (e.hetLuot) throw e; return choGiay(300).then(function () { return dichMyMemory(doan, tu, den); }); })
      .catch(function (e) { return dichTrenMay(doan, tu, den).catch(function () { throw e; }); });
  }

  var dangDichDo = {};
  function dich(cau, tu, den) {
    var khoa = tu + '|' + den + '|' + cau;
    if (boNho[khoa]) return Promise.resolve(boNho[khoa]);
    if (dangDichDo[khoa]) return dangDichDo[khoa];
    var p = dich0(cau, tu, den, khoa);
    dangDichDo[khoa] = p;
    p.then(function () { delete dangDichDo[khoa]; }, function () { delete dangDichDo[khoa]; });
    return p;
  }
  function dich0(cau, tu, den, khoa) {
    if (navigator.onLine === false) return dichTrenMay(cau, tu, den).catch(function () { throw new Error('mat-mang'); });
    var doan = chiaDoan(cau, 450), kq = [];
    return doan.reduce(function (p, d) {
      return p.then(function () { return dichMotDoan(d, tu, den).then(function (x) { kq.push(x); }); });
    }, Promise.resolve()).then(function () {
      var x = kq.join(' ').replace(/\s+/g, ' ').trim();
      nhoLai(khoa, x); return x;
    });
  }

  // Máy dịch đôi khi dịch từng chữ thuật ngữ tiếng Anh ("pink book" thành "cuốn sách màu hồng"): sửa về cách gọi chuẩn.
  var SUA_EN_VI = [
    [/pink book/i, /(cuốn |quyển )?(sách|sổ) (màu )?hồng/gi, 'sổ hồng'],
    [/red book/i, /(cuốn |quyển )?(sách|sổ) (màu )?đỏ/gi, 'sổ đỏ']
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
  var mucDoc = null;
  function xuLy(tu, goc, aiNghe, tc) {
    tc = tc || {};
    var den = KHAC[tu];
    var gap = timThuatNgu(goc, tu);
    var muc = { gio: new Date(), tu: tu, goc: goc, dich: '', loi: [], gap: gap, nganh: trangThai.nganh };
    if (aiNghe) muc.ai = true;
    var o = veTin(muc);
    // Chế độ tự động không đọc to: vẫn nghe tiếp trong lúc dịch (câu sau không phải chờ câu trước).
    var khoa = trangThai.tuDoc || cheDoNghe !== 'tu-dong';
    if (khoa) { dangDich = true; datNutMic(); }
    // Trả về khi đã dịch xong và đọc xong, để chế độ tự động biết lúc nào nghe tiếp.
    var hua = tc.dichSan || dich(thayThuatNgu(goc, tu, gap), tu, den).then(function (x) { return tu === 'en' ? suaThuatNguVi(goc, x) : x; });
    return hua.then(function (kq) {
      // Đo: từ lúc người nói ngừng tới lúc có bản dịch (chỉ lưu số đo, không lưu giọng nói).
      if (tc.tNgung) { muc.treDich = Math.round(performance.now() - tc.tNgung); muc.tNgung = tc.tNgung; }
      muc.dich = kq;
      muc.loi = kiemLoi(goc, kq, tu, gap);
      bienBan.push(muc);
      luuCuoc();
      capNhatTin(o, muc);
      if (khoa) { dangDich = false; datNutMic(); }
      if (trangThai.tuDoc) { mucDoc = muc; return docTo(kq, den); }
    }).catch(function (e) {
      if (khoa) { dangDich = false; datNutMic(); }
      capNhatTin(o, muc, e && e.message);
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
  var lanDoc = 0;
  function docTo(cau, ngonNgu) {
    if (!coDocTo || !cau) return Promise.resolve();
    // Đang bấm nói thì không đọc, để không lẫn vào phần đang nghe.
    if (cheDoNghe === 'bam' && dangNghe) { thongBao('Đang nghe, hãy dừng rồi bấm 🔊'); return Promise.resolve(); }
    // Chế độ tự động: tạm ngừng nghe trong lúc đọc, để máy không nghe lại chính giọng đọc của mình.
    if (bo) dungNghe(true);
    speechSynthesis.cancel();
    var so = ++lanDoc;
    dangDoc = true; datNutMic();
    var g = timGiong(ngonNgu);
    if (g.co && !g.giong && !daBaoThieuGiong[ngonNgu]) {
      daBaoThieuGiong[ngonNgu] = 1;
      thongBao(ngonNgu === 'vi' ? 'Máy chưa có giọng đọc tiếng Việt. Hãy cài trong Cài đặt > Chuyển văn bản thành giọng nói.' : 'Máy chưa có giọng đọc tiếng Anh.');
    }
    return new Promise(function (xong) {
      var daXong = false;
      function ket() {
        if (daXong) return; daXong = true;
        clearTimeout(cho);
        if (so !== lanDoc) { xong(); return; } // đã có lần đọc mới thay thế
        dangDoc = false; datNutMic();
        // Chờ một chút cho hết tiếng vọng rồi mới nghe tiếp.
        setTimeout(function () { xong(); setTimeout(chayTuDong, 0); }, 200);
      }
      // Phòng khi máy không báo đọc xong: tính thời gian theo độ dài câu.
      var cho = setTimeout(ket, Math.min(60000, 2500 + cau.length * (trangThai.cham ? 135 : 95)));
      // Chia câu dài để trình duyệt không tự cắt giữa chừng.
      var ds = chiaDoan(cau, 180);
      ds.forEach(function (d, i) {
        var u = new SpeechSynthesisUtterance(d);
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
    o.ban.appendChild(nutNho(CHU(den, '⛶ Phóng to', '⛶ Enlarge'), function () { phongTo(muc.dich, den); }));
    // Người nói xem bản dịch câu của mình để tự kiểm, có nút sửa câu và báo dịch sai.
    var xem = document.createElement('div'); xem.className = 'ghi';
    xem.textContent = CHU(muc.tu, 'Đã dịch: ', 'Translated: ') + muc.dich;
    o.minh.appendChild(xem);
    if (!muc.san) o.minh.appendChild(nutNho(CHU(muc.tu, '✎ Sửa câu', '✎ Edit'), function () { suaCau(muc); }));
    o.minh.appendChild(nutNho(CHU(muc.tu, '📋 Chép', '📋 Copy'), function () {
      var xong = function () { thongBao(CHU(muc.tu, 'Đã chép bản dịch', 'Translation copied')); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(muc.dich).then(xong, function () { thongBao(CHU(muc.tu, 'Máy không cho chép', 'Copy not allowed')); });
    }));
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
    var tb = function (k) { var a = bienBan.filter(function (m) { return m[k] > 0; }).map(function (m) { return m[k]; }); return a.length ? (a.reduce(function (x, y) { return x + y; }, 0) / a.length / 1000).toFixed(1).replace('.', ',') + ' giây (' + a.length + ' câu)' : ''; };
    if (tb('treDich')) {
      var so = document.createElement('p'); so.className = 'bb-dong bb-so';
      so.textContent = '⏱ Trung bình từ lúc ngừng nói: có bản dịch sau ' + tb('treDich') + (tb('treDoc') ? ', có tiếng đọc sau ' + tb('treDoc') : '');
      hop.appendChild(so);
    }
    bienBan.forEach(function (m) {
      var d = document.createElement('div'); d.className = 'bb-dong';
      var t = document.createElement('small'); t.textContent = gio(m.gio) + ' · ' + ai(m) + (m.treDich ? ' · ⏱ ' + (m.treDich / 1000).toFixed(1).replace('.', ',') + ' giây' : '') + (m.treDoc ? ', đọc ' + (m.treDoc / 1000).toFixed(1).replace('.', ',') + ' giây' : '');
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
  aiBaoTrangThai();
  if (AI.bat) aiTaiBoNao();
  // Cài ra màn hình chính điện thoại như một ứng dụng.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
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
  window.__bebyo = { aiKiem: aiKiem, aiBat: aiBat, aiTrangThai: function () { return AI.trangThai; }, aiLoi: function () { return AI.loiCuoi; }, aiDoanThu: function (fn) { AI.doanThu = fn; }, thu: xuLy, batDau: batDau, bienBan: function () { return bienBan; }, kiemLoi: kiemLoi, chiaDoan: chiaDoan, noiSan: noiSan };
})();
