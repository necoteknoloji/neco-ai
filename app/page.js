'use client';
import { useState } from 'react';

export default function Home() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Merhaba! Ben NECO AI. Sana nasıl yardımcı olabilirim? İstersen sohbet edebilir ya da "Görsel Çiz" modunu seçip hayalindeki resmi oluşturabilirsin.' }
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('chat');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setLoading(true);

    if (mode === 'image') {
      const baseUrl = ['https://', 'image.pollinations.ai', '/prompt/'].join('');
      const imageUrl = `${baseUrl}${encodeURIComponent(userText)}?width=768&height=768&nologo=true&seed=${Math.floor(Math.random() * 10000)}`;
      setMessages((prev) => [...prev, { role: 'ai', image: imageUrl, text: `"${userText}" için çizilen görsel:` }]);
      setLoading(false);
    } else {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userText }),
        });
        const data = await res.json();
        setMessages((prev) => [...prev, { role: 'ai', text: data.reply }]);
      } catch {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Bağlantı hatası oluştu.' }]);
      }
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', height: '100vh', display: 'flex', flexDirection: 'column', padding: '16px' }}>
      <header style={{ textAlign: 'center', padding: '10px 0', borderBottom: '1px solid #1e293b' }}>
        <div className={`neco-ai-loader ${loading ? 'thinking' : 'idle'}`}>
          <div className="blob-top-left"></div>
          <div className="blob-bottom-left"></div>
          <div className="blob-bottom-right"></div>
          <div className="silk-orb-core"></div>
          <div className="glass-ring"></div>
          <svg className="logo-n-svg" viewBox="0 0 100 100" fill="none" xmlns={['http://', 'www.w3.org', '/2000/svg'].join('')}>
            <path 
              d="M20 84V26C20 17 31 14 37 22L63 78C69 86 80 83 80 74V16" 
              stroke="#FFFFFF" 
              strokeWidth="15.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: '20px', letterSpacing: '2px', color: '#f8fafc' }}>NECO AI</h1>
        <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
          {loading ? '⚡ Düşünüyor...' : 'Akıllı Sohbet ve Görsel Üretim Asistanı'}
        </p>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
            backgroundColor: m.role === 'user' ? '#2563eb' : '#111827',
            border: m.role === 'ai' ? '1px solid #1e293b' : 'none',
            padding: '12px 16px',
            borderRadius: '14px',
            maxWidth: '82%',
            lineHeight: '1.5',
            whiteSpace: 'pre-wrap'
          }}>
            <div>{m.text}</div>
            {m.image && (
              <img src={m.image} alt="NECO AI Görsel" style={{ marginTop: '10px', maxWidth: '100%', borderRadius: '8px' }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
        <button onClick={() => setMode('chat')} style={{
          flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold',
          backgroundColor: mode === 'chat' ? '#38bdf8' : '#1e293b', color: mode === 'chat' ? '#0f172a' : '#f8fafc'
        }}>💬 Sohbet Et</button>
        <button onClick={() => setMode('image')} style={{
          flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold',
          backgroundColor: mode === 'image' ? '#a855f7' : '#1e293b', color: '#f8fafc'
        }}>🎨 Görsel Çiz</button>
      </div>

      <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'chat' ? 'NECO AI ile sohbet et...' : 'Çizmek istediğin görseli tarif et (Örn: Uzayda çay içen kedi)...'}
          style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#111827', color: '#fff', outline: 'none' }}
        />
        <button type="submit" style={{ padding: '12px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#22c55e', color: '#0f172a', fontWeight: 'bold', cursor: 'pointer' }}>
          Gönder
        </button>
      </form>
    </div>
  );
}
