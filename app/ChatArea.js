'use client';
import { useState, useRef, useEffect } from 'react';
import { IconImageSpark, IconSend, IconPaperclip, IconMic, IconDownload } from './Icons';
import MessageView from './MessageView';

const ThinkingOrb = ({ statusText, isLight }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
    <img src="/loader.gif" alt="NECO AI" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', mixBlendMode: isLight ? 'normal' : 'screen', boxShadow: isLight ? '0 2px 10px rgba(0,0,0,0.2)' : 'none', flexShrink: 0 }} />
    <span style={{ fontSize: '14px', fontWeight: '600', color: isLight ? '#0284c7' : '#38bdf8', letterSpacing: '0.3px' }}>{statusText}</span>
  </div>
);

const TurkishFlag = () => (
  <svg width="34" height="24" viewBox="0 0 1200 800" style={{ borderRadius: '4px', boxShadow: '0 0 8px rgba(0,0,0,0.3)', flexShrink: 0 }}>
    <rect width="1200" height="800" fill="#E30A17" />
    <circle cx="425" cy="400" r="200" fill="#ffffff" />
    <circle cx="475" cy="400" r="160" fill="#E30A17" />
    <polygon fill="#ffffff" points="583,400 764,458 652,305 652,495 764,342" />
  </svg>
);

