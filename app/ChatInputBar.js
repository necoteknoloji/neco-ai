'use client';
import { useState, useRef } from 'react';
import { IconImageSpark, IconSend, IconPaperclip, IconMic, IconHeadphones } from './Icons';

export default function ChatInputBar({
  isLight, textCol, inputBg, input, setInput, imageMode, setImageMode,
  attachment, setAttachment, handleFileChange, handleSend, onOpenLive
}) {
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef(null);

  const startVoiceInput = () => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const spoken = e.results[0][0].transcript;
      setInput(prev => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.start();
  };

  return (
    <div style={{ padding: '8px 12px 10px', maxWidth: '860px', width: '100%', margin: '0 auto', flexShrink: 0, position: 'relative', zIndex: 30 }}>
      {attachment && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: isLight ? '#e2e8f0' : '#1e293b', padding: '5px 10px', borderRadius: '10px', fontSize: '12px', marginBottom: '6px' }}>
          <IconPaperclip /> <span>{attachment.name}</span>
          <button type="button" onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* SOL DIŞTA AYRI ÇEMBER İÇİNDE BÜYÜK NECO LIVE CHAT BUTONU */}
        <button
          type="button"
          onClick={onOpenLive}
          title="NECO Live Chat (Karşılıklı Sesli Sohbet)"
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            border: `2px solid ${textCol}`,
            backgroundColor: inputBg,
            color: textCol,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: isLight ? '0 2px 8px rgba(0,0,0,0.08)' : '0 0 14px rgba(56, 189, 248, 0.25)'
          }}
        >
          <IconHeadphones size={26} />
        </button>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', border: `2px solid ${textCol}`, borderRadius: '999px', padding: '5px 12px', backgroundColor: inputBg, minWidth: 0 }}>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
          <button type="button" onClick={() => fileInputRef.current?.click()} title="Dosya / Görsel Ekle" style={{ background: 'none', border: 'none', color: textCol, fontSize: '26px', fontWeight: 'bold', cursor: 'pointer', padding: '0 6px', lineHeight: '1' }}>+</button>

          <input
            type="text"
            inputMode="text"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Dinleniyor, konuşun...' : (imageMode ? 'Çizilecek görseli tarif et...' : "Neco'ya Sor...")}
            style={{ flex: 1, background: 'none', border: 'none', color: textCol, fontSize: '16px', outline: 'none', padding: '8px 6px', minWidth: 0, WebkitAppearance: 'none' }}
          />

          <button type="button" onClick={startVoiceInput} title="Sesli Yaz" style={{ background: 'none', border: 'none', color: listening ? '#ef4444' : textCol, cursor: 'pointer', padding: '0 6px', display: 'flex', alignItems: 'center' }}>
            <IconMic size={18} />
          </button>

          <button type="button" onClick={() => setImageMode(!imageMode)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '999px', border: `2px solid ${textCol}`, cursor: 'pointer', backgroundColor: imageMode ? textCol : 'transparent', color: imageMode ? inputBg : textCol, fontWeight: 'bold', fontSize: '12px', flexShrink: 0 }}>
            <span>{imageMode ? 'ON' : 'OFF'}</span><IconImageSpark size={15} />
          </button>
        </div>

        <button type="submit" title="Gönder" style={{ background: 'none', border: 'none', color: textCol, cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center' }}>
          <IconSend size={22} />
        </button>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#64748b', marginTop: '4px', padding: '0 14px' }}>
        <span>NECO AI hata yapabilir, önemli bilgileri kontrol ediniz.</span>
        {input.length > 0 && <span>{input.length} karakter</span>}
      </div>
    </div>
  );
}
