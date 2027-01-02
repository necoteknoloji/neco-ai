export async function sunucuIstegiGonder({
  gorselMi, metin, mesajListesi, userName, userMemory, aiStyle, aiMode, onStreamUpdate
}) {
  let aiMsg = { role: 'ai', text: 'Bağlantı hatası oluştu.' };

  try {
    const url = gorselMi ? '/api/image' : '/api/chat';
    const payload = gorselMi
      ? { prompt: metin }
      : { messages: mesajListesi, userName, userMemory, aiStyle, aiMode, stream: true };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const contentType = res.headers.get('content-type') || '';

    if (!gorselMi && contentType.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let birikenMetin = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const parca = decoder.decode(value, { stream: true });
        const satirlar = parca.split('\n');
        for (const satir of satirlar) {
          if (satir.startsWith('data: ') && satir !== 'data: [DONE]') {
            try {
              const json = JSON.parse(satir.slice(6));
              const token = json?.choices?.[0]?.delta?.content || '';
              if (token) {
                birikenMetin += token;
                const temiz = birikenMetin.replace(/\*\*/g, '').replace(/###/g, '').replace(/##/g, '');
                onStreamUpdate(temiz);
              }
            } catch {}
          }
        }
      }
      const sonMetin = birikenMetin.replace(/\*\*/g, '').replace(/###/g, '').replace(/##/g, '');
      aiMsg = { role: 'ai', text: sonMetin || 'Yanıt alınamadı.' };
    } else {
      const data = await res.json();
      if (gorselMi) {
        aiMsg = data.image
          ? { role: 'ai', image: data.image, text: `"${metin}" için oluşturulan görsel:` }
          : { role: 'ai', text: data.error || 'Görsel oluşturulamadı.' };
      } else {
        aiMsg = { role: 'ai', text: data.reply || 'Yanıt alınamadı.' };
      }
      onStreamUpdate(aiMsg.text, aiMsg.image);
    }
  } catch {}

  return aiMsg;
}
