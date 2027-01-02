'use client';
import { useState, useEffect, useRef } from 'react';

export default function LiveChatModal({ userName, aiStyle, aiMode, onClose }) {
  const [status, setStatus] = useState('Dinleniyor... Konuşabilirsiniz');
  const [userSaid, setUserSaid] = useState('');
  const [aiSaid, setAiSaid] = useState('');
  const [history, setHistory] = useState([]);
  const activeRef = useRef(true);
  const recRef = useRef(null);

  const stopAll = () => {
    activeRef.current = false;
    try { recRef.current?.stop(); } catch {}
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const speakAndContinue = (text) => {
    if (!activeRef.current) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      startListening();
      return;
    }
    window.speechSynthesis.cancel();
    setStatus('NECO AI Konuşuyor...');
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 1.03;
    utter.onend = () => {
      if (activeRef.current) startListening();
    };
    utter.onerror = () => {
      if (activeRef.current) startListening();
    };
    window.speechSynthesis.speak(utter);
  };

  const askNeco = async (spokenText) => {
    if (!activeRef.current || !spokenText.trim()) return;
    setUserSaid(spokenText);
    setStatus('Neco Düşünüyor...');

    const nextHist = [...history, { role: 'user', text: spokenText }];
    setHistory(nextHist);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHist.slice(-6),
          userName: userName !== 'Misafir' ? userName : '',
          aiStyle: 'kisa',
          aiMode
        }),
      });
      const data = await res.json();
      const reply = data.reply || 'Şu an yanıt veremiyorum.';
      setAiSaid(reply);
      setHistory(prev => [...prev, { role: 'ai', text: reply }]);
      speakAndContinue(reply);
    } catch {
      setStatus('Bağlantı hatası, tekrar dinleniyor...');
      setTimeout(() => { if (activeRef.current) startListening(); }, 1500);
    }
  };

  const startListening = () => {
    if (!activeRef.current) return;
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      setStatus('Tarayıcınız sesli sohbeti desteklemiyor.');
      return;
    }
    try {
      const rec = new SpeechRec();
      recRef.current = rec;
      rec.lang = 'tr-TR';
      rec.continuous = false;
      rec.interimResults = false;

      rec.onstart = () => {
        if (activeRef.current) setStatus('Dinleniyor... Konuşabilirsiniz');
      };
      rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        if (transcript) askNeco(transcript);
      };
      rec.onerror = () => {
        if (activeRef.current) setTimeout(startListening, 800);
      };
      rec.onend = () => {
        // Konuşma algılanmadan kapanırsa tekrar dinlemeye geç
      };
      rec.start();
    } catch {}
  };

  useEffect(() => {
    activeRef.current = true;
    startListening();
    return () => stopAll();
  }, []);

  const handleClose = () => {
    stopAll();
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 120,
      background: 'radial-gradient(circle at center, #0f172a 0%, #020617 85%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
      padding: '28px 20px', color: '#fff', textAlign: 'center'
    }}>
      <div style={{ width: '100%', maxWidth: '600px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#22c55e', boxShadow: '0 0 10px #22c55e' }} />
          <span style={{ fontWeight: 'bold', fontSize: '15px', letterSpacing: '0.5px' }}>NECO LIVE CHAT</span>
        </div>
        <button onClick={handleClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: '999px', padding: '6px 14px', cursor: 'pointer', fontSize: '13px' }}>
          Kapat ✕
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', maxWidth: '520px' }}>
        <div style={{
          width: '150px', height: '150px', borderRadius: '50%',
          boxShadow: '0 0 50px rgba(56, 189, 248, 0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'
        }}>
          <img src="/loader.gif" alt="NECO Live" style={{ width: '150px', height: '150px', objectFit: 'cover', mixBlendMode: 'screen' }} />
        </div>

        <div style={{ fontSize: '16px', fontWeight: '600', color: '#38bdf8' }}>{status}</div>

        {userSaid && (
          <div style={{ fontSize: '14px', color: '#94a3b8', backgroundColor: 'rgba(255,255,255,0.05)', padding: '8px 14px', borderRadius: '12px' }}>
            Siz: "{userSaid}"
          </div>
        )}

        {aiSaid && (
          <div style={{ fontSize: '16px', color: '#f8fafc', lineHeight: '1.5', maxHeight: '160px', overflowY: 'auto' }}>
            {aiSaid}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '14px' }}>
        <button
          onClick={() => { window.speechSynthesis?.cancel(); startListening(); }}
          style={{ padding: '12px 22px', borderRadius: '999px', border: '1px solid #38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
        >
          Sözünü Kes & Konuş
        </button>
        <button
          onClick={handleClose}
          style={{ padding: '12px 24px', borderRadius: '999px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
        >
          Görüşmeyi Bitir
        </button>
      </div>
    </div>
  );
}
