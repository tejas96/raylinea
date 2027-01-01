import { useT } from '@raylinea/i18n/react';
import { cn } from '../../shadcn/cn';
import {
  Combobox as BaseCombobox,
  ComboboxBox,
  ComboboxChip,
  ComboboxChips,
  ComboboxInput,
  ComboboxOpener,
} from '../../shadcn/combobox';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import type { MultiComboboxProps } from './Combobox.types';
import { ComboboxRows } from './ComboboxRows';
import { useComboboxField } from './use-combobox-field';
import { isAdd } from './use-options';

export function MultiCombobox({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  ...shared
}: MultiComboboxProps) {
  const t = useT();
  const { add } = shared;
  const { id, root, box, field, list, note } = useComboboxField({ ...shared, disabled });
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <BaseCombobox
        {...root}
        multiple
        value={value}
        onValueChange={(next) => {
          const typed = next.find(isAdd);
          if (typed === undefined) onChange(next);
          else add?.onAdd(typed.label);
        }}
      >
        <ComboboxBox {...box} className="items-start ps-1.5">
          <ComboboxChips className="flex min-w-0 flex-1 flex-wrap items-center gap-1 self-center py-1">
            {value.map((option) => (
              <ComboboxChip
                key={option.value}
                removeLabel={disabled ? undefined : t('common.remove', { name: option.label })}
              >
                {option.label}
              </ComboboxChip>
            ))}
            {/* As wide as what is typed: it goes to a line of its own only when it needs one. */}
            <span
              className={cn(
                'flex h-7 max-w-full min-w-px flex-auto ps-1',
                disabled && value.length > 0 && 'hidden',
              )}
            >
              <ComboboxInput
                {...field}
                className="field-sizing-content w-auto"
                placeholder={value.length === 0 ? placeholder : undefined}
              />
            </span>
          </ComboboxChips>
          <span className="inline-flex h-control shrink-0 items-center">
            <ComboboxOpener aria-label={t('combobox.open')} />
          </span>
        </ComboboxBox>
        <ComboboxRows {...list} />
      </BaseCombobox>
      <FieldMessage {...note} />
    </div>
  );
}
