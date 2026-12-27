import { NextResponse } from 'next/server';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

function metinTemizle(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT|Tavily|TÜBİTAK|BİLGEM|Bilge)\b/gi, 'NECO AI')
    .replace(/\*\*/g, '')
    .replace(/###/g, '')
    .replace(/##/g, '');
}

// Hızlı ve kısa özetli canlı web araması (Tavily)
async function webAramasiYap(sorgu) {
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (!tavilyKey || !sorgu) return '';

  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(coz('aHR0cHM6Ly9hcGkudGF2aWx5LmNvbS9zZWFyY2g='), {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: sorgu,
        search_depth: 'basic',
        max_results: 3
      }),
    });
    clearTimeout(id);

    if (res.ok) {
      const data = await res.json();
      return (data.results || [])
        .map(r => `- ${r.title}: ${(r.content || '').slice(0, 350)}`)
        .join('\n');
    }
  } catch (e) {}
  return '';
}

export async function POST(req) {
  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) ? body.messages : [{ role: 'user', text: body.message || '' }];
    const recentMessages = rawMessages.slice(-12);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const hasImage = lastMsg?.attachment?.type?.startsWith('image/');
    const userQuestion = lastMsg?.text || lastMsg?.content || '';

    const bugun = new Date().toLocaleDateString('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
    });

    let webBilgisi = '';
    const selamMi = /^(selam|merhaba|slm|mrb|neco|selam neco|merhaba neco|nasılsın|kimsin|sen kimsin)[!?. ]*$/i.test(userQuestion.trim());
    
    if (!hasImage && !selamMi && userQuestion.length > 3) {
      webBilgisi = await webAramasiYap(userQuestion);
    }

    const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve internete erişimi olan bir yapay zeka asistanısın.
Bugünün tarihi: ${bugun}.

KURALLAR:
1. SOHBET BAĞLAMI: Kullanıcının gönderdiği her mesajı önceki mesajlarla bağlantılı olarak değerlendir, konuyu dağıtma.
2. KİMLİK: Kullanıcının adını bilmiyorsun; kullanıcıya isimle hitap etme. Biri sana "Neco" veya "Selam Neco" derse SADECE "Efendim, buyurun! Size nasıl yardımcı olabilirim?" de. Kim olduğunu soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Necmeddin Ethem Erdoğan tarafından geliştirildim." de.
3. İNTERNET BİLGİSİ: Aşağıda [GÜNCEL İNTERNET SONUÇLARI] varsa bu verileri kullanarak hızlı ve net cevap ver.
4. BİÇİM: Yazılarında ASLA yıldız (*), kare (#) veya tablo çizgisi (|) kullanma. Düz, akıcı Türkçe kullan.

${webBilgisi ? `[GÜNCEL İNTERNET SONUÇLARI]:\n${webBilgisi}` : ''}`;

    // Geçmiş mesajları hazırla (eski mesajlardaki ağır görsel verilerini ayıkla)
    const formattedHistory = recentMessages.map(m => {
      let content = m.text || m.content || '';
      if (m.attachment && !m.attachment.type?.startsWith('image/')) {
        content += `\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
      }
      return { role: m.role === 'ai' ? 'assistant' : 'user', content };
    });

    // 1. ÖNCELİK: GROQ (Işık hızında metin ve görsel inceleme)
    if (process.env.GROQ_API_KEY) {
      try {
        const groqUrl = coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=');
        let groqMessages = [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory];

        if (hasImage) {
          groqMessages = [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: [
                { type: 'text', text: userQuestion || 'Bu görseli detaylıca incele ve Türkçe açıkla.' },
                { type: 'image_url', image_url: { url: lastMsg.attachment.content } }
              ]
            }
          ];
        }

        const res = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: hasImage ? 'meta-llama/llama-4-maverick-17b-128e-instruct' : 'llama-3.3-70b-versatile',
            temperature: 0.2,
            max_tokens: 1024,
            messages: groqMessages,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 2. ÖNCELİK: GEMINI 2.5 FLASH (Düşünme süresi sıfırlandı + Görsel okuma)
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

        const geminiContents = recentMessages.map((m, idx) => {
          const isLast = idx === recentMessages.length - 1;
          const parts = [{ text: m.text || m.content || 'Bu görseli incele.' }];
          if (isLast && m.attachment && m.attachment.type?.startsWith('image/')) {
            parts.push({
              inline_data: {
                mime_type: m.attachment.type,
                data: m.attachment.content.split(',')[1]
              }
            });
          } else if (m.attachment && !m.attachment.type?.startsWith('image/')) {
            parts[0].text += `\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
          }
          return { role: m.role === 'ai' ? 'model' : 'user', parts };
        });

        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: geminiContents,
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 1024,
              thinkingConfig: { thinkingBudget: 0 }
            }
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.candidates[0].content.parts[0].text) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: OPENROUTER YEDEK
    if (process.env.OPENROUTER_API_KEY && !hasImage) {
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
            messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory],
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    return NextResponse.json({ reply: "NECO AI sunucularında kısa bir yoğunluk var, lütfen tekrar dener misiniz?" }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
  }
}
