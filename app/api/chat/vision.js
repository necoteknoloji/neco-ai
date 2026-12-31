const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function gorselIncele(dataUrl, userQuestion) {
  const base64Data = dataUrl.split(',')[1];
  const soru = userQuestion || 'Bu görselde ne var? Türkçe olarak açıkla.';

  // 1. ÖNCELİK: GEMINI 2.5 FLASH VISION (Düzeltilmiş Tam Adres)
  if (process.env.GEMINI_API_KEY) {
    const apiKey = process.env.GEMINI_API_KEY.trim();
    const gemModeller = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    for (const model of gemModeller) {
      try {
        const base = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy8=');
        const url = `${base}${model}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
        }
      } catch (e) {}
    }
  }

  // 2. ÖNCELİK: GROQ VISION
  if (process.env.GROQ_API_KEY) {
    const grqModeller = ['meta-llama/llama-4-scout-17b-16e-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct'];
    for (const model of grqModeller) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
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
        }
      } catch (e) {}
    }
  }

  // 3. ÖNCELİK: NVIDIA VISION
  if (process.env.NVIDIA_API_KEY) {
    const nvModeller = ['microsoft/phi-3.5-vision-instruct', 'nvidia/neva-22b'];
    for (const model of nvModeller) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw=='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.NVIDIA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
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
        }
      } catch (e) {}
    }
  }

  return { ok: false, error: 'Görsel şu anda analiz edilemedi, lütfen tekrar deneyin.' };
}
