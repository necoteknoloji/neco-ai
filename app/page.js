'use client';
import { useState, useRef, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import Sidebar from './Sidebar';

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
        const { error } = await supabase.auth.signUp({ email: authForm.email, password: authForm.password, options: { data: { full_name: authForm.fullName } } });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authForm.email, password: authForm.password });
        if (error) throw error;
      }
      setShowAuthModal(false);
    } catch (err) { setAuthError(err.message || 'Giriş/Kayıt sırasında hata oluştu.'); }
    setAuthLoading(false);
  };

  const handleLogout = async () => { if (supabase) await supabase.auth.signOut(); setShowAuthModal(false); };
  const handleNewChat = () => { setCurrentChatId(null); setActiveView('chat'); setAttachment(null); };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    setChats(prev => prev.filter(c => c.id !== id));
    if (currentChatId === id) setCurrentChatId(null);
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
      <Sidebar
        sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} activeView={activeView} setActiveView={setActiveView}
        chats={chats} currentChatId={currentChatId} setCurrentChatId={setCurrentChatId} handleNewChat={handleNewChat}
        handleDeleteChat={handleDeleteChat} sessionUser={sessionUser} displayName={displayName}
        onOpenAuth={() => { setAuthError(''); setShowAuthModal(true); }}
      />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', background: 'radial-gradient(circle at top, #0a1428 0%, #030712 60%)' }}>
        <header style={{ height: '64px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', flexShrink: 0 }}>
          <div style={{ width: '120px' }}></div>
          <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{activeView === 'library' ? 'Kitaplık' : (currentChat ? currentChat.title : 'Yeni Sohbet')}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ textAlign: 'right', fontSize: '11px', fontWeight: 'bold', lineHeight: '1.2' }}>
              <div>%100 YERLİ</div>
              <div>YAPAY ZEKA</div>
            </div>
            <span style={{ fontSize: '28px' }}>🇹🇷</span>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column' }}>
          {activeView === 'library' ? (
            <div>
              <h2 style={{ fontSize: '18px', marginBottom: '16px', color: '#38bdf8' }}>Üretilen Görseller ({allLibraryImages.length})</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                {allLibraryImages.map((img, i) => (
                  <div key={i} style={{ backgroundColor: '#0f172a', borderRadius: '12px', padding: '10px', border: '1px solid #1e293b' }}>
                    <img src={img.url} alt="Görsel" style={{ width: '100%', borderRadius: '8px' }} />
                    <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>{img.prompt}</p>
                  </div>
                ))}
              </div>
            </div>
) : !currentChat ? (
<div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>

<h1 style={{ fontSize: '28px', letterSpacing: '5px', margin: '0 0 12px 0', fontWeight: 'bold' }}>NECO ΛI
<div style={{ fontSize: '22px', fontWeight: 'bold', lineHeight: '1.4' }}>
Hoş Geldin,
Nasılsın {displayName}


) : (
<div style={{ maxWidth: '860px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
{(currentChat.messages || []).map((m, i) => (
<div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
{m.role === 'user' ? (
<div style={{ backgroundColor: '#ffffff', color: '#030712', padding: '12px 18px', borderRadius: '18px 18px 4px 18px', maxWidth: '75%', fontWeight: '600', fontSize: '15px' }}>
{m.attachment && <div style={{ marginBottom: '6px', fontSize: '12px', color: '#2563eb' }}>{m.attachment.type?.startsWith('image/') ? <img src={m.attachment.content} alt="Ek" style={{ maxWidth: '180px', borderRadius: '8px' }} /> : 📎 ${m.attachment.name}}}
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
<button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '26px', fontWeight: 'bold', cursor: 'pointer', padding: '0 8px' }}>+
<input value={input} onChange={(e) => setInput(e.target.value)} placeholder={imageMode ? "Çizilecek görseli tarif et..." : "Neco'ya Sor..."} style={{ flex: 1, background: 'none', border: 'none', color: '#ffffff', fontSize: '16px', outline: 'none', padding: '6px 8px' }} />
<button type="button" onClick={() => setImageMode(!imageMode)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '999px', border: '2px solid #ffffff', cursor: 'pointer', backgroundColor: imageMode ? '#ffffff' : 'transparent', color: imageMode ? '#030712' : '#ffffff', fontWeight: 'bold', fontSize: '13px' }}>
{imageMode ? 'ON' : 'OFF'}🖼️✨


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
