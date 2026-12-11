import './globals.css';
import { headers } from 'next/headers';

export const metadata = {
  title: 'BimmerBase',
  description: 'BMW knowledge base',
};

export default async function RootLayout({ children }) {
  const lang = (await headers()).get('x-bimmerbase-locale') === 'en' ? 'en' : 'ru';
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}