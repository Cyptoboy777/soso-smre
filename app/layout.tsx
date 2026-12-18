import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/geist';
import './globals.css';
import './home.css';
import './desk.css';
import SoSwapAI from '@/components/SoSwapAI';
import { PwaBoot } from '@/components/Pwa';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  metadataBase: new URL('https://soswapdex.xyz'),
  title: 'SoSwapDEX — Trading desk, spot swaps & Pro Lab',
  description: 'Chart live markets, compare returns and review swap costs in one independent trading app. Spot and perpetual orders execute on SoDEX.',
  applicationName: 'SoSwapDEX',
  appleWebApp: { capable: true, title: 'SoSwapDEX', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  openGraph: { title: 'SoSwapDEX · Trading desk', description: 'Follow live spot charts, explore Pro Lab and preview swap costs before trading through SoDEX.', type: 'website', siteName: 'SoSwapDEX' },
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
