'use client';
import { useKnownMe } from '@raylinea/data/react';
import { NextStep } from '@raylinea/ui';
import { useGo } from '../shared';
import { useT } from './words';

/** The first page of a role without to-dos, such as a partner: what there is for them, and no more. */
export function NoWork() {
  const t = useT();
  const go = useGo();
  const company = useKnownMe()?.company?.name ?? '';
  return (
    <NextStep
      sentence={t('home.noWork')}
      note={t('home.noWorkWhat', { company })}
      act={{ label: t('home.openProfile'), onPress: () => go('/me') }}
    />
  );
}
