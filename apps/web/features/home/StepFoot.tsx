'use client';
import type { Home } from '@raylinea/contracts';
import { useHome } from '@raylinea/data/react';
import type { HomeStep } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Text, TextLink } from '@raylinea/ui';
import { useCorner, useGo } from '../shared';
import { CORNER, stepFaces } from './steps';
import { useFirstDays } from './use-first-days';

/** On the page where a step of the first days is done: the way back, and then the way on. */
export function StepFoot({ step }: { step: HomeStep }) {
  const home = useHome();
  return home.kind === 'ready' ? <Foot steps={home.value.steps} step={step} /> : null;
}

function Foot({ steps, step }: { steps: Home['steps']; step: HomeStep }) {
  const t = useT();
  const go = useGo();
  const corner = useCorner();
  const { shown, state } = useFirstDays(steps);
  const here = shown.find(({ name }) => name === step);
  if (state === 'over' || here === undefined) return null;
  if (!here.isDone) {
    return (
      <span className="text-sm">
        <TextLink href="/" onNavigate={go}>
          {t('home.step.back')}
        </TextLink>
      </span>
    );
  }
  const done = stepFaces[step].label(t);
  const next = shown.find(({ isDone }) => !isDone);
  const face = next === undefined ? undefined : stepFaces[next.name];
  return (
    <div className="flex flex-wrap items-center justify-between gap-(--sp-2)">
      <Text>
        {face === undefined
          ? t('home.step.last', { done })
          : t('home.step.next', { done, next: face.label(t) })}
      </Text>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => (face?.at === CORNER ? corner.open() : go(face?.at ?? '/'))}
      >
        {face === undefined ? t('home.step.toHome') : face.act(t)}
      </Button>
    </div>
  );
}
