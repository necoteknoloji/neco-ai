'use client';
import Link from 'next/link';
import LandingNavbar from './LandingNavbar';

const TurkishFlagInline = () => (
  <svg width="46" height="32" viewBox="0 0 1200 800" style={{ verticalAlign: 'middle', marginLeft: '10px', borderRadius: '2px' }}>
    <rect width="1200" height="800" fill="#E30A17" />
    <circle cx="425" cy="400" r="200" fill="#ffffff" />
    <circle cx="475" cy="400" r="160" fill="#E30A17" />
    <polygon fill="#ffffff" points="583,400 764,458 652,305 652,495 764,342" />
  </svg>
);

export default function HomePage() {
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
      fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <LandingNavbar activePage="home" />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '16px' }}>
        <img
          src="/wordmark.png"
          alt="NECO AI"
          style={{
            width: 'clamp(320px, 68vw, 580px)',
            height: 'auto',
            maxHeight: '195px',
            objectFit: 'cover',
            mixBlendMode: 'screen',
            marginBottom: '4px'
          }}
        />

        <p style={{
          fontSize: 'clamp(28px, 5.5vw, 50px)',
          fontWeight: '900',
          margin: '0 0 28px',
          color: 'transparent',
          WebkitTextStroke: '1.8px #ffffff',
          letterSpacing: '1px'
        }}>
          Sınırları Aşan Yapay Zeka.
        </p>

        <div style={{
          display: 'inline-flex',
          alignItems: 'stretch',
          borderRadius: '999px',
          border: '3px solid #020617',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          marginBottom: '22px',
          maxWidth: '95%'
        }}>
          <Link href="/sohbet" style={{
            backgroundColor: '#020617',
            color: '#ffffff',
            textDecoration: 'none',
            padding: '13px 28px',
            fontWeight: '800',
            fontSize: '15px',
            lineHeight: '1.2',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <span>ŞİMDİ</span>
            <span>SOHBET ET</span>
          </Link>

          <Link href="/indir" style={{
            backgroundColor: '#ffffff',
            color: '#020617',
            textDecoration: 'none',
            padding: '13px 30px',
            fontWeight: '900',
            fontSize: '26px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>İndir</span>
            <span style={{ fontSize: '28px', fontWeight: '400' }}>↗</span>
          </Link>
        </div>

        <div style={{
          backgroundColor: '#E30A17',
          color: '#ffffff',
          fontWeight: '900',
          fontSize: 'clamp(20px, 3.8vw, 30px)',
          padding: '8px 22px',
          borderRadius: '4px',
          display: 'inline-flex',
          alignItems: 'center',
          boxShadow: '0 4px 16px rgba(227, 10, 23, 0.45)'
        }}>
          <span>%100 YERLİ, MİLLİ</span>
          <TurkishFlagInline />
        </div>
      </main>

      <footer style={{ padding: '12px 22px', textAlign: 'right', fontStyle: 'italic', fontWeight: '700', fontSize: '15px', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        By Necmeddin Ethem ERDOĞAN
      </footer>
    </div>
  );
}
