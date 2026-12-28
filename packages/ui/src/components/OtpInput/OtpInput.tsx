// biome-ignore-all lint/a11y/noAutofocus: `autoFocus` is the caller's contract (.d.ts) — the
// code screen exists to receive a code and has nothing else on it to focus.

import type { CSSProperties, KeyboardEvent } from 'react';
import { useId, useRef, useState } from 'react';
import { classNames } from '../../primitives/class-names';
import { fieldBox } from '../../primitives/FieldBox';
import { applyOtpEdit, erasedOtp, type OtpEdit, otpDigits, typedOtp } from './OtpInput.logic';
import type { OtpInputProps } from './OtpInput.types';

interface WebOtpInputProps extends OtpInputProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * OtpInput — the login/verification code field. Digits in separate 48px boxes,
 * auto-advance, backspace steps back, arrow keys move, and pasting the whole code fills every
 * box (the path a rep actually uses when the SMS is on the same phone).
 */
export function OtpInput({
  length = 6,
  value = '',
  onChange,
  onComplete,
  onSubmit,
  label,
  helper,
  error,
  words,
  disabled = false,
  readOnly = false,
  busy = false,
  autoFocus = false,
  className,
  style,
}: WebOtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  /* Which cell holds the caret. The ring follows it from state, never from :focus, so FieldBox
     decides the ring the same way for every field. */
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const autoId = useId();
  const slots = otpDigits(value, length).map((char, index) => ({
    key: `${autoId}-${index}`,
    index,
    char,
  }));

  const focusBox = (index: number) => refs.current[index]?.focus();
  const apply = (edit: OtpEdit | null) =>
    applyOtpEdit(edit, length, { onChange, onComplete }, focusBox);

  const onCharChange = (i: number, raw: string) => apply(typedOtp(value, i, raw, length));

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      apply(erasedOtp(value, i, length));
    } else if (e.key === 'Enter' && onSubmit !== undefined) {
      e.preventDefault();
      onSubmit();
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
  };

  return (
    <div className={classNames('hg-otp', className)} style={style}>
      {label !== undefined ? <div className="hg-otp-label">{label}</div> : null}
      {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset>/<legend> would replace the
          label line the design system draws above the boxes, and this group has no submit
          semantics — role="group" is the exact meaning. */}
      <div
        className="hg-otp-boxes"
        role="group"
        aria-label={label ?? words.code}
        aria-busy={busy ? true : undefined}
      >
        {slots.map((slot) => (
          <span key={slot.key} className="hg-otp-cell">
            <input
              ref={(el) => {
                refs.current[slot.index] = el;
              }}
              className="hg-otp-box"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label={words.digit(slot.index + 1)}
              aria-invalid={error !== undefined ? true : undefined}
              {...fieldBox({
                focused: focusedIndex === slot.index,
                tone: error === undefined ? 'none' : 'error',
                disabled,
                density: 'expressive',
              })}
              maxLength={length}
              disabled={disabled}
              readOnly={readOnly || busy}
              aria-readonly={readOnly || busy ? true : undefined}
              autoFocus={autoFocus && slot.index === 0}
              value={slot.char}
              onChange={(e) => onCharChange(slot.index, e.target.value)}
              onKeyDown={(e) => onKey(slot.index, e)}
              onFocus={(e) => {
                setFocusedIndex(slot.index);
                e.target.select();
              }}
              onBlur={() => setFocusedIndex(null)}
            />
          </span>
        ))}
      </div>
      {helper !== undefined || error !== undefined ? (
        <p className="hg-otp-message" data-error={error !== undefined}>
          {error ?? helper}
        </p>
      ) : null}
    </div>
  );
}
