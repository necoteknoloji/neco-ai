export function belirleDurumMetni(metin, imageMode) {
  if (imageMode) return 'Osta Banana 🍌 ile Görsel Oluşturuluyor...';
  if (/[0-9]\s*[+\-*/x×÷^%]\s*[0-9]|hesapla|karekök|yüzde/i.test(metin)) return 'Hesaplanıyor...';
  if (/bugün|güncel|haber|dolar|altın|euro|hava|maç|kaç tl|kimdir|nedir|nerede/i.test(metin)) return "Web'de Aranıyor...";
  return 'Neco Düşünüyor...';
}

export function kisiselOnerilerGetir(chats) {
  const tumMetin = (chats || [])
    .flatMap(c => (c.messages || []).filter(m => m.role === 'user').map(m => m.text || ''))
    .join(' ')
    .toLowerCase();

  if (/(bilmece|fıkra|oyun|eğlen|şaka|komik|bulmaca)/i.test(tumMetin)) {
    return [
      'Bana zor ve düşündürücü bir bilmece sor',
      'Az bilinen ilginç bir genel kültür bilgisi söyle',
      'Benimle kelime türetme oyunu oynar mısın?',
      'Kısa ve akıllıca bir zeka sorusu sor'
    ];
  }

  if (/(kod|python|javascript|html|css|hata|yazılım|site|app|api)/i.test(tumMetin)) {
    return [
      'Python ile basit bir şifre oluşturucu yaz',
      'HTML ve CSS ile modern bir buton tasarla',
      'JavaScript dizi (array) metotlarını özetle',
      'Kodumda performans nasıl artırılır?'
    ];
  }

  if (/(ders|sınav|tarih|matematik|fizik|kimya|biyoloji|edebiyat|soru|ödev)/i.test(tumMetin)) {
    return [
      'Bana 5 soruluk genel kültür testi hazırla',
      'Osmanlı kuruluş dönemini maddelerle özetle',
      'Verimli ders çalışma teknikleri nelerdir?',
      'Matematikte oran orantı konusunu anlat'
    ];
  }

  return [
    'Bugün güncel dolar ve altın fiyatları ne kadar?',
    'Bana düşündürücü güzel bir bilmece sor',
    '2500 sayısının %18 oranı kaçtır?',
    'Sivas hakkında doğrulanmış tarihi bilgiler ver'
  ];
}

export function dosyaOkuVeSikistir(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
  const adKucuk = file.name.toLowerCase();

  if (file.type.startsWith('image/')) {
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 512;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone({ name: file.name, type: 'image/jpeg', content: canvas.toDataURL('image/jpeg', 0.7) });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  } else if (file.type === 'application/pdf' || adKucuk.endsWith('.pdf')) {
    reader.onload = () => {
      const raw = new TextDecoder('latin1').decode(reader.result);
      const matches = raw.match(/\(([^()\\]{2,})\)/g) || [];
      const temizMetin = matches
        .map(m => m.slice(1, -1))
        .filter(t => /[a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/.test(t))
        .join(' ')
        .slice(0, 7500);
      onDone({
        name: file.name,
        type: 'text/plain',
        content: temizMetin || 'PDF içeriği metin olarak okunamadı.'
      });
    };
    reader.readAsArrayBuffer(file);
  } else if (adKucuk.endsWith('.docx')) {
    reader.onload = () => {
      const raw = new TextDecoder('utf-8', { fatal: false }).decode(reader.result);
      const xmlParcalari = raw.match(/<w:t[^>]*>([^<]+)<\/w:t>/g) || [];
      const temizWord = xmlParcalari.map(x => x.replace(/<[^>]+>/g, '')).join(' ').slice(0, 7500);
      onDone({
        name: file.name,
        type: 'text/plain',
        content: temizWord || 'Word belgesi içeriği okunamadı.'
      });
    };
    reader.readAsArrayBuffer(file);
  } else {
    reader.onload = () => onDone({ name: file.name, type: file.type || 'text/plain', content: reader.result.slice(0, 8000) });
    reader.readAsText(file);
  }
}
