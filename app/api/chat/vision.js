const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function gorselIncele(dataUrl, userQuestion) {
  const base64Data = dataUrl.split(',')[1];
  const soru = userQuestion || 'Bu görselde ne var ve ne yazıyor?';

  // 1. HIZLI GÖRSEL ANALİZİ (Cloudflare Workers AI - 6 sn zaman aşımı korumalı)
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
      const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
      const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/unum/uform-gen2-qwen-500m`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);

      const res = await fetch(cfUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Describe this image in detail, including all visible text, titles, and objects.',
          image: [...Buffer.from(base64Data, 'base64')]
        }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json();
        const hamAciklama = data?.result?.description || data?.result?.response;

        if (hamAciklama) {
          // Görselden okunan bilgiyi Groq 70B ile kullanıcının sorusuna göre akıcı Türkçeye çevir
          if (process.env.GROQ_API_KEY) {
            const trRes = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                temperature: 0.2,
                messages: [
                  { role: 'system', content: 'Sen NECO AI asistanısın. Sana verilen görsel analizini kullanarak kullanıcının sorusunu doğal, akıcı ve net bir Türkçeyle yanıtla. Yıldız (*) kullanma.' },
                  { role: 'user', content: `Görsel Analizi: ${hamAciklama}\n\nKullanıcı Sorusu: ${soru}` }
                ]
              }),
            });
            if (trRes.ok) {
              const trData = await trRes.json();
              return { ok: true, text: trData.choices[0].message.content };
            }
          }
          return { ok: true, text: hamAciklama };
        }
      }
    } catch (e) {}
  }

  return { ok: false, error: 'Görsel şu anda analiz edilemedi, lütfen tekrar deneyin.' };
}
