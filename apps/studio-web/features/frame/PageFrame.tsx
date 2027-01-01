'use client';
import { useConnection } from '@raylinea/data/react';
import { connectionWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { AppShell, NoConnection } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import './frame.css';

/** A page with nothing beside it: the product that shows it has the menu, the search and the bell. */
export function PageFrame({ children }: { children: ReactNode }) {
  const t = useTranslate();
  const { online, retry } = useConnection();
  const page = usePathname();
  return (
    <AppShell className="sw-frame h-dvh" page={page}>
      {online ? children : <NoConnection {...connectionWords(t)} onRetry={retry} />}
    </AppShell>
  );
}
