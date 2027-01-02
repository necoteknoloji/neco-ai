'use client';
import { useState, useEffect } from 'react';
import LandingNavbar from '../LandingNavbar';
import { WindowsIcon, LinuxTuxIcon, PardusLeopardIcon, AppleIcon, AndroidIcon } from '../PlatformIcons';

// Yeni depodaki Releases linklerini oluşturunca sadece bu iki satırı güncelle:
const https://github.com/necoteknoloji/neco-ai-desktop/releases/download/v1.0.0/NECO.AI.Setup.1.0.0.exe = '/downloads/NECO-AI-Setup.exe';
const https://github.com/necoteknoloji/neco-ai-desktop/releases/download/v1.0.0/NECO.AI-1.0.0.AppImage = '/downloads/NECO-AI-Linux.AppImage';
const https://github.com/necoteknoloji/neco-ai-desktop/releases/download/v1.0.0/NECO-AI.apk = '/NECO-AI.apk';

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
    maxWidth: '470px',
    backgroundColor: '#ffffff',
    color: '#020617',
    border: '3px solid #020617',
    borderRadius: '999px',
    padding: '13px 24px',
    fontSize: 'clamp(17px, 3.3vw, 23px)',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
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

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '16px', gap: '14px' }}>
        <img
          src="/wordmark.png"
          alt="NECO AI"
          style={{
            width: 'clamp(300px, 60vw, 520px)',
            height: 'auto',
            maxHeight: '175px',
            objectFit: 'cover',
            mixBlendMode: 'screen',
            marginBottom: '2px'
          }}
        />

        <div style={{ display: 'flex', gap: '8px', marginBottom: '4px', backgroundColor: 'rgba(2,6,23,0.55)', padding: '4px', borderRadius: '999px' }}>
          <button type="button" onClick={() => setIsMobile(false)} style={{ padding: '6px 18px', borderRadius: '999px', border: 'none', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', backgroundColor: !isMobile ? '#ffffff' : 'transparent', color: !isMobile ? '#020617' : '#ffffff' }}>
            Masaüstü
          </button>
          <button type="button" onClick={() => setIsMobile(true)} style={{ padding: '6px 18px', borderRadius: '999px', border: 'none', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', backgroundColor: isMobile ? '#ffffff' : 'transparent', color: isMobile ? '#020617' : '#ffffff' }}>
            Mobil
          </button>
        </div>

        {!isMobile ? (
          <>
            <a href={WINDOWS_EXE_LINKI} download onClick={() => bildirimGoster('Windows kurulum paketi indiriliyor...')} style={pillBtnStyle}>
              <WindowsIcon size={34} />
              <span>Windows İçin İndir</span>
            </a>

            <a href={LINUX_APPIMAGE_LINKI} download onClick={() => bildirimGoster('Linux / Pardus paketi indiriliyor...')} style={pillBtnStyle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <LinuxTuxIcon size={34} />
                <PardusLeopardIcon size={34} />
              </span>
              <span>Linux / Pardus İçin İndir</span>
            </a>

            <button type="button" onClick={() => bildirimGoster('Apple Mac sürümü çok yakında yayında olacak!')} style={pillBtnStyle}>
              <AppleIcon size={34} />
              <span>Apple Mac YAKINDA!</span>
            </button>
          </>
        ) : (
          <>
            <a href={ANDROID_APK_LINKI} download onClick={() => bildirimGoster('Android (.apk) paketi indiriliyor...')} style={pillBtnStyle}>
              <AndroidIcon size={34} />
              <span>Android İçin İndir</span>
            </a>

            <button type="button" onClick={() => bildirimGoster('Apple iOS sürümü çok yakında App Store’da!')} style={pillBtnStyle}>
              <AppleIcon size={34} />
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

      <footer style={{ padding: '12px 22px', textAlign: 'right', fontStyle: 'italic', fontWeight: '700', fontSize: '15px', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        By Necmeddin Ethem ERDOĞAN
      </footer>
    </div>
  );
}
