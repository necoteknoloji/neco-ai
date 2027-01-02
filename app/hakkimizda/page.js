'use client';
import LandingNavbar from '../LandingNavbar';

const TurkishCircleBadge = () => (
  <svg width="56" height="56" viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
    <circle cx="50" cy="50" r="48" fill="#E30A17" />
    <circle cx="44" cy="50" r="24" fill="#ffffff" />
    <circle cx="50" cy="50" r="19" fill="#E30A17" />
    <polygon fill="#ffffff" points="62,50 82,56 70,39 70,61 82,44" />
  </svg>
);

export default function HakkimizdaPage() {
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
      <LandingNavbar activePage="hakkimizda" />

      <main style={{ flex: 1, maxWidth: '900px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '28px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <img
            src="/wordmark.png"
            alt="NECO AI"
            style={{
              width: 'clamp(240px, 48vw, 400px)',
              height: 'auto',
              maxHeight: '115px',
              objectFit: 'contain',
              mixBlendMode: 'screen'
            }}
          />
          <TurkishCircleBadge />
        </div>

        <p style={{
          fontSize: 'clamp(16px, 2.5vw, 20px)',
          fontWeight: '700',
          lineHeight: '1.65',
          textAlign: 'center',
          textShadow: '0 2px 12px rgba(0,0,0,0.45)',
          marginBottom: '28px'
        }}>
          NECO AI, Nivoress A.Ş. bünyesinde faaliyet gösteren NECO Teknoloji ekibinden Necmeddin Ethem Erdoğan tarafından geliştirilen, Türkçeyi en ince ayrıntısına kadar anlayan ve kültürel dinamiklerimize hakim %100 yerli yapay zeka asistanınızdır. Güncel piyasa verilerinden derin tarihi araştırmalara, karmaşık matematiksel hesaplamalardan yaratıcı içerik üretimine kadar her konuda yüksek zekası ve saniyenin altındaki yanıt hızıyla yanınızda yer alır. Sade ve kullanıcı dostu arayüzüyle bilgiye ulaşmayı zahmetsiz hale getiren NECO AI, yerli mühendisliğin gücünü günlük yaşamınıza ve iş süreçlerinize taşıyarak size her an güvenilir, hızlı ve akıllı bir dijital yol arkadaşlığı sunar.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <a
            href="https://nivoress.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              backgroundColor: '#020617',
              color: '#ffffff',
              border: '3px solid #ffffff',
              borderRadius: '999px',
              padding: '12px 26px',
              fontSize: 'clamp(18px, 3vw, 22px)',
              fontWeight: '800',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
            }}
          >
            <span>NİVORESS’E GİT</span>
            <span style={{ fontSize: '24px' }}>↗</span>
          </a>
        </div>
      </main>

      <footer style={{ padding: '14px 22px', textAlign: 'right', fontStyle: 'italic', fontWeight: '700', fontSize: '15px', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        By Necmeddin Ethem ERDOĞAN
      </footer>
    </div>
  );
}
