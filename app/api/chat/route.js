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

// 1. DAHİLİ AKILLI HESAP MAKİNESİ (Yapay zekaya gitmeden 0.001 sn'de kesin hesap)
function dahiliHesapMakinesi(soru) {
  let temiz = soru.toLowerCase().trim()
    .replace(/[=?]/g, '')
    .replace(/kaçtır|kaç eder|hesapla|sonucu nedir|nedir/g, '')
    .trim();

  // Yüzde hesaplama örneği: "1500'ün %18'i" veya "200 %25"
  const yuzdeMatch = temiz.match(/^(\d+(?:[.,]\d+)?)\s*(?:'?[ıiuü]n|'n[ıiuü]n)?\s*%\s*(\d+(?:[.,]\d+)?)(?:'?[ıiuüsi])?$/);
  if (yuzdeMatch) {
    const sayi = parseFloat(yuzdeMatch[1].replace(',', '.'));
    const oran = parseFloat(yuzdeMatch[2].replace(',', '.'));
    const sonuc = (sayi * oran) / 100;
    return `${sayi.toLocaleString('tr-TR')} sayısının %${oran} oranı: ${sonuc.toLocaleString('tr-TR')}`;
  }

  // Karekök örneği: "karekök 144" veya "√144"
  const kokMatch = temiz.match(/^(?:karekök|kök|√)\s*(\d+(?:[.,]\d+)?)$/);
  if (kokMatch) {
    const sayi = parseFloat(kokMatch[1].replace(',', '.'));
    return `√${sayi} = ${Math.sqrt(sayi).toLocaleString('tr-TR')}`;
  }

  // Standart dört işlem, üs ve parantezli ifadeler (Örn: 58x58, (120+45)*3, 2^10)
  let ifade = temiz
    .replace(/x|×|\*/g, '*')
    .replace(/÷|:/g, '/')
    .replace(/\^/g, '**')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');

  // Sadece sayı ve matematik operatörlerinden oluşuyorsa güvenli hesapla
  if (/^[0-9+\-*/().]+$/.test(ifade) && /[+\-*/]/.test(ifade)) {
    try {
      const sonuc = Function(`"use strict"; return (${ifade})`)();
      if (typeof sonuc === 'number' && isFinite(sonuc)) {
        const formatli = Number.isInteger(sonuc)
          ? sonuc.toLocaleString('tr-TR')
          : sonuc.toLocaleString('tr-TR', { maximumFractionDigits: 6 });
        return `Sonuç: ${formatli}`;
      }
    } catch (e) {}
  }
  return null;
}

// 2. CANLI TDK GÜNCEL TÜRKÇE SÖZLÜK SORGUSU
async function tdkSozlukSorgula(kelime) {
  try {
    const tdkUrl = `${coz('aHR0cHM6Ly9zb3psb2suZ292LnRyL2d0cz9hcmE9')}${encodeURIComponent(kelime.toLocaleLowerCase('tr-TR'))}`;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(tdkUrl, { signal: controller.signal });
    clearTimeout(id);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.anlamlarListe) {
        const madde = data[0].madde;
        const anlamlar = data[0].anlamlarListe
          .slice(0, 3)
          .map((a, idx) => `${idx + 1}. ${a.anlam}`)
          .join('\n');
        return `[TDK GÜNCEL TÜRKÇE SÖZLÜK - "${madde}"]:\n${anlamlar}`;
      }
    }
  } catch (e) {}
  return '';
}

