import { NextResponse } from 'next/server';
import { dahiliHesapMakinesi, tdkSozlukSorgula, webAramasiYap } from './tools';
import { gorselIncele } from './vision';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

function metinTemizle(metin) {
  if (!metin) return metin;
  return metin
    .replace(/\b(Google|Groq|OpenRouter|OpenAI|Anthropic|Meta|Llama|Gemini|ChatGPT|Tavily|NVIDIA|DeepSeek|Qwen|Cloudflare|TÜBİTAK|BİLGEM|Bilge)\b/gi, 'NECO AI')
    .replace(/\*\*/g, '')
    .replace(/###/g, '')
    .replace(/##/g, '');
}

export async function POST(req) {
  try {
    const body = await req.json();
    const userName = (body.userName || '').trim();
    const aiStyle = body.aiStyle || 'dogal';
    const aiMode = body.aiMode || 'genel';
    const isLive = Boolean(body.isLive);
    const rawMessages = Array.isArray(body.messages) ? body.messages : [{ role: 'user', text: body.message || '' }];
    const recentMessages = rawMessages.slice(-8);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const userQuestion = (lastMsg?.text || lastMsg?.content || '').trim();

    const directImage = lastMsg?.attachment?.content?.startsWith('data:image/') ? lastMsg.attachment.content : null;
    const prevImageMsg = !directImage && recentMessages.length >= 2
      ? [...recentMessages].reverse().find(m => m.attachment?.content?.startsWith('data:image/'))
      : null;

    if (directImage) {
      const sonuc = await gorselIncele(directImage, userQuestion);
      if (sonuc.ok) return NextResponse.json({ reply: metinTemizle(sonuc.text) });
      return NextResponse.json({ reply: sonuc.error }, { status: 500 });
    }

    if (prevImageMsg && /(bu görsel|resim|fotoğraf|yazı|orada|üstünde|rengi|arkada|kim var|ne yazıyor)/i.test(userQuestion)) {
      const sonuc = await gorselIncele(prevImageMsg.attachment.content, userQuestion);
      if (sonuc.ok) return NextResponse.json({ reply: metinTemizle(sonuc.text) });
    }

    const simdi = new Date();
    const turkiyeSaati = simdi.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
    const bugun = simdi.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });

    if (/^(saat kaç|saat kac|şu an saat kaç|su an saat kac|saati söyle|bugün ayın kaçı|bugün günlerden ne|tarih ne)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: `Şu an Türkiye saati ile ${turkiyeSaati}, tarih ise ${bugun}.` });
    }

    if (!isLive && /^(alo+|beni duyuyor musun|sesim geliyor mu|duyuyor musun|sesimi duyuyor musun)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({
        reply: "Şu an yazılı sohbet modundayım, bu yüzden sesinizi duyamıyorum. Karşılıklı sesli konuşabilmemiz için sol alttaki çember butonuna basarak NECO Live Chat moduna geçmeniz gerekir."
      });
    }

    const hesapSonucu = dahiliHesapMakinesi(userQuestion);
    if (hesapSonucu) return NextResponse.json({ reply: hesapSonucu });

    if (/^(selam+|selamün\s*aleyküm|selamun\s*aleykum|sa|s\.a\.?)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: `Aleykümselam${userName ? ` ${userName}` : ''}, hoş geldin! Size nasıl yardımcı olabilirim?` });
    }
    if (/^(neco+|selam+ neco+|merhaba+ neco+|slm+ neco+)[!?. ]*$/i.test(userQuestion)) {
      return NextResponse.json({ reply: `Efendim${userName ? ` ${userName}` : ''}, buyurun! Size nasıl yardımcı olabilirim?` });
    }
    if (/(kimsin|kimsn|sen kim|yapımcın|kurucun|sahibin|kime bağlı|nivoress|neco teknoloji|kim yaptı|kim geliştirdi)/i.test(userQuestion)) {
      return NextResponse.json({
        reply: "Ben NECO AI. Türkiye'de Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen yerli bir yapay zeka asistanıyım. Kurucum ve geliştiricim Necmeddin Ethem Erdoğan'dır."
      });
    }
    if (userQuestion.length < 2 || /^(.)\1+[!?. ]*$/i.test(userQuestion) || /^[!?.,:;+-/*]+$/.test(userQuestion)) {
      return NextResponse.json({ reply: "Buyurun, sizi dinliyorum. Size nasıl yardımcı olabilirim?" });
    }

    const tdkSorusuMu = /(tdk|sözlük|anlamı nedir|ne demek|nasıl yazılır|yazım hatası|yazımını düzelt|noktalama|imla)/i.test(userQuestion);
    const aramaIstegiMi = /(web\s*de|webde|internette|araştır|ara|güncel|haber|dolar|euro|altın|borsa|hava|maç|kaç tl|fiyatı|kimdir|nedir|nerede|son durum|2025|2026|2027)/i.test(userQuestion);

    let ekBilgi = '';
    if (tdkSorusuMu) {
      const tirnakIci = userQuestion.match(/["'“]([^"'”]+)["'”]/);
      const hedefKelime = tirnakIci ? tirnakIci[1] : userQuestion.replace(/(tdk|göre|kelimesinin|anlamı|nedir|ne demek|nasıl yazılır|\?)/gi, '').trim().split(' ')[0];
      if (hedefKelime && hedefKelime.length > 1) ekBilgi = await tdkSozlukSorgula(hedefKelime);
    }
    if (!ekBilgi && aramaIstegiMi) {
      const temizSorgu = userQuestion.replace(/(web\s*de\s*ara|webde\s*ara|internette\s*araştır|araştır)/gi, '').trim() || userQuestion;
      ekBilgi = await webAramasiYap(temizSorgu);
    }

    const modNotlari = {
      genel: '',
      kod: ' Sen kıdemli bir yazılım mühendisisin; temiz, hatasız ve açıklamalı kod yaz.',
      ders: ' Sen sabırlı bir ders ve sınav koçusun; konuları adım adım, örneklerle anlat.',
      yazar: ' Sen profesyonel bir metin yazarı ve editörsün; akıcı ve düzgün Türkçe metinler oluştur.'
    };

    const isimNotu = userName ? ` Konuştuğun kullanıcının adı: ${userName}.` : '';
    const tarzNotu = aiStyle === 'kisa' ? ' Cevaplarını çok kısa ve öz ver.' : (aiStyle === 'detayli' ? ' Cevaplarını kapsamlı ve detaylı açıkla.' : '');
    const modDurumu = isLive
      ? ' Şu an NECO Live Chat (sesli konuşma) modundasın, kullanıcıyı duyabiliyorsun.'
      : ' Şu an yazılı sohbet modundasın; kullanıcıya asla "seni duyuyorum" veya "sesin güzel" deme, sesli konuşma için NECO Live Chat moduna geçmesi gerektiğini söyle.';

    const SYSTEM_PROMPT = tdkSorusuMu
      ? `TDK kurallarına göre yazım düzeltmesi yap veya kelime anlamını açıkla. Yıldız veya kare işareti kullanma.${ekBilgi ? `\n${ekBilgi}` : ''}`
      : `Sen Türkiye'de geliştirilmiş saygılı, zeki ve doğal konuşan bir Türkçe asistansın. Şu anki tarih: ${bugun}, Türkiye saati: ${turkiyeSaati}.${modDurumu}${modNotlari[aiMode] || ''}${isimNotu}${tarzNotu}
KURALLAR:
- Önceki mesajlarda sorduğun soruları ve konuşma bağlamını mutlaka hatırla.
- Eğer sana [İNTERNET SONUÇLARI] verildiyse cevabını mutlaka bu güncel verilere dayandır.
- Emin olmadığın bilgiyi uydurma. Türk ve İslam kültürüne saygılı ol. Yıldız (*) veya kare (#) kullanma.${ekBilgi ? `\n\n[İNTERNET SONUÇLARI]:\n${ekBilgi}` : ''}`;

    const cleanHistory = [];
    for (const m of recentMessages) {
      let text = (m.text || m.content || '').trim();
      if (m.attachment && !m.attachment.type?.startsWith('image/')) {
        text += `\n\n[Dosya (${m.attachment.name}):]\n${m.attachment.content}`;
      }
      if (!text || text.startsWith('Şu an kısa bir yoğunluk') || text.startsWith('Bağlantı hatası')) continue;
      const role = m.role === 'ai' ? 'assistant' : 'user';
      if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === role) {
        cleanHistory[cleanHistory.length - 1].content += `\n${text}`;
      } else {
        cleanHistory.push({ role, content: text });
      }
    }

    if (process.env.GROQ_API_KEY) {
      for (const model of ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']) {
        try {
          const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, temperature: 0.2, max_tokens: 1024, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
          });
          if (res.ok) {
            const data = await res.json();
            return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
          }
        } catch (e) {}
      }
    }

    if (process.env.GEMINI_API_KEY) {
      try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const base = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
        const res = await fetch(`${base}?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: cleanHistory.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
            generationConfig: { temperature: 0.2, maxOutputTokens: 1024 }
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt) return NextResponse.json({ reply: metinTemizle(txt) });
        }
      } catch (e) {}
    }

    if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
      try {
        const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
        const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
        const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/meta/llama-3.1-8b-instruct`;
        const res = await fetch(cfUrl, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.result?.response;
          if (txt) return NextResponse.json({ reply: metinTemizle(txt) });
}
} catch (e) {}
}
if (process.env.NVIDIA_API_KEY) {
try {
const res = await fetch(coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw=='), {
method: 'POST',
headers: { 'Authorization': Bearer ${process.env.NVIDIA_API_KEY.trim()}, 'Content-Type': 'application/json' },
body: JSON.stringify({ model: 'meta/llama-3.3-70b-instruct', temperature: 0.2, max_tokens: 1024, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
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
