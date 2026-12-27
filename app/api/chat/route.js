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
    const recentMessages = rawMessages.slice(-10);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const hasImage = lastMsg?.attachment?.type?.startsWith('image/');
    const userQuestion = (lastMsg?.text || lastMsg?.content || '').trim();

    // Sadece "Neco" veya "Selam Neco" denilirse yapay zekayı yormadan anında yanıt ver
    if (!hasImage && /^(neco|selam neco|merhaba neco|slm neco)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: "Efendim, buyurun! Size nasıl yardımcı olabilirim?" });
    }

    const bugun = new Date().toLocaleDateString('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
    });

    let webBilgisi = '';
    const selamMi = /^(selam|merhaba|slm|mrb|nasılsın|kimsin|sen kimsin)[!?. ]*$/i.test(userQuestion);
    
    if (!hasImage && !selamMi && userQuestion.length > 3) {
      webBilgisi = await webAramasiYap(userQuestion);
    }

    const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve internete erişimi olan bir yapay zeka asistanısın.
Bugünün tarihi: ${bugun}.

KURALLAR:
1. Kullanıcının adını bilmiyorsun; kullanıcıya isimle hitap etme.
2. Kullanıcının sorduğu soruyu önceki sohbet mesajlarıyla bağlantılı olarak değerlendir ve doğrudan sorunun cevabını ver.
3. Sadece kim olduğunu veya yapımcını soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Necmeddin Ethem Erdoğan tarafından geliştirildim." de. Sorulmadıkça bunu tekrarlama.
4. Aşağıda [İNTERNET ARAMA SONUÇLARI] varsa mutlaka bu güncel bilgilere dayanarak cevap ver.
5. Yazılarında ASLA yıldız (*), kare (#) veya tablo çizgisi (|) kullanma. Düz, net ve akıcı Türkçe kullan.

${webBilgisi ? `[İNTERNET ARAMA SONUÇLARI]:\n${webBilgisi}` : ''}`;

    const formattedHistory = recentMessages.map(m => {
      let content = m.text || m.content || '';
      if (m.attachment && !m.attachment.type?.startsWith('image/')) {
        content += `\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
      }
      return { role: m.role === 'ai' ? 'assistant' : 'user', content };
    });

    // 1. ÖNCELİK: GROQ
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
                { type: 'text', text: userQuestion || 'Bu görselde ne var, detaylıca açıkla.' },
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
            model: hasImage ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'llama-3.3-70b-versatile',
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

    // 2. ÖNCELİK: GEMINI 2.5 FLASH
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

        const parts = [{ text: userQuestion || 'Bu görseli incele.' }];
        if (hasImage) {
          parts.push({
            inline_data: {
              mime_type: lastMsg.attachment.type,
              data: lastMsg.attachment.content.split(',')[1]
            }
          });
        }

        const contents = hasImage
          ? [{ role: 'user', parts }]
          : formattedHistory.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: { temperature: 0.2, maxOutputTokens: 1024, thinkingConfig: { thinkingBudget: 0 } }
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.candidates[0].content.parts[0].text) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: OPENROUTER (Görsel varsa VL modeli, yoksa hızlı metin modeli)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orUrl = coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z');
        const orMessages = hasImage
          ? [{
              role: 'user',
              content: [
                { type: 'text', text: `${SYSTEM_PROMPT}\n\nSoru: ${userQuestion || 'Bu görselde ne görüyorsun, Türkçe açıkla.'}` },
                { type: 'image_url', image_url: { url: lastMsg.attachment.content } }
              ]
            }]
          : [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory];

        const res = await fetch(orUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: hasImage ? 'qwen/qwen2.5-vl-72b-instruct:free' : 'openrouter/free',
            temperature: 0.2,
            messages: orMessages,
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
