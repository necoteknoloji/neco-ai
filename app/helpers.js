export function belirleDurumMetni(metin, imageMode) {
  if (imageMode) return 'Osta Banana 🍌 ile Görsel Oluşturuluyor...';
  if (/[0-9]\s*[+\-*/x×÷^%]\s*[0-9]|hesapla|karekök|yüzde/i.test(metin)) return 'Hesaplanıyor...';
  if (/bugün|güncel|haber|dolar|altın|euro|hava|maç|kaç tl|kimdir|nedir|nerede/i.test(metin)) return "Web'de Aranıyor...";
  return 'Neco Düşünüyor...';
}

export function dosyaOkuVeSikistir(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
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
  } else {
    reader.onload = () => onDone({ name: file.name, type: file.type || 'text/plain', content: reader.result.slice(0, 8000) });
    reader.readAsText(file);
  }
}
