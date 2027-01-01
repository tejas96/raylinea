import { useT } from '@raylinea/i18n/react';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { FieldLabel, FieldMessage, FieldNote } from '../../shadcn/field';
import { InputBox, InputControl } from '../../shadcn/input';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import type { PasswordFieldProps } from './PasswordField.types';

/**
 * A password: hidden as it is typed, shown by its eye, with a word while Caps Lock is on. Enter sends
 * the form that holds it.
 */
export function PasswordField({
  label,
  value,
  onChange,
  isNew = false,
  name = 'password',
  maxLength,
  error,
  helper,
  labelEnd,
  disabled = false,
  focusRequest,
}: PasswordFieldProps) {
  const t = useT();
  const id = useId();
  const noteId = `${id}-note`;
  const capsId = `${id}-caps`;
  const control = useRef<HTMLInputElement>(null);
  useFocusRequest(control, focusRequest);
  const [focus, setFocus] = useState(false);
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const readCaps = (event: KeyboardEvent) => setCaps(event.getModifierState('CapsLock'));
  const warns = caps && focus;
  const described = [(error ?? helper) === undefined ? null : noteId, warns ? capsId : null].filter(
    (each) => each !== null,
  );

  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id} end={labelEnd}>
        {label}
      </FieldLabel>
      <InputBox
        focused={focus}
        tone={error === undefined ? 'none' : 'error'}
        disabled={disabled}
        density="expressive"
        className="pe-1"
      >
        <InputControl
          ref={control}
          id={id}
          name={name}
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={described.length === 0 ? undefined : described.join(' ')}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onKeyDown={readCaps}
          onKeyUp={readCaps}
        />
        <IconButton
          variant="ghost"
          size={32}
          label={shown ? t('password.hide') : t('password.show')}
          disabled={disabled}
          onClick={() => setShown((now) => !now)}
        >
          <ShellGlyph name={shown ? 'eye-off' : 'eye'} size="sm" tone="current" />
        </IconButton>
      </InputBox>
      <FieldMessage id={noteId} error={error} helper={helper} announce />
      {warns ? (
        <FieldNote id={capsId} tone="notice" role="status">
          {t('password.capsLock')}
        </FieldNote>
      ) : null}
    </div>
  );
}
