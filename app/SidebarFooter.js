'use client';
import { IconUser, IconSettings, IconSun, IconMoon } from './Icons';

export default function SidebarFooter({
  isLight, borderCol, textCol, isExpanded, sessionUser, displayName,
  onOpenAuth, setMobileOpen, toggleTheme, mobileOpen, setMobileMini, setSidebarOpen
}) {
  return (
    <div style={{ borderTop: `1px solid ${borderCol}`, paddingTop: '12px' }}>
      <div onClick={() => { onOpenAuth(); setMobileOpen(false); }} style={{ display: 'flex', alignItems: 'center', justifyContent: isExpanded ? 'flex-start' : 'center', gap: '10px', cursor: 'pointer', padding: '6px', borderRadius: '10px' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: `1.8px solid ${textCol}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <IconUser size={19} />
        </div>
        {isExpanded && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? displayName : 'Giriş Yap / Kayıt Ol'}</div>
            <div style={{ fontSize: '10px', color: '#64748b', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{sessionUser ? sessionUser.email : 'Hesap oluşturmak için tıklayın'}</div>
          </div>
        )}
      </div>

      {isExpanded && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', padding: '0 6px' }}>
          <button onClick={() => { onOpenAuth(); setMobileOpen(false); }} title="Ayarlar" style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <IconSettings size={20} />
          </button>

          <button onClick={toggleTheme} title="Tema Değiştir (Açık/Koyu)" style={{ background: 'none', border: 'none', color: isLight ? '#f59e0b' : '#38bdf8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {isLight ? <IconMoon size={20} /> : <IconSun size={20} />}
          </button>

          <button onClick={() => mobileOpen ? setMobileMini(true) : setSidebarOpen(false)} title="Menüyü Küçült" style={{ background: 'none', border: 'none', color: textCol, fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>❮</button>
        </div>
      )}
    </div>
  );
}
