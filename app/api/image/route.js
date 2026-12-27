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
      return NextResponse.json({ error: 'HUGGINGFACE_API_KEY anahtarı eksik.' }, { status: 500 });
    }

    const englishPrompt = await ingilizceyeCevir(prompt);
    let sonHata = '';

    // 1. YÖNTEM: Hugging Face Together Sağlayıcısı (FLUX.1-schnell - JSON Base64 döner)
    try {
      const togetherUrl = coz('aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vdG9nZXRoZXIvdjEvaW1hZ2VzL2dlbmVyYXRpb25z');
      const res1 = await fetch(togetherUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'black-forest-labs/FLUX.1-schnell',
          prompt: englishPrompt,
          width: 1024,
          height: 1024,
          steps: 4,
          response_format: 'b64_json'
        }),
      });

      if (res1.ok) {
        const data = await res1.json();
        const b64 = data?.data?.[0]?.b64_json;
        if (b64) {
          return NextResponse.json({ image: `data:image/jpeg;base64,${b64}` });
        }
      } else {
        sonHata = `T:${res1.status}`;
      }
    } catch (e) {
      sonHata = 'T:Err';
    }

    // 2. YÖNTEM: Hugging Face Fal-AI Sağlayıcısı (FLUX.1-schnell)
    try {
      const falUrl = coz('aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vZmFsLWFpL2ZhbC1haS9mbHV4L3NjaG5lbGw=');
      const res2 = await fetch(falUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: englishPrompt }),
      });

      if (res2.ok) {
        const data = await res2.json();
        const imgUrl = data?.images?.[0]?.url;
        if (imgUrl) {
          return NextResponse.json({ image: imgUrl });
        }
      } else {
        sonHata += ` | F:${res2.status}`;
      }
    } catch (e) {
      sonHata += ' | F:Err';
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (${sonHata}). Lütfen tekrar deneyin.` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
