import './globals.css';

export const metadata = {
  title: 'NECO AI',
  description: 'NECO AI Akıllı Sohbet ve Görsel Üretim Asistanı',
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
