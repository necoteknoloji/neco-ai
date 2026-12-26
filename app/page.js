'use client';
import { useState, useRef, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const OrbGraphic = ({ isHero = false }) => (
  <div className={isHero ? 'neco-ai-hero-orb' : 'neco-ai-loader'}>
    <div className="blob-top-left"></div>
    <div className="blob-bottom-left"></div>
    <div className="blob-bottom-right"></div>
    <div className="silk-orb-core"></div>
    <div className="glass-ring"></div>
    <svg className="logo-n-svg" viewBox="0 0 100 100" fill="none" xmlns={['http://', 'www.w3.org', '/2000/svg'].join('')}>
      <path d="M20 84V26C20 17 31 14 37 22L63 78C69 86 80 83 80 74V16" stroke="#FFFFFF" strokeWidth="15.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState('chat');
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [input, setInput] = useState('');
  const [imageMode, setImageMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);

  const [sessionUser, setSessionUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authForm, setAuthForm] = useState({ fullName: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) fetchUserChats(session.user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) fetchUserChats(session.user.id);
      else { setChats([]); setCurrentChatId(null); }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchUserChats = async (userId) => {
    if (!supabase) return;
    const { data, error } = await supabase.from('chats').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (!error && data) setChats(data);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, currentChatId, loading]);

  const currentChat = chats.find(c => c.id === currentChatId);
  const allLibraryImages = chats.flatMap(c => (c.messages || []).filter(m => m.image).map(m => ({ url: m.image, prompt: m.text })));
  const displayName = sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Misafir';

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: authForm.email,
          password: authForm.password,
          options: { data: { full_name: authForm.fullName } }
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authForm.email, password: authForm.password });
        if (error) throw error;
      }
      setShowAuthModal(false);
    } catch (err) {
      setAuthError(err.message || 'Giriş/Kayıt sırasında hata oluştu.');
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setShowAuthModal(false);
  };

  const handleNewChat = () => {
    setCurrentChatId(null);
    setActiveView('chat');
    setAttachment(null);
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    setChats(prev => prev.filter(c => c.id !== id));
    if (currentChatId === id) setCurrentChatId(null);
    setMenuOpenId(null);
    if (supabase && sessionUser) await supabase.from('chats').delete().eq('id', id);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    if (file.type.startsWith('image/')) {
      reader.onload = () => setAttachment({ name: file.name, type: file.type, content: reader.result });
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => setAttachment({ name: file.name, type: file.type || 'text/plain', content: reader.result.slice(0, 8000) });
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!input.trim() && !attachment) || loading) return;

    const userText = input.trim() || (attachment ? `${attachment.name} dosyasını incele` : '');
    const currentAttachment = attachment;
    setInput('');
    setAttachment(null);
    setActiveView('chat');

    const userMsg = { role: 'user', text: userText, attachment: currentAttachment };
    let targetChatId = currentChatId;
    let updatedMessages = [];

    if (!targetChatId) {
      const title = userText.slice(0, 28) + (userText.length > 28 ? '...' : '');
      updatedMessages = [userMsg];
      if (supabase && sessionUser) {
        const { data, error } = await supabase.from('chats').insert([{ user_id: sessionUser.id, title, messages: updatedMessages }]).select().single();
        if (!error && data) { targetChatId = data.id; setChats(prev => [data, ...prev]); setCurrentChatId(targetChatId); }
      } else {
        targetChatId = Date.now().toString();
        setChats(prev => [{ id: targetChatId, title, messages: updatedMessages }, ...prev]);
        setCurrentChatId(targetChatId);
      }
    } else {
      const existing = chats.find(c => c.id === targetChatId);
      updatedMessages = [...(existing?.messages || []), userMsg];
      setChats(prev => prev.map(c => c.id === targetChatId ? { ...c, messages: updatedMessages } : c));
    }

    setLoading(true);
    let aiMsg = null;

    if (imageMode) {
      try {
        const res = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: userText }) });
        const data = await res.json();
        aiMsg = data.image ? { role: 'ai', image: data.image, text: `"${userText}" için oluşturulan görsel:` } : { role: 'ai', text: data.error || 'Görsel oluşturulamadı.' };
      } catch { aiMsg = { role: 'ai', text: 'Görsel servisine bağlanılamadı.' }; }
    } else {
      try {
        const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: updatedMessages }) });
        const data = await res.json();
        aiMsg = { role: 'ai', text: data.reply };
      } catch { aiMsg = { role: 'ai', text: 'Bağlantı hatası oluştu.' }; }
    }

    const finalMessages = [...updatedMessages, aiMsg];
    setChats(prev => prev.map(c => c.id === targetChatId ? { ...c, messages: finalMessages } : c));

    if (supabase && sessionUser && targetChatId) {
      const dbMessages = finalMessages.map(m => m.image ? { role: m.role, text: m.text } : m);
      await supabase.from('chats').update({ messages: dbMessages }).eq('id', targetChatId);
    }
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#030712', color: '#fff' }}>
      <aside style={{ width: sidebarOpen ? '250px' : '68px', backgroundColor: '#050a18', borderRight: '1px solid #1e293b', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '14px 10px', transition: 'width 0.25s ease', flexShrink: 0 }}>
        <div>
          <div onClick={handleNewChat} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '4px', marginBottom: '20px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0, background: 'radial-gradient(circle at 30% 30%, #38bdf8, #6d28d9, #0f172a)', border: '1.5px solid rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 0 12px rgba(56,189,248,0.5)' }}>N</div>
            {sidebarOpen && <span style={{ fontSize: '20px', fontWeight: 'bold', letterSpacing: '3px' }}>NECO ΛI</span>}
          </div>

          <button onClick={handleNewChat} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: activeView === 'chat' && !currentChatId ? '#1e293b' : 'transparent', border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '6px' }}>
            <span style={{ fontSize: '20px', width: '28px', textAlign: 'center' }}>⊕</span>
            {sidebarOpen && <span>Yeni Sohbet</span>}
          </button>

          <button onClick={() => setActiveView('library')} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: activeView === 'library' ? '#1e293b' : 'transparent', border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '18px' }}>
            <span style={{ fontSize: '19px', width: '28px', textAlign: 'center' }}>📚</span>
            {sidebarOpen && <span>Kitaplık</span>}
          </button>

          {sidebarOpen ? (
            <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 280px)' }}>
<div style={{ fontSize: '12px', color: '#94a3b8', padding: '0 10px 8px', fontWeight: '600' }}>Son Sohbetler
{!sessionUser && <div onClick={() => setShowAuthModal(true)} style={{ fontSize: '12px', color: '#38bdf8', padding: '6px 10px', cursor: 'pointer' }}>Sohbetleri saklamak için giriş yapın →}
{chats.map(chat => (
<div key={chat.id} onClick={() => { setCurrentChatId(chat.id); setActiveView('chat'); }} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', backgroundColor: currentChatId === chat.id && activeView === 'chat' ? '#1e293b' : 'transparent', color: '#e2e8f0', marginBottom: '2px' }}>
<span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px' }}>{chat.title}
<button onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>•••
{menuOpenId === chat.id && (
<div style={{ position: 'absolute', right: '10px', top: '34px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', zIndex: 50, padding: '4px' }}>
<button onClick={(e) => handleDeleteChat(chat.id, e)} style={{ background: 'none', border: 'none', color: '#f87171', padding: '6px 12px', cursor: 'pointer', fontSize: '12px' }}>🗑️ Sil

)}

))}

) : (
<div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '18px', letterSpacing: '2px', marginTop: '10px' }}>•••
)}
<div style={{ borderTop: '1px solid #1e293b', paddingTop: '12px' }}>
<div onClick={() => { setAuthError(''); setShowAuthModal(true); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '6px', borderRadius: '10px' }}>
<div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>👤
{sidebarOpen && (
<div style={{ overflow: 'hidden' }}>
<div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? displayName : 'Giriş Yap / Kayıt Ol'}
<div style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? sessionUser.email : 'Hesap oluşturmak için tıklayın'}

)}

