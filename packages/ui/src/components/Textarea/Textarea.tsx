import type { CSSProperties } from 'react';
import { useId, useRef, useState } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { cn } from '../../shadcn/cn';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import { Textarea as BaseTextarea } from '../../shadcn/textarea';
import { type CountLevel, countLevel, countText } from './Textarea.logic';
import type { TextareaProps } from './Textarea.types';

interface WebTextareaProps extends TextareaProps {
  className?: string;
  style?: CSSProperties;
}

const COUNT_INK: Record<CountLevel, string> = {
  ok: 'text-placeholder',
  near: 'text-warning',
  full: 'text-destructive',
};

/** A field of several lines, which grows with its words. Near `maxLength` it counts them. */
export function Textarea({
  value,
  onChange,
  onLeave,
  label,
  labelSpokenOnly = false,
  placeholder,
  rows = 4,
  maxLength,
  disabled = false,
  helper,
  error,
  name,
  focusRequest,
  className,
  style,
}: WebTextareaProps) {
  const id = useId();
  const control = useRef<HTMLTextAreaElement>(null);
  useFocusRequest(control, focusRequest);
  const [focused, setFocused] = useState(false);
  const length = (value ?? '').length;

  return (
    <div className={cn('min-w-0', className)} style={style}>
      {label === undefined ? null : (
        <FieldLabel htmlFor={id} spokenOnly={labelSpokenOnly}>
          {label}
        </FieldLabel>
      )}
      <BaseTextarea
        ref={control}
        id={id}
        name={name}
        value={value}
        rows={rows}
        placeholder={placeholder}
        focused={focused}
        tone={error === undefined ? 'none' : 'error'}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
        onChange={(event) => onChange?.(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onLeave?.();
        }}
      />
      <div className="flex items-baseline justify-between gap-3">
        <FieldMessage id={`${id}-note`} error={error} helper={helper} />
        {maxLength === undefined || countLevel(length, maxLength) === 'ok' ? null : (
          <span
            className={cn(
              'ms-auto mt-1.5 text-xs tabular-nums transition-colors',
              COUNT_INK[countLevel(length, maxLength)],
            )}
          >
            {countText(length, maxLength)}
          </span>
        )}
      </div>
    </div>
  );
}
