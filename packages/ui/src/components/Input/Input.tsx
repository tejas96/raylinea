import type { CSSProperties, KeyboardEvent } from 'react';
import { useId, useRef } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { cn } from '../../shadcn/cn';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import { InputBox, InputControl } from '../../shadcn/input';
import { useCommitDraft } from './commit-draft';
import { EXACT_INPUT, type InputProps, type InputType } from './Input.types';

/** Kinds the browser has no `type` for: a text field, whose words reach the caller whole. */
const TYPED_AS_TEXT: ReadonlySet<InputType> = new Set(['handle', 'decimal', 'coordinate']);

interface WebInputProps extends InputProps {
  className?: string;
  /** Lands on the column that holds the label, the box and the note. */
  style?: CSSProperties;
}

/**
 * A field of words on one line. A number belongs to `NumberField`, which clamps, refuses and rounds.
 *
 * With `commitOnBlur` it keeps its own draft and tells `onCommit` once, on blur or Enter; an empty one
 * restores the last value, and Escape gives the edit up.
 */
export function Input({
  label,
  name,
  autoComplete,
  inputMode,
  labelSpokenOnly = false,
  value,
  maxLength,
  onChange,
  placeholder,
  type = 'text',
  density = 'expressive',
  error,
  helper,
  disabled = false,
  leading = null,
  trailing = null,
  commitOnBlur = false,
  onCommit,
  onClear,
  focusRequest,
  selectOnFocus = false,
  id,
  className,
  style,
}: WebInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = `${fieldId}-note`;
  const control = useRef<HTMLInputElement>(null);
  useFocusRequest(control, focusRequest);
  const { focus, setFocus, commit, cancel, shown, change, leave } = useCommitDraft(
    value,
    commitOnBlur,
    onCommit,
    onChange,
    onClear,
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape') {
      cancel();
      event.currentTarget.blur();
    }
  };

  return (
    <div className={cn('min-w-0', className)} style={style}>
      {label === undefined ? null : (
        <FieldLabel htmlFor={fieldId} spokenOnly={labelSpokenOnly}>
          {label}
        </FieldLabel>
      )}
      <InputBox
        focused={focus}
        tone={error === undefined ? 'none' : 'error'}
        disabled={disabled}
        density={density}
      >
        {leading}
        <InputControl
          ref={control}
          id={fieldId}
          type={TYPED_AS_TEXT.has(type) ? 'text' : type}
          // A number takes the decimal pad on a phone's browser:
          // digits and a point, never the symbols keyboard that `type="number"` alone brings.
          inputMode={type === 'number' || type === 'decimal' ? 'decimal' : inputMode}
          name={name}
          autoComplete={autoComplete}
          dir={EXACT_INPUT.has(type) ? 'ltr' : undefined}
          autoCapitalize={EXACT_INPUT.has(type) ? 'off' : undefined}
          spellCheck={EXACT_INPUT.has(type) ? false : undefined}
          placeholder={placeholder}
          disabled={disabled}
          value={shown}
          maxLength={maxLength}
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={(error ?? helper) === undefined ? undefined : noteId}
          onChange={(event) => change(event.target.value)}
          onFocus={(event) => {
            setFocus(true);
            if (!selectOnFocus) return;
            // A range, where the kind takes one: an iPhone's `select()` alone can leave the caret at the end.
            const field = event.currentTarget;
            if (field.selectionStart === null) field.select();
            else field.setSelectionRange(0, field.value.length);
          }}
          onBlur={leave}
          onKeyDown={commitOnBlur ? handleKeyDown : undefined}
        />
        {trailing}
      </InputBox>
      <FieldMessage id={noteId} error={error} helper={helper} />
    </div>
  );
}
