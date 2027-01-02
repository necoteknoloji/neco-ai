'use client';
import { useState } from 'react';
import Link from 'next/link';
import { IconLibrary } from './Icons';
import SidebarChatList from './SidebarChatList';
import SidebarFooter from './SidebarFooter';

export default function Sidebar({
  theme, toggleTheme, sidebarOpen, setSidebarOpen, mobileOpen, setMobileOpen,
  activeView, setActiveView, chats, currentChatId, setCurrentChatId,
  handleNewChat, handleTogglePin, handleDeleteChat, handleRenameChat,
  sessionUser, displayName, onOpenAuth
}) {
  const [mobileMini, setMobileMini] = useState(false);

  const isLight = theme === 'light';
  const bgSide = isLight ? '#f1f5f9' : '#050a18';
  const borderCol = isLight ? '#cbd5e1' : '#1e293b';
  const textCol = isLight ? '#0f172a' : '#ffffff';
  const activeBg = isLight ? '#e2e8f0' : '#1e293b';

  const selectChat = (id) => {
    setCurrentChatId(id);
    setActiveView('chat');
    setMobileOpen(false);
    setMobileMini(false);
  };

  const isExpanded = mobileOpen ? !mobileMini : sidebarOpen;
  const tarihStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'space-between' : 'center', padding: '4px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link href="/" title="Ana Sayfaya Dön" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <img src="/icon.png" alt="Ana Sayfa" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }} />
              </Link>
              {isExpanded && (
                <img
                  src="/wordmark.png"
                  alt="Yeni Sohbet"
                  title="Yeni Sohbet Başlat"
                  onClick={() => { handleNewChat(); setMobileOpen(false); setMobileMini(false); }}
                  style={{ height: '52px', width: '140px', objectFit: 'cover', mixBlendMode: isLight ? 'difference' : 'screen', cursor: 'pointer' }}
                />
              )}
            </div>
            {mobileOpen && isExpanded && (
              <button onClick={() => { setMobileOpen(false); setMobileMini(false); }} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            )}
          </div>

          <button onClick={() => { handleNewChat(); setMobileOpen(false); setMobileMini(false); }} style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '12px', padding: '10px',
            background: activeView === 'chat' && !currentChatId ? activeBg : 'transparent',
            border: 'none', color: textCol, borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '4px'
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
            border: 'none', color: textCol, borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '12px'
          }}>
            <span style={{ width: '24px', display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}><IconLibrary size={20} /></span>
            {isExpanded && <span>Kitaplık</span>}
          </button>

          {isExpanded ? (
            <SidebarChatList
              isLight={isLight} borderCol={borderCol} textCol={textCol} activeBg={activeBg}
              chats={chats} currentChatId={currentChatId} activeView={activeView}
              sessionUser={sessionUser} onOpenAuth={onOpenAuth} setMobileOpen={setMobileOpen}
              selectChat={selectChat} handleTogglePin={handleTogglePin}
              handleRenameChat={handleRenameChat} handleDeleteChat={handleDeleteChat}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '10px' }}>
              <div style={{ color: '#64748b', fontSize: '18px', letterSpacing: '2px' }}>•••</div>
              <button onClick={() => mobileOpen ? setMobileMini(false) : setSidebarOpen(true)} title="Menüyü Genişlet" style={{ background: 'none', border: 'none', color: textCol, fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>❯</button>
            </div>
          )}
        </div>

        <div>
          {isExpanded && (
            <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'center', paddingBottom: '6px' }}>
              {tarihStr} • NECO AI v2.0
            </div>
          )}
          <SidebarFooter
            isLight={isLight} borderCol={borderCol} textCol={textCol} isExpanded={isExpanded}
            sessionUser={sessionUser} displayName={displayName} onOpenAuth={onOpenAuth}
            setMobileOpen={setMobileOpen} toggleTheme={toggleTheme} mobileOpen={mobileOpen}
            setSidebarOpen={setSidebarOpen}
          />
        </div>
      </aside>
    </>
  );
}