// 3. CANLI WEB ARAMASI (Tavily)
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

    // 1. ÖNCE DAHİLİ HESAP MAKİNESİNİ KONTROL ET (Yapay zekaya gitmeden anında çözer)
    if (!hasImage) {
      const hesapSonucu = dahiliHesapMakinesi(userQuestion);
      if (hesapSonucu) {
        return NextResponse.json({ reply: hesapSonucu });
      }
    }

    // 2. "Neco" veya "Selam Neco" hitabı
    if (!hasImage && /^(neco|selam neco|merhaba neco|slm neco)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: "Efendim, buyurun! Size nasıl yardımcı olabilirim?" });
    }

    // 3. Anlamsız tek harf veya sembol kontrolü
    const anlamsizMi = !hasImage && (
      userQuestion.length < 2 ||
      /^(.)\1+[!?. ]*$/i.test(userQuestion) ||
      /^[!?.,:;+-/*]+$/.test(userQuestion)
    );
    if (anlamsizMi) {
      return NextResponse.json({ reply: "Buyurun, sizi dinliyorum. Size nasıl yardımcı olabilirim?" });
    }

    const kimlikSorusuMu = /(kimsin|sen kimsin|yapımcın|kurucun|sahibin|kime bağlı|nivoress|neco teknoloji|kim yaptı|kim geliştirdi)/i.test(userQuestion);
    const tdkSorusuMu = /(tdk|sözlük|anlamı nedir|ne demek|nasıl yazılır|yazım|noktalama|imla)/i.test(userQuestion);

    const bugun = new Date().toLocaleDateString('tr-TR', {
      timeZone: 'Europe/Istanbul',
      day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
    });

    // TDK Sözlük veya Web Araması yap
    let ekBilgi = '';
    if (!hasImage && tdkSorusuMu) {
      const tirnakIci = userQuestion.match(/["'“]([^"'”]+)["'”]/);
      const hedefKelime = tirnakIci ? tirnakIci[1] : userQuestion.replace(/(tdk|göre|kelimesinin|anlamı|nedir|ne demek|nasıl yazılır|\?)/gi, '').trim().split(' ')[0];
      if (hedefKelime && hedefKelime.length > 1) {
        ekBilgi = await tdkSozlukSorgula(hedefKelime);
      }
    }

    const selamMi = /^(selam|merhaba|slm|mrb|nasılsın)[!?. ]*$/i.test(userQuestion);
    if (!ekBilgi && !hasImage && !selamMi && !kimlikSorusuMu && userQuestion.length > 3) {
      ekBilgi = await webAramasiYap(userQuestion);
    }

    const SYSTEM_PROMPT = kimlikSorusuMu
      ? `Sen NECO AI'sın. Kullanıcı kimliğini sordu. Şu cevabı ver: "Ben NECO AI. Türkiye'de Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Kurucum ve geliştiricim Necmeddin Ethem Erdoğan'dır."`
      : `Sen TDK Güncel Türkçe Sözlük ve Yazım Kılavuzu kurallarına hakim, akıcı ve kusursuz Türkçe konuşan zeki bir asistansın. Bugünün tarihi: ${bugun}.
- Tüm cevaplarında TDK yazım ve noktalama kurallarına (bağlaç olan de/da ve ki'nin ayrı yazımı, kesme işaretleri, virgül kullanımı) titizlikle uy.
- Kullanıcı bir metin gönderip yazım/noktalama kontrolü isterse, önce metnin düzeltilmiş halini sun, ardından hangi hataları düzelttiğini maddeler halinde kısaca açıkla.
- Önceki sohbet mesajlarıyla bağlantıyı koru. Yazılarında yıldız (*) veya kare (#) işareti kullanma.${ekBilgi ? `\n\n${ekBilgi}` : ''}`;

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
                { type: 'text', text: userQuestion || 'Bu görseli Türkçe açıkla.' },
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

        const res = await fetch(url,method: 'POST',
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
// 3. ÖNCELİK: OPENROUTER YEDEK
if (process.env.OPENROUTER_API_KEY && !hasImage) {
try {
const res = await fetch(coz('aHR0cHM6Ly9vcGVucm91dGVyLmFpL2FwaS92MS9jaGF0L2NvbXBsZXRpb25z'), {
method: 'POST',
headers: {
'Authorization': Bearer ${process.env.OPENROUTER_API_KEY.trim()},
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
return NextResponse.json({ reply: "Şu an kısa bir yoğunluk var, lütfen tekrar dener misiniz?" }, { status: 500 });
} catch (error) {
return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
}
}
