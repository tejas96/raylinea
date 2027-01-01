'use client';
import { useSession } from '@raylinea/data/react';
import { bootLabel, connectionWords, studioDoorWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { BootSplash, EmptyState, NoConnection } from '@raylinea/ui';
import type { ReactNode } from 'react';

/**
 * Who may come in. The studio has no sign-in: a product signs its people in and lends this page a token
 * for one of them. With none, the page says where the way in is, and that is the whole of its door.
 */
export function StudioGate({ children }: { children: ReactNode }) {
  const t = useTranslate();
  const { status, unreachable, ended, retryBoot } = useSession();
  if (unreachable) {
    return (
      <main className="grid h-dvh">
        <NoConnection {...connectionWords(t)} onRetry={retryBoot} />
      </main>
    );
  }
  if (status === 'checking') return <BootSplash label={bootLabel(t)} />;
  if (status === 'authenticated' && ended === null) return children;
  const door = studioDoorWords(t);
  const { title, line } = ended === null ? door.closed : door.ended;
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyState title={title} description={line} glow={false} />
    </main>
  );
}
