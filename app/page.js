'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import Sidebar from './Sidebar';
import AuthModal from './AuthModal';
import ChatArea from './ChatArea';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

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

  const currentChat = chats.find(c => c.id === currentChatId);
  const allLibraryImages = chats.flatMap(c => (c.messages || []).filter(m => m.image).map(m => ({ url: m.image, prompt: m.text })));
  const displayName = sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Misafir';

  const handleNewChat = () => { setCurrentChatId(null); setActiveView('chat'); setAttachment(null); };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    setChats(prev => prev.filter(c => c.id !== id));
    if (currentChatId === id) setCurrentChatId(null);
    if (supabase && sessionUser) {
      try { await supabase.from('chats').delete().eq('id', id); } catch {}
    }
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
    let isSavedInDb = false;

    if (!targetChatId) {
      const title = userText.slice(0, 28) + (userText.length > 28 ? '...' : '');
      updatedMessages = [userMsg];

      if (supabase && sessionUser) {
        try {
          const { data, error } = await supabase
            .from('chats')
            .insert([{ user_id: sessionUser.id, title, messages: updatedMessages }])
            .select()
            .single();
          if (!error && data) {
            targetChatId = data.id;
            isSavedInDb = true;
            setChats(prev => [data, ...prev]);
            setCurrentChatId(targetChatId);
          }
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
      isSavedInDb = true;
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

    if (supabase && sessionUser && isSavedInDb) {
      try {
        const dbMessages = finalMessages.map(m => m.image ? { role: m.role, text: m.text } : m);
        await supabase.from('chats').update({ messages: dbMessages }).eq('id', targetChatId);
      } catch {}
    }
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#030712', color: '#fff' }}>
      <Sidebar
        sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} activeView={activeView} setActiveView={setActiveView}
        chats={chats} currentChatId={currentChatId} setCurrentChatId={setCurrentChatId} handleNewChat={handleNewChat}
        handleDeleteChat={handleDeleteChat} sessionUser={sessionUser} displayName={displayName} onOpenAuth={() => setShowAuthModal(true)}
      />
      <ChatArea
        activeView={activeView} currentChat={currentChat} allLibraryImages={allLibraryImages} displayName={displayName}
        loading={loading} imageMode={imageMode} input={input} setInput={setInput} attachment={attachment}
        setAttachment={setAttachment} handleFileChange={handleFileChange} handleSend={handleSend} setImageMode={setImageMode}
      />
      {showAuthModal && <AuthModal supabase={supabase} sessionUser={sessionUser} displayName={displayName} onClose={() => setShowAuthModal(false)} />}
    </div>
  );
}
