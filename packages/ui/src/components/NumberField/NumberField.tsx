import type { CSSProperties } from 'react';
import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { FieldLabel } from '../../shadcn/field';
import { useNumberField } from './NumberField.state';
import type { NumberFieldProps } from './NumberField.types';
import { NumberFieldBox } from './NumberFieldBox';
import { NumberFieldNote, numberNote } from './NumberFieldNote';

interface WebNumberFieldProps extends NumberFieldProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * A typed figure, committed once: on blur or Enter, never per keystroke unless the caller asks for
 * `commits="as-typed"`. An empty or unreadable one never commits — the last good figure returns — and
 * Escape gives the edit up.
 *
 * Money is not a dimension: `outOfRange="refuse"` writes nothing and says why, and `currency` drops
 * the − and +.
 */
export function NumberField(props: WebNumberFieldProps) {
  const {
    words,
    focusRequest,
    label,
    labelSpokenOnly = false,
    ariaLabel,
    unit,
    hint,
    disabled = false,
    density = 'expressive',
    currency = false,
    error,
    className,
    style,
  } = props;
  const id = useId();
  const { draft, showSteppers, danger } = useNumberField(props);
  const note = numberNote({
    refusal: draft.refusal,
    refusalWhy: props.refusalWhy,
    error,
    correction: draft.correction,
    hint,
  });

  return (
    <div className={cn('min-w-0', className)} style={style}>
      {label === undefined ? null : (
        <FieldLabel htmlFor={id} spokenOnly={labelSpokenOnly}>
          {label}
        </FieldLabel>
      )}
      <NumberFieldBox
        id={id}
        draft={draft}
        steppers={showSteppers}
        density={density}
        disabled={disabled}
        signed={props.min !== undefined && props.min < 0}
        danger={danger}
        label={label}
        ariaLabel={label === undefined ? ariaLabel : undefined}
        unit={unit}
        currency={currency}
        focusRequest={focusRequest}
        words={words}
        describedBy={note === null ? undefined : `${id}-note`}
      />
      {note === null ? null : <NumberFieldNote id={`${id}-note`} note={note} />}
    </div>
  );
}
