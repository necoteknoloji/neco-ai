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

// Canlı İnternet Araması Yapan Fonksiyon (Tavily)
async function webAramasiYap(sorgu) {
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (!tavilyKey || !sorgu) return '';

  try {
    const tavilyUrl = coz('aHR0cHM6Ly9hcGkudGF2aWx5LmNvbS9zZWFyY2g=');
    const res = await fetch(tavilyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: sorgu,
        search_depth: 'basic',
        max_results: 4
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const sonuclar = (data.results || [])
        .map(r => `- ${r.title}: ${r.content}`)
        .join('\n');
      return sonuclar;
    }
  } catch (e) {}
  return '';
}

export async function POST(req) {
  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) ? body.messages : [{ role: 'user', text: body.message || '' }];
    
    // Son 16 mesajı bağlamı korumak için al
    const recentMessages = rawMessages.slice(-16);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const hasImage = lastMsg?.attachment?.type?.startsWith('image/');
    const userQuestion = lastMsg?.text || lastMsg?.content || '';

    // Güncel tarih bilgisi
    const bugun = new Date().toLocaleDateString('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
    });

    // Eğer görsel yüklenmediyse ve soru bilgi/güncel veri içeriyorsa internette ara
    let webBilgisi = '';
    const selamMi = /^(selam|merhaba|slm|mrb|neco|selam neco|merhaba neco|nasılsın|kimsin|sen kimsin)[!?. ]*$/i.test(userQuestion.trim());
    
    if (!hasImage && !selamMi && userQuestion.length > 3) {
      webBilgisi = await webAramasiYap(userQuestion);
    }

    const SYSTEM_PROMPT = `Senin adın NECO AI. Türkiye'de Nivoress A.Ş. bünyesinde faaliyet gösteren Neco Teknoloji tarafından geliştirilmiş yerli, çok zeki ve internete erişimi olan bir yapay zeka asistanısın.
Bugünün tarihi: ${bugun}.

TEMEL KURALLARIN:
1. SOHBET BAĞLAMI (ÇOK ÖNEMLİ): Kullanıcının gönderdiği her mesajı mutlaka önceki mesajlarla bağlantılı olarak değerlendir. Kullanıcı "peki o", "bunu açıkla", "devam et", "hangi yılda" gibi devam soruları sorduğunda bir önceki mesajdaki konuya göre cevap ver, konuyu asla dağıtma.
2. KİMLİK: Kullanıcının adını bilmiyorsun; kullanıcıya isimle hitap etme. Biri sana "Neco" veya "Selam Neco" derse SADECE "Efendim, buyurun! Size nasıl yardımcı olabilirim?" de. Kim olduğunu soranlara: "Ben NECO AI. Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Necmeddin Ethem Erdoğan tarafından geliştirildim." de. Sorulmadıkça bunu tekrarlama.
3. İNTERNET BİLGİSİ: Eğer aşağıda [GÜNCEL İNTERNET ARAMA SONUÇLARI] verilmişse, bu güncel verileri kullanarak soruya en doğru ve taze cevabı ver.
4. BİÇİM: Yazılarında ASLA yıldız (*), kare (#) veya tablo çizgisi (|) kullanma. Tamamen düz, akıcı ve kusursuz Türkçe kullan.

${webBilgisi ? `[GÜNCEL İNTERNET ARAMA SONUÇLARI]:\n${webBilgisi}` : ''}`;

    // Mesaj geçmişini hazırla
    const formattedHistory = recentMessages.map(m => {
      let content = m.text || m.content || '';
      if (m.attachment && !m.attachment.type?.startsWith('image/')) {
        content += `\n\n[Kullanıcının Eklediği Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
      }
      return {
        role: m.role === 'ai' ? 'assistant' : 'user',
        content
      };
    });

    // 1. ÖNCELİK: GROQ (Görsel varsa Vision modeli, yoksa 70B Zeki Metin Modeli)
    if (process.env.GROQ_API_KEY) {
      try {
        const groqUrl = coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=');
        let groqMessages = [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory];

        if (hasImage) {
          // Görsel varsa Groq'un görsel okuyan modeline gönder
          const textHistory = formattedHistory.slice(0, -1);
          groqMessages = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...textHistory,
            {
              role: 'user',
              content: [
                { type: 'text', text: userQuestion || 'Bu görseli detaylıca incele ve açıkla.' },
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
            max_tokens: 1500,
            messages: groqMessages,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 2. ÖNCELİK: GEMINI 2.5 FLASH (Hem Metin Hem Görsel Okuma)
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

        const geminiContents = recentMessages.map(m => {
          const parts = [{ text: m.text || m.content || 'Bu dosyayı incele.' }];
          if (m.attachment && m.attachment.type?.startsWith('image/')) {
            parts.push({
              inline_data: {
                mime_type: m.attachment.type,
                data: m.attachment.content.split(',')[1]
              }
            });
          } else if (m.attachment) {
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
            generationConfig: { temperature: 0.2, maxOutputTokens: 1500 }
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

