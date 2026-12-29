import { NextResponse } from 'next/server';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

async function ingilizceyeCevir(turkceMetin) {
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
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content: 'You are a prompt translator. Translate the Turkish image description into a clear, vivid English image generation prompt keeping EVERY detail (location, objects, actions). Reply with ONLY the English sentence.'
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
      return NextResponse.json({
        error: 'Vercel ayarlarında CLOUDFLARE_ACCOUNT_ID veya CLOUDFLARE_API_TOKEN eksik.'
      }, { status: 500 });
    }

    const englishPrompt = await ingilizceyeCevir(prompt);
    const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/black-forest-labs/flux-1-schnell`;

    const res = await fetch(cfUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: englishPrompt, steps: 6 }),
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
