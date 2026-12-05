/* Bebyo: bộ nhận giọng chạy ngay trên máy người dùng (05/12/2026). Không gửi âm thanh đi đâu.
   Việc: nghe một đoạn nói vài giây, rút ra "dấu giọng" (256 con số, giống nhau khi cùng một người nói),
   để Bebyo nhớ và nhận ra giọng của từng người đã lưu. Không giữ âm thanh.
   Bộ nhận giọng: WeSpeaker ResNet34 (huấn luyện trên VoxCeleb, giấy phép CC BY 4.0), bản rút gọn 6,7 MB
   của onnx-community, chạy bằng transformers.js (Apache-2.0) trên bộ xử lý thường (WebAssembly), chạy được cả trên điện thoại.
   Ghim đúng phiên bản bộ nhận giọng để dấu giọng đã lưu không bị lệch khi bên kia cập nhật. */
import { AutoProcessor, AutoModel, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

var MO_HINH = 'onnx-community/wespeaker-voxceleb-resnet34-LM';
var BAN = '6a61a1833ff2583aabeba044f5c8221f00b67ceb';
env.allowLocalModels = false;

var san = null, proc, model;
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
  san = Promise.all([
    AutoProcessor.from_pretrained(MO_HINH, { revision: BAN, progress_callback: bao }),
    AutoModel.from_pretrained(MO_HINH, { revision: BAN, dtype: 'q8', device: 'wasm', progress_callback: bao })
  ]).then(function (x) { proc = x[0]; model = x[1]; });
  san.catch(function () { san = null; });
  return san;
}

async function dauGiong(am) {
  await tai();
  var vao = await proc(am);
  var ra = await model(vao);
  var t = ra.embeddings || ra.last_hidden_state || ra[Object.keys(ra)[0]];
  return Array.from(t.data);
}

self.onmessage = function (e) {
  var m = e.data;
  if (m.lenh === 'tai') tai().then(function () { postMessage({ lenh: 'san' }); }, function (err) { postMessage({ lenh: 'loi', loi: String((err && err.message) || err) }); });
  else if (m.lenh === 'dau') dauGiong(m.am).then(function (v) { postMessage({ lenh: 'dau', id: m.id, v: v }); }, function (err) { postMessage({ lenh: 'dau', id: m.id, loi: String((err && err.message) || err) }); });
};
