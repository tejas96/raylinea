'use client';
import { TextLink } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useGo } from './leave/use-go';

interface AppLinkProps {
  readonly href: string;
  /** First, for a link in something that would stay open over the next page. */
  readonly onLeave?: () => void;
  readonly children: ReactNode;
}

/** Words in a line that open another page of the app. */
export function AppLink({ href, onLeave, children }: AppLinkProps) {
  const go = useGo();
  const open = (address: string) => {
    onLeave?.();
    go(address);
  };
  return (
    <TextLink href={href} onNavigate={open}>
      {children}
    </TextLink>
  );
}
