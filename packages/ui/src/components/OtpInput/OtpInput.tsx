// biome-ignore-all lint/a11y/noAutofocus: `autoFocus` is the caller's contract (`.types.ts`) — the
// code screen exists to receive a code and has nothing else on it to focus.

import { westernDigits } from '@raylinea/domain';
import type { ClipboardEvent, CSSProperties } from 'react';
import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import { InputOTP } from '../../shadcn/input-otp';
import type { OtpInputProps } from './OtpInput.types';

interface WebOtpInputProps extends OtpInputProps {
  className?: string;
  style?: CSSProperties;
}

/** What is typed or pasted, as 0 to 9: a space, a dash or a word round the code is dropped. */
const digitsOf = (typed: string): string => westernDigits(typed).replace(/\D/g, '');

/**
 * The code a person was sent, a box for each digit. A pasted code fills them all, and so does one the
 * phone offers from its message.
 */
export function OtpInput({
  length = 6,
  value = '',
  onChange,
  onSubmit,
  label,
  helper,
  error,
  disabled = false,
  readOnly = false,
  busy = false,
  autoFocus = false,
  className,
  style,
}: WebOtpInputProps) {
  const id = useId();
  const held = readOnly || busy;
  /* Ahead of the library's own paste, which writes over a read-only code, and puts a whole new code
     into the last box alone when the boxes are full. A part of a code is left to it. */
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const code = digitsOf(event.clipboardData.getData('text/plain'));
    if (!held && code.length < length) return;
    event.preventDefault();
    event.stopPropagation();
    if (!held) onChange?.(code.slice(0, length));
  };
  return (
    <div className={cn('min-w-0', className)} style={style}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputOTP
        id={id}
        maxLength={length}
        value={value}
        onChange={(next) => onChange?.(digitsOf(next))}
        onPasteCapture={paste}
        pasteTransformer={digitsOf}
        inputMode="numeric"
        tone={error === undefined ? 'none' : 'error'}
        disabled={disabled}
        readOnly={held}
        autoFocus={autoFocus}
        aria-busy={busy ? true : undefined}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || onSubmit === undefined) return;
          event.preventDefault();
          onSubmit();
        }}
      />
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
