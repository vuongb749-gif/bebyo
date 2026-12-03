/* Bebyo: AI nghe giọng nói chạy ngay trên máy người dùng (không gửi âm thanh đi đâu, không tính tiền theo phút).
   Bộ AI: Whisper base của OpenAI (giấy phép MIT), bản fp16 của onnx-community, chạy bằng transformers.js (Apache-2.0)
   trên chip đồ họa (WebGPU). Tải một lần khoảng 150 MB, trình duyệt tự giữ lại cho lần sau.
   Đo trên máy chủ dự án 03/12/2026: nhận tiếng khoảng 2 giây; chạy bằng bộ xử lý thường mất 6 giây trở lên nên không dùng.
   Việc chính: nghe đoạn âm thanh vừa nói và cho biết là tiếng Việt hay tiếng Anh.
   Khi máy nghe của trình duyệt đang chờ tiếng Việt mà khách nói tiếng Anh, AI ghi lại câu tiếng Anh đó. */
import { AutoProcessor, AutoTokenizer, WhisperForConditionalGeneration, Tensor, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

var MO_HINH = 'onnx-community/whisper-base';
env.allowLocalModels = false;
var CAU_HINH = null;
async function chonCauHinh() {
  var gpu = self.navigator && navigator.gpu ? await navigator.gpu.requestAdapter().catch(function () { return null; }) : null;
  if (gpu && gpu.features && gpu.features.has('shader-f16')) return { device: 'webgpu', dtype: 'fp16' };
  var e = new Error('cham'); e.cham = true; throw e;
}
var san = null, proc, tok, model, maSot, maVi, maEn;

function tai() {
  if (san) return san;
  var tienDo = {};
  function bao(p) {
    if (p.status === 'progress' && p.file && p.total) {
      tienDo[p.file] = [p.loaded, p.total];
      var a = 0, b = 0; Object.keys(tienDo).forEach(function (k) { a += tienDo[k][0]; b += tienDo[k][1]; });
      postMessage({ lenh: 'tien-do', phan: b ? Math.round(a / b * 100) : 0 });
    }
  }
  san = (CAU_HINH ? Promise.resolve(CAU_HINH) : chonCauHinh()).then(function (ch) { CAU_HINH = ch; return Promise.all([
    AutoProcessor.from_pretrained(MO_HINH, { progress_callback: bao }),
    AutoTokenizer.from_pretrained(MO_HINH, { progress_callback: bao }),
    WhisperForConditionalGeneration.from_pretrained(MO_HINH, { dtype: CAU_HINH.dtype, device: CAU_HINH.device, progress_callback: bao })
  ]); }).then(function (x) {
    proc = x[0]; tok = x[1]; model = x[2];
    function ma(t) { return tok.encode(t, { add_special_tokens: false })[0]; }
    maSot = ma('<|startoftranscript|>'); maVi = ma('<|vi|>'); maEn = ma('<|en|>');
    // Chạy thử một lần cho chip đồ họa khởi động, để câu nói đầu tiên không phải chờ lâu.
    return nhanTieng(new Float32Array(16000));
  });
  san.catch(function () { san = null; });
  return san;
}

// Bỏ đoạn lặp lại vô nghĩa ("quý vị quý vị quý vị...") mà AI đôi khi sinh ra.
function boLap(s) {
  return s.replace(/(\b[^.?!]{2,40}?)(?:[\s,]+\1\b){2,}/gi, '$1').replace(/\s+/g, ' ').trim();
}

async function nhanTieng(am) {
  var f = (await proc(am)).input_features;
  var ra = await model({ input_features: f, decoder_input_ids: new Tensor('int64', BigInt64Array.from([BigInt(maSot)]), [1, 1]) });
  return { f: f, vi: ra.logits.data[maVi], en: ra.logits.data[maEn] };
}
async function kiem(am, nghe) {
  await tai();
  var giay = am.length / 16000;
  var n = await nhanTieng(am), f = n.f, vi = n.vi, en = n.en;
  var tieng = vi > en ? 'vi' : 'en', diem = vi - en, chu = '';
  // Máy của trình duyệt nghe nhầm tiếng: AI ghi lại câu tiếng Anh (bộ AI nhỏ ghi tiếng Anh tốt hơn tiếng Việt).
  if (tieng !== nghe && tieng === 'en' && Math.abs(diem) >= 1.5) {
    var ids = await model.generate({ input_features: f, language: 'en', task: 'transcribe', max_new_tokens: Math.min(160, Math.ceil(giay * 7) + 12), no_repeat_ngram_size: 4 });
    chu = boLap(tok.batch_decode(ids, { skip_special_tokens: true })[0] || '');
  }
  return { tieng: tieng, diem: diem, chu: chu };
}

onmessage = function (e) {
  var m = e.data;
  if (m.lenh === 'tai') { if (m.mo_hinh) MO_HINH = m.mo_hinh; if (m.device) CAU_HINH.device = m.device; if (m.dtype) CAU_HINH.dtype = m.dtype; tai().then(function () { postMessage({ lenh: 'san' }); }, function (er) { postMessage({ lenh: 'loi', loi: er && er.cham ? 'cham' : String(er && er.message || er) }); }); }
  else if (m.lenh === 'kiem') kiem(m.am, m.nghe).then(function (kq) { kq.lenh = 'kq'; kq.id = m.id; postMessage(kq); }, function (er) { postMessage({ lenh: 'kq', id: m.id, loi: String(er && er.message || er) }); });
};
