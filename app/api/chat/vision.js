const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function gorselIncele(dataUrl, userQuestion) {
  const base64Data = dataUrl.split(',')[1];
  const soru = userQuestion || 'Bu görselde ne var ve ne yazıyor? Türkçe olarak açıkla.';
  const kodlar = [];

  // 1. ÖNCELİK: GEMINI 2.5 FLASH VISION
  if (process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const base = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
      const url = apiKey.startsWith('AIza') ? `${base}?key=${apiKey}` : base;
      const headers = { 'Content-Type': 'application/json' };
      if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: `Türkçe cevap ver. Yıldız (*) kullanma. ${soru}` },
              { inline_data: { mime_type: 'image/jpeg', data: base64Data } }
            ]
          }]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return { ok: true, text: txt };
      } else {
        kodlar.push(`1:${res.status}`);
      }
    } catch (e) { kodlar.push('1:ERR'); }
  }

  // 2. ÖNCELİK: GROQ VISION (Llama 4 Scout)
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'meta-llama/llama-4-scout-17b-16e-instruct',
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: `Türkçe cevap ver. Yıldız (*) kullanma. ${soru}` },
              { type: 'image_url', image_url: { url: dataUrl } }
            ]
          }]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.choices?.[0]?.message?.content;
        if (txt) return { ok: true, text: txt };
      } else {
        kodlar.push(`2:${res.status}`);
      }
    } catch (e) { kodlar.push('2:ERR'); }
  }

  // 3. ÖNCELİK: CLOUDFLARE WORKERS AI VISION (Llama 3.2 11B Vision)
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
      const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
      const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/meta/llama-3.2-11b-vision-instruct`;
      const imageBytes = Array.from(Buffer.from(base64Data, 'base64'));

      const res = await fetch(cfUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Türkçe cevap ver. ${soru}`,
          image: imageBytes
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.result?.response;
        if (txt) return { ok: true, text: txt };
      } else {
        kodlar.push(`3:${res.status}`);
      }
    } catch (e) { kodlar.push('3:ERR'); }
  }

  return { ok: false, error: `Görsel şu anda analiz edilemedi [${kodlar.join(' / ')}].` };
}
