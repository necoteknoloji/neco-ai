import { NextResponse } from 'next/server';
import { dahiliHesapMakinesi, tdkSozlukSorgula, webAramasiYap } from './tools';
import { gorselIncele } from './vision';
import { yanitUret } from './llm';

const istekKaydi = new Map();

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
    // IP bazlı spam ve kota koruması (Dakikada en fazla 25 istek)
    const ip = req.headers.get('x-forwarded-for') || 'yerel';
    const simdiMs = Date.now();
    const kayit = istekKaydi.get(ip) || { sayac: 0, baslangic: simdiMs };
    if (simdiMs - kayit.baslangic > 60000) {
      kayit.sayac = 1;
      kayit.baslangic = simdiMs;
    } else {
      kayit.sayac += 1;
    }
    istekKaydi.set(ip, kayit);
    if (kayit.sayac > 25) {
      return NextResponse.json({ reply: 'Çok hızlı istek gönderdiniz. Lütfen birkaç saniye bekleyip tekrar deneyin.' }, { status: 429 });
    }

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

    if (!isLive && /(alo+|beni duyuyor|sesim geliyor|duyuyor musun|sesimi duyuyor|sesim geliyo)/i.test(userQuestion)) {
      return NextResponse.json({
        reply: "Hayır duymuyorum. Duymam için Live Modu'na geçmeniz gerekiyor, ama isterseniz sizi duymadan yazılı olarak devam edebiliriz."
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
      : ' Şu an yazılı sohbet modundasın; kullanıcı seni duyup duymadığını sorarsa sadece şunu söyle: "Hayır duymuyorum. Duymam için Live Modu\'na geçmeniz gerekiyor, ama isterseniz sizi duymadan yazılı olarak devam edebiliriz."';

    const SYSTEM_PROMPT = tdkSorusuMu
      ? `TDK kurallarına göre yazım düzeltmesi yap veya kelime anlamını açıkla. Yıldız veya kare işareti kullanma.${ekBilgi ? `\n${ekBilgi}` : ''}`
      : `Sen Türkiye'de geliştirilmiş saygılı, zeki ve doğal konuşan bir Türkçe asistansın. Şu anki tarih: ${bugun}, Türkiye saati: ${turkiyeSaati}.${modDurumu}${modNotlari[aiMode] || ''}${isimNotu}${tarzNotu}
KESİN DOĞRULUK KURALLARI:
- Asla tarihi olayları, yer adlarını veya kişileri uydurma; yalnızca kesin olarak doğrulanmış tarihsel ve bilimsel gerçekleri yaz.
- Önceki mesajlarda sorduğun soruları ve konuşma bağlamını mutlaka hatırla.
- Eğer sana [İNTERNET SONUÇLARI] verildiyse cevabını mutlaka bu güncel verilere dayandır.
- Türk ve İslam kültürüne saygılı ol. Yıldız (*) veya kare (#) kullanma.${ekBilgi ? `\n\n[İNTERNET SONUÇLARI]:\n${ekBilgi}` : ''}`;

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

    const hamCevap = await yanitUret(SYSTEM_PROMPT, cleanHistory);
    if (hamCevap) return NextResponse.json({ reply: metinTemizle(hamCevap) });

    return NextResponse.json({ reply: "Şu an kısa bir yoğunluk var, lütfen tekrar dener misiniz?" }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
  }
}
