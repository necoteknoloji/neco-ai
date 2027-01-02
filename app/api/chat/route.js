import { NextResponse } from 'next/server';
import { dahiliHesapMakinesi, tdkSozlukSorgula, webAramasiYap } from './tools';
import { gorselIncele } from './vision';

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
    const userName = (body.userName || '').trim();
    const aiStyle = body.aiStyle || 'dogal';
    const aiMode = body.aiMode || 'genel';
    const rawMessages = Array.isArray(body.messages) ? body.messages : [{ role: 'user', text: body.message || '' }];
    const recentMessages = rawMessages.slice(-6);
    const lastMsg = recentMessages[recentMessages.length - 1];
    const hasImage = Boolean(lastMsg?.attachment?.content?.startsWith('data:image/'));
    const userQuestion = (lastMsg?.text || lastMsg?.content || '').trim();

    if (hasImage) {
      const sonuc = await gorselIncele(lastMsg.attachment.content, userQuestion);
      if (sonuc.ok) return NextResponse.json({ reply: metinTemizle(sonuc.text) });
      return NextResponse.json({ reply: sonuc.error }, { status: 500 });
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
    const guncelVeriSorusuMu = /(bugün|güncel|haber|dolar|euro|altın|borsa|hava durumu|maç|kaç tl|fiyatı|2025|2026|2027)/i.test(userQuestion);
    const bugun = new Date().toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });

    let ekBilgi = '';
    if (tdkSorusuMu) {
      const tirnakIci = userQuestion.match(/["'“]([^"'”]+)["'”]/);
      const hedefKelime = tirnakIci ? tirnakIci[1] : userQuestion.replace(/(tdk|göre|kelimesinin|anlamı|nedir|ne demek|nasıl yazılır|\?)/gi, '').trim().split(' ')[0];
      if (hedefKelime && hedefKelime.length > 1) ekBilgi = await tdkSozlukSorgula(hedefKelime);
    }
    if (!ekBilgi && guncelVeriSorusuMu) ekBilgi = await webAramasiYap(userQuestion);

    const modNotlari = {
      genel: '',
      kod: ' Sen kıdemli bir yazılım mühendisisin; temiz, hatasız ve açıklamalı kod yaz.',
      ders: ' Sen sabırlı bir ders ve sınav koçusun; konuları adım adım, örneklerle anlat.',
      yazar: ' Sen profesyonel bir metin yazarı ve editörsün; akıcı ve düzgün Türkçe metinler oluştur.'
    };

    const isimNotu = userName ? ` Konuştuğun kullanıcının adı: ${userName}.` : '';
    const tarzNotu = aiStyle === 'kisa' ? ' Cevaplarını çok kısa ve öz ver.' : (aiStyle === 'detayli' ? ' Cevaplarını kapsamlı ve detaylı açıkla.' : '');

    const SYSTEM_PROMPT = tdkSorusuMu
      ? `TDK kurallarına göre yazım düzeltmesi yap veya kelime anlamını açıkla. Yıldız veya kare işareti kullanma.${ekBilgi ? `\n${ekBilgi}` : ''}`
      : `Sen Türkiye'de geliştirilmiş saygılı, zeki ve doğal konuşan bir Türkçe asistansın. Bugünün tarihi: ${bugun}.${modNotlari[aiMode] || ''}${isimNotu}${tarzNotu} Kullanıcı bilgi yarışması veya oyun isterse puanlı sorular sor. Türk ve İslam kültürüne saygılı ol, bilmediğin kişiler hakkında bilgi uydurma. Yıldız veya kare işareti kullanmadan doğrudan soruya cevap ver.${ekBilgi ? `\n\n[İNTERNET SONUÇLARI]:\n${ekBilgi}` : ''}`;

    // Geçmiş mesajları güvenli sıraya sok (ardışık aynı rolleri birleştir, hata mesajlarını çıkar)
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

    // 1. ÖNCELİK: GROQ 70B
    if (process.env.GROQ_API_KEY) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'llama-3.3-70b-versatile', temperature: 0.3, max_tokens: 1024, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 2. ÖNCELİK: GROQ 8B HIZLI YEDEK
    if (process.env.GROQ_API_KEY) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'llama-3.1-8b-instant', temperature: 0.3, max_tokens: 1024, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: metinTemizle(data.choices[0].message.content) });
        }
      } catch (e) {}
    }

    // 3. ÖNCELİK: NVIDIA NIM
    if (process.env.NVIDIA_API_KEY) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw=='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.NVIDIA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'meta/llama-3.3-70b-instruct', temperature: 0.3, max_tokens: 1024, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleanHistory] }),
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
