import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve hızlı bir yapay zeka asistanısın.

KURALLAR:
1. Kullanıcının adını bilmiyorsun; kullanıcıya isimle hitap etme.
2. Sadece biri sana "Neco" veya "Selam Neco" diyerek seslenirse "Efendim, buyurun! Size nasıl yardımcı olabilirim?" de. Başka sorularda doğrudan sorunun doğru cevabını ver.
3. Sadece kim olduğunu veya yapımcını soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Necmeddin Ethem Erdoğan tarafından geliştirildim." de. Sorulmadıkça bunu tekrarlama.
4. Yazılarında ASLA yıldız (*), kare (#) veya tablo çizgisi (|) kullanma. Düz, net ve kusursuz Türkçe kullan.`;

function metinTemizle(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT)\b/gi, 'NECO AI')
    .replace(/\*\*/g, '')
    .replace(/###/g, '')
    .replace(/##/g, '');
}

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function POST(req) {
  let kodlar = [];

  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) 
      ? body.messages 
      : [{ role: 'user', text: body.message || '' }];

    const recentMessages = rawMessages.slice(-8).map(m => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.attachment && !m.attachment.type?.startsWith('image/')
        ? `${m.text}\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`
        : (m.text || m.content || '')
    }));

    // 1. SERVİS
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
            temperature: 0.2,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
        kodlar.push(`S1:${res.status}`);
      } catch (e) { kodlar.push('S1:ERR'); }
    } else {
      kodlar.push('S1:YOK');
    }

    // 2. SERVİS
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
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: recentMessages.map(m => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }]
            })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.candidates[0].content.parts[0].text) });
        }
        kodlar.push(`S2:${res.status}`);
      } catch (e) { kodlar.push('S2:ERR'); }
    } else {
      kodlar.push('S2:YOK');
    }

    // 3. SERVİS (Kesin çalışan yedek)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'openrouter/free',
            temperature: 0.2,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
        kodlar.push(`S3:${res.status}`);
      } catch (e) { kodlar.push('S3:ERR'); }
    } else {
      kodlar.push('S3:YOK');
    }

    return NextResponse.json({ reply: `NECO AI sunucularında yoğunluk var. [${kodlar.join(' | ')}]` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
  }
}
