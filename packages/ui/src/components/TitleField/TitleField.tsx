import { useId, useRef } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { cn } from '../../shadcn/cn';
import { FieldMessage } from '../../shadcn/field';
import type { TitleFieldProps } from './TitleField.types';

/** As tall as its words. Enter ends the change: a title has no second line of its own. */
export function TitleField({ label, value, onChange, error, focusRequest }: TitleFieldProps) {
  const id = useId();
  const control = useRef<HTMLTextAreaElement>(null);
  useFocusRequest(control, focusRequest);
  return (
    <div className="min-w-0">
      <textarea
        ref={control}
        id={id}
        rows={1}
        value={value}
        aria-label={label}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : `${id}-note`}
        className={cn(
          '-mx-2 block field-sizing-content w-[calc(100%+--spacing(2))] resize-none rounded-md border-0 bg-transparent px-2 py-0 font-heading text-lg font-medium text-pretty text-foreground transition-colors hover:bg-muted focus-visible:bg-muted',
          error === undefined ? undefined : 'ring-2 ring-destructive',
        )}
        onChange={(event) => onChange(event.target.value.replaceAll('\n', ' '))}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
      <FieldMessage id={`${id}-note`} helper={undefined} error={error} />
    </div>
  );
}
