/* Bebyo: bộ dịch chạy ngay trên máy người dùng (04/12/2026, chủ dự án: dùng thoải mái, không bị báo hết lượt miễn phí).
   - Không giới hạn lượt, không tốn tiền, mất mạng vẫn dịch được; câu nói không gửi đi đâu.
   - Bộ dịch: envit5-translation của VietAI (giấy phép OpenRAIL-M), bản ONNX nén 8 bit (huuquyet/envit5-translation),
     chạy bằng transformers.js (Apache-2.0). Một bộ cho cả hai chiều: thêm "vi: " hoặc "en: " trước câu.
   - Tải một lần khoảng 320 MB từ Hugging Face, trình duyệt giữ lại cho lần sau.
   - Đo trên máy tính 04/12/2026: khoảng 0,3 đến 1,3 giây một câu. Chọn envit5 vì dịch tốt hơn hẳn opus-mt
     (opus-mt dịch "Is the management fee included?" thành "Có phải là tiền thuê nhà?").
   - Bộ dịch hay đổi sai số tiền ("50 triệu" thành "$50,000") và tên riêng ("Zalo" thành "Kik"): app.js thay các chỗ đó
     bằng [1], [2]... trước khi gửi vào đây, dịch xong mới trả lại đúng giá trị. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

var MO_HINH = 'huuquyet/envit5-translation';
var BAN = '65be5275a7a47cfe74d16223e24c3b6aec7d6882'; // giữ đúng một bản, nơi đăng có đổi cũng không ảnh hưởng
env.allowLocalModels = false;

var san = null, dich = null, hang = Promise.resolve();

function tai() {
  if (san) return san;
  var tienDo = {};
  function bao(p) {
    if (p.status === 'progress' && p.file && p.total) {
      tienDo[p.file] = [p.loaded, p.total];
      var a = 0, b = 0; Object.keys(tienDo).forEach(function (k) { a += tienDo[k][0]; b += tienDo[k][1]; });
      postMessage({ lenh: 'tien-do', phan: b ? Math.round(a / b * 100) : 0, mb: Math.round(b / 1e6) });
    }
  }
  san = pipeline('text2text-generation', MO_HINH, { dtype: 'q8', device: 'wasm', revision: BAN, progress_callback: bao })
    .then(function (p) {
      dich = p;
      // Chạy thử một câu ngắn cho bộ dịch khởi động, để câu đầu tiên của người dùng không phải chờ lâu.
      return p('en: Hello.', { max_new_tokens: 8 });
    })
    .then(function () { postMessage({ lenh: 'san' }); });
  san.catch(function (e) { san = null; postMessage({ lenh: 'loi', loi: String((e && e.message) || e) }); });
  return san;
}

// Bộ dịch chỉ chạy được một câu một lúc: xếp hàng.
function dichCau(cau, tu) {
  var p = hang.then(function () { return tai(); }).then(function () {
    return dich(tu + ': ' + cau, { max_new_tokens: Math.min(400, 40 + Math.round(cau.length * 0.9)) });
  }).then(function (ra) {
    return String((ra && ra[0] && ra[0].generated_text) || '').replace(/^\s*(?:en|vi)\s*:\s*/i, '').replace(/\s+/g, ' ').trim();
  });
  hang = p.catch(function () {});
  return p;
}

onmessage = function (e) {
  var m = e.data || {};
  if (m.lenh === 'tai') { tai().catch(function () {}); return; }
  if (m.lenh === 'dich') {
    var t0 = performance.now();
    dichCau(m.cau, m.tu).then(function (kq) {
      postMessage({ lenh: 'xong', id: m.id, kq: kq, ms: Math.round(performance.now() - t0) });
    }, function (err) {
      postMessage({ lenh: 'xong', id: m.id, loi: String((err && err.message) || err) });
    });
  }
};
