'use client';
import { useState } from 'react';
import { IconLibrary, IconEdit, IconTrash } from './Icons';
import SidebarFooter from './SidebarFooter';

export default function Sidebar({
  theme, toggleTheme, sidebarOpen, setSidebarOpen, mobileOpen, setMobileOpen,
  activeView, setActiveView, chats, currentChatId, setCurrentChatId,
  handleNewChat, handleDeleteChat, handleRenameChat,
  sessionUser, displayName, onOpenAuth
}) {
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [mobileMini, setMobileMini] = useState(false);

  const isLight = theme === 'light';
  const bgSide = isLight ? '#f1f5f9' : '#050a18';
  const borderCol = isLight ? '#cbd5e1' : '#1e293b';
  const textCol = isLight ? '#0f172a' : '#ffffff';
  const activeBg = isLight ? '#e2e8f0' : '#1e293b';

  const startRename = (chat, e) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setEditTitle(chat.title);
    setMenuOpenId(null);
  };

  const submitRename = (id, e) => {
    if (e) e.preventDefault();
    if (editTitle.trim()) handleRenameChat(id, editTitle.trim());
    setEditingId(null);
  };

  const selectChat = (id) => {
    setCurrentChatId(id);
    setActiveView('chat');
    setMobileOpen(false);
    setMobileMini(false);
  };

  const isExpanded = mobileOpen ? !mobileMini : sidebarOpen;

  return (
    <>
      {mobileOpen && (
        <div onClick={() => { setMobileOpen(false); setMobileMini(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 50 }} />
      )}

      <aside
        className={`sidebar-panel ${!sidebarOpen ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''} ${mobileOpen && mobileMini ? 'mobile-mini' : ''}`}
        style={{ backgroundColor: bgSide, borderRight: `1px solid ${borderCol}`, color: textCol }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'space-between' : 'center', padding: '4px', marginBottom: '20px' }}>
            <div onClick={() => { handleNewChat(); setMobileOpen(false); setMobileMini(false); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <img src="/icon.png" alt="N" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              {isExpanded && (
                <img src="/wordmark.png" alt="NECO AI" style={{ height: '52px', width: '140px', objectFit: 'cover', mixBlendMode: isLight ? 'difference' : 'screen' }} />
              )}
            </div>
            {mobileOpen && isExpanded && (
              <button onClick={() => { setMobileOpen(false); setMobileMini(false); }} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            )}
          </div>

          <button onClick={() => { handleNewChat(); setMobileOpen(false); setMobileMini(false); }} style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '12px', padding: '10px',
            background: activeView === 'chat' && !currentChatId ? activeBg : 'transparent',
            border: 'none', color: textCol, borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '6px'
          }}>
            <span style={{
              width: '24px', height: '24px', borderRadius: '50%', border: `2px solid ${textCol}`,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0
            }}>+</span>
            {isExpanded && <span>Yeni Sohbet</span>}
          </button>

          <button onClick={() => { setActiveView('library'); setMobileOpen(false); setMobileMini(false); }} style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '12px', padding: '10px',
            background: activeView === 'library' ? activeBg : 'transparent',
            border: 'none', color: textCol, borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '18px'
          }}>
            <span style={{ width: '24px', display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}><IconLibrary size={20} /></span>
            {isExpanded && <span>Kitaplık</span>}
          </button>

          {isExpanded ? (
            <div style={{ overflowY: 'auto', maxHeight: 'calc(100dvh - 280px)' }}>
              <div style={{ fontSize: '12px', color: '#64748b', padding: '0 10px 8px', fontWeight: '600' }}>Son Sohbetler</div>
              {!sessionUser && (
                <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ fontSize: '12px', color: '#0284c7', padding: '6px 10px', cursor: 'pointer' }}>
                  Sohbetleri saklamak için giriş yapın →
                </div>
              )}
              {chats.map(chat => (
                <div
                  key={chat.id}
                  onClick={() => selectChat(chat.id)}
                  style={{
                    position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '9px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px',
                    backgroundColor: currentChatId === chat.id && activeView === 'chat' ? activeBg : 'transparent',
                    color: textCol, marginBottom: '2px'
                  }}
                >
                  {editingId === chat.id ? (
                    <form onSubmit={(e) => submitRename(chat.id, e)} onClick={e => e.stopPropagation()} style={{ flex: 1, display: 'flex', gap: '4px' }}>
                      <input autoFocus value={editTitle} onChange={e => setEditTitle(e.target.value)} onBlur={() => submitRename(chat.id)} style={{ width: '100%', backgroundColor: isLight ? '#fff' : '#030712', color: textCol, border: '1px solid #38bdf8', borderRadius: '4px', padding: '3px 6px', fontSize: '13px', outline: 'none' }} />
                    </form>
                  ) : (
                    <>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px' }}>{chat.title}</span>
                      <button onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>•••</button>
                    </>
                  )}

                  {menuOpenId === chat.id && (
                    <div style={{ position: 'absolute', right: '10px', top: '34px', backgroundColor: isLight ? '#fff' : '#0f172a', border: `1px solid ${borderCol}`, borderRadius: '8px', zIndex: 70, padding: '4px', display: 'flex', flexDirection: 'column', minWidth: '135px', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                      <button onClick={(e) => startRename(chat, e)} style={{ background: 'none', border: 'none', color: '#0284c7', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconEdit /> <span>İsim Düzenle</span>
                      </button>
                      <button onClick={(e) => { handleDeleteChat(chat.id, e); setMenuOpenId(null); }} style={{ background: 'none', border: 'none', color: '#ef4444', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconTrash /> <span>Sil</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '10px' }}>
              <div style={{ color: '#64748b', fontSize: '18px', letterSpacing: '2px' }}>•••</div>
              <button onClick={() => mobileOpen ? setMobileMini(false) : setSidebarOpen(true)} title="Menüyü Genişlet" style={{ background: 'none', border: 'none', color: textCol, fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>❯</button>
            </div>
          )}
        </div>

        <SidebarFooter
          isLight={isLight} borderCol={borderCol} textCol={textCol} isExpanded={isExpanded}
          sessionUser={sessionUser} displayName={displayName} onOpenAuth={onOpenAuth}
          setMobileOpen={setMobileOpen} toggleTheme={toggleTheme} mobileOpen={mobileOpen}
          setMobileMini={setMobileMini} setSidebarOpen={setSidebarOpen}
        />
      </aside>
    </>
  );
}
