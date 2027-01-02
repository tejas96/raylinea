'use client';
import { useCompanyPack, useIsOnline, useMe } from '@raylinea/data/react';
import type { MenuLook } from '@raylinea/domain';
import { useReader, useT } from '@raylinea/i18n/react';
import { AppFrameWait, Button } from '@raylinea/ui';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { GoTo, PageMessage, useDoorFor } from '../../shared';
import { FrameView } from './FrameView';

interface FrameProps {
  /** Whether the menu was folded on the last visit. */
  readonly isFolded: boolean;
  /** How the menu looks on this device, if somebody chose it. */
  readonly menuLook: MenuLook | null;
  readonly children: ReactNode;
}

/**
 * **The one gate of the app.** Nobody signed in, a password that somebody else chose, or no company yet:
 * each goes to its own page first. Only then is the frame drawn, with the page in it.
 */
export function Frame({ isFolded, menuLook, children }: FrameProps) {
  const me = useMe();
  const pack = useCompanyPack();
  const { market } = useReader();
  const pathname = usePathname();
  const asked = useSearchParams().toString();
  const doorFor = useDoorFor(asked === '' ? pathname : `${pathname}?${asked}`);
  if (me.kind === 'failed') return <NoAnswer onRetry={me.retry} />;
  if (me.kind !== 'ready') return <AppFrameWait />;
  const door = doorFor(me.value);
  if (door !== null) return <GoTo href={door} />;
  if (pack.kind === 'failed') return <NoAnswer onRetry={pack.retry} />;
  if (me.value === null || market === null) return <AppFrameWait />;
  return (
    // Another company, or another person's place in it, is another app: nothing of the last one stays open.
    <FrameView
      key={`${me.value.company?.id} ${me.value.member?.id}`}
      me={me.value}
      isFolded={isFolded}
      menuLook={menuLook}
    >
      {children}
    </FrameView>
  );
}

/** Nothing can be drawn yet: no network, or no answer. It opens by itself when the network is back. */
function NoAnswer({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  const isOnline = useIsOnline();
  return (
    <PageMessage
      glyph={isOnline ? 'alert-circle' : 'cloud-off'}
      title={isOnline ? t('pageState.noAnswer') : t('pageState.offline')}
      message={isOnline ? t('pageState.noAnswerWhat') : t('pageState.offlineWhat')}
      act={<Button onClick={onRetry}>{t('common.retry')}</Button>}
    />
  );
}
