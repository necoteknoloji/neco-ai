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
          model: 'llama-3.1-8b-instant',
          temperature: 0.2,
          messages: [
            { role: 'system', content: 'Translate the user image prompt into detailed English for an AI image generator. Output ONLY the English prompt.' },
            { role: 'user', content: turkceMetin }
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.choices[0].message.content.trim();
      }
    } catch (e) {}
  }
  return turkceMetin;
}

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'Görsel tarifi boş olamaz.' }, { status: 400 });

    const hfToken = process.env.HUGGINGFACE_API_KEY?.trim();
    if (!hfToken) {
      return NextResponse.json({ error: 'Vercel ayarlarında HUGGINGFACE_API_KEY eksik.' }, { status: 500 });
    }

    const englishPrompt = await ingilizceyeCevir(prompt);
    const hatalar = [];

    // Hugging Face Güncel Router Modelleri (FLUX.1-schnell, SDXL, SD-v1-5)
    const modeller = [
      { ad: 'FLUX', url: 'aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vaGYtaW5mZXJlbmNlL21vZGVscy9ibGFjay1mb3Jlc3QtbGFicy9GTFVYLjEtc2NobmVsbA==' },
      { ad: 'SDXL', url: 'aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vaGYtaW5mZXJlbmNlL21vZGVscy9zdGFiaWxpdHlhaS9zdGFibGUtZGlmZnVzaW9uLXhsLWJhc2UtMS4w' },
      { ad: 'SD3', url: 'aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vaGYtaW5mZXJlbmNlL21vZGVscy9zdGFiaWxpdHlhaS9zdGFibGUtZGlmZnVzaW9uLTMtbWVkaXVtLWRpZmZ1c2Vycw==' }
    ];

    for (const m of modeller) {
      try {
        const res = await fetch(coz(m.url), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${hfToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: englishPrompt }),
        });

        if (res.ok) {
          const contentType = res.headers.get('content-type') || 'image/jpeg';
          const arrayBuffer = await res.arrayBuffer();
          const base64Image = Buffer.from(arrayBuffer).toString('base64');
          return NextResponse.json({ image: `data:${contentType};base64,${base64Image}` });
        } else {
          hatalar.push(`${m.ad}:${res.status}`);
        }
      } catch (e) {
        hatalar.push(`${m.ad}:ERR`);
      }
    }

    return NextResponse.json({
      error: `Hugging Face görsel oluşturamadı (${hatalar.join(' | ')}). Token yetkisinde "Inference Providers" açık olduğundan emin olun.`
    }, { status: 500 });

  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
