import './globals.css';
import { APP_NAME, APP_SUBTITLE } from '@/lib/constants';

export const metadata = {
  title: APP_NAME,
  description: APP_SUBTITLE,
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
