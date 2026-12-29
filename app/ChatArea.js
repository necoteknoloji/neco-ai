'use client';
import { useRef, useEffect } from 'react';

const ThinkingOrb = ({ statusText }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
    <img
      src="/loader.gif"
      alt="NECO AI"
      style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', mixBlendMode: 'screen', flexShrink: 0 }}
    />
    <span style={{ fontSize: '14px', fontWeight: '600', color: '#38bdf8', letterSpacing: '0.3px' }}>
      {statusText}
    </span>
  </div>
);

const TurkishFlag = () => (
  <svg width="34" height="24" viewBox="0 0 1200 800" style={{ borderRadius: '4px', boxShadow: '0 0 8px rgba(0,0,0,0.4)', flexShrink: 0 }}>
    <rect width="1200" height="800" fill="#E30A17" />
    <circle cx="425" cy="400" r="200" fill="#ffffff" />
    <circle cx="475" cy="400" r="160" fill="#E30A17" />
    <polygon fill="#ffffff" points="583,400 764,458 652,305 652,495 764,342" />
  </svg>
);

export default function ChatArea({
  setMobileOpen, activeView, currentChat, allLibraryImages, displayName, loading, loadingText, imageMode,
  input, setInput, attachment, setAttachment, handleFileChange, handleSend, setImageMode
}) {
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat, loading]);

  return (
    <main style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', background: 'radial-gradient(circle at top, #0a1428 0%, #030712 60%)', minWidth: 0, height: '100%' }}>
      <header style={{ height: '60px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', flexShrink: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(true)}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', padding: '4px', cursor: 'pointer' }}
          >☰</button>
          <img
            src="/icon.png"
            alt="NECO AI"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(true)}
            style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }}
          />
        </div>

        <div style={{ fontSize: '16px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '48%' }}>
          {activeView === 'library' ? 'Kitaplık' : (currentChat ? currentChat.title : 'Yeni Sohbet')}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ textAlign: 'right', fontSize: '10px', fontWeight: 'bold', lineHeight: '1.2' }}>
            <div>%100 YERLİ</div>
            <div>YAPAY ZEKA</div>
          </div>
          <TurkishFlag />
        </div>
      </header>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '16px', display: 'flex', flexDirection: 'column' }}>
        {activeView === 'library' ? (
          <div>
            <h2 style={{ fontSize: '18px', marginBottom: '16px', color: '#38bdf8' }}>Üretilen Görseller ({allLibraryImages.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px' }}>
              {allLibraryImages.map((img, i) => (
                <div key={i} style={{ backgroundColor: '#0f172a', borderRadius: '12px', padding: '10px', border: '1px solid #1e293b' }}>
                  <img src={img.url} alt="Görsel" style={{ width: '100%', borderRadius: '8px' }} />
                  <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>{img.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        ) : !currentChat ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 12px' }}>
            <img src="/icon.png" alt="NECO AI" style={{ width: '92px', height: '92px', borderRadius: '50%', objectFit: 'cover', marginBottom: '4px', boxShadow: '0 0 28px rgba(56, 189, 248, 0.35)' }} />
            <img src="/wordmark.png" alt="NECO AI" style={{ height: '74px', width: '230px', objectFit: 'cover', mixBlendMode: 'screen', marginBottom: '4px' }} />
            <div style={{ fontSize: '19px', fontWeight: 'bold', lineHeight: '1.4' }}>
              <div>Hoş Geldin,</div>
              <div>Nasılsın {displayName}</div>
            </div>
          </div>
        ) : (
          <div style={{ maxWidth: '860px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {(currentChat.messages || []).map((m, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                {m.role === 'user' ? (
                  <div style={{ backgroundColor: '#ffffff', color: '#030712', padding: '10px 15px', borderRadius: '18px 18px 4px 18px', maxWidth: '82%', fontWeight: '600', fontSize: '15px' }}>
                    {m.attachment && <div style={{ marginBottom: '6px', fontSize: '12px', color: '#2563eb' }}>{m.attachment.type?.startsWith('image/') ? <img src={m.attachment.content} alt="Ek" style={{ maxWidth: '180px', borderRadius: '8px' }} /> : `📎 ${m.attachment.name}`}</div>}
                    <div>{m.text}</div>
                  </div>
                ) : (
                  <div style={{ maxWidth: '92%', color: '#f8fafc', fontSize: '15px', lineHeight: '1.65', whiteSpace: 'pre-wrap' }}>
                    <div>{m.text}</div>
                    {m.image && (
                      <div style={{ marginTop: '12px' }}>
                        <img src={m.image} alt="NECO AI Görsel" style={{ maxWidth: '320px', width: '100%', borderRadius: '12px', border: '1px solid #334155' }} />
                        <div><a href={m.image} download="neco-ai-gorsel.jpg" style={{ color: '#38bdf8', fontSize: '12px', textDecoration: 'none' }}>⬇️ Görseli İndir</a></div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div style={{ marginTop: '4px', paddingLeft: '4px' }}>
                <ThinkingOrb statusText={loadingText} />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div style={{ padding: '10px 12px 16px', maxWidth: '860px', width: '100%', margin: '0 auto', flexShrink: 0, backgroundColor: '#030712', position: 'relative', zIndex: 30 }}>
        {attachment && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#1e293b', padding: '5px 10px', borderRadius: '10px', fontSize: '12px', marginBottom: '6px' }}>
            <span>📎 {attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}>✕</button>
          </div>
        )}
        <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', border: '2px solid #ffffff', borderRadius: '999px', padding: '5px 12px', backgroundColor: '#030712', minWidth: 0 }}>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
            <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '26px', fontWeight: 'bold', cursor: 'pointer', padding: '0 6px', lineHeight: '1' }}>+</button>
            <input
              type="text"
              inputMode="text"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={imageMode ? "Çizilecek görseli tarif et..." : "Neco'ya Sor..."}
              style={{ flex: 1, background: 'none', border: 'none', color: '#ffffff', fontSize: '16px', outline: 'none', padding: '8px 6px', minWidth: 0, WebkitAppearance: 'none' }}
            />
            <button type="button" onClick={() => setImageMode(!imageMode)} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '999px', border: '2px solid #ffffff', cursor: 'pointer', backgroundColor: imageMode ? '#ffffff' : 'transparent', color: imageMode ? '#030712' : '#ffffff', fontWeight: 'bold', fontSize: '12px', flexShrink: 0 }}>
              <span>{imageMode ? 'ON' : 'OFF'}</span><span>🖼️✨</span>
            </button>
          </div>
          <button type="submit" style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '26px', cursor: 'pointer', padding: '6px' }}>➤</button>
        </form>
      </div>
    </main>
  );
}
