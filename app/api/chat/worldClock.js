const SEHIR_ZAMAN_DILIMLERI = [
  { anahtar: ['türkiye', 'turkiye', 'istanbul', 'ankara', 'izmir', 'sivas', 'bursa', 'antalya', 'adana', 'konya', 'trabzon'], ad: 'Türkiye (İstanbul)', tz: 'Europe/Istanbul' },
  { anahtar: ['almanya', 'berlin', 'münih', 'munih', 'frankfurt', 'hamburg', 'köln', 'koln'], ad: 'Almanya (Berlin)', tz: 'Europe/Berlin' },
  { anahtar: ['ingiltere', 'birleşik krallık', 'londra', 'london', 'manchester'], ad: 'İngiltere (Londra)', tz: 'Europe/London' },
  { anahtar: ['fransa', 'paris', 'lyon', 'marsilya'], ad: 'Fransa (Paris)', tz: 'Europe/Paris' },
  { anahtar: ['hollanda', 'amsterdam', 'rotterdam'], ad: 'Hollanda (Amsterdam)', tz: 'Europe/Amsterdam' },
  { anahtar: ['italya', 'roma', 'milano', 'venedik'], ad: 'İtalya (Roma)', tz: 'Europe/Rome' },
  { anahtar: ['ispanya', 'madrid', 'barselona', 'barcelona'], ad: 'İspanya (Madrid)', tz: 'Europe/Madrid' },
  { anahtar: ['isviçre', 'isvicre', 'zürih', 'zurih', 'cenevre'], ad: 'İsviçre (Zürih)', tz: 'Europe/Zurich' },
  { anahtar: ['avusturya', 'viyana'], ad: 'Avusturya (Viyana)', tz: 'Europe/Vienna' },
  { anahtar: ['belçika', 'belcika', 'brüksel', 'bruksel'], ad: 'Belçika (Brüksel)', tz: 'Europe/Brussels' },
  { anahtar: ['yunanistan', 'atina', 'selanik'], ad: 'Yunanistan (Atina)', tz: 'Europe/Athens' },
  { anahtar: ['rusya', 'moskova', 'petersburg'], ad: 'Rusya (Moskova)', tz: 'Europe/Moscow' },
  { anahtar: ['azerbaycan', 'bakü', 'baku'], ad: 'Azerbaycan (Bakü)', tz: 'Asia/Baku' },
  { anahtar: ['suudi arabistan', 'mekke', 'medine', 'riyad'], ad: 'Suudi Arabistan (Mekke/Riyad)', tz: 'Asia/Riyadh' },
  { anahtar: ['bae', 'birleşik arap emirlikleri', 'dubai', 'abu dabi'], ad: 'BAE (Dubai)', tz: 'Asia/Dubai' },
  { anahtar: ['katar', 'doha'], ad: 'Katar (Doha)', tz: 'Asia/Qatar' },
  { anahtar: ['mısır', 'misir', 'kahire'], ad: 'Mısır (Kahire)', tz: 'Africa/Cairo' },
  { anahtar: ['amerika', 'abd', 'new york', 'washington', 'miami', 'boston'], ad: 'ABD Doğu (New York)', tz: 'America/New_York' },
  { anahtar: ['chicago', 'teksas', 'dallas', 'houston'], ad: 'ABD Merkez (Chicago)', tz: 'America/Chicago' },
  { anahtar: ['los angeles', 'kaliforniya', 'san francisco', 'las vegas'], ad: 'ABD Batı (Los Angeles)', tz: 'America/Los_Angeles' },
  { anahtar: ['kanada', 'toronto', 'ottawa', 'montreal'], ad: 'Kanada (Toronto)', tz: 'America/Toronto' },
  { anahtar: ['vancouver'], ad: 'Kanada Batı (Vancouver)', tz: 'America/Vancouver' },
  { anahtar: ['brezilya', 'sao paulo', 'rio'], ad: 'Brezilya (Sao Paulo)', tz: 'America/Sao_Paulo' },
  { anahtar: ['arjantin', 'buenos aires'], ad: 'Arjantin (Buenos Aires)', tz: 'America/Argentina/Buenos_Aires' },
  { anahtar: ['japonya', 'tokyo', 'osaka'], ad: 'Japonya (Tokyo)', tz: 'Asia/Tokyo' },
  { anahtar: ['güney kore', 'guney kore', 'kore', 'seul'], ad: 'Güney Kore (Seul)', tz: 'Asia/Seoul' },
  { anahtar: ['çin', 'cin', 'pekin', 'şanghay', 'sanghay'], ad: 'Çin (Pekin)', tz: 'Asia/Shanghai' },
  { anahtar: ['hindistan', 'yeni delhi', 'mumbai'], ad: 'Hindistan (Yeni Delhi)', tz: 'Asia/Kolkata' },
  { anahtar: ['endonezya', 'cakarta'], ad: 'Endonezya (Cakarta)', tz: 'Asia/Jakarta' },
  { anahtar: ['avustralya', 'avusturalya', 'avusturalia', 'sidney', 'sydney', 'melbourne'], ad: 'Avustralya (Sidney)', tz: 'Australia/Sydney' }
];

