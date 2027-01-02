'use client';
import { useState } from 'react';
import { IconEdit, IconTrash } from './Icons';

export default function SidebarChatList({
  isLight, borderCol, textCol, activeBg, chats, currentChatId, activeView,
  sessionUser, onOpenAuth, setMobileOpen, selectChat,
  handleTogglePin, handleRenameChat, handleDeleteChat
}) {
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredChats = (chats || []).filter(c =>
    (c.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ overflowY: 'auto', maxHeight: 'calc(100dvh - 305px)' }}>
      {chats.length > 0 && (
        <div style={{ padding: '0 6px 10px', position: 'relative' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Sohbetlerde ara..."
            style={{
              width: '100%', padding: '6px 26px 6px 10px', borderRadius: '8px', fontSize: '12px',
              border: `1px solid ${borderCol}`, backgroundColor: isLight ? '#ffffff' : '#030712',
              color: textCol, outline: 'none'
            }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '12px', top: '5px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '12px' }}>✕</button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#64748b', padding: '0 10px 8px', fontWeight: '600' }}>
        <span>Son Sohbetler</span>
        <span>{chats.length}</span>
      </div>

      {!sessionUser && (
        <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ fontSize: '12px', color: '#0284c7', padding: '4px 10px 8px', cursor: 'pointer' }}>
          Sohbetleri saklamak için giriş yapın →
        </div>
      )}

      {searchQuery && filteredChats.length === 0 && (
        <div style={{ fontSize: '12px', color: '#64748b', padding: '8px 10px' }}>Eşleşen sohbet bulunamadı.</div>
      )}

      {filteredChats.map(chat => (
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
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {chat.pinned && <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#38bdf8', flexShrink: 0 }} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{chat.title}</span>
              </span>
              <button onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>•••</button>
            </>
          )}

          {menuOpenId === chat.id && (
            <div style={{ position: 'absolute', right: '10px', top: '34px', backgroundColor: isLight ? '#fff' : '#0f172a', border: `1px solid ${borderCol}`, borderRadius: '8px', zIndex: 70, padding: '4px', display: 'flex', flexDirection: 'column', minWidth: '145px', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
              {handleTogglePin && (
                <button onClick={(e) => { handleTogglePin(chat.id, e); setMenuOpenId(null); }} style={{ background: 'none', border: 'none', color: '#38bdf8', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', textAlign: 'left' }}>
                  {chat.pinned ? 'Sabitlemeyi Kaldır' : 'Başa Sabitle'}
                </button>
              )}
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
  );
}
