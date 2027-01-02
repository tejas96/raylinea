import type { ComponentProps } from 'react';
import { type FieldBoxState, fieldBox } from '../primitives/FieldBox';
import { cn } from './cn';

/** The box of a field on one line: its input, and what stands beside it. */
export function InputBox({
  focused,
  tone,
  disabled,
  density,
  className,
  ...props
}: Omit<ComponentProps<'div'>, keyof FieldBoxState> & FieldBoxState) {
  return (
    <div
      data-slot="input-box"
      className={cn(
        'flex shrink-0 items-center gap-2 px-3',
        density === 'functional' ? 'h-control-sm' : 'h-control',
        className,
      )}
      {...fieldBox({ focused, tone, disabled, density })}
      {...props}
    />
  );
}

/**
 * The input in an `InputBox`. It is as tall as the box, and it runs under the box's own padding at an
 * end where nothing stands beside it, so a press anywhere in the box lands in it.
 */
export function InputControl({ className, dir, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      dir={dir}
      className={cn(
        'w-full min-w-0 flex-1 self-stretch rounded-md bg-transparent p-0 text-ellipsis text-field text-foreground tabular-nums outline-none! first:-ms-2.5 first:ps-2.5 last:-me-2.5 last:pe-2.5 off:cursor-not-allowed',
        // What every language writes from left to right still stands at the start of the box.
        dir === 'ltr' && 'rtl:text-end',
        className,
      )}
      {...props}
    />
  );
}

/** Quiet words beside the input that are part of its value: a unit, a dial code, a currency. */
export function InputAddon({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="input-addon"
      className={cn(
        'shrink-0 text-field whitespace-nowrap text-muted-foreground tabular-nums',
        className,
      )}
      {...props}
    />
  );
}
