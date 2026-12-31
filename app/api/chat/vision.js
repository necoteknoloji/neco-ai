const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function gorselIncele(dataUrl, userQuestion) {
  const base64Data = dataUrl.split(',')[1];
  const soru = userQuestion || 'Bu görselde ne var ve ne yazıyor? Türkçe olarak detaylı açıkla.';
  const kodlar = [];

  // 1. ÖNCELİK: GROQ DİNAMİK VISION (Aktif modeli API'den otomatik bulur, asla 404 vermez)
  if (process.env.GROQ_API_KEY) {
    try {
      const grqKey = process.env.GROQ_API_KEY.trim();
      const modelsRes = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL21vZGVscw=='), {
        headers: { 'Authorization': `Bearer ${grqKey}` }
      });
      let visionModel = 'meta-llama/llama-4-scout-17b-16e-instruct';
      if (modelsRes.ok) {
        const mData = await modelsRes.json();
        const found = (mData.data || []).find(m => /vision|scout|maverick|pixtral|llava/i.test(m.id));
        if (found) visionModel = found.id;
      }

      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${grqKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: visionModel,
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
        kodlar.push(`1:${res.status}`);
      }
    } catch (e) { kodlar.push('1:ERR'); }
  }

  // 2. ÖNCELİK: GEMINI DİNAMİK VISION (Çalışan Gemini modelini otomatik bulur)
  if (process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const listBase = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscw==');
      const listRes = await fetch(`${listBase}?key=${apiKey}`);
      let gemModel = 'models/gemini-2.5-flash';
      if (listRes.ok) {
        const lData = await listRes.json();
        const found = (lData.models || []).find(m =>
          (m.supportedGenerationMethods || []).includes('generateContent') &&
          /flash/i.test(m.name) && !/8b|lite|tts|image/i.test(m.name)
        );
        if (found) gemModel = found.name;
      }

      const genUrl = `${listBase.replace('/models', '')}/${gemModel}:generateContent?key=${apiKey}`;
      const res = await fetch(genUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: `Türkçe cevap ver. Yıldız (*) kullanma. ${soru}` },
              { inlineData: { mimeType: 'image/jpeg', data: base64Data } }
            ]
          }]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return { ok: true, text: txt };
      } else {
        kodlar.push(`2:${res.status}`);
      }
    } catch (e) { kodlar.push('2:ERR'); }
  }

  // 3. ÖNCELİK: CLOUDFLARE LİSANSSIZ VISION (LLaVA 1.5 - Direkt Çalışır)
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
      const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
      const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/llava-hf/llava-1.5-7b-hf`;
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
        const txt = data?.result?.description || data?.result?.response;
        if (txt) return { ok: true, text: txt };
      } else {
        kodlar.push(`3:${res.status}`);
      }
    } catch (e) { kodlar.push('3:ERR'); }
  }

  return { ok: false, error: `Görsel şu anda analiz edilemedi [${kodlar.join(' / ')}].` };
}
