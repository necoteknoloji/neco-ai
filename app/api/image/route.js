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

    const englishPrompt = await ingilizceyeCevir(prompt);
    let sonHata = '';

    // 1. ÖNCELİK: GOOGLE AI STUDIO YEREL GÖRSEL MOTORU (Elindeki GEMINI_API_KEY ile ücretsiz)
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoLWltYWdlOmdlbmVyYXRlQ29udGVudA==');
        const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Generate a high quality image: ${englishPrompt}` }] }],
            generationConfig: { responseModalities: ['IMAGE'] }
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const parts = data?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find(p => p.inlineData?.data);
          if (imgPart) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            return NextResponse.json({ image: `data:${mime};base64,${imgPart.inlineData.data}` });
          }
        } else {
          sonHata = `G:${res.status}`;
        }
      } catch (e) {
        sonHata = 'G:Err';
      }
    }

    // 2. ÖNCELİK: HUGGING FACE TOGETHER ÜCRETSİZ FLUX MODELİ
    if (process.env.HUGGINGFACE_API_KEY) {
      try {
        const togetherUrl = coz('aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vdG9nZXRoZXIvdjEvaW1hZ2VzL2dlbmVyYXRpb25z');
        const res2 = await fetch(togetherUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'black-forest-labs/FLUX.1-schnell-Free',
            prompt: englishPrompt,
            steps: 4
          }),
        });

        if (res2.ok) {
          const data = await res2.json();
          const imgObj = data?.data?.[0];
          if (imgObj?.b64_json) {
            return NextResponse.json({ image: `data:image/jpeg;base64,${imgObj.b64_json}` });
          }
          if (imgObj?.url) {
            return NextResponse.json({ image: imgObj.url });
          }
        } else {
          sonHata += ` | HF:${res2.status}`;
        }
      } catch (e) {
        sonHata += ' | HF:Err';
      }
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (${sonHata}). Lütfen tekrar deneyin.` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
