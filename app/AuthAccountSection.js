'use client';
import { useState } from 'react';

export default function AuthAccountSection({ supabase, sessionUser, displayName, onClose }) {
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
    setError(''); setLoading(true);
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
    } catch (err) { setError(err.message || 'İşlem sırasında hata oluştu.'); }
    setLoading(false);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!supabase || !sessionUser) return;
    setError(''); setMsg(''); setLoading(true);
    try {
      const updates = {};
      if (newName.trim() && newName.trim() !== displayName) updates.data = { full_name: newName.trim() };
      if (newPassword.trim()) {
        if (newPassword.trim().length < 6) throw new Error('Yeni şifre en az 6 karakter olmalı.');
        updates.password = newPassword.trim();
      }
      if (Object.keys(updates).length > 0) {
        const { error: err } = await supabase.auth.updateUser(updates);
        if (err) throw err;
        setNewPassword('');
        setMsg('Bilgileriniz güncellendi!');
      }
    } catch (err) { setError(err.message || 'Güncelleme başarısız.'); }
    setLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    onClose();
  };

  return (
    <div>
      {error && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '10px' }}>{error}</div>}
      {msg && <div style={{ backgroundColor: '#14532d', color: '#bbf7d0', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '10px' }}>{msg}</div>}

      {sessionUser ? (
        <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#e2e8f0' }}>Kişisel Bilgileri Düzenle</div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>E-posta: {sessionUser.email}</div>
          <input placeholder="Ad Soyad" value={newName} onChange={e => setNewName(e.target.value)} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff', fontSize: '13px' }} />
          <input type="password" placeholder="Yeni Şifre (İsteğe bağlı)" value={newPassword} onChange={e => setNewPassword(e.target.value)} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff', fontSize: '13px' }} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" disabled={loading} style={{ flex: 1, padding: '9px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
              {loading ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}
            </button>
            <button type="button" onClick={handleLogout} style={{ padding: '9px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Çıkış</button>
          </div>
        </form>
      ) : (
        <div>
          <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px' }}>{isSignUp ? 'NECO AI Hesabı Oluştur' : 'Giriş Yap'}</div>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {isSignUp && <input required placeholder="Adınız ve Soyadınız" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />}
            <input required type="email" placeholder="E-posta adresiniz" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
            <input required type="password" minLength={6} placeholder="Şifreniz (En az 6 karakter)" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
            <button type="submit" disabled={loading} style={{ padding: '9px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
              {loading ? 'İşleniyor...' : (isSignUp ? 'Kayıt Ol' : 'Giriş Yap')}
            </button>
          </form>
          <div style={{ marginTop: '10px', fontSize: '12px' }}>
            <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(''); }} style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0 }}>
              {isSignUp ? 'Zaten hesabım var, Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
