'use client';
import { useState } from 'react';

export default function AuthModal({ supabase, sessionUser, displayName, onClose }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : '' }
    });
    if (err) setError(err.message);
  };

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
      <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '16px', padding: '24px', width: '380px', maxWidth: '92%' }}>
        {sessionUser ? (
          <div>
            <h2 style={{ margin: '0 0 10px', fontSize: '18px' }}>Hesabım</h2>
            <p style={{ fontSize: '14px', color: '#cbd5e1', margin: '4px 0' }}>Ad Soyad: <b>{displayName}</b></p>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 18px' }}>E-posta: {sessionUser.email}</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleLogout} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Çıkış Yap</button>
              <button onClick={onClose} style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #334155', background: 'none', color: '#94a3b8', cursor: 'pointer' }}>Kapat</button>
            </div>
          </div>
        ) : (
          <div>
            <h2 style={{ margin: '0 0 14px', fontSize: '19px' }}>{isSignUp ? 'NECO AI Hesabı Oluştur' : 'NECO AI Giriş Yap'}</h2>
            {error && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px' }}>{error}</div>}
            
            <button type="button" onClick={handleGoogleLogin} style={{
              width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #475569',
              backgroundColor: '#ffffff', color: '#0f172a', fontWeight: 'bold', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '14px'
            }}>
              <span>G</span> <span>Google ile Devam Et</span>
            </button>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isSignUp && (
                <input required placeholder="Adınız ve Soyadınız" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              )}
              <input required type="email" placeholder="E-posta adresiniz" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <input required type="password" minLength={6} placeholder="Şifreniz (En az 6 karakter)" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <button type="submit" disabled={loading} style={{ padding: '11px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
                {loading ? 'İşleniyor...' : (isSignUp ? 'Kayıt Ol' : 'Giriş Yap')}
              </button>
            </form>
            <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
              <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(''); }} style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0 }}>
                {isSignUp ? 'Zaten hesabım var, Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
              </button>
              <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>İptal</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
