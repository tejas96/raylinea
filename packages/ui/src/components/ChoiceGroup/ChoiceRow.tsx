import type { ReactNode } from 'react';
import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { ActionReason } from '../ActionReason';
import type { Choice } from './ChoiceGroup.types';

/** What the row's words are to its control: its name, and what is said after it. */
export interface ChoiceNames {
  readonly id: string;
  readonly 'aria-labelledby': string;
  readonly 'aria-describedby': string | undefined;
}

interface ChoiceRowProps {
  choice: Omit<Choice, 'value'>;
  /** The whole group is off. */
  off: boolean;
  className?: string;
  control: (names: ChoiceNames) => ReactNode;
}

/** A control and its words; a press anywhere in the row chooses it. */
export function ChoiceRow({ choice, off, className, control }: ChoiceRowProps) {
  const id = useId();
  const { label, about, disabled = false, disabledReason } = choice;
  const reason = disabled ? disabledReason : undefined;
  const still = off || disabled;
  const second = reason !== undefined || about !== undefined;
  return (
    <label
      htmlFor={id}
      className={cn(
        'group/choice flex min-h-touch cursor-pointer items-start gap-2.5 py-in-touch text-sm',
        still && 'cursor-not-allowed',
        className,
      )}
    >
      <span className="inline-flex h-lh shrink-0 items-center">
        {control({
          id,
          'aria-labelledby': `${id}-name`,
          'aria-describedby': second ? `${id}-about` : undefined,
        })}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span id={`${id}-name`} className={still ? 'text-muted-foreground' : 'text-foreground'}>
          {label}
        </span>
        {second ? (
          <span id={`${id}-about`} className="max-w-prose text-pretty text-muted-foreground">
            {reason === undefined ? about : <ActionReason reason={reason} />}
          </span>
        ) : null}
      </span>
    </label>
  );
}
