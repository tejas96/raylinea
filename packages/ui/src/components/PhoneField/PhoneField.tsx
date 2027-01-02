// biome-ignore-all lint/a11y/noAutofocus: `autoFocus` is the caller's contract (`.types.ts`): a screen where the number is the one task.

import { phoneBoxCode, phoneFieldE164Of } from '@raylinea/domain';
import type { CSSProperties } from 'react';
import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '../../shadcn/cn';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import { InputAddon, InputBox, InputControl } from '../../shadcn/input';
import { useFormat } from '../LanguageProvider/use-format';
import type { PhoneFieldProps } from './PhoneField.types';

interface WebPhoneFieldProps extends PhoneFieldProps {
  className?: string;
  style?: CSSProperties;
}
/**
 * A phone number, entered. The dial code is a FIXED PREFIX beside the digits rather than characters
 * inside them: a person typing their own number does not type their country's code, and a code that
 * can be edited is a code that can be deleted. A number from abroad is typed with its `+`, and then
 * its own code stands there instead.
 *
 * `value` and `onChange` are E.164 both ways, so a caller stores exactly what it is given.
 */
export function PhoneField({
  label,
  value = '',
  onChange,
  density = 'expressive',
  error,
  helper,
  disabled = false,
  readOnly = false,
  announceError = false,
  autoFocus = false,
  id,
  ref,
  className,
  style,
}: WebPhoneFieldProps) {
  const mkt = useFormat();
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = `${fieldId}-note`;
  const dialCode = phoneBoxCode(mkt.pack, value);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), []);

  /* On a server-rendered page the HTML's own `autofocus` focuses the input before React hydrates
     it, so React never hears that focus: without this read the caret sits in a field that draws no
     ring. */
  useEffect(() => {
    if (inputRef.current !== null && inputRef.current === document.activeElement) setFocused(true);
  }, []);

  /* The box shows the NATIONAL number, grouped; the caller holds E.164. Splitting here rather than
     in the caller is what stops two screens grouping one number two ways. */
  const shown = mkt.phone(value, { nsn: true });

  return (
    <div className={cn('min-w-0', className)} style={style}>
      <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
      <InputBox
        // A number with its code is written from left to right in every language.
        dir="ltr"
        focused={focused}
        tone={error === undefined ? 'none' : 'error'}
        disabled={disabled}
        density={density}
      >
        {/* Not said here: the whole number, code first, is said once under the field. */}
        {dialCode === null ? null : <InputAddon aria-hidden="true">{dialCode}</InputAddon>}
        <InputControl
          ref={inputRef}
          id={fieldId}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={shown}
          disabled={disabled}
          readOnly={readOnly}
          autoFocus={autoFocus}
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={(error ?? helper) === undefined ? undefined : noteId}
          onChange={(event) => onChange?.(phoneFieldE164Of(mkt.pack, event.target.value, value))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </InputBox>
      <FieldMessage id={noteId} error={error} helper={helper} announce={announceError} />
      <span className="rl-spoken-only">{mkt.phone(value)}</span>
    </div>
  );
}
