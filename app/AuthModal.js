'use client';
import { useState } from 'react';

export default function AuthModal({ supabase, sessionUser, displayName, aiStyle, setAiStyle, onClearChats, onClose }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        const { error: err } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: { data: { full_name: form.fullName } }
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password
        });
        if (err) throw err;
      }
      onClose();
    } catch (err) {
      setError(err.message || 'İşlem sırasında bir hata oluştu.');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '16px', padding: '24px', width: '400px', maxWidth: '92%', color: '#fff' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '18px', color: '#38bdf8' }}>Ayarlar ve Hesap</h2>

        {/* Yapay Zeka Ayarları */}
        <div style={{ backgroundColor: '#030712', border: '1px solid #1e293b', borderRadius: '10px', padding: '12px', marginBottom: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#e2e8f0' }}>Yapay Zeka Cevap Tarzı</div>
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
            {[
              { id: 'dogal', label: 'Doğal' },
              { id: 'kisa', label: 'Kısa ve Öz' },
              { id: 'detayli', label: 'Detaylı' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAiStyle(opt.id)}
                style={{
                  flex: 1, padding: '7px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                  border: aiStyle === opt.id ? '1px solid #38bdf8' : '1px solid #334155',
                  backgroundColor: aiStyle === opt.id ? '#1e293b' : 'transparent',
                  color: aiStyle === opt.id ? '#38bdf8' : '#94a3b8'
                }}
              >{opt.label}</button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => { onClearChats(); onClose(); }}
            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #7f1d1d', backgroundColor: 'rgba(127, 29, 29, 0.25)', color: '#fca5a5', fontSize: '12px', cursor: 'pointer' }}
          >Tüm Sohbet Geçmişini Temizle</button>
        </div>

        {/* Kişisel Bilgiler / Giriş */}
        {sessionUser ? (
          <div>
            <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#e2e8f0' }}>Kişisel Bilgiler</div>
            <p style={{ fontSize: '13px', color: '#cbd5e1', margin: '4px 0' }}>Ad Soyad: <b>{displayName}</b> (NECO AI adınızı tanır)</p>
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 16px' }}>E-posta: {sessionUser.email}</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleLogout} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Çıkış Yap</button>
              <button onClick={onClose} style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #334155', background: 'none', color: '#94a3b8', cursor: 'pointer' }}>Kapat</button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px' }}>{isSignUp ? 'NECO AI Hesabı Oluştur' : 'Giriş Yap'}</div>
            {error && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px' }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isSignUp && (
                <input required placeholder="Adınız ve Soyadınız" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              )}
              <input required type="email" placeholder="E-posta adresiniz" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <input required type="password" minLength={6} placeholder="Şifreniz (En az 6 karakter)" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <button type="submit" disabled={loading} style={{ padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
                {loading ? 'İşleniyor...' : (isSignUp ? 'Kayıt Ol' : 'Giriş Yap')}
              </button>
            </form>
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
              <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(''); }} style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0 }}>
                {isSignUp ? 'Zaten hesabım var, Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
              </button>
              <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>Kapat</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
