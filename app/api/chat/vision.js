const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function gorselIncele(dataUrl, userQuestion) {
  const base64Data = dataUrl.split(',')[1];
  const soru = userQuestion || 'Bu görselde ne var? Türkçe olarak açıkla.';
  const hatalar = [];

  if (process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
      const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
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
        hatalar.push(`GEM:${res.status}`);
      }
    } catch (e) { hatalar.push('GEM:ERR'); }
  }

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
        return { ok: true, text: data.choices[0].message.content };
      } else {
        hatalar.push(`GRQ:${res.status}`);
      }
    } catch (e) { hatalar.push('GRQ:ERR'); }
  }

  if (process.env.NVIDIA_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw=='), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.NVIDIA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'meta/llama-3.2-90b-vision-instruct',
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: `Türkçe cevap ver. ${soru}` },
              { type: 'image_url', image_url: { url: dataUrl } }
            ]
          }]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return { ok: true, text: data.choices[0].message.content };
      } else {
        hatalar.push(`NV:${res.status}`);
      }
    } catch (e) { hatalar.push('NV:ERR'); }
  }

  return { ok: false, error: `Görsel incelenemedi (${hatalar.join(' | ') || 'Anahtar yok'}).` };
}
