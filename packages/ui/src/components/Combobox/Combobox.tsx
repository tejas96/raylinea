import { useT } from '@raylinea/i18n/react';
import { useState } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { ClearPress } from '../../shadcn/clear-press';
import {
  Combobox as BaseCombobox,
  ComboboxBox,
  ComboboxInput,
  ComboboxOpener,
} from '../../shadcn/combobox';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import type { ComboboxOption, ComboboxProps } from './Combobox.types';
import { ComboboxRows } from './ComboboxRows';
import { useComboboxField } from './use-combobox-field';
import { isAdd } from './use-options';

/**
 * The same object for as long as it is the same option. Base UI takes a new one for a new choice and
 * puts its name over what is being typed, and a caller may build it anew on each render.
 */
function useSteady(value: ComboboxOption | null): ComboboxOption | null {
  const [held, setHeld] = useState(value);
  if (held?.value === value?.value && held?.label === value?.label) return held;
  setHeld(value);
  return value;
}

export function Combobox({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  focusRequest,
  canClear = true,
  ...shared
}: ComboboxProps) {
  const t = useT();
  const { add } = shared;
  const { id, input, root, box, field, list, note } = useComboboxField({ ...shared, disabled });
  useFocusRequest(input, focusRequest);
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <BaseCombobox
        {...root}
        value={useSteady(value)}
        onValueChange={(next) => {
          if (next !== null && isAdd(next)) add?.onAdd(next.label);
          else onChange(next);
        }}
      >
        <ComboboxBox {...box}>
          <ComboboxInput {...field} placeholder={placeholder} />
          <ClearPress
            label={value === null || disabled || !canClear ? undefined : t('combobox.clear')}
            onPress={() => {
              onChange(null);
              input.current?.focus({ preventScroll: true });
            }}
          />
          <ComboboxOpener aria-label={t('combobox.open')} />
        </ComboboxBox>
        <ComboboxRows {...list} />
      </BaseCombobox>
      <FieldMessage {...note} />
    </div>
  );
}
