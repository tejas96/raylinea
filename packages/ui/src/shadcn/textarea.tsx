import type { ComponentProps } from 'react';
import { type FieldBoxState, fieldBox } from '../primitives/FieldBox';
import { cn } from './cn';

/**
 * A field of several lines. It is `rows` tall and grows with its words, then scrolls; a browser that
 * cannot size a field by its content keeps it at `rows`.
 */
export function Textarea({
  focused,
  tone,
  disabled,
  rows,
  className,
  style,
  ...props
}: Omit<ComponentProps<'textarea'>, keyof FieldBoxState> &
  Omit<FieldBoxState, 'density'> & { rows: number }) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      disabled={disabled}
      className={cn(
        'block field-sizing-content max-h-60 w-full resize-none px-3 py-2 text-field leading-normal text-foreground outline-none! off:cursor-not-allowed',
        className,
      )}
      style={{ minHeight: `calc(${rows}lh + var(--sp-4))`, ...style }}
      {...fieldBox({ focused, tone, disabled, density: 'expressive' })}
      {...props}
    />
  );
}
