'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { belirleDurumMetni, dosyaOkuVeSikistir } from './helpers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function useChatLogic() {
  const [theme, setTheme] = useState('dark');
  const [aiStyle, setAiStyle] = useState('dogal');
  const [aiMode, setAiMode] = useState('genel');
  const [chats, setChats] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [input, setInput] = useState('');
  const [imageMode, setImageMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Neco Düşünüyor...');
  const [attachment, setAttachment] = useState(null);
  const [sessionUser, setSessionUser] = useState(null);
  const [activeView, setActiveView] = useState('chat');

  useEffect(() => {
    try {
      const t = localStorage.getItem('neco_theme');
      if (t === 'light' || t === 'dark') setTheme(t);
      const s = localStorage.getItem('neco_ai_style');
      if (s) setAiStyle(s);
      const m = localStorage.getItem('neco_ai_mode');
      if (m) setAiMode(m);
    } catch {}
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCurrentChatId(null);
        setActiveView('chat');
        setAttachment(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = () => setTheme(p => {
    const n = p === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('neco_theme', n); } catch {}
    return n;
  });

  const changeAiStyle = (s) => { setAiStyle(s); try { localStorage.setItem('neco_ai_style', s); } catch {} };
  const changeAiMode = (m) => { setAiMode(m); try { localStorage.setItem('neco_ai_mode', m); } catch {} };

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

  const sortedChats = [...chats].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const currentChat = chats.find(c => c.id === currentChatId);
  const allLibraryImages = chats.flatMap(c => (c.messages || []).filter(m => m.image).map(m => ({ url: m.image, prompt: m.text })));
  const displayName = sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Misafir';

  const handleNewChat = () => { setCurrentChatId(null); setActiveView('chat'); setAttachment(null); };

  const handleTogglePin = (id, e) => {
    e.stopPropagation();
    setChats(p => p.map(c => c.id === id ? { ...c, pinned: !c.pinned } : c));
  };

  const handleClearChats = async () => {
    setChats([]); setCurrentChatId(null);
    if (!sessionUser) localStorage.removeItem('neco_guest_chats_v2');
    else if (supabase) try { await supabase.from('chats').delete().eq('user_id', sessionUser.id); } catch {}
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    setChats(p => p.filter(c => c.id !== id));
    if (currentChatId === id) setCurrentChatId(null);
    if (supabase && sessionUser) try { await supabase.from('chats').delete().eq('id', id); } catch {}
  };

  const handleRenameChat = async (id, newTitle) => {
    setChats(p => p.map(c => c.id === id ? { ...c, title: newTitle } : c));
    if (supabase && sessionUser) try { await supabase.from('chats').update({ title: newTitle }).eq('id', id); } catch {}
  };

  const handleFileChange = (e) => {
    dosyaOkuVeSikistir(e.target.files[0], (d) => setAttachment(d));
    e.target.value = '';
  };

  // Kelime kelime canlı akış animasyonu
  const kelimeKelimeYazdir = (targetChatId, mesajListesi, tamMetin) => {
    return new Promise((resolve) => {
      const kelimeler = (tamMetin || '').split(' ');
      let idx = 0;
      const adim = kelimeler.length > 80 ? 3 : 1;
      const timer = setInterval(() => {
        idx += adim;
        const parca = kelimeler.slice(0, idx).join(' ');
        setChats(p => p.map(c => c.id === targetChatId ? { ...c, messages: [...mesajListesi, { role: 'ai', text: parca }] } : c));
        if (idx >= kelimeler.length) {
          clearInterval(timer);
          resolve();
        }
      }, 28);
    });
  };

  const sunucudanYanitAl = async (targetChatId, mesajListesi, gorselMi, metin) => {
    setLoadingText(belirleDurumMetni(metin, gorselMi));
    setLoading(true);
    let aiMsg = { role: 'ai', text: 'Bağlantı hatası oluştu.' };

    try {
      const url = gorselMi ? '/api/image' : '/api/chat';
      const payload = gorselMi ? { prompt: metin } : { messages: mesajListesi, userName: sessionUser ? displayName : '', aiStyle, aiMode };
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (gorselMi) {
        aiMsg = data.image ? { role: 'ai', image: data.image, text: `"${metin}" için oluşturulan görsel:` } : { role: 'ai', text: data.error || 'Görsel oluşturulamadı.' };
      } else {
        aiMsg = { role: 'ai', text: data.reply || 'Yanıt alınamadı.' };
      }
    } catch {}

    setLoading(false);

    if (!gorselMi && aiMsg.text) {
      await kelimeKelimeYazdir(targetChatId, mesajListesi, aiMsg.text);
    } else {
      setChats(p => p.map(c => c.id === targetChatId ? { ...c, messages: [...mesajListesi, aiMsg] } : c));
    }

    const finalMessages = [...mesajListesi, aiMsg];
    if (supabase && sessionUser && targetChatId) {
      try {
        const dbMessages = finalMessages.map(m => (m.image && m.image.startsWith('data:')) ? { role: m.role, text: m.text } : m);
        await supabase.from('chats').update({ messages: dbMessages }).eq('id', targetChatId);
      } catch {}
    }
  };

  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if ((!input.trim() && !attachment) || loading) return;
    const userText = input.trim() || (attachment ? `${attachment.name} dosyasını incele` : '');
    const currentAttachment = attachment;
    setInput(''); setAttachment(null); setActiveView('chat');

    const userMsg = { role: 'user', text: userText, attachment: currentAttachment };
    let targetChatId = currentChatId;
    let updatedMessages = [];

    if (!targetChatId) {
      const title = userText.slice(0, 28) + (userText.length > 28 ? '...' : '');
      updatedMessages = [userMsg];
      if (supabase && sessionUser) {
        try {
          const { data } = await supabase.from('chats').insert([{ user_id: sessionUser.id, title, messages: updatedMessages }]).select().single();
          if (data) { targetChatId = data.id; setChats(p => [data, ...p]); setCurrentChatId(targetChatId); }
        } catch {}
      }
      if (!targetChatId) {
        targetChatId = Date.now().toString();
        setChats(p => [{ id: targetChatId, title, messages: updatedMessages }, ...p]);
        setCurrentChatId(targetChatId);
      }
    } else {
      const existing = chats.find(c => c.id === targetChatId);
      updatedMessages = [...(existing?.messages || []), userMsg];
      setChats(p => p.map(c => c.id === targetChatId ? { ...c, messages: updatedMessages } : c));
    }
    await sunucudanYanitAl(targetChatId, updatedMessages, imageMode, userText);
  };

  const handleRegenerate = async () => {
    if (!currentChat || loading) return;
    const msgs = currentChat.messages || [];
    if (msgs.length < 2) return;
    const trimmed = msgs[msgs.length - 1].role === 'ai' ? msgs.slice(0, -1) : msgs;
    const lastUserText = trimmed[trimmed.length - 1]?.text || '';
    setChats(p => p.map(c => c.id === currentChat.id ? { ...c, messages: trimmed } : c));
    await sunucudanYanitAl(currentChat.id, trimmed, false, lastUserText);
  };

  const handleExportChat = () => {
    if (!currentChat) return;
    const icerik = (currentChat.messages || []).map(m => `${m.role === 'user' ? displayName : 'NECO AI'}:\n${m.text || '[Görsel]'}`).join('\n\n---\n\n');
    const blob = new Blob([icerik], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${currentChat.title || 'neco-ai-sohbet'}.txt`;
    a.click();
  };

  return {
    theme, toggleTheme, aiStyle, changeAiStyle, aiMode, changeAiMode,
    chats: sortedChats, currentChat, currentChatId, setCurrentChatId, allLibraryImages,
    input, setInput, imageMode, setImageMode, loading, loadingText,attachment, setAttachment, sessionUser, displayName, activeView, setActiveView,
handleNewChat, handleTogglePin, handleClearChats, handleDeleteChat, handleRenameChat,
handleFileChange, handleSend, handleRegenerate, handleExportChat
};
}
