'use client';
import { usePutAway } from '@raylinea/data/react';
import { HOME_STEPS, type HomeStep } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { NextStep, StepsLine, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { useCorner, useGo, useSayFailure, useTour } from '../shared';
import { CORNER, stepFaces } from './steps';
import type { ShownStep } from './use-first-days';

interface StepsProps {
  readonly steps: readonly ShownStep[];
  /** The one in hand; `null` once all are done. */
  readonly at: HomeStep | null;
  readonly onPick?: (name: HomeStep | null) => void;
}

/** The way through the first days, each step ticked by the data. */
export function Steps({ steps, at, onPick }: StepsProps) {
  const t = useT();
  return (
    <StepsLine
      label={t('home.firstDays')}
      steps={steps.map(({ name, isDone }) => ({
        key: name,
        label: stepFaces[name].label(t),
        isDone,
      }))}
      at={at}
      onPick={(key) => onPick?.(HOME_STEPS.find((name) => name === key) ?? null)}
    />
  );
}

/** A new company's way into the app: one step at a time, each ticked by the data and not by hand. */
export function FirstDays({ steps }: { steps: readonly ShownStep[] }) {
  const t = useT();
  const go = useGo();
  const corner = useCorner();
  const tour = useTour();
  const away = usePutAway();
  const sayFailure = useSayFailure();
  const [picked, setPicked] = useState<HomeStep | null>(null);
  const left = steps.filter(({ isDone }) => !isDone);
  const now = left.find(({ name }) => name === picked) ?? left[0];
  if (now === undefined) return null;
  const face = stepFaces[now.name];
  return (
    <section aria-label={t('home.firstDays')} className="flex flex-col gap-(--sp-6) pt-(--sp-6)">
      <Steps steps={steps} at={now.name} onPick={setPicked} />
      <NextStep
        sentence={face.sentence(t)}
        act={{
          label: face.act(t),
          onPress: () => (face.at === CORNER ? corner.open() : go(face.at)),
        }}
        other={
          away.mayPut
            ? {
                label: t('home.stepLater'),
                onPress: () => void away.put(now.name).then(sayFailure),
                isOut: away.pending,
              }
            : undefined
        }
      />
      <div className="flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-2) text-sm">
        <TextAct onPress={tour.start}>{t('home.showMe')}</TextAct>
        {away.mayPut ? (
          <TextAct onPress={() => void away.put('firstDays').then(sayFailure)}>
            {t('home.stepsAway')}
          </TextAct>
        ) : null}
      </div>
    </section>
  );
}
