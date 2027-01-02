import type { TranslatedText } from '@raylinea/contracts';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';

/** The words over a field; every field's stand the same way from its box. */
export const FIELD_LABEL = 'mb-1.5 block text-sm font-medium text-muted-foreground';

/** A field's name over its box, or only said, where the row or the column draws it already. */
export function FieldLabel({
  htmlFor,
  spokenOnly = false,
  end,
  children,
}: {
  htmlFor: string;
  spokenOnly?: boolean;
  /** At the end of the same line, outside the label: a link that helps with this field. */
  end?: ReactNode;
  children: TranslatedText;
}) {
  const label = (
    <label htmlFor={htmlFor} className={spokenOnly ? 'rl-spoken-only' : FIELD_LABEL}>
      {children}
    </label>
  );
  if (end === undefined) return label;
  return (
    <div className="flex items-baseline justify-between gap-3">
      {label}
      {end}
    </div>
  );
}

/** A help line, what is wrong and how to put it right, or what the field did with the value. */
export type FieldNoteTone = 'help' | 'error' | 'notice';

const NOTE_INK: Record<FieldNoteTone, string> = {
  help: 'text-muted-foreground',
  error: 'text-destructive',
  notice: 'text-warning',
};

/** The line under a field. A new kind of line slides in from the box; one that is reworded stays. */
export function FieldNote({
  tone = 'help',
  className,
  children,
  ...props
}: Omit<ComponentProps<'p'>, 'children' | 'id'> & {
  /** What the field's `aria-describedby` names. */
  id: string;
  tone?: FieldNoteTone;
  children: ReactNode;
}) {
  return (
    <p
      key={tone}
      data-slot="field-note"
      data-tone={tone}
      className={cn(
        'mx-0 mt-1.5 mb-0 text-xs text-pretty transition-[opacity,translate] starting:-translate-y-1 starting:opacity-0',
        NOTE_INK[tone],
        className,
      )}
      {...props}
    >
      {children}
    </p>
  );
}

/** The one line under a field: what is wrong, else the help; nothing while it has neither. */
export function FieldMessage({
  id,
  error,
  helper,
  announce = false,
}: {
  id: string;
  error: TranslatedText | undefined;
  helper: TranslatedText | undefined;
  /** The error is said as it appears, for one that comes from what the person just did. */
  announce?: boolean;
}) {
  const note = error ?? helper;
  if (note === undefined) return null;
  return (
    <FieldNote
      id={id}
      tone={error === undefined ? 'help' : 'error'}
      role={announce && error !== undefined ? 'alert' : undefined}
    >
      {note}
    </FieldNote>
  );
}
