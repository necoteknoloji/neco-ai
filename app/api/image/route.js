import { NextResponse } from 'next/server';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

async function sahneTarifiOlustur(turkceMetin) {
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.3,
          messages: [
            {
              role: 'system',
              content: 'Convert the Turkish image request into a concrete, visually explicit English prompt for an image generator. Describe every object clearly (e.g., if drinking tea, explicitly write "holding a glass cup of tea"). Output ONLY the English prompt.'
            },
            { role: 'user', content: turkceMetin }
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.choices[0].message.content.trim().replace(/^["']|["']$/g, '');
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

    const englishPrompt = await sahneTarifiOlustur(prompt);
    const cfBase = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/`;

    // 1. ÖNCELİK: Leonardo Phoenix 1.0 (Komutlara ve nesnelere en yüksek sadakat gösteren ücretsiz model)
    try {
      const res1 = await fetch(`${cfBase}@cf/leonardo/phoenix-1.0`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: englishPrompt, width: 1024, height: 1024, num_steps: 20 }),
      });

      if (res1.ok) {
        const arrayBuffer = await res1.arrayBuffer();
        const base64Image = Buffer.from(arrayBuffer).toString('base64');
        return NextResponse.json({ image: `data:image/png;base64,${base64Image}` });
      }
    } catch (e) {}

    // 2. ÖNCELİK: FLUX.1-schnell Yedek
    const res2 = await fetch(`${cfBase}@cf/black-forest-labs/flux-1-schnell`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: englishPrompt, steps: 6 }),
    });

    if (res2.ok) {
      const data = await res2.json();
      if (data?.result?.image) {
        return NextResponse.json({ image: `data:image/jpeg;base64,${data.result.image}` });
      }
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (Kod: ${res2.status}).` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
