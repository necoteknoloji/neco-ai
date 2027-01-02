'use client';
import { useState } from 'react';

export default function AuthModal({
  supabase, sessionUser, displayName, aiStyle, setAiStyle, aiMode, setAiMode, onClearChats, onClose
}) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [newName, setNewName] = useState(displayName !== 'Misafir' ? displayName : '');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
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
          email: form.email, password: form.password, options: { data: { full_name: form.fullName } }
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (err) throw err;
      }
      onClose();
    } catch (err) {
      setError(err.message || 'İşlem sırasında hata oluştu.');
    }
    setLoading(false);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!supabase || !sessionUser) return;
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const updates = {};
      if (newName.trim() && newName.trim() !== displayName) {
        updates.data = { full_name: newName.trim() };
      }
      if (newPassword.trim()) {
        if (newPassword.trim().length < 6) throw new Error('Yeni şifre en az 6 karakter olmalı.');
        updates.password = newPassword.trim();
      }
      if (Object.keys(updates).length > 0) {
        const { error: err } = await supabase.auth.updateUser(updates);
        if (err) throw err;
        setNewPassword('');
        setMsg('Bilgileriniz başarıyla güncellendi!');
      }
    } catch (err) {
      setError(err.message || 'Güncelleme başarısız.');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '12px' }}>
      <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '16px', padding: '20px', width: '420px', maxWidth: '100%', maxHeight: '90dvh', overflowY: 'auto', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', color: '#38bdf8' }}>Ayarlar ve Hesap</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
        </div>

        {/* Uzmanlık Modu ve Cevap Tarzı */}
        <div style={{ backgroundColor: '#030712', border: '1px solid #1e293b', borderRadius: '10px', padding: '12px', marginBottom: '14px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: '#94a3b8' }}>Uzmanlık Modu</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '12px' }}>
            {[
              { id: 'genel', label: 'Genel Asistan' },
              { id: 'kod', label: 'Kodlama Uzmanı' },
              { id: 'ders', label: 'Ders & Sınav Koçu' },
              { id: 'yazar', label: 'Metin Yazarı' }
            ].map(m => (
              <button key={m.id} type="button" onClick={() => setAiMode(m.id)} style={{
                padding: '7px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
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

        {error && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '10px' }}>{error}</div>}
        {msg && <div style={{ backgroundColor: '#14532d', color: '#bbf7d0', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '10px' }}>{msg}</div>}

        {sessionUser ? (
          <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#e2e8f0' }}>Kişisel Bilgileri Düzenle</div>
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>E-posta: {sessionUser.email}</div>
            <input placeholder="Ad Soyad" value={newName} onChange={e => setNewName(e.target.value)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff', fontSize: '14px' }} />
            <input type="password" placeholder="Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)" value={newPassword} onChange={e => setNewPassword(e.target.value)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff', fontSize: '14px' }} />
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
                {loading ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}
              </button>
              <button type="button" onClick={handleLogout} style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Çıkış</button>
            </div>
          </form>
        ) : (
          <div>
            <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px' }}>{isSignUp ? 'NECO AI Hesabı Oluştur' : 'Giriş Yap'}</div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isSignUp && <input required placeholder="Adınız ve Soyadınız" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />}
              <input required type="email" placeholder="E-posta adresiniz" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <input required type="password" minLength={6} placeholder="Şifreniz (En az 6 karakter)" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
              <button type="submit" disabled={loading} style={{ padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
                {loading ? 'İşleniyor...' : (isSignUp ? 'Kayıt Ol' : 'Giriş Yap')}
              </button>
            </form>
            <div style={{ marginTop: '12px', fontSize: '12px' }}>
              <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(''); }} style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0 }}>
                {isSignUp ? 'Zaten hesabım var, Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
