'use client';
import { useState } from 'react';

export default function Sidebar({
  sidebarOpen, setSidebarOpen, activeView, setActiveView,
  chats, currentChatId, setCurrentChatId, handleNewChat,
  handleDeleteChat, sessionUser, displayName, onOpenAuth
}) {
  const [menuOpenId, setMenuOpenId] = useState(null);

  return (
    <aside style={{
      width: sidebarOpen ? '250px' : '68px', backgroundColor: '#050a18',
      borderRight: '1px solid #1e293b', display: 'flex', flexDirection: 'column',
      justifyContent: 'space-between', padding: '14px 10px', transition: 'width 0.25s ease', flexShrink: 0
    }}>
      <div>
        <div onClick={handleNewChat} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '4px', marginBottom: '20px' }}>
          <div style={{
            width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0,
            background: 'radial-gradient(circle at 30% 30%, #38bdf8, #6d28d9, #0f172a)',
            border: '1.5px solid rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 0 12px rgba(56,189,248,0.5)'
          }}>N</div>
          {sidebarOpen && <span style={{ fontSize: '20px', fontWeight: 'bold', letterSpacing: '3px' }}>NECO ΛI</span>}
        </div>

        <button onClick={handleNewChat} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px',
          background: activeView === 'chat' && !currentChatId ? '#1e293b' : 'transparent',
          border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '6px'
        }}>
          <span style={{ fontSize: '20px', width: '28px', textAlign: 'center' }}>⊕</span>
          {sidebarOpen && <span>Yeni Sohbet</span>}
        </button>

        <button onClick={() => setActiveView('library')} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px',
          background: activeView === 'library' ? '#1e293b' : 'transparent',
          border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '15px', fontWeight: '600', marginBottom: '18px'
        }}>
          <span style={{ fontSize: '19px', width: '28px', textAlign: 'center' }}>📚</span>
          {sidebarOpen && <span>Kitaplık</span>}
        </button>

        {sidebarOpen ? (
          <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 280px)' }}>
            <div style={{ fontSize: '12px', color: '#94a3b8', padding: '0 10px 8px', fontWeight: '600' }}>Son Sohbetler</div>
            {!sessionUser && (
              <div onClick={onOpenAuth} style={{ fontSize: '12px', color: '#38bdf8', padding: '6px 10px', cursor: 'pointer' }}>
                Sohbetleri saklamak için giriş yapın →
              </div>
            )}
            {chats.map(chat => (
              <div
                key={chat.id}
                onClick={() => { setCurrentChatId(chat.id); setActiveView('chat'); }}
                style={{
                  position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '9px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px',
                  backgroundColor: currentChatId === chat.id && activeView === 'chat' ? '#1e293b' : 'transparent',
                  color: '#e2e8f0', marginBottom: '2px'
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px' }}>
                  {chat.title}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}
                >•••</button>

                {menuOpenId === chat.id && (
                  <div style={{ position: 'absolute', right: '10px', top: '34px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', zIndex: 50, padding: '4px' }}>
                    <button
                      onClick={(e) => { handleDeleteChat(chat.id, e); setMenuOpenId(null); }}
                      style={{ background: 'none', border: 'none', color: '#f87171', padding: '6px 12px', cursor: 'pointer', fontSize: '12px' }}
                    >🗑️ Sil</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '18px', letterSpacing: '2px', marginTop: '10px' }}>•••</div>
        )}
      </div>

      <div style={{ borderTop: '1px solid #1e293b', paddingTop: '12px' }}>
        <div onClick={onOpenAuth} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '6px', borderRadius: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>👤</div>
          {sidebarOpen && (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {sessionUser ? displayName : 'Giriş Yap / Kayıt Ol'}
              </div>
              <div style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {sessionUser ? sessionUser.email : 'Hesap oluşturmak için tıklayın'}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: sidebarOpen ? 'space-between' : 'center', alignItems: 'center', marginTop: '10px', padding: '0 6px' }}>
          {sidebarOpen && <button onClick={onOpenAuth} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>⚙️</button>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>
            {sidebarOpen ? '❮' : '❯'}
          </button>
        </div>
      </div>
    </aside>
  );
}
