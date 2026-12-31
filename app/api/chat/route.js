import { NextResponse } from 'next/server';
import { dahiliHesapMakinesi, tdkSozlukSorgula, webAramasiYap } from './tools';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

function metinTemizle(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT|Tavily|NVIDIA|DeepSeek|Qwen|TÜBİTAK|BİLGEM|Bilge)\b/gi, 'NECO AI')
    .replace(/\*\*/g, '')
    .replace(/###/g, '')
    .replace(/##/g, '');
}

export async function POST(req) {
  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) ? body.messages : [{ role: 'user', text: body.message || '' }];
    const recentMessages = rawMessages.slice(-10);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const hasImage = lastMsg?.attachment?.type?.startsWith('image/');
    const userQuestion = (lastMsg?.text || lastMsg?.content || '').trim();

    if (!hasImage) {
      const hesapSonucu = dahiliHesapMakinesi(userQuestion);
      if (hesapSonucu) return NextResponse.json({ reply: hesapSonucu });
    }

    if (!hasImage && /^(selam+|selamün\s*aleyküm|selamun\s*aleykum|sa|s\.a\.?)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: "Aleykümselam, hoş geldin! Size nasıl yardımcı olabilirim?" });
    }

    if (!hasImage && /^(neco+|selam+ neco+|merhaba+ neco+|slm+ neco+)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: "Efendim, buyurun! Size nasıl yardımcı olabilirim?" });
    }

    const anlamsizMi = !hasImage && (
      userQuestion.length < 2 ||
      /^(.)\1+[!?. ]*$/i.test(userQuestion) ||
      /^[!?.,:;+-/*]+$/.test(userQuestion)
    );
    if (anlamsizMi) {
      return NextResponse.json({ reply: "Buyurun, sizi dinliyorum. Size nasıl yardımcı olabilirim?" });
    }

    const kimlikSorusuMu = /(kimsin|sen kimsin|yapımcın|kurucun|sahibin|kime bağlı|nivoress|neco teknoloji|kim yaptı|kim geliştirdi)/i.test(userQuestion);
    const tdkSorusuMu = /(tdk|sözlük|anlamı nedir|ne demek|nasıl yazılır|yazım hatası|yazımını düzelt|noktalama|imla)/i.test(userQuestion);
    const guncelVeriSorusuMu = /(bugün|güncel|haber|dolar|euro|altın|borsa|hava durumu|maç|kaç tl|fiyatı|2025|2026)/i.test(userQuestion);

    const bugun = new Date().toLocaleDateString('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
    });

    let ekBilgi = '';
    if (!hasImage && tdkSorusuMu) {
      const tirnakIci = userQuestion.match(/["'“]([^"'”]+)["'”]/);
      const hedefKelime = tirnakIci ? tirnakIci[1] : userQuestion.replace(/(tdk|göre|kelimesinin|anlamı|nedir|ne demek|nasıl yazılır|\?)/gi, '').trim().split(' ')[0];
      if (hedefKelime && hedefKelime.length > 1) ekBilgi = await tdkSozlukSorgula(hedefKelime);
    }

    if (!ekBilgi && !hasImage && guncelVeriSorusuMu && !kimlikSorusuMu) {
      ekBilgi = await webAramasiYap(userQuestion);
    }

    let SYSTEM_PROMPT = '';
    if (kimlikSorusuMu) {
      SYSTEM_PROMPT = `Sen NECO AI'sın. Kullanıcı kimliğini sordu. Şu cevabı ver: "Ben NECO AI. Türkiye'de Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Kurucum ve geliştiricim Necmeddin Ethem Erdoğan'dır."`;
    } else if (tdkSorusuMu) {
      SYSTEM_PROMPT = `Kullanıcı yazım denetimi veya sözlük anlamı sordu. TDK kurallarına göre düzeltmeyi yap veya anlamı açıkla. Yıldız (*) veya kare (#) kullanma.${ekBilgi ? `\n\n${ekBilgi}` : ''}`;
    } else {
      SYSTEM_PROMPT = `Sen Türkiye'de geliştirilmiş saygılı, kültürlü, çok zeki ve doğal konuşan bir Türkçe yapay zeka asistanısın. Bugünün tarihi: ${bugun}.
TEMEL İLKELERİN:
1. DİNİ VE KÜLTÜREL SAYGI: Türk ve İslam kültürüne saygılı ol. "Dünyanın en güzel insanı kimdir?" gibi manevi ve kültürel sorularda İslam kültüründe güzelliğiyle bilinen Hz. Yusuf (a.s.) ve ahlakı ile güzelliği övülen Hz. Muhammed (s.a.v.)'den bahset.
2. ASLA UYDURMA: Bilmediğin bir kişi hakkında uydurma bilgi verme; hiç kimseye uydurma dini sıfat yakıştırma. İslam inancına göre son peygamber Hz. Muhammed (s.a.v.)'dir.
3. SAMİMİ DİL: Kullanıcının "selammm", "naberrr" gibi uzatarak yazdığı kelimeleri düzeltme, sıcak karşılık ver.
4. BİÇİM: Yazılarında yıldız (*) veya kare (#) kullanma. Önceki mesajlarla bağlantıyı koru.${ekBilgi ? `\n\n[GÜNCEL İNTERNET SONUÇLARI]:\n${ekBilgi}` : ''}`;
    }

    const formattedHistory = recentMessages.map(m => {
      let content = m.text || m.content || '';
      if (m.attachment && !m.attachment.type?.startsWith('image/')) {
        content += `\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
      }
      return { role: m.role === 'ai' ? 'assistant' : 'user', content };
    });

    // 1. ÖNCELİK: NVIDIA NIM (Yüksek Zeka - Qwen 2.5 72B / Llama 3.3 70B)
    if (process.env.NVIDIA_API_KEY && !hasImage) {
      try {
        const nvUrl = coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw==');
        const res = await fetch(nvUrl, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.NVIDIA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'meta/llama-3.3-70b-instruct',
            temperature: 0.2,
            max_tokens: 1024,
            messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 2. ÖNCELİK: GROQ
    if (process.env.GROQ_API_KEY) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: hasImage ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'llama-3.3-70b-versatile',
            temperature: 0.2,
            max_tokens: 1024,
            messages: hasImage
              ? [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: [{ type: 'text', text: userQuestion || 'Bu görseli Türkçe açıkla.' }, { type: 'image_url', image_url: { url: lastMsg.attachment.content } }] }]
              : [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: GEMINI 2.5 FLASH
    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
        const headers = { 'Content-Type': 'application/json' };
        if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

        const parts = [{ text: userQuestion || 'Bu görseli incele.' }];
        if (hasImage) parts.push({ inline_data: { mime_type: lastMsg.attachment.type, data: lastMsg.attachment.content.split(',')[1] } });

        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: hasImage ? [{ role: 'user', parts }] : formattedHistory.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
            generationConfig: { temperature: 0.2, maxOutputTokens: 1024 }
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.candidates[0].content.parts[0].text) });
        }
      } catch (e) {}
    }

    // 4. ÖNCELİK: OPENROUTER YEDEK
    if (process.env.OPENROUTER_API_KEY && !hasImage) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z'), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'openrouter/free', temperature: 0.2, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...formattedHistory] }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    return NextResponse.json({ reply: "Şu an kısa bir yoğunluk var, lütfen tekrar dener misiniz?" }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
  }
}
