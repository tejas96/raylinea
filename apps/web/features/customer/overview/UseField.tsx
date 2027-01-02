'use client';
import { USE_KINDS } from '@raylinea/domain';
import { NumberField, SegmentedControl, useFormat } from '@raylinea/ui';
import { useT } from '../words';
import { noMonths, type PowerFormState } from './use-power-form';

/** The power that a house uses: of a month, of a year, or of each of the twelve months. What was typed in one stays. */
export function UseField({ form }: { readonly form: PowerFormState }) {
  const t = useT();
  const format = useFormat();
  const { useKind, useAmount, useMonths } = form.value;
  const months = useMonths ?? noMonths();
  const names = format.monthNames('short');
  const label = useKind === 'year' ? t('customer.useYear') : t('customer.useMonth');
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <SegmentedControl
        ariaLabel={t('field.use')}
        value={useKind}
        onChange={(kind) => form.set({ useKind: kind })}
        options={USE_KINDS.map((each) => ({ value: each, label: t(`useKind.${each}`) }))}
      />
      {useKind === 'twelveMonths' ? (
        <div className="grid grid-cols-3 gap-(--sp-2)">
          {names.map((name, month) => (
            <NumberField
              key={name}
              label={t('customer.month', { name })}
              min={0}
              steppers={false}
              commits="as-typed"
              value={months[month] ?? undefined}
              onCommit={(typed) => form.set({ useMonths: months.with(month, typed) })}
              onClear={() => form.set({ useMonths: months.with(month, null) })}
            />
          ))}
        </div>
      ) : (
        <NumberField
          label={label}
          unit="kWh"
          min={0}
          steppers={false}
          commits="as-typed"
          value={useAmount ?? undefined}
          onCommit={(typed) => form.set({ useAmount: typed })}
          onClear={() => form.set({ useAmount: null })}
        />
      )}
    </div>
  );
}
