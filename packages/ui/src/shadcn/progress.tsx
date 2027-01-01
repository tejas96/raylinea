import { Progress as ProgressPrimitive } from '@animate-ui/react/primitives/base-ui/progress';
import { cn, type Styled } from './cn';

/** Base UI's progress, moved by Animate UI: the bar springs on. */
export const Progress = ProgressPrimitive.Root;
export const ProgressLabel = ProgressPrimitive.Label;

/** The bar's bed. `waiting`, while no one can say how far it is, passes a light over it. */
export function ProgressTrack({
  waiting,
  className,
  ...props
}: Styled<ProgressPrimitive.Track.Props> & { waiting: boolean }) {
  return (
    <ProgressPrimitive.Track
      data-slot="progress-track"
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-accent',
        waiting && 'rl-skeleton',
        className,
      )}
      {...props}
    />
  );
}

export function ProgressIndicator({
  className,
  ...props
}: Styled<ProgressPrimitive.Indicator.Props>) {
  return (
    <ProgressPrimitive.Indicator
      data-slot="progress-indicator"
      className={cn(
        'h-full rounded-full bg-chosen transition-[background-color] data-indeterminate:hidden',
        className,
      )}
      {...props}
    />
  );
}
