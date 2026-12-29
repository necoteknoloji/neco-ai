'use client';
import { useState } from 'react';
import { IconLibrary, IconEdit, IconTrash, IconUser, IconSettings } from './Icons';

export default function Sidebar({
  sidebarOpen, setSidebarOpen, mobileOpen, setMobileOpen,
  activeView, setActiveView, chats, currentChatId, setCurrentChatId,
  handleNewChat, handleDeleteChat, handleRenameChat,
  sessionUser, displayName, onOpenAuth
}) {
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [mobileMini, setMobileMini] = useState(false);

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
  };

  const isExpanded = mobileOpen ? !mobileMini : sidebarOpen;

  return (
    <>
      {mobileOpen && (
        <div onClick={() => { setMobileOpen(false); setMobileMini(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)', zIndex: 50 }} />
      )}

      <aside
        className={`sidebar-panel ${!sidebarOpen ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        style={mobileOpen && mobileMini ? { width: '68px' } : undefined}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'space-between' : 'center', padding: '4px', marginBottom: '20px' }}>
            <div onClick={() => { handleNewChat(); setMobileOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <img src="/icon.png" alt="N" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              {isExpanded && (
                <img src="/wordmark.png" alt="NECO AI" style={{ height: '52px', width: '140px', objectFit: 'cover', mixBlendMode: 'screen' }} />
              )}
            </div>
            {mobileOpen && isExpanded && (
              <button onClick={() => setMobileOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            )}
          </div>

          <button onClick={() => { handleNewChat(); setMobileOpen(false); }} style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '12px', padding: '10px',
            background: activeView === 'chat' && !currentChatId ? '#1e293b' : 'transparent',
            border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '6px'
          }}>
            <span style={{
              width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #fff',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0
            }}>+</span>
            {isExpanded && <span>Yeni Sohbet</span>}
          </button>

          <button onClick={() => { setActiveView('library'); setMobileOpen(false); }} style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '12px', padding: '10px',
            background: activeView === 'library' ? '#1e293b' : 'transparent',
            border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '18px'
          }}>
            <span style={{ width: '24px', display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}><IconLibrary size={20} /></span>
            {isExpanded && <span>Kitaplık</span>}
          </button>

          {isExpanded ? (
            <div style={{ overflowY: 'auto', maxHeight: 'calc(100dvh - 280px)' }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', padding: '0 10px 8px', fontWeight: '600' }}>Son Sohbetler</div>
              {!sessionUser && (
                <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ fontSize: '12px', color: '#38bdf8', padding: '6px 10px', cursor: 'pointer' }}>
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
                    backgroundColor: currentChatId === chat.id && activeView === 'chat' ? '#1e293b' : 'transparent',
                    color: '#e2e8f0', marginBottom: '2px'
                  }}
                >
                  {editingId === chat.id ? (
                    <form onSubmit={(e) => submitRename(chat.id, e)} onClick={e => e.stopPropagation()} style={{ flex: 1, display: 'flex', gap: '4px' }}>
                      <input
                        autoFocus
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        onBlur={() => submitRename(chat.id)}
                        style={{ width: '100%', backgroundColor: '#030712', color: '#fff', border: '1px solid #38bdf8', borderRadius: '4px', padding: '3px 6px', fontSize: '13px', outline: 'none' }}
                      />
                    </form>
                  ) : (
                    <>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px' }}>{chat.title}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }}
                        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}
                      >•••</button>
                    </>
                  )}

                  {menuOpenId === chat.id && (
                    <div style={{ position: 'absolute', right: '10px', top: '34px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', zIndex: 70, padding: '4px', display: 'flex', flexDirection: 'column', minWidth: '135px' }}>
                      <button onClick={(e) => startRename(chat, e)} style={{ background: 'none', border: 'none', color: '#38bdf8', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconEdit /> <span>İsim Düzenle</span>
                      </button>
                      <button onClick={(e) => { handleDeleteChat(chat.id, e); setMenuOpenId(null); }} style={{ background: 'none', border: 'none', color: '#f87171', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconTrash /> <span>Sil</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '10px' }}>
              <div style={{ color: '#94a3b8', fontSize: '18px', letterSpacing: '2px' }}>•••</div>
              <button
                onClick={() => mobileOpen ? setMobileMini(false) : setSidebarOpen(true)}
                title="Menüyü Genişlet"
                style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}
              >❯</button>
            </div>
          )}
        </div>

        <div style={{ borderTop: '1px solid #1e293b', paddingTop: '12px' }}>
          <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '10px', cursor: 'pointer', padding: '6px', borderRadius: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1.8px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <IconUser size={19} />
            </div>
            {isExpanded && (
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? displayName : 'Giriş Yap / Kayıt Ol'}</div>
                <div style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? sessionUser.email : 'Hesap oluşturmak için tıklayın'}</div>
              </div>
            )}
          </div>

          {isExpanded && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', padding: '0 6px' }}>
              <button onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <IconSettings size={20} />
              </button>
              <button onClick={() => mobileOpen ? setMobileMini(true) : setSidebarOpen(false)} title="Menüyü Küçült" style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>❮</button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
