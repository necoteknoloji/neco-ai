'use client';
import { useState, useEffect } from 'react';
import LandingNavbar from '../LandingNavbar';

export default function IndirPage() {
  const [isMobile, setIsMobile] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
    }
  }, []);

  const bildirimGoster = (metin) => {
    setInfoMsg(metin);
    setTimeout(() => setInfoMsg(''), 4500);
  };

  const pillBtnStyle = {
    width: '100%',
    maxWidth: '450px',
    backgroundColor: '#ffffff',
    color: '#020617',
    border: '3px solid #020617',
    borderRadius: '999px',
    padding: '12px 22px',
    fontSize: 'clamp(17px, 3.2vw, 22px)',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    textDecoration: 'none',
    cursor: 'pointer',
    boxShadow: '0 6px 20px rgba(0,0,0,0.25)'
  };

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      backgroundColor: '#030712',
      backgroundImage: "url('/bg-gradient.png')",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      color: '#ffffff',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <LandingNavbar activePage="indir" />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px 16px', gap: '15px' }}>
        <img
          src="/wordmark.png"
          alt="NECO AI"
          style={{
            width: 'clamp(250px, 50vw, 420px)',
            height: 'auto',
            maxHeight: '120px',
            objectFit: 'contain',
            mixBlendMode: 'screen',
            marginBottom: '2px'
          }}
        />

        <div style={{ display: 'flex', gap: '8px', marginBottom: '4px', backgroundColor: 'rgba(2,6,23,0.55)', padding: '4px', borderRadius: '999px' }}>
          <button onClick={() => setIsMobile(false)} style={{ padding: '6px 16px', borderRadius: '999px', border: 'none', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', backgroundColor: !isMobile ? '#ffffff' : 'transparent', color: !isMobile ? '#020617' : '#ffffff' }}>
            Masaüstü
          </button>
          <button onClick={() => setIsMobile(true)} style={{ padding: '6px 16px', borderRadius: '999px', border: 'none', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', backgroundColor: isMobile ? '#ffffff' : 'transparent', color: isMobile ? '#020617' : '#ffffff' }}>
            Mobil
          </button>
        </div>

        {!isMobile ? (
          <>
            <a href="/downloads/NECO-AI-Setup.exe" download onClick={() => bildirimGoster('Windows kurulum paketi indiriliyor...')} style={pillBtnStyle}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#020617"><path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801"/></svg>
              <span>Windows İçin İndir</span>
            </a>

            <a href="/downloads/NECO-AI-Linux.AppImage" download onClick={() => bildirimGoster('Linux / Pardus paketi indiriliyor...')} style={pillBtnStyle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '26px', lineHeight: 1 }}>
                <span>🐧</span>
                <span>🐆</span>
              </span>
              <span>Linux / Pardus İçin İndir</span>
            </a>

            <button type="button" onClick={() => bildirimGoster('Apple Mac sürümü çok yakında yayında olacak!')} style={pillBtnStyle}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#020617"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.02 2.96 1.07.08 2.17-.53 2.84-1.34z"/></svg>
              <span>Apple Mac YAKINDA!</span>
            </button>
          </>
        ) : (
          <>
            <a href="/downloads/NECO-AI.apk" download onClick={() => bildirimGoster('Android (.apk) paketi indiriliyor...')} style={pillBtnStyle}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#020617"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24c-2.86-1.21-6.08-1.21-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C4.8 10.85 3.5 12.62 3.5 14.62h17c0-2-1.3-3.77-2.9-5.14zM8.5 12.75c-.41 0-.75-.34-.75-.75s.34-.75.75-.75.75.34.75.75-.34.75-.75.75zm7 0c-.41 0-.75-.34-.75-.75s.34-.75.75-.75.75.34.75.75-.34.75-.75.75zM5 15.62v4.5c0 .83.67 1.5 1.5 1.5h1v2.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-2.5h3v2.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-2.5h1c.83 0 1.5-.67 1.5-1.5v-4.5H5z"/></svg>
              <span>Android İçin İndir</span>
            </a>

            <button type="button" onClick={() => bildirimGoster('Apple iOS sürümü çok yakında App Store’da!')} style={pillBtnStyle}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#020617"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.02 2.96 1.07.08 2.17-.53 2.84-1.34z"/></svg>
              <span>Apple İOS YAKINDA!</span>
            </button>
          </>
        )}

        {infoMsg && (
          <div style={{ backgroundColor: 'rgba(2,6,23,0.8)', padding: '8px 18px', borderRadius: '999px', fontSize: '13px', fontWeight: '600' }}>
            {infoMsg}
          </div>
        )}
      </main>

      <footer style={{ padding: '14px 22px', textAlign: 'right', fontStyle: 'italic', fontWeight: '700', fontSize: '15px', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        By Necmeddin Ethem ERDOĞAN
      </footer>
    </div>
  );
}
