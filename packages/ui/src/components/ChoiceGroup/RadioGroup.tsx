import { useId } from 'react';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { RadioGroup as BaseRadioGroup, Radio } from '../../shadcn/radio-group';
import type { RadioGroupProps } from './ChoiceGroup.types';
import { ChoiceRow } from './ChoiceRow';

export function RadioGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  helper,
  error,
}: RadioGroupProps<Value>) {
  const id = useId();
  return (
    <div className="min-w-0">
      <span id={`${id}-label`} className={FIELD_LABEL}>
        {label}
      </span>
      <BaseRadioGroup
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
        aria-invalid={error === undefined ? undefined : true}
      >
        {options.map((option) => (
          <ChoiceRow
            key={option.value}
            choice={option}
            off={disabled}
            control={(names) => (
              <Radio
                {...names}
                value={option.value}
                disabled={option.disabled}
                className={error === undefined ? undefined : 'inset-ring-destructive'}
              />
            )}
          />
        ))}
      </BaseRadioGroup>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
