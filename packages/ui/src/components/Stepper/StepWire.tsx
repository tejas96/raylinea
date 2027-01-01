import { cn } from '../../shadcn/cn';
import { Pop } from '../../shadcn/pop';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { StepStand } from './Stepper.logic';

const MARK: Record<StepStand, string> = {
  done: 'bg-chosen inset-ring-chosen',
  now: 'bg-card inset-ring-2 inset-ring-chosen',
  later: 'bg-card inset-ring-input-hover',
};

interface StepWireProps {
  stand: StepStand;
  down: boolean;
  /** The wire ends at it. */
  last: boolean;
}

/** A step's mark, and the wire from it to the next: full of current once the step is done. */
export function StepWire({ stand, down, last }: StepWireProps) {
  return (
    <span aria-hidden="true" className={cn('flex shrink-0 items-center', down && 'flex-col')}>
      <span
        className={cn(
          'relative grid size-5 shrink-0 place-items-center rounded-full text-primary-foreground inset-ring transition-[background-color,box-shadow] duration-(--dur-emphasised)',
          MARK[stand],
        )}
      >
        <Pop show={stand === 'done'} className="absolute inset-0 grid place-items-center">
          <ShellGlyph name="check" size="xs" tone="current" still />
        </Pop>
        <Pop show={stand === 'now'} className="size-2 rounded-full bg-chosen" />
      </span>
      {last ? null : (
        <span className={cn('relative flex-1 bg-input', down ? 'w-0.5' : 'h-0.5')}>
          <span
            className={cn(
              'absolute start-0 top-0 bg-chosen transition-[width,height] duration-(--dur-ambient)',
              down ? 'w-full' : 'h-full',
              down && (stand === 'done' ? 'h-full' : 'h-0'),
              !down && (stand === 'done' ? 'w-full' : 'w-0'),
            )}
          />
        </span>
      )}
    </span>
  );
}
