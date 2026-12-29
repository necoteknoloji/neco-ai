import { NextResponse } from 'next/server';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

async function ingilizceyeCevir(turkceMetin) {
  // 1. Önce Gemini 2.5 Flash ile kusursuz İngilizce görsel tarifine çevir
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
            parts: [{
              text: `Translate this Turkish image description into a clear, literal English image generation prompt. Keep every single object and detail. Output ONLY the English prompt, nothing else:\n"${turkceMetin}"`
            }]
          }],
          generationConfig: { temperature: 0.1, thinkingConfig: { thinkingBudget: 0 } }
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const ceviri = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (ceviri && ceviri.length > 2) return ceviri.replace(/^["']|["']$/g, '');
      }
    } catch (e) {}
  }

  // 2. Yedek olarak Groq ile çevir
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          temperature: 0.1,
          messages: [
            { role: 'system', content: 'Translate Turkish to literal English for an AI image generator. Output ONLY the English words.' },
            { role: 'user', content: turkceMetin }
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const ceviri = data.choices[0].message.content.trim();
        if (ceviri && ceviri.length > 2) return ceviri.replace(/^["']|["']$/g, '');
      }
    } catch (e) {}
  }

  return turkceMetin;
}

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'Görsel tarifi boş olamaz.' }, { status: 400 });

    const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const cfToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

    if (!cfAccount || !cfToken) {
      return NextResponse.json({ error: 'CLOUDFLARE_ACCOUNT_ID veya CLOUDFLARE_API_TOKEN eksik.' }, { status: 500 });
    }

    const englishPrompt = await ingilizceyeCevir(prompt);
    const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/black-forest-labs/flux-1-schnell`;

    const res = await fetch(cfUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: `${englishPrompt}, ultra detailed, sharp focus, 8k`,
        steps: 8
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.result?.image) {
        return NextResponse.json({ image: `data:image/jpeg;base64,${data.result.image}` });
      }
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (Kod: ${res.status}).` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
