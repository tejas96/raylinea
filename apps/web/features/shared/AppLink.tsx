'use client';
import { TextLink } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useGo } from './leave/use-go';

/** Words in a line that open another page of the app. */
export function AppLink({ href, children }: { href: string; children: ReactNode }) {
  const go = useGo();
  return (
    <TextLink href={href} onNavigate={go}>
      {children}
    </TextLink>
  );
}