function saatFormatla(simdi, tz) {
  const saat = simdi.toLocaleTimeString('tr-TR', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const tarih = simdi.toLocaleDateString('tr-TR', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
  return { saat, tarih };
}

export function dunyaSaatiSorgula(soru) {
  const kucuk = (soru || '').toLocaleLowerCase('tr-TR').trim();
  const simdi = new Date();

  if (/dünya saat|dunya saat|ülkelerde saat|ulkelerde saat/i.test(kucuk)) {
    const ornekler = [
      { ad: 'İstanbul', tz: 'Europe/Istanbul' },
      { ad: 'Berlin', tz: 'Europe/Berlin' },
      { ad: 'Londra', tz: 'Europe/London' },
      { ad: 'New York', tz: 'America/New_York' },
      { ad: 'Mekke', tz: 'Asia/Riyadh' },
      { ad: 'Tokyo', tz: 'Asia/Tokyo' },
      { ad: 'Sidney', tz: 'Australia/Sydney' }
    ];
    const satirlar = ornekler.map(o => `${o.ad}: ${saatFormatla(simdi, o.tz).saat}`);
    return `Anlık Dünya Saatleri:\n${satirlar.join('\n')}`;
  }

  // Cümledeki tüm eşleşen şehir/ülkeleri topla (birden fazla ülke sorulursa hepsini yanıtla)
  const bulunanlar = [];
  for (const kayit of SEHIR_ZAMAN_DILIMLERI) {
    if (kayit.anahtar.some(k => kucuk.includes(k))) {
      if (!bulunanlar.some(b => b.tz === kayit.tz)) {
        bulunanlar.push(kayit);
      }
    }
  }

  if (bulunanlar.length > 0 && /(saat|kaç|kac|tarih|zaman)/i.test(kucuk)) {
    const trSaat = saatFormatla(simdi, 'Europe/Istanbul').saat;
    if (bulunanlar.length === 1) {
      const tek = bulunanlar[0];
      const { saat, tarih } = saatFormatla(simdi, tek.tz);
      if (tek.tz === 'Europe/Istanbul') {
        return `Şu an ${tek.ad} saati ile ${saat}, tarih ise ${tarih}.`;
      }
      return `Şu an ${tek.ad} yerel saati ile ${saat} (${tarih}). Türkiye'de ise saat ${trSaat}.`;
    }

    const satirlar = bulunanlar.map(b => {
      const { saat, tarih } = saatFormatla(simdi, b.tz);
      return `${b.ad}: ${saat} (${tarih})`;
    });
    return `Anlık Yerel Saatler:\n${satirlar.join('\n')}`;
  }

  if (/^(saat kaç|saat kac|şu an saat kaç|su an saat kac|saati söyle|bugün ayın kaçı|bugün günlerden ne|tarih ne)[!?. ]*$/i.test(kucuk)) {
    const { saat, tarih } = saatFormatla(simdi, 'Europe/Istanbul');
    return `Şu an Türkiye saati ile ${saat}, tarih ise ${tarih}.`;
  }

  return null;
}

export function anlikZamanOzeti() {
  const simdi = new Date();
  const tr = saatFormatla(simdi, 'Europe/Istanbul');
  const de = saatFormatla(simdi, 'Europe/Berlin');
  const uk = saatFormatla(simdi, 'Europe/London');
  const ny = saatFormatla(simdi, 'America/New_York');
  const jp = saatFormatla(simdi, 'Asia/Tokyo');
  const au = saatFormatla(simdi, 'Australia/Sydney');
  return `Türkiye: ${tr.saat} (${tr.tarih}) | Almanya: ${de.saat} | Londra: ${uk.saat} | New York: ${ny.saat} | Tokyo: ${jp.saat} | Avustralya (Sidney): ${au.saat}`;
}
