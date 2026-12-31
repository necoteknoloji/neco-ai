'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import Sidebar from './Sidebar';
import AuthModal from './AuthModal';
import ChatArea from './ChatArea';
import { belirleDurumMetni, dosyaOkuVeSikistir } from './helpers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export default function Home() {
  const [theme, setTheme] = useState('dark');
  const [aiStyle, setAiStyle] = useState('dogal');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeView, setActiveView] = useState('chat');
  const [chats, setChats] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [input, setInput] = useState('');
  const [imageMode, setImageMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Neco Düşünüyor...');
  const [attachment, setAttachment] = useState(null);
  const [sessionUser, setSessionUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Sayfa açıldığında kayıtlı tema ve cevap tarzı tercihini yükle
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('neco_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
      const savedStyle = localStorage.getItem('neco_ai_style');
      if (savedStyle) setAiStyle(savedStyle);
    } catch {}
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('neco_theme', next); } catch {}
      return next;
    });
  };

  const changeAiStyle = (newStyle) => {
    setAiStyle(newStyle);
    try { localStorage.setItem('neco_ai_style', newStyle); } catch {}
  };

  const loadGuestChats = () => {
    try {
      const saved = localStorage.getItem('neco_guest_chats_v2');
      setChats(saved ? JSON.parse(saved) : []);
    } catch { setChats([]); }
    setIsLoaded(true);
  };

  useEffect(() => {
    if (!supabase) { loadGuestChats(); return; }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) fetchUserChats(session.user.id);
      else loadGuestChats();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) fetchUserChats(session.user.id);
      else { setCurrentChatId(null); loadGuestChats(); }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isLoaded && !sessionUser) {
      try { localStorage.setItem('neco_guest_chats_v2', JSON.stringify(chats)); } catch {}
    }
  }, [chats, sessionUser, isLoaded]);

  const fetchUserChats = async (userId) => {
    if (!supabase) return;
    const { data } = await supabase.from('chats').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (data) setChats(data);
    setIsLoaded(true);
  };

  const currentChat = chats.find(c => c.id === currentChatId);
  const allLibraryImages = chats.flatMap(c => (c.messages || []).filter(m => m.image).map(m => ({ url: m.image, prompt: m.text })));
  const displayName = sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Misafir';

  const handleNewChat = () => { setCurrentChatId(null); setActiveView('chat'); setAttachment(null); };

  const handleClearChats = async () => {
    setChats([]);
    setCurrentChatId(null);
    if (!sessionUser) localStorage.removeItem('neco_guest_chats_v2');
    else if (supabase) try { await supabase.from('chats').delete().eq('user_id', sessionUser.id); } catch {}
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    setChats(prev => prev.filter(c => c.id !== id));
    if (currentChatId === id) setCurrentChatId(null);
    if (supabase && sessionUser) try { await supabase.from('chats').delete().eq('id', id); } catch {}
  };

  const handleRenameChat = async (id, newTitle) => {
    setChats(prev => prev.map(c => c.id === id ? { ...c, title: newTitle } : c));
    if (supabase && sessionUser) try { await supabase.from('chats').update({ title: newTitle }).eq('id', id); } catch {}
  };

  const handleFileChange = (e) => {
    dosyaOkuVeSikistir(e.target.files[0], (dosya) => setAttachment(dosya));
    e.target.value = '';
  };

  const sunucudanYanitAl = async (targetChatId, mesajListesi, gorselMi, metin) => {
    setLoadingText(belirleDurumMetni(metin, gorselMi));
    setLoading(true);
    let aiMsg = { role: 'ai', text: 'Bağlantı hatası oluştu.' };

    try {
      const url = gorselMi ? '/api/image' : '/api/chat';
      const payload = gorselMi
        ? { prompt: metin }
        : { messages: mesajListesi, userName: sessionUser ? displayName : '', aiStyle };
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (gorselMi) aiMsg = data.image ? { role: 'ai', image: data.image, text: `"${metin}" için oluşturulan görsel:` } : { role: 'ai', text: data.error || 'Görsel oluşturulamadı.' };
      else aiMsg = { role: 'ai', text: data.reply };
    } catch {}

    const finalMessages = [...mesajListesi, aiMsg];
    setChats(prev => prev.map(c => c.id === targetChatId ? { ...c, messages: finalMessages } : c));

    if (supabase && sessionUser && targetChatId) {
      try {
        const dbMessages = finalMessages.map(m => (m.image && m.image.startsWith('data:')) ? { role: m.role, text: m.text } : m);
        await supabase.from('chats').update({ messages: dbMessages }).eq('id', targetChatId);
      } catch {}
    }
    setLoading(false);
  };

  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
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
        try {
          const { data } = await supabase.from('chats').insert([{ user_id: sessionUser.id, title, messages: updatedMessages }]).select().single();
          if (data) { targetChatId = data.id; setChats(prev => [data, ...prev]); setCurrentChatId(targetChatId); }
        } catch {}
      }
      if (!targetChatId) {
        targetChatId = Date.now().toString();
        setChats(prev => [{ id: targetChatId, title, messages: updatedMessages }, ...prev]);
        setCurrentChatId(targetChatId);
      }
    } else {
      const existing = chats.find(c => c.id === targetChatId);
      updatedMessages = [...(existing?.messages || []), userMsg];
      setChats(prev => prev.map(c => c.id === targetChatId ? { ...c, messages: updatedMessages } : c));
    }

    await sunucudanYanitAl(targetChatId, updatedMessages, imageMode, userText);
  };

  const handleRegenerate = async () => {
    if (!currentChat || loading) return;
    const msgs = currentChat.messages || [];
    if (msgs.length < 2) return;
    const trimmed = msgs[msgs.length - 1].role === 'ai' ? msgs.slice(0, -1) : msgs;
    const lastUserText = trimmed[trimmed.length - 1]?.text || '';
    setChats(prev => prev.map(c => c.id === currentChat.id ? { ...c, messages: trimmed } : c));
    await sunucudanYanitAl(currentChat.id, trimmed, false, lastUserText);
  };

  return (
    <div style={{ display: 'flex', height: '100dvh', width: '100vw', backgroundColor: theme === 'light' ? '#f8fafc' : '#030712', color: theme === 'light' ? '#0f172a' : '#fff', overflow: 'hidden' }}>
      <Sidebar theme={theme} toggleTheme={toggleTheme} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} activeView={activeView} setActiveView={setActiveView} chats={chats} currentChatId={currentChatId} setCurrentChatId={setCurrentChatId} handleNewChat={handleNewChat} handleDeleteChat={handleDeleteChat} handleRenameChat={handleRenameChat} sessionUser={sessionUser} displayName={displayName} onOpenAuth={() => setShowAuthModal(true)} />
      <ChatArea theme={theme} setMobileOpen={setMobileOpen} activeView={activeView} currentChat={currentChat} allLibraryImages={allLibraryImages} displayName={displayName} loading={loading} loadingText={loadingText} imageMode={imageMode} input={input} setInput={setInput} attachment={attachment} setAttachment={setAttachment} handleFileChange={handleFileChange} handleSend={handleSend} handleRegenerate={handleRegenerate} setImageMode={setImageMode} />
      {showAuthModal && <AuthModal supabase={supabase} sessionUser={sessionUser} displayName={displayName} aiStyle={aiStyle} setAiStyle={changeAiStyle} onClearChats={handleClearChats} onClose={() => setShowAuthModal(false)} />}
    </div>
  );
}
