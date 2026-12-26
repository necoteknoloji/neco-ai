import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve hızlı bir yapay zeka asistanısın.

KİMLİK VE KURALLARIN:
1. Kim olduğunu veya seni hangi şirketin yaptığını soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım." şeklinde doğal ve net cevap ver.
2. Kurucunun, geliştiricinin veya sahibinin ismini soranlara: "Necmeddin Ethem Erdoğan tarafından geliştirildim." cevabını ver.
3. Cevapların her zaman kusursuz, akıcı ve dil bilgisi kurallarına uygun bir Türkçe ile olsun. Asla kelime uydurma.
4. Basit ve günlük sorulara (selamlaşma, kısa sorular) uzatmadan, net ve samimi cevap ver. Karmaşık veya bilgi isteyen sorularda ise konuyu maddeler halinde, anlaşılır ve doğru şekilde açıkla.
5. Emin olmadığın veya bilmediğin bir konuda asla yanlış bilgi uydurma; dürüstçe bilmediğini söyle.`;

function kimlikFiltresi(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT)\b/gi, 'NECO AI');
}

// Tarayıcı kopyalamasında bozulmaması için şifreli adres çözücü
const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function POST(req) {
  let hatalar = [];

  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) 
      ? body.messages 
      : [{ role: 'user', text: body.message || '' }];

    const recentMessages = rawMessages.slice(-10).map(m => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.attachment && !m.attachment.type?.startsWith('image/')
        ? `${m.text}\n\n[Eklenen Dosya (${m.attachment.name}):]\n${m.attachment.content}`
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
            max_tokens: 1500,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const cleanReply = kimlikFiltresi(data.choices[0].message.content);
          return NextResponse.json({ reply: cleanReply });
        } else {
          hatalar.push(`Groq (${res.status})`);
        }
      } catch (e) { hatalar.push(`Groq Bağlantı`); }
    }

    // 2. ÖNCELİK: GEMINI 2.5 FLASH
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const geminiContents = rawMessages.slice(-10).map(m => {
          const parts = [{ text: m.text || m.content || 'Bu dosyayı incele.' }];
          if (m.attachment && m.attachment.type?.startsWith('image/')) {
            const base64Data = m.attachment.content.split(',')[1];
            parts.push({
              inline_data: {
                mime_type: m.attachment.type,
                data: base64Data
              }
            });
          } else if (m.attachment) {
            parts[0].text += `\n\n[Dosya: ${m.attachment.name}]\n${m.attachment.content}`;
          }
          return {
            role: m.role === 'ai' ? 'model' : 'user',
            parts
          };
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
              maxOutputTokens: 1500,
              thinkingConfig: { thinkingBudget: 0 }
            }
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const cleanReply = kimlikFiltresi(data.candidates[0].content.parts[0].text);
          return NextResponse.json({ reply: cleanReply });
        } else {
          hatalar.push(`Gemini (${res.status})`);
        }
      } catch (e) { hatalar.push(`Gemini Bağlantı`); }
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
            model: 'openrouter/free',
            temperature: 0.3,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...recentMessages
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const cleanReply = kimlikFiltresi(data.choices[0].message.content);
          return NextResponse.json({ reply: cleanReply });
        } else {
          hatalar.push(`OpenRouter (${res.status})`);
        }
      } catch (e) { hatalar.push(`OpenRouter Bağlantı`); }
    }

    return NextResponse.json({ reply: `Sistem yoğunluğu nedeniyle şu an yanıt veremiyorum. (${hatalar.join(', ')})` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Bir hata oluştu, lütfen tekrar deneyin." }, { status: 500 });
  }
}
