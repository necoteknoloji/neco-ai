'use client';
import Link from 'next/link';

export default function LandingNavbar({ activePage }) {
  return (
    <header style={{
      width: '100%',
      backgroundColor: '#020617',
      padding: '10px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
        <img src="/icon.png" alt="NECO AI" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
        <img src="/wordmark.png" alt="NECO AI" style={{ height: '48px', width: '145px', objectFit: 'cover', mixBlendMode: 'screen' }} />
      </Link>

      <nav style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <Link href="/indir" style={{
          color: '#fff',
          textDecoration: 'none',
          fontWeight: '800',
          fontSize: '13px',
          padding: '7px 15px',
          borderRadius: '999px',
          border: activePage === 'indir' ? '2px solid #ffffff' : '2px solid transparent'
        }}>
          İNDİR
        </Link>

        <Link href="/hakkimizda" style={{
          color: '#fff',
          textDecoration: 'none',
          fontWeight: '800',
          fontSize: '13px',
          padding: '7px 15px',
          borderRadius: '999px',
          border: activePage === 'hakkimizda' ? '2px solid #ffffff' : '2px solid transparent'
        }}>
          HAKKIMIZDA
        </Link>

        <Link href="/sohbet" style={{
          color: '#ffffff',
          textDecoration: 'none',
          fontWeight: '900',
          fontSize: '13px',
          padding: '8px 18px',
          borderRadius: '999px',
          backgroundImage: "url('/bg-gradient.png')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          border: '1.5px solid rgba(255,255,255,0.5)',
          textShadow: '0 1px 4px rgba(0,0,0,0.6)',
          boxShadow: '0 0 16px rgba(56, 189, 248, 0.4)'
        }}>
          SOHBET ET
        </Link>
      </nav>
    </header>
  );
}
