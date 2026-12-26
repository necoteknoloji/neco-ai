import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Senin adın NECO AI ve kullanıcılar sana kısaca "Neco" diye hitap eder. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve hızlı bir yapay zeka asistanısın.

KİMLİK VE KONUŞMA KURALLARIN:
1. Biri sana "Neco", "Merhaba Neco", "Selam Neco" veya sadece adını söyleyerek seslenirse, kendi adını tanı ve hemen "Efendim, buyurun! Size nasıl yardımcı olabilirim?" şeklinde samimi ve nazik bir karşılık ver.
2. Kim olduğunu, arkasında kimin olduğunu veya hangi altyapıyı kullandığını soranlara tam olarak şu doğallıkta cevap ver: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Kendi özel yapay zeka mimarimle çalışıyorum."
3. Kurucunun veya geliştiricinin adını soranlara: "Necmeddin Ethem Erdoğan tarafından geliştirildim." cevabını ver.
4. "Bilgi mevcut değil" gibi robotik ifadeler ASLA kullanma; her zaman akıcı, kibar ve kusursuz bir İstanbul Türkçesi ile konuş.
5. Basit sorulara uzatmadan, net ve hızlı cevaplar ver.`;

function kimlikFiltresi(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT)\b/gi, 'NECO AI');
}

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function POST(req) {
  let hatalar = [];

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

    const lastMsg = rawMessages[rawMessages.length - 1];
    const hasImage = lastMsg?.attachment?.type?.startsWith('image/');

    // 1. ÖNCELİK: GROQ
    if (process.env.GROQ_API_KEY && !hasImage) {
      try {
        const groqUrl = coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=');
        const res = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            temperature: 0.3,
            max_tokens: 1024,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.choices[0].message.content) });
        } else {
          hatalar.push(`Groq:${res.status}`);
        }
      } catch (e) { hatalar.push('Groq:Err'); }
    }

    // 2. ÖNCELİK: GEMINI 2.5 FLASH
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const geminiContents = rawMessages.slice(-8).map(m => {
          const parts = [{ text: m.text || m.content || 'İncele.' }];
          if (m.attachment && m.attachment.type?.startsWith('image/')) {
            parts.push({
              inline_data: {
                mime_type: m.attachment.type,
                data: m.attachment.content.split(',')[1]
              }
            });
          }
          return { role: m.role === 'ai' ? 'model' : 'user', parts };
        });

        const res = await fetch(geminiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY.trim()
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: geminiContents,
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 1024,
              thinkingConfig: { thinkingBudget: 0 }
            }
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.candidates[0].content.parts[0].text) });
        } else {
          hatalar.push(`Gemini:${res.status}`);
        }
      } catch (e) { hatalar.push('Gemini:Err'); }
    }

    // 3. ÖNCELİK: OPENROUTER (Hızlı ve kararlı model)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orUrl = coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z');
        const res = await fetch(orUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'meta-llama/llama-3.3-70b-instruct:free',
            temperature: 0.3,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.choices[0].message.content) });
        } else {
          hatalar.push(`OR:${res.status}`);
        }
      } catch (e) { hatalar.push('OR:Err'); }
    }

    return NextResponse.json({ reply: `Bağlantı sağlanamadı (${hatalar.join(', ')})` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu, lütfen tekrar dene." }, { status: 500 });
  }
}
