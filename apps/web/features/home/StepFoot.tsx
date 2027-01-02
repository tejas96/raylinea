'use client';
import type { Home } from '@raylinea/contracts';
import { useHome } from '@raylinea/data/react';
import type { HomeStep } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Text, TextLink } from '@raylinea/ui';
import { useGo } from '../shared';
import { stepFaces } from './steps';
import { useFirstDays } from './use-first-days';
import { useStepAct } from './use-step-act';

const HOME = { page: '/' } as const;

interface StepFootProps {
  readonly step: HomeStep;
  /** It stands in a panel: closing that is the way back. */
  readonly isOver?: boolean;
}

/** On the page where a step of the first days is done: the way back, and then the way on. */
export function StepFoot({ step, isOver = false }: StepFootProps) {
  const home = useHome();
  return home.kind === 'ready' ? (
    <Foot steps={home.value.steps} step={step} isOver={isOver} />
  ) : null;
}

function Foot({ steps, step, isOver }: Required<StepFootProps> & { steps: Home['steps'] }) {
  const t = useT();
  const go = useGo();
  const openStep = useStepAct();
  const { shown, state } = useFirstDays(steps);
  const here = shown.find(({ name }) => name === step);
  if (state === 'over' || here === undefined) return null;
  if (!here.isDone) {
    return isOver ? null : (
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
      <Button size="sm" variant="secondary" onClick={() => openStep(face?.at ?? HOME)}>
        {face === undefined ? t('home.step.toHome') : face.act(t)}
      </Button>
    </div>
  );
}
