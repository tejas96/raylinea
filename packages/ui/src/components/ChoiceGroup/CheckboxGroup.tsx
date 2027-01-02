import { useId } from 'react';
import { Checkbox } from '../../shadcn/checkbox';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import type { CheckboxGroupProps } from './ChoiceGroup.types';
import { ChoiceRow } from './ChoiceRow';

export function CheckboxGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
  all,
  disabled = false,
  helper,
  error,
}: CheckboxGroupProps<Value>) {
  const id = useId();
  const chosen = new Set(value);
  const edge = error === undefined ? undefined : 'inset-ring-destructive';
  const keep = (holds: (at: Value) => boolean) =>
    onChange(options.map((option) => option.value).filter(holds));
  // One that is off keeps its answer, whatever the line over them is set to.
  const free = options.filter((option) => option.disabled !== true);
  const ticked = free.filter((option) => chosen.has(option.value)).length;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a box and a legend of its own
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
      className="min-w-0"
    >
      <span id={`${id}-label`} className={FIELD_LABEL}>
        {label}
      </span>
      {all === undefined ? null : (
        <ChoiceRow
          choice={{ label: all }}
          off={disabled || free.length === 0}
          control={(names) => (
            <Checkbox
              {...names}
              checked={free.length > 0 && ticked === free.length}
              indeterminate={ticked > 0 && ticked < free.length}
              disabled={disabled || free.length === 0}
              className={edge}
              onCheckedChange={(next) => {
                const moved = new Set(free.map((option) => option.value));
                keep((at) => (moved.has(at) ? next : chosen.has(at)));
              }}
            />
          )}
        />
      )}
      {options.map((option) => (
        <ChoiceRow
          key={option.value}
          choice={option}
          off={disabled}
          className={all === undefined ? undefined : 'ms-7'}
          control={(names) => (
            <Checkbox
              {...names}
              data-choice={option.value}
              checked={chosen.has(option.value)}
              disabled={disabled || option.disabled}
              aria-invalid={error === undefined ? undefined : true}
              className={edge}
              onCheckedChange={(next) =>
                keep((at) => (at === option.value ? next : chosen.has(at)))
              }
            />
          )}
        />
      ))}
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
