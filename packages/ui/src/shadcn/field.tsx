import type { TranslatedText } from '@raylinea/contracts';
import { cn } from './cn';

/** The words over a field; every field's stand the same way from its box. */
export const FIELD_LABEL = 'mb-1.5 block text-xs leading-5 font-medium text-muted-foreground';

/** The line under a field: a help line, or what is wrong and how to put it right. */
export function FieldNote({
  id,
  error = false,
  children,
}: {
  /** What the field's `aria-describedby` names. */
  id: string;
  error?: boolean;
  children: TranslatedText;
}) {
  return (
    <p
      id={id}
      data-slot="field-note"
      className={cn('mx-0 mt-1.5 mb-0 text-xs text-muted-foreground', error && 'text-destructive')}
    >
      {children}
    </p>
  );
}
