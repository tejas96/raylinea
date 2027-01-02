'use client';
import type { Home } from '@raylinea/contracts';
import { useKnownMe, usePutAway } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { NextStep } from '@raylinea/ui';
import { useRoleSentences, useSayFailure, useTour } from '../shared';

/** The first minute of a person who was asked in: where they are, who asked them, and what they may do. */
export function Welcome({ welcome }: { welcome: NonNullable<Home['welcome']> }) {
  const t = useT();
  const tour = useTour();
  const away = usePutAway();
  const sayFailure = useSayFailure();
  const sentences = useRoleSentences();
  const me = useKnownMe();
  const company = me?.company?.name ?? '';
  const { can } = sentences(me?.member?.rights ?? []);
  const end = () => {
    if (away.mayPut) void away.put('welcome').then(sayFailure);
  };
  // A partner from outside gets no to-dos, so nobody promises them work here.
  const hasWork = me?.member?.rights.includes('task.use') ?? false;
  const who = hasWork ? welcome.invitedByName : null;
  return (
    <NextStep
      sentence={
        who === null ? t('home.welcomeAlone', { company }) : t('home.welcome', { company, who })
      }
      note={hasWork ? (can ?? undefined) : t('home.noWork')}
      act={{
        label: t('home.showMe'),
        onPress: () => {
          tour.start();
          end();
        },
      }}
      other={
        away.mayPut ? { label: t('home.gotIt'), onPress: end, isOut: away.pending } : undefined
      }
    />
  );
}
