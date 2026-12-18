import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/geist';
import './globals.css';
import './home.css';
import SoSwapAI from '@/components/SoSwapAI';
import { PwaBoot } from '@/components/Pwa';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  metadataBase: new URL('https://soswapdex.xyz'),
  title: 'SoSwapDEX — Trade, Wealth & Rewards on SoDEX',
  description: 'Explore SoDEX spot and perpetual markets, track SoPoints, and claim Blind Box rewards. Preview fees and price impact before confirming a trade.',
  applicationName: 'SoSwapDEX',
  appleWebApp: { capable: true, title: 'SoSwapDEX', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  openGraph: { title: 'SoSwapDEX: markets, wealth and rewards', description: 'Explore SoDEX markets, track SoPoints, and claim eligible Blind Box rewards. Non-custodial.', type: 'website', siteName: 'SoSwapDEX' },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: '#000000', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <SoSwapAI />
        <PwaBoot />
        <Analytics />
      </body>
    </html>
  );
}
