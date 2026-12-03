/* Bebyo: máy chủ dịch nhỏ trên Cloudflare Workers.
   Giữ chìa khóa Microsoft Azure Translator ở ô bí mật (Secret) của Cloudflare, không bao giờ để trong trang web.
   Ô bí mật cần có: AZURE_KEY (chìa khóa), AZURE_REGION (vùng của tài nguyên Translator, ví dụ southeastasia).
   Trang Bebyo gửi: POST { q: "câu cần dịch", from: "vi", to: "en" }  →  trả về { text: "bản dịch" }.
   File này công khai được vì không chứa chìa khóa. */

var CHO_PHEP = ['https://vuongb749-gif.github.io', 'http://localhost', 'http://127.0.0.1'];
var NGON_NGU = { vi: 1, en: 1 };
var DAI_TOI_DA = 1500;          // chữ mỗi lần gửi
var LAN_MOI_PHUT = 90;          // mỗi máy khách, chặn phá phách (đếm gần đúng)
var dem = new Map();

function nguonHopLe(o) {
  return !!o && CHO_PHEP.some(function (x) { return o === x || o.indexOf(x + ':') === 0; });
}
function traLoi(body, status, origin) {
  var h = { 'content-type': 'application/json; charset=utf-8', 'vary': 'Origin' };
  if (nguonHopLe(origin)) { h['access-control-allow-origin'] = origin; h['access-control-allow-methods'] = 'POST, OPTIONS'; h['access-control-allow-headers'] = 'content-type'; h['access-control-max-age'] = '86400'; }
  return new Response(body === null ? null : JSON.stringify(body), { status: status, headers: h });
}
function quaNhieu(ip) {
  var phut = Math.floor(Date.now() / 60000), k = ip + '|' + phut, n = (dem.get(k) || 0) + 1;
  dem.set(k, n);
  if (dem.size > 5000) dem.forEach(function (_, x) { if (!x.endsWith('|' + phut)) dem.delete(x); });
  return n > LAN_MOI_PHUT;
}

export default {
  async fetch(req, env) {
    var origin = req.headers.get('origin') || '';
    if (req.method === 'OPTIONS') return traLoi(null, 204, origin);
    if (req.method !== 'POST') return traLoi({ loi: 'chi-nhan-post' }, 405, origin);
    if (!nguonHopLe(origin)) return traLoi({ loi: 'khong-cho-phep' }, 403, origin);
    if (!env.AZURE_KEY) return traLoi({ loi: 'chua-co-chia-khoa' }, 500, origin);
    if (quaNhieu(req.headers.get('cf-connecting-ip') || 'x')) return traLoi({ loi: 'qua-nhieu' }, 429, origin);
    var v;
    try { v = await req.json(); } catch (e) { return traLoi({ loi: 'sai-du-lieu' }, 400, origin); }
    var q = String(v && v.q || '').trim();
    if (!q || q.length > DAI_TOI_DA || !NGON_NGU[v.from] || !NGON_NGU[v.to] || v.from === v.to) return traLoi({ loi: 'sai-du-lieu' }, 400, origin);
    var h = { 'Ocp-Apim-Subscription-Key': env.AZURE_KEY, 'Content-Type': 'application/json' };
    if (env.AZURE_REGION) h['Ocp-Apim-Subscription-Region'] = env.AZURE_REGION;
    var r = await fetch('https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=' + v.from + '&to=' + v.to, {
      method: 'POST', headers: h, body: JSON.stringify([{ Text: q }])
    });
    // 403 khi hết 2 triệu chữ miễn phí của tháng (gói F0 tự dừng, không trừ tiền); 429 khi gửi quá nhanh.
    if (!r.ok) return traLoi({ loi: r.status === 403 ? 'het-luot' : 'azure-' + r.status }, r.status === 403 || r.status === 429 ? 429 : 502, origin);
    var j = await r.json();
    var text = j && j[0] && j[0].translations && j[0].translations[0] ? j[0].translations[0].text : '';
    return text ? traLoi({ text: text }, 200, origin) : traLoi({ loi: 'trong' }, 502, origin);
  }
};
