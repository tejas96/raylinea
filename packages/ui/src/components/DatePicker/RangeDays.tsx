import { useT } from '@raylinea/i18n/react';
import { useId } from 'react';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import type { OpenerProps } from '../../shadcn/opener';
import { QuestionToggle } from '../FilterBar/QuestionToggle';
import { TakeOff } from '../FilterBar/TakeOff';
import { useFormat } from '../LanguageProvider/use-format';
import type { DateRangePickerProps } from './DatePicker.types';
import { DateTrigger } from './DateTrigger';

interface RangeDaysProps extends Omit<DateRangePickerProps, 'presets' | 'min' | 'max'> {
  readonly open: boolean;
  readonly opener: OpenerProps;
}

/** The field round the calendar's button: the same before and after the calendar is there. */
export function RangeDays({
  label,
  value,
  disabled = false,
  helper,
  error,
  onChange,
  inBar = false,
  open,
  opener,
}: RangeDaysProps) {
  const t = useT();
  const format = useFormat();
  const own = useId();
  const id = opener.id ?? own;
  const shown = value === null ? null : format.dateRange(value.from, value.to);
  if (!inBar) {
    return (
      <div className="min-w-0">
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </span>
        <DateTrigger
          id={id}
          shown={shown}
          placeholder={t('date.selectRange')}
          labelled
          noted={(error ?? helper) !== undefined}
          wrong={error !== undefined}
          {...{ open, disabled, opener }}
        />
        <FieldMessage id={`${id}-note`} error={error} helper={helper} />
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <div className="relative">
        <QuestionToggle {...opener} id={id} question={label} answer={shown} />
        {value === null ? null : (
          <TakeOff
            label={t('filter.takeOff', { filter: label })}
            onPress={() => {
              onChange(null);
              // The cross goes with the days, and the keyboard stays at the question.
              document.getElementById(id)?.focus({ preventScroll: true });
            }}
          />
        )}
      </div>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
