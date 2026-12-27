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
      return NextResponse.json({ error: 'HUGGINGFACE_API_KEY eksik.' }, { status: 500 });
    }

    const englishPrompt = await ingilizceyeCevir(prompt);
    let hatalar = [];

    // 1. DENEME: Hugging Face -> Together (Standart model adı ve sade parametre)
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
          prompt: englishPrompt
        }),
      });

      if (res1.ok) {
        const data = await res1.json();
        const imgObj = data?.data?.[0];
        if (imgObj?.b64_json) return NextResponse.json({ image: `data:image/jpeg;base64,${imgObj.b64_json}` });
        if (imgObj?.url) return NextResponse.json({ image: imgObj.url });
      } else {
        const errText = await res1.text();
        hatalar.push(`T:${res1.status}`);
      }
    } catch (e) { hatalar.push('T:Err'); }

    // 2. DENEME: Hugging Face -> Nscale Sağlayıcısı (FLUX.1-schnell)
    try {
      const nscaleUrl = coz('aHR0cHM6Ly9yb3V0ZXIuaHVnZ2luZ2ZhY2UuY28vbnNjYWxlL3YxL2ltYWdlcy9nZW5lcmF0aW9ucw==');
      const res2 = await fetch(nscaleUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'black-forest-labs/FLUX.1-schnell',
          prompt: englishPrompt
        }),
      });

      if (res2.ok) {
        const data = await res2.json();
        const imgObj = data?.data?.[0];
        if (imgObj?.b64_json) return NextResponse.json({ image: `data:image/jpeg;base64,${imgObj.b64_json}` });
        if (imgObj?.url) return NextResponse.json({ image: imgObj.url });
      } else {
        hatalar.push(`N:${res2.status}`);
      }
    } catch (e) { hatalar.push('N:Err'); }

    // 3. DENEME: Cloudflare / Pollinations Yedek (Eğer HF aylık $0.10 ücretsiz kotası dolduysa devreye girer)
    const fallbackUrl = `${coz('aHR0cHM6Ly9pbWFnZS5wb2xsaW5hdGlvbnMuYWkvcHJvbXB0Lw==')}${encodeURIComponent(englishPrompt)}?width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 99999)}`;
    return NextResponse.json({ image: fallbackUrl });

  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
