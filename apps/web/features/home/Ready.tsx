'use client';
import { useKnownMe, usePutAway } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { NextStep } from '@raylinea/ui';
import { useOverPage, useSayFailure } from '../shared';
import { Steps } from './FirstDays';
import type { ShownStep } from './use-first-days';

/** The end of the first days: the whole line in ink, what is there now, and what comes. */
export function Ready({ steps }: { steps: readonly ShownStep[] }) {
  const t = useT();
  const corner = useOverPage('tasks');
  const away = usePutAway();
  const sayFailure = useSayFailure();
  const company = useKnownMe()?.company?.name ?? '';
  return (
    <section aria-label={t('home.firstDays')} className="flex flex-col gap-(--sp-6) pt-(--sp-6)">
      <Steps steps={steps} at={null} />
      <NextStep
        sentence={t('home.ready', { company })}
        note={t('home.readyWhat')}
        act={{ label: t('home.step.taskAct'), onPress: corner.open }}
        other={
          away.mayPut
            ? {
                label: t('home.gotIt'),
                onPress: () => void away.put('ready').then(sayFailure),
                isOut: away.pending,
              }
            : undefined
        }
      />
    </section>
  );
}
