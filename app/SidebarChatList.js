'use client';
import { useState } from 'react';
import { IconEdit, IconTrash, IconPin, IconPinOff } from './Icons';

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
    <div style={{ overflowY: 'auto', maxHeight: 'calc(100dvh - 300px)', paddingRight: '2px' }}>
      {chats.length > 0 && (
        <div style={{ padding: '0 4px 10px', position: 'relative' }}>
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
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '10px', top: '5px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '12px' }}>✕</button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#64748b', padding: '0 8px 8px', fontWeight: '600' }}>
        <span>Son Sohbetler</span>
        <span>{chats.length}</span>
      </div>

      {!sessionUser && (
        <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ fontSize: '12px', color: '#0284c7', padding: '4px 8px 8px', cursor: 'pointer' }}>
          Sohbetleri saklamak için giriş yapın →
        </div>
      )}

      {searchQuery && filteredChats.length === 0 && (
        <div style={{ fontSize: '12px', color: '#64748b', padding: '8px' }}>Eşleşen sohbet bulunamadı.</div>
      )}

      {filteredChats.map(chat => (
        <div key={chat.id} style={{ marginBottom: '4px' }}>
          <div
            onClick={() => selectChat(chat.id)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '9px 10px', borderRadius: menuOpenId === chat.id ? '8px 8px 0 0' : '8px',
              cursor: 'pointer', fontSize: '14px',
              backgroundColor: currentChatId === chat.id && activeView === 'chat' ? activeBg : 'transparent',
              color: textCol
            }}
          >
            {editingId === chat.id ? (
              <form onSubmit={(e) => submitRename(chat.id, e)} onClick={e => e.stopPropagation()} style={{ flex: 1, display: 'flex', gap: '4px' }}>
                <input autoFocus value={editTitle} onChange={e => setEditTitle(e.target.value)} onBlur={() => submitRename(chat.id)} style={{ width: '100%', backgroundColor: isLight ? '#fff' : '#030712', color: textCol, border: '1px solid #38bdf8', borderRadius: '4px', padding: '3px 6px', fontSize: '13px', outline: 'none' }} />
              </form>
            ) : (
              <>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {chat.pinned && <IconPin size={13} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{chat.title}</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === chat.id ? null : chat.id); }}
                  style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', padding: '0 4px' }}
                >•••</button>
              </>
            )}
          </div>

          {menuOpenId === chat.id && (
            <div style={{
              width: '100%',
              backgroundColor: isLight ? '#ffffff' : '#0f172a',
              border: `1px solid ${borderCol}`,
              borderTop: 'none',
              borderRadius: '0 0 8px 8px',
              padding: '4px',
              display: 'flex',
              flexDirection: 'column'
            }}>
              {handleTogglePin && (
                <button type="button" onClick={(e) => { handleTogglePin(chat.id, e); setMenuOpenId(null); }} style={{ width: '100%', background: 'none', border: 'none', color: '#0284c7', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}>
                  {chat.pinned ? <IconPinOff /> : <IconPin />}
                  <span>{chat.pinned ? 'Sabitlemeyi Kaldır' : 'Başa Sabitle'}</span>
                </button>
              )}
              <button type="button" onClick={(e) => startRename(chat, e)} style={{ width: '100%', background: 'none', border: 'none', color: '#0284c7', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}>
                <IconEdit /> <span>İsim Düzenle</span>
              </button>
              <button type="button" onClick={(e) => { handleDeleteChat(chat.id, e); setMenuOpenId(null); }} style={{ width: '100%', background: 'none', border: 'none', color: '#ef4444', padding: '7px 10px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}>
                <IconTrash /> <span>Sil</span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
