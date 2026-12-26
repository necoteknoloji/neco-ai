import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş, çok zeki, kültürlü ve matematik/tarih bilgisi yüksek yerli bir yapay zeka asistanısın.

KURALLAR:
1. Kullanıcının adını bilmiyorsun; kullanıcıya isimle hitap etme.
2. Sadece biri sana "Neco" veya "Selam Neco" diyerek seslenirse "Efendim, buyurun! Size nasıl yardımcı olabilirim?" de. Başka sorularda (matematik, tarih, genel kültür vb.) ASLA "Efendim buyurun" deme, doğrudan sorunun doğru cevabını ver!
3. Sadece kim olduğunu veya yapımcını soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Necmeddin Ethem Erdoğan tarafından geliştirildim." de. Sorulmadıkça bunu tekrarlama!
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
            temperature: 0.2,
            max_tokens: 1024,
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
      } catch (e) {}
    }

    // 2. ÖNCELİK: GEMINI (Hem AIza... hem AQ... anahtarlarıyla tam uyumlu)
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi4wLWZsYXNoOmdlbmVyYXRlQ29udGVudA==');
        const geminiUrl = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) {
          headers['x-goog-api-key'] = apiKey;
        }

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
          headers,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: geminiContents,
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 1024
            }
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.candidates[0].content.parts[0].text) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: OPENROUTER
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
      } catch (e) {}
    }

    return NextResponse.json({ reply: "NECO AI sunucularında anlık bir yoğunluk var, lütfen tekrar dener misiniz?" }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Bir bağlantı sorunu oluştu, lütfen tekrar deneyin." }, { status: 500 });
  }
}
