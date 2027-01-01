import type { TranslatedText } from '@raylinea/contracts';
import type { WordName } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import type { ReactNode } from 'react';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { useOwnWidth } from '../../primitives/use-own-width';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { runsDown, type StepStand, standsOf } from './Stepper.logic';
import type { StepperBack, StepperProps, StepperStep } from './Stepper.types';
import { StepWire } from './StepWire';

/** How a step stands, said after its name: what is drawn by its mark alone. */
const SAID = {
  done: 'stepper.done',
  now: 'stepper.now',
  later: 'stepper.later',
} as const satisfies Record<StepStand, WordName>;

/** It runs along the page, and down it where the words do not fit on one line. */
export function Stepper<Key extends string>({ label, steps, at, back }: StepperProps<Key>) {
  const t = useT();
  const [box, width] = useOwnWidth();
  const stands = standsOf(steps, at);
  const down = width !== null && runsDown(width, steps.length);
  return (
    <div ref={box}>
      <ol aria-label={label} className={cn('m-0 flex list-none p-0', down && 'flex-col')}>
        {steps.map((step, index) => {
          const stand = stands[index] ?? 'later';
          const last = index === steps.length - 1;
          return (
            <li
              key={step.key}
              aria-current={stand === 'now' ? 'step' : undefined}
              className={cn(
                'flex',
                down ? 'gap-3' : 'flex-col gap-2',
                // Each keeps `STEP_ROOM`, and a long last name folds sooner than it takes theirs.
                down || last ? 'min-w-0' : 'min-w-28 flex-1',
              )}
            >
              <StepWire stand={stand} down={down} last={last} />
              <StepWords
                step={step}
                stand={stand}
                said={t(SAID[stand])}
                back={
                  stand === 'done' && back
                    ? { ...back, onStep: () => back.onStep(step.key) }
                    : undefined
                }
                className={down ? cn('-mt-px', !last && 'pb-5') : 'pe-4'}
              />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface StepWordsProps {
  step: StepperStep;
  stand: StepStand;
  said: TranslatedText;
  back: StepperBack | undefined;
  className: string;
}

const PRESS =
  "relative cursor-pointer rounded-2xs bg-transparent p-0 text-start underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-2.5 before:content-[''] hover:underline";

function StepWords({ step, stand, said, back, className }: StepWordsProps) {
  const name = (
    <span
      className={cn(
        'text-sm text-pretty wrap-anywhere transition-colors',
        stand === 'now' && 'font-medium',
        stand === 'later' ? 'text-muted-foreground' : 'text-foreground',
      )}
    >
      {step.label}
    </span>
  );
  return (
    <div className={cn('flex min-w-0 flex-col items-start gap-0.5', className)}>
      {back === undefined ? name : <WayBack {...back} step={step.key} name={name} />}
      <span className="rl-spoken-only">{said}</span>
      {step.fact === undefined ? null : (
        <span className="text-xs text-muted-foreground tabular-nums">{step.fact}</span>
      )}
    </div>
  );
}

function WayBack({
  onStep,
  focusAfter,
  step,
  name,
}: StepperBack & { step: string; name: ReactNode }) {
  const leaving = useFocusAfter(focusAfter);
  return (
    <Press className={PRESS} onClick={leaving(() => onStep(step))}>
      {name}
    </Press>
  );
}
