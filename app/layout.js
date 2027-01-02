import './globals.css';

export const metadata = {
  title: 'NECO AI — Sınırları Aşan Yerli Yapay Zeka',
  description: 'Nivoress A.Ş. bünyesindeki Neco Teknoloji tarafından geliştirilen %100 yerli ve milli yapay zeka asistanı.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.png',
    apple: '/icon.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#030712',
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, padding: 0, backgroundColor: '#030712', color: '#ffffff' }}>
        {children}
      </body>
    </html>
  );
}