<div style={{ display: 'flex', justifyContent: sidebarOpen ? 'space-between' : 'center', alignItems: 'center', marginTop: '10px', padding: '0 6px' }}>
{sidebarOpen && <button onClick={() => setShowAuthModal(true)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>⚙️}
<button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>{sidebarOpen ? '❮' : '❯'}


<main style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', background: 'radial-gradient(circle at top, #0a1428 0%, #030712 60%)' }}>
<div style={{ width: '160px' }}>
<div style={{ fontSize: '18px', fontWeight: 'bold', letterSpacing: '0.5px' }}>{activeView === 'library' ? 'Kitaplık' : (currentChat ? currentChat.title : 'Yeni Sohbet')}
<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
<div style={{ textAlign: 'right', fontSize: '11px', fontWeight: 'bold', lineHeight: '1.2', color: '#f8fafc' }}>
%100 YERLİ
YAPAY ZEKA

<span style={{ fontSize: '28px' }}>🇹🇷

<div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column' }}>
{activeView === 'library' ? (

<h2 style={{ fontSize: '18px', marginBottom: '16px', color: '#38bdf8' }}>Üretilen Görseller ({allLibraryImages.length})
{allLibraryImages.length === 0 ? <p style={{ color: '#64748b' }}>Henüz görsel oluşturulmadı. : (
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
{allLibraryImages.map((img, i) => (
<div key={i} style={{ backgroundColor: '#0f172a', borderRadius: '12px', padding: '10px', border: '1px solid #1e293b' }}>
<img src={img.url} alt="Görsel" style={{ width: '100%', borderRadius: '8px' }} />
{img.prompt}
))}

)}

) : !currentChat ? (
<div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>

<h1 style={{ fontSize: '28px', letterSpacing: '5px', margin: '0 0 12px 0', fontWeight: 'bold' }}>NECO ΛI
<div style={{ fontSize: '22px', fontWeight: 'bold', lineHeight: '1.4' }}>
Hoş Geldin,
Nasılsın {sessionUser ? displayName : 'Misafir'}


) : (
<div style={{ maxWidth: '860px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
{(currentChat.messages || []).map((m, i) => (
<div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
{m.role === 'user' ? (
<div style={{ backgroundColor: '#ffffff', color: '#030712', padding: '12px 18px', borderRadius: '18px 18px 4px 18px', maxWidth: '75%', fontWeight: '600', fontSize: '15px' }}>
{m.attachment && (
<div style={{ marginBottom: '6px', fontSize: '12px', color: '#2563eb' }}>
{m.attachment.type?.startsWith('image/') ? <img src={m.attachment.content} alt="Ek" style={{ maxWidth: '180px', borderRadius: '8px', display: 'block', marginBottom: '4px' }} /> : 📎 ${m.attachment.name}}

)}
{m.text}

) : (
<div style={{ maxWidth: '85%', color: '#f8fafc', fontSize: '16px', lineHeight: '1.65', whiteSpace: 'pre-wrap' }}>
{m.text}
{m.image && (
<div style={{ marginTop: '12px' }}>
<img src={m.image} alt="NECO AI Görsel" style={{ maxWidth: '380px', width: '100%', borderRadius: '12px', border: '1px solid #334155' }} />
<a href={m.image} download="neco-ai-gorsel.jpg" style={{ color: '#38bdf8', fontSize: '12px', textDecoration: 'none' }}>⬇️ Görseli İndir

)}

)}

))}
{loading && (
<div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
<div style={{ padding: '4px', border: '1px solid #334155', borderRadius: '8px', backgroundColor: '#050a18' }}>
<span style={{ fontSize: '13px', color: '#38bdf8' }}>{imageMode ? 'NECO AI görseli çiziyor...' : 'NECO AI yanıt hazırlıyor...'}

)}


)}
<div style={{ padding: '12px 24px 20px', maxWidth: '860px', width: '100%', margin: '0 auto' }}>
{attachment && (
<div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#1e293b', padding: '6px 12px', borderRadius: '10px', fontSize: '12px', marginBottom: '8px' }}>
📎 {attachment.name}
<button onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}>✕

)}
<form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
<div style={{ flex: 1, display: 'flex', alignItems: 'center', border: '2px solid #ffffff', borderRadius: '999px', padding: '6px 12px', backgroundColor: '#030712' }}>
<input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
<button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '26px', fontWeight: 'bold', cursor: 'pointer', padding: '0 8px', lineHeight: '1' }}>+
<input value={input} onChange={(e) => setInput(e.target.value)} placeholder={imageMode ? "Çizilecek görseli tarif et..." : "Neco'ya Sor..."} style={{ flex: 1, background: 'none', border: 'none', color: '#ffffff', fontSize: '16px', outline: 'none', padding: '6px 8px' }} />
<button type="button" onClick={() => setImageMode(!imageMode)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '999px', border: '2px solid #ffffff', cursor: 'pointer', backgroundColor: imageMode ? '#ffffff' : 'transparent', color: imageMode ? '#030712' : '#ffffff', fontWeight: 'bold', fontSize: '13px' }}>
{imageMode ? 'ON' : 'OFF'}
🖼️✨


