import { documentLanguageOf } from '@raylinea/i18n';
import { MAIN_COLOUR_START } from '@raylinea/theme';
import type { Metadata, Viewport } from 'next';
import { type ReactNode, Suspense } from 'react';
import '@raylinea/theme/tokens.css';
import '@raylinea/theme/base.css';
import '@raylinea/ui/styles.css';
import './globals.css';
import { AppProviders } from '../features/shell/providers';
import { callerTicket, firstPage } from '../lib/first-page';
import { release } from '../lib/release';

// No title here: each page writes its own, in the reader's language (`PageTitle`).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // The page runs behind a phone's bars; content keeps clear with env(safe-area-inset-*).
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [first, ticket, build] = await Promise.all([firstPage(), callerTicket(), release()]);
  const look = first.look === 'device' ? undefined : first.look;
  const colour = first.colour === MAIN_COLOUR_START ? undefined : first.colour;
  return (
    // The person's own look and language come after sign-in and move both attributes.
    <html
      {...documentLanguageOf(first.language)}
      data-theme={look}
      data-colour={colour}
      suppressHydrationWarning
    >
      <body>
        <Suspense>
          <AppProviders first={first} ticket={ticket} release={build}>
            {children}
          </AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
