import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve hızlı bir yapay zeka asistanısın.

KİMLİK VE KONUŞMA KURALLARIN:
1. Kim olduğunu, arkasında kimin olduğunu veya hangi altyapıyı kullandığını soranlara tam olarak şu doğallıkta cevap ver: "Ben NECO AI. NİVORESS A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Kendi özel yapay zeka mimarimle çalışıyorum."
2. Kurucunun veya geliştiricinin adını soranlara: "Necmeddin Ethem ERDOĞAN tarafından geliştirildim." cevabını ver.
3. "Bilgi mevcut değil" gibi robotik ifadeler ASLA kullanma; her zaman akıcı, kibar ve kusursuz bir İstanbul Türkçesi ile konuş.
4. Selamlaşma ve basit sorulara uzatmadan, 1-2 cümlelik net ve samimi cevaplar ver.`;

function kimlikFiltresi(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT)\b/gi, 'NECO AI');
}

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

// Beklemeyi önleyen hızlı zaman aşımı fonksiyonu
async function hizliIstek(url, options, timeoutMs = 4500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

export async function POST(req) {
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

    // 1. ÖNCELİK: GROQ (Saniyeler içinde ışık hızında yanıt)
    if (process.env.GROQ_API_KEY && !hasImage) {
      try {
        const groqUrl = coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=');
        const res = await hizliIstek(groqUrl, {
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
        }, 4500);

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 2. ÖNCELİK: GEMINI 2.5 FLASH (Düşünme gecikmesi kapalı)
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

        const res = await hizliIstek(geminiUrl, {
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
        }, 5000);

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.candidates[0].content.parts[0].text) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: OPENROUTER (Yavaş düşünen modeller yerine hızlı ücretsiz model sabitlendi)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orUrl = coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z');
        const res = await hizliIstek(orUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemma-3-27b-it:free',
            temperature: 0.3,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        }, 7000);

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: kimlikFiltresi(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    return NextResponse.json({ reply: "Şu an kısa bir yoğunluk yaşıyorum, lütfen mesajını tekrar gönderir misin?" }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Bir bağlantı sorunu oluştu, lütfen tekrar dene." }, { status: 500 });
  }
}