<button type="submit" style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '26px', cursor: 'pointer', padding: '4px 8px' }}>➤


{showAuthModal && (
<div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
<div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '16px', padding: '24px', width: '380px', maxWidth: '92%' }}>
{sessionUser ? (

<h2 style={{ margin: '0 0 10px', fontSize: '18px' }}>Hesabım
Ad Soyad: {displayName}
E-posta: {sessionUser.email}
<div style={{ display: 'flex', gap: '10px' }}>
<button onClick={handleLogout} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Çıkış Yap
<button onClick={() => setShowAuthModal(false)} style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #334155', background: 'none', color: '#94a3b8', cursor: 'pointer' }}>Kapat


) : (

<h2 style={{ margin: '0 0 16px', fontSize: '19px' }}>{isSignUp ? 'NECO AI Hesabı Oluştur' : 'NECO AI Giriş Yap'}
{authError && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '8px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px' }}>{authError}}
<form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
{isSignUp && <input required placeholder="Adınız ve Soyadınız" value={authForm.fullName} onChange={e => setAuthForm({ ...authForm, fullName: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />}
<input required type="email" placeholder="E-posta adresiniz" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
<input required type="password" minLength={6} placeholder="Şifreniz (En az 6 karakter)" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} style={{ padding: '11px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#030712', color: '#fff' }} />
<button type="submit" disabled={authLoading} style={{ padding: '11px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>{authLoading ? 'İşleniyor...' : (isSignUp ? 'Kayıt Ol' : 'Giriş Yap')}

<div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
<button type="button" onClick={() => { setIsSignUp(!isSignUp); setAuthError(''); }} style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0 }}>{isSignUp ? 'Zaten hesabım var, Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
<button type="button" onClick={() => setShowAuthModal(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>İptal


)}


)}

);
}
