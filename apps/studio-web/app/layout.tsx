import { LANGUAGES, UI_SOURCE_LOCALE } from '@raylinea/contracts';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
// The order is load-bearing: tokens, base, the components, then this app.
import '@raylinea/theme/tokens.css';
import '@raylinea/theme/base.css';
import '@raylinea/ui/styles.css';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = { title: 'Raylinea Studio' };

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // The page runs edge to edge behind a phone's bars; content keeps clear with env(safe-area-inset-*).
  viewportFit: 'cover',
};

/** Light and dark follow the device (`base.css`). `ReaderMount` moves the language once a person is known. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={UI_SOURCE_LOCALE} dir={LANGUAGES[UI_SOURCE_LOCALE].dir}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
