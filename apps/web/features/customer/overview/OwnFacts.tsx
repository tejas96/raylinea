'use client';
import type { OwnFieldRead, TranslatedText } from '@raylinea/contracts';
import { OWN_TEXT_MAX } from '@raylinea/domain';
import {
  DatePicker,
  type Fact,
  Input,
  NumberField,
  RadioGroup,
  Select,
  useFormat,
} from '@raylinea/ui';
import { useMoment } from '../../shared';
import { useT } from '../words';
import type { OwnValue, SaleFormState } from './use-sale-form';

/** The fields that the company added for itself, each by its kind. */
export function useOwnFacts(form: SaleFormState, fields: readonly OwnFieldRead[]): readonly Fact[] {
  const t = useT();
  const format = useFormat();
  const { dayOf } = useMoment();
  const { own } = form.value;
  const saidOf = ({ id, kind }: OwnFieldRead) => {
    const value = own[id] ?? null;
    if (value === null || value === '') return null;
    if (kind === 'yesNo') return value === true ? t('ownField.yes') : t('ownField.no');
    if (kind === 'date') return dayOf(String(value));
    return typeof value === 'number' ? format.number(value) : String(value);
  };
  return fields.map((field) => ({
    key: `own:${field.id}`,
    label: t('customer.ownName', { name: field.name }),
    value: saidOf(field),
    field: (done) => (
      <OwnInput
        field={field}
        value={own[field.id] ?? null}
        onChange={(value) => {
          form.set({ own: { ...own, [field.id]: value } });
          if (ONE_PRESS.has(field.kind)) done();
        }}
      />
    ),
  }));
}

/** Chosen with one press, and not typed. */
const ONE_PRESS: ReadonlySet<OwnFieldRead['kind']> = new Set(['choice', 'yesNo', 'date']);

interface OwnInputProps {
  readonly field: OwnFieldRead;
  readonly value: OwnValue;
  readonly onChange: (value: OwnValue) => void;
}

function OwnInput({ field: { name, kind, options }, value, onChange }: OwnInputProps) {
  const t = useT();
  const label = t('customer.ownName', { name });
  if (kind === 'number') {
    return (
      <NumberField
        label={label}
        commits="as-typed"
        value={typeof value === 'number' ? value : undefined}
        onCommit={onChange}
        onClear={() => onChange(null)}
      />
    );
  }
  if (kind === 'date') {
    return (
      <DatePicker
        label={label}
        far
        value={typeof value === 'string' ? value : undefined}
        onChange={onChange}
      />
    );
  }
  if (kind === 'choice') {
    return (
      <Select
        label={label}
        startsOpen
        value={typeof value === 'string' ? value : undefined}
        onChange={onChange}
        options={[...options]}
      />
    );
  }
  if (kind === 'yesNo') {
    return (
      <YesNo label={label} value={typeof value === 'boolean' ? value : null} onChange={onChange} />
    );
  }
  return (
    <Input
      label={label}
      value={typeof value === 'string' ? value : ''}
      maxLength={OWN_TEXT_MAX}
      onChange={(typed) => onChange(typed === '' ? null : typed)}
    />
  );
}

interface YesNoProps {
  readonly label: TranslatedText;
  readonly value: boolean | null;
  readonly onChange: (value: boolean) => void;
}

export function YesNo({ label, value, onChange }: YesNoProps) {
  const t = useT();
  return (
    <RadioGroup
      label={label}
      value={value === null ? null : value ? 'yes' : 'no'}
      onChange={(answer) => onChange(answer === 'yes')}
      options={[
        { value: 'yes', label: t('ownField.yes') },
        { value: 'no', label: t('ownField.no') },
      ]}
    />
  );
}
