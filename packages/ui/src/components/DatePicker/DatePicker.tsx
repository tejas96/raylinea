import { useT } from '@raylinea/i18n/react';
import { useId, useRef, useState } from 'react';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { Popover, PopoverContent } from '../../shadcn/popover';
import { useFormat } from '../LanguageProvider/use-format';
import { Calendar } from './Calendar';
import type { DatePickerProps } from './DatePicker.types';
import { DateTrigger, dayInHand } from './DateTrigger';

/**
 * A field that opens the calendar over the page. The date it shows is the active market's — "12 Mar
 * 2026" in one, that market's own order and language in another. A date chosen closes it.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  label,
  disabled = false,
  helper,
  error,
  far,
}: DatePickerProps) {
  const t = useT();
  const mkt = useFormat();
  const id = useId();
  const [open, setOpen] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  const chosen = value === undefined || value === '' ? undefined : value;
  return (
    <div className="min-w-0">
      {label === undefined ? null : (
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </span>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <DateTrigger
          id={id}
          shown={chosen === undefined ? null : mkt.date(chosen)}
          placeholder={t('date.select')}
          labelled={label !== undefined}
          noted={(error ?? helper) !== undefined}
          wrong={error !== undefined}
          {...{ open, disabled }}
        />
        <PopoverContent
          align="start"
          aria-label={label ?? t('date.choose')}
          initialFocus={() => dayInHand(calendar.current)}
        >
          <div ref={calendar} className="p-3">
            <Calendar
              {...{ value, min, max, far }}
              onChange={(next) => {
                onChange(next);
                setOpen(false);
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
