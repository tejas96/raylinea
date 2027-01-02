'use client';
import type { Home } from '@raylinea/contracts';
import { usePutAway } from '@raylinea/data/react';
import { HOME_STEPS, type HomeStep } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { NextStep, StepsLine, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { useCorner, useGo, useSayFailure, useTour } from '../shared';
import { CORNER, stepFaces } from './steps';

/** The steps this person sees: theirs to do, and not put off. */
export function useFirstDays(steps: Home['steps']) {
  const { isAway } = usePutAway();
  const shown = HOME_STEPS.flatMap((name) => {
    const step = steps.find((each) => each.name === name);
    return step === undefined || (isAway(name) && !step.isDone) ? [] : [{ ...step, name }];
  });
  const isOver = shown.length < 2 || shown.every(({ isDone }) => isDone) || isAway('firstDays');
  return { shown, isOver };
}

interface FirstDaysProps {
  readonly steps: readonly { readonly name: HomeStep; readonly isDone: boolean }[];
}

/** A new company's way into the app: one step at a time, each ticked by the data and not by hand. */
export function FirstDays({ steps }: FirstDaysProps) {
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
      <StepsLine
        label={t('home.firstDays')}
        steps={steps.map(({ name, isDone }) => ({
          key: name,
          label: stepFaces[name].label(t),
          isDone,
        }))}
        at={now.name}
        onPick={(key) => setPicked(HOME_STEPS.find((name) => name === key) ?? null)}
      />
      <NextStep
        sentence={face.sentence(t)}
        act={{
          label: face.act(t),
          onPress: () => (face.at === CORNER ? corner.open() : go(face.at)),
        }}
        other={{
          label: t('home.stepLater'),
          onPress: () => void away.put(now.name).then(sayFailure),
          isOut: away.pending,
        }}
      />
      <div className="flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-2) text-sm">
        <TextAct onPress={tour.start}>{t('home.showMe')}</TextAct>
        <TextAct onPress={() => void away.put('firstDays').then(sayFailure)}>
          {t('home.stepsAway')}
        </TextAct>
      </div>
    </section>
  );
}
