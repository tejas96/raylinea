'use client';
import { useIsOnline } from '@raylinea/data/react';
import type { Read } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { DoorPage } from './DoorPage';

interface DoorReadProps<Value> {
  readonly read: Read<Value>;
  readonly children: (value: Value) => ReactNode;
}

/** A page of the door that must ask the server before it knows what to show. */
export function DoorRead<Value>({ read, children }: DoorReadProps<Value>) {
  const t = useT();
  const isOnline = useIsOnline();
  if (read.kind === 'ready') return children(read.value);
  if (read.kind !== 'failed') return null;
  return (
    <DoorPage
      title={isOnline ? t('pageState.noAnswer') : t('pageState.offline')}
      lead={isOnline ? t('pageState.noAnswerWhat') : t('pageState.offlineWhat')}
    >
      <Button size="lg" fullWidth onClick={read.retry}>
        {t('common.retry')}
      </Button>
    </DoorPage>
  );
}
