const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export function dahiliHesapMakinesi(soru) {
  let temiz = soru.toLowerCase().trim()
    .replace(/[=?]/g, '')
    .replace(/kaçtır|kaç eder|hesapla|sonucu nedir|nedir/g, '')
    .trim();

  const yuzdeMatch = temiz.match(/^(\d+(?:[.,]\d+)?)\s*(?:'?[ıiuü]n|'n[ıiuü]n)?\s*%\s*(\d+(?:[.,]\d+)?)(?:'?[ıiuüsi])?$/);
  if (yuzdeMatch) {
    const sayi = parseFloat(yuzdeMatch[1].replace(',', '.'));
    const oran = parseFloat(yuzdeMatch[2].replace(',', '.'));
    const sonuc = (sayi * oran) / 100;
    return `${sayi.toLocaleString('tr-TR')} sayısının %${oran} oranı: ${sonuc.toLocaleString('tr-TR')}`;
  }

  const kokMatch = temiz.match(/^(?:karekök|kök|√)\s*(\d+(?:[.,]\d+)?)$/);
  if (kokMatch) {
    const sayi = parseFloat(kokMatch[1].replace(',', '.'));
    return `√${sayi} = ${Math.sqrt(sayi).toLocaleString('tr-TR')}`;
  }

  let ifade = temiz
    .replace(/x|×|\*/g, '*')
    .replace(/÷|:/g, '/')
    .replace(/\^/g, '**')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');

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

export async function tdkSozlukSorgula(kelime) {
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

export async function webAramasiYap(sorgu) {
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