export default function ChatArea({
  theme, setMobileOpen, activeView, currentChat, allLibraryImages, displayName, loading, loadingText, imageMode,
  input, setInput, attachment, setAttachment, handleFileChange, handleSend, handleRegenerate, handleExportChat, setImageMode
}) {
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [demoDismissed, setDemoDismissed] = useState(false);
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const isLight = theme === 'light';
  const mainBg = isLight ? 'radial-gradient(circle at top, #e0f2fe 0%, #f8fafc 60%)' : 'radial-gradient(circle at top, #0a1428 0%, #030712 60%)';
  const textCol = isLight ? '#0f172a' : '#ffffff';
  const borderCol = isLight ? '#cbd5e1' : '#1e293b';
  const inputBg = isLight ? '#ffffff' : '#030712';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat, loading]);

  const handleCopyMessage = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgIdx(idx);
    setTimeout(() => setCopiedMsgIdx(null), 2000);
  };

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

  const msgs = currentChat?.messages || [];

  return (
    <main style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', background: mainBg, color: textCol, minWidth: 0, height: '100%' }}>
      <header style={{ height: '60px', borderBottom: `1px solid ${borderCol}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', flexShrink: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button type="button" className="mobile-menu-btn" onClick={() => setMobileOpen(true)} style={{ background: 'none', border: 'none', color: textCol, fontSize: '24px', padding: '4px', cursor: 'pointer' }}>☰</button>
          <img src="/icon.png" alt="NECO AI" className="mobile-menu-btn" onClick={() => setMobileOpen(true)} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }} />
        </div>
        <div style={{ fontSize: '16px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '45%' }}>
          {activeView === 'library' ? 'Kitaplık' : (currentChat ? currentChat.title : 'Yeni Sohbet')}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {currentChat && activeView === 'chat' && (
            <button type="button" onClick={handleExportChat} title="Sohbeti İndir (.txt)" style={{ background: 'none', border: `1px solid ${borderCol}`, borderRadius: '6px', color: textCol, padding: '5px 7px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <IconDownload size={15} />
            </button>
          )}
          <div style={{ textAlign: 'right', fontSize: '10px', fontWeight: 'bold', lineHeight: '1.2' }}>
            <div>%100 YERLİ</div>
            <div>YAPAY ZEKA</div>
          </div>
          <TurkishFlag />
        </div>
      </header>

      {imageMode && !demoDismissed && (
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.22)', borderBottom: '1px solid rgba(239, 68, 68, 0.45)', color: isLight ? '#991b1b' : '#fecaca', fontSize: '12px', fontWeight: '500', padding: '7px 14px', backdropFilter: 'blur(6px)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <span style={{ flex: 1, textAlign: 'center' }}>Osta Banana 🍌 şu an DEMO aşamasındadır. Yanlış, Eksik veya Olumsuz sonuçlardan dolayı özür dileriz.</span>
          <button type="button" onClick={() => setDemoDismissed(true)} style={{ background: 'none', border: 'none', color: 'inherit', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '16px', display: 'flex', flexDirection: 'column' }}>
        {activeView === 'library' ? (
          <div>
            <h2 style={{ fontSize: '18px', marginBottom: '16px', color: '#0284c7' }}>Üretilen Görseller ({allLibraryImages.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px' }}>
              {allLibraryImages.map((img, i) => (
                <div key={i} style={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: '12px', padding: '10px', border: `1px solid ${borderCol}` }}>
                  <img src={img.url} alt="Görsel" style={{ width: '100%', borderRadius: '8px' }} />
                  <p style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>{img.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        ) : !currentChat ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 12px' }}>
            <img src="/icon.png" alt="NECO AI" style={{ width: '92px', height: '92px', borderRadius: '50%', objectFit: 'cover', marginBottom: '4px', boxShadow: '0 0 28px rgba(56, 189, 248, 0.35)' }} />
            <img src="/wordmark.png" alt="NECO AI" style={{ height: '74px', width: '230px', objectFit: 'cover', mixBlendMode: isLight ? 'difference' : 'screen', marginBottom: '4px' }} />
            <div style={{ fontSize: '19px', fontWeight: 'bold', lineHeight: '1.4' }}>
              <div>Hoş Geldin,</div>
              <div>Nasılsın {displayName}</div>
            </div>
          </div>
        ) : (
          <div style={{ maxWidth: '860px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {msgs.map((m, i) => (
              <MessageView key={i} theme={theme} m={m} index={i} isLast={i === msgs.length - 1} loading={loading} copiedMsgIdx={copiedMsgIdx} onCopyMessage={handleCopyMessage} onRegenerate={handleRegenerate} />
            ))}
            {loading && <div style={{ marginTop: '4px', paddingLeft: '4px' }}><ThinkingOrb statusText={loadingText} isLight={isLight} /></div>}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div style={{ padding: '10px 12px 16px', maxWidth: '860px', width: '100%', margin: '0 auto', flexShrink: 0, position: 'relative', zIndex: 30 }}>
        {attachment && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: isLight ? '#e2e8f0' : '#1e293b', padding: '5px 10px', borderRadius: '10px', fontSize: '12px', marginBottom: '6px' }}>
            <IconPaperclip /> <span>{attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>✕</button>
          </div>
        )}
        <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', border: `2px solid ${textCol}`, borderRadius: '999px', padding: '5px 12px', backgroundColor: inputBg, minWidth: 0 }}>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
            <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: 'none', color: textCol, fontSize: '26px', fontWeight: 'bold', cursor: 'pointer', padding: '0 6px', lineHeight: '1' }}>+</button>
            <input type="text" inputMode="text" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} placeholder={listening ? 'Dinleniyor...' : (imageMode ? 'Çizilecek görseli tarif et...' : "Neco'ya Sor...")} style={{ flex: 1, background: 'none', border: 'none', color: textCol, fontSize: '16px', outline: 'none', padding: '8px 6px', minWidth: 0, WebkitAppearance: 'none' }} />
            <button type="button" onClick={startVoiceInput} title="Sesli Sor" style={{ background: 'none', border: 'none', color: listening ? '#ef4444' : textCol, cursor: 'pointer', padding: '0 6px', display: 'flex', alignItems: 'center' }}>
              <IconMic size={18} />
            </button>
          <button type="button" onClick={() => setImageMode(!imageMode)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '999px', border: 2px solid ${textCol}, cursor: 'pointer', backgroundColor: imageMode ? textCol : 'transparent', color: imageMode ? inputBg : textCol, fontWeight: 'bold', fontSize: '12px', flexShrink: 0 }}>
{imageMode ? 'ON' : 'OFF'}


<button type="submit" style={{ background: 'none', border: 'none', color: textCol, cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center' }}>





);
}
