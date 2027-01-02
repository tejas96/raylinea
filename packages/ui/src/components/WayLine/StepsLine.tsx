import { useT } from '@raylinea/i18n/react';
import type { CSSProperties } from 'react';
import { useOwnWidth } from '../../primitives/use-own-width';
import { useWindowStep } from '../../primitives/use-window-step';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { StepsDrawing } from './WayDrawing';
import { WAY_BOXES } from './WayLine.shapes';
import type { StepsLineProps, StepsLineStep } from './WayLine.types';

/** The roof walks on as a step is done, and the last one leaves the whole line in ink. */
export function StepsLine({ label, steps, at, onPick }: StepsLineProps) {
  const t = useT();
  const wide = useWindowStep('--bp-tablet');
  const [room, width] = useOwnWidth();
  if (wide === null) return null;
  const columns: CSSProperties = { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` };
  const place = steps.findIndex(({ key }) => key === at);
  const box = wide ? WAY_BOXES.full : WAY_BOXES.phone;
  const now = steps[place];
  return (
    <div ref={room}>
      {/* Its room is there before its width is known, so nothing under it moves. */}
      <div style={{ height: box.height }}>
        {width === null ? null : (
          <StepsDrawing box={box} width={width} place={place} count={steps.length} />
        )}
      </div>
      {wide ? (
        <ol aria-label={label} className="m-0 mt-2 grid list-none p-0" style={columns}>
          {steps.map((step) => (
            <Step key={step.key} step={step} isNow={step.key === at} onPick={onPick} />
          ))}
        </ol>
      ) : (
        <p className="m-0 flex min-h-touch items-center gap-2 text-reading">
          <span className="font-medium text-foreground">{now?.label}</span>
          <span className="text-muted-foreground">
            {t('way.stepsDone', {
              done: steps.filter(({ isDone }) => isDone).length,
              total: steps.length,
            })}
          </span>
        </p>
      )}
    </div>
  );
}

function Step({
  step,
  isNow,
  onPick,
}: {
  step: StepsLineStep;
  isNow: boolean;
  onPick: StepsLineProps['onPick'];
}) {
  const t = useT();
  const { label, isDone } = step;
  const words = (
    <>
      <span
        className={cn(
          'block truncate',
          isNow && 'font-medium',
          isNow || isDone ? 'text-foreground' : 'text-placeholder',
        )}
      >
        {label}
      </span>
      <span className={cn('block text-xs text-muted-foreground', !isDone && 'rl-spoken-only')}>
        {isDone ? t('stepper.done') : isNow ? t('way.now') : t('way.later')}
      </span>
    </>
  );
  return (
    <li className="min-w-0 text-sm" aria-current={isNow ? 'step' : undefined}>
      {isDone || isNow ? (
        <span className="block min-h-touch py-1 pe-2">{words}</span>
      ) : (
        <Press
          onClick={() => onPick(step.key)}
          className="-ms-2 flex min-h-touch w-full flex-col cursor-pointer rounded-md px-2 py-1 text-start hover:bg-accent"
        >
          {words}
        </Press>
      )}
    </li>
  );
}
