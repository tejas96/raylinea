import { useT } from '@raylinea/i18n/react';
import { useId } from 'react';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import type { OpenerProps } from '../../shadcn/opener';
import { useFormat } from '../LanguageProvider/use-format';
import type { DatePickerProps } from './DatePicker.types';
import { DateTrigger } from './DateTrigger';

interface DateFieldProps extends Omit<DatePickerProps, 'onChange'> {
  readonly open: boolean;
  readonly opener: OpenerProps;
}

/** The field round the calendar's button: the same before and after the calendar is there. */
export function DateField({
  value,
  label,
  disabled = false,
  helper,
  error,
  open,
  opener,
}: DateFieldProps) {
  const t = useT();
  const market = useFormat();
  const own = useId();
  const id = opener.id ?? own;
  return (
    <div className="min-w-0">
      {label === undefined ? null : (
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </span>
      )}
      <DateTrigger
        id={id}
        shown={value === undefined || value === '' ? null : market.date(value)}
        placeholder={t('date.select')}
        labelled={label !== undefined}
        noted={(error ?? helper) !== undefined}
        wrong={error !== undefined}
        {...{ open, disabled, opener }}
      />
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
