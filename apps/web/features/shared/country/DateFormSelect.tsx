'use client';
import { useDateForms } from '@raylinea/data/react';
import type { DateForm, FormatPack } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { createFormat, Select } from '@raylinea/ui';

/** A day whose parts nobody takes for each other. */
const SAMPLE = '2026-12-31';

interface DateFormSelectProps {
  readonly value: string;
  readonly onChange: (form: DateForm) => void;
  readonly formats: FormatPack;
  /** The label stands beside it already. */
  readonly isBare?: boolean;
}

/** The ways to write a date, each as it looks. */
export function DateFormSelect({ value, onChange, formats, isBare = false }: DateFormSelectProps) {
  const { t, language } = useReader();
  const forms = useDateForms(formats);
  const name = t('field.dateForm');
  return (
    <Select
      {...(isBare ? { ariaLabel: name, density: 'functional' as const } : { label: name })}
      value={value}
      onChange={(next) => {
        const chosen = forms.find(({ form }) => form === next);
        if (chosen !== undefined) onChange(chosen.form);
      }}
      options={forms.map((each) => ({
        value: each.form,
        label: createFormat(each.formats, language).date(SAMPLE),
      }))}
    />
  );
}
