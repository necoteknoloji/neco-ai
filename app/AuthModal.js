'use client';
import { useState } from 'react';
import AuthAccountSection from './AuthAccountSection';

export default function AuthModal({
  supabase, sessionUser, displayName, aiStyle, setAiStyle, aiMode, setAiMode,
  userMemory, setUserMemory, onClearChats, onClose
}) {
  const [memInput, setMemInput] = useState(userMemory || '');
  const [memSaved, setMemSaved] = useState(false);

  const saveMemory = () => {
    setUserMemory(memInput);
    setMemSaved(true);
    setTimeout(() => setMemSaved(false), 2500);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '12px' }}>
      <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '16px', padding: '20px', width: '430px', maxWidth: '100%', maxHeight: '90dvh', overflowY: 'auto', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', color: '#38bdf8' }}>Ayarlar, Hafıza ve Hesap</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ backgroundColor: '#030712', border: '1px solid #1e293b', borderRadius: '10px', padding: '12px', marginBottom: '12px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: '#38bdf8' }}>NECO AI Kalıcı Hafıza Notları</div>
          <textarea
            rows={2}
            value={memInput}
            onChange={(e) => setMemInput(e.target.value)}
            placeholder="Örn: Lise öğrencisiyim, Sivas'ta yaşıyorum, kısa örneklerle anlat..."
            style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', fontSize: '12px', resize: 'none', outline: 'none' }}
          />
          <button type="button" onClick={saveMemory} style={{ marginTop: '6px', width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #0284c7', backgroundColor: 'rgba(2, 132, 199, 0.2)', color: '#38bdf8', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
            {memSaved ? 'Hafızaya Kaydedildi ✓' : 'Hafızaya Kaydet'}
          </button>
        </div>

        <div style={{ backgroundColor: '#030712', border: '1px solid #1e293b', borderRadius: '10px', padding: '12px', marginBottom: '12px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: '#94a3b8' }}>Uzmanlık Modu</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
            {[
              { id: 'genel', label: 'Genel Asistan' },
              { id: 'kod', label: 'Kodlama Uzmanı' },
              { id: 'ders', label: 'Ders & Sınav Koçu' },
              { id: 'yazar', label: 'Metin Yazarı' }
            ].map(m => (
              <button key={m.id} type="button" onClick={() => setAiMode(m.id)} style={{
                padding: '6px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                border: aiMode === m.id ? '1px solid #38bdf8' : '1px solid #334155',
                backgroundColor: aiMode === m.id ? '#1e293b' : 'transparent',
                color: aiMode === m.id ? '#38bdf8' : '#cbd5e1'
              }}>{m.label}</button>
            ))}
          </div>

          <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: '#94a3b8' }}>Cevap Uzunluğu</div>
          <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
            {[
              { id: 'dogal', label: 'Doğal' },
              { id: 'kisa', label: 'Kısa ve Öz' },
              { id: 'detayli', label: 'Detaylı' }
            ].map(opt => (
              <button key={opt.id} type="button" onClick={() => setAiStyle(opt.id)} style={{
                flex: 1, padding: '6px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                border: aiStyle === opt.id ? '1px solid #38bdf8' : '1px solid #334155',
                backgroundColor: aiStyle === opt.id ? '#1e293b' : 'transparent',
                color: aiStyle === opt.id ? '#38bdf8' : '#cbd5e1'
              }}>{opt.label}</button>
            ))}
          </div>

          <button type="button" onClick={() => { onClearChats(); onClose(); }} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #7f1d1d', backgroundColor: 'rgba(127, 29, 29, 0.25)', color: '#fca5a5', fontSize: '12px', cursor: 'pointer' }}>
            Tüm Sohbet Geçmişini Temizle
          </button>
        </div>

        <AuthAccountSection supabase={supabase} sessionUser={sessionUser} displayName={displayName} onClose={onClose} />
      </div>
    </div>
  );
}
