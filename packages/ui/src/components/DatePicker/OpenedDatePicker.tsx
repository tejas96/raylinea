import { useT } from '@raylinea/i18n/react';
import { useRef, useState } from 'react';
import type { Started } from '../../primitives/late';
import type { OpenerProps } from '../../shadcn/opener';
import { Popover, PopoverContent, PopoverTrigger } from '../../shadcn/popover';
import { DateField } from './DateField';
import type { DatePickerProps } from './DatePicker.types';
import { dayInHand } from './day-in-hand';
import { MonthCalendar } from './MonthCalendar';

/** The field with its calendar, as soon as the calendar's code is there. */
export function OpenedDatePicker({
  onChange,
  min,
  max,
  far,
  startsOpen = false,
  ...field
}: Started<DatePickerProps>) {
  const t = useT();
  const [open, setOpen] = useState(startsOpen);
  const calendar = useRef<HTMLDivElement>(null);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={field.disabled}
        render={(opener: OpenerProps) => <DateField {...field} {...{ open, opener }} />}
      />
      <PopoverContent
        align="start"
        aria-label={field.label ?? t('date.choose')}
        initialFocus={() => dayInHand(calendar.current)}
      >
        <div ref={calendar} className="p-3">
          <MonthCalendar
            {...{ value: field.value, min, max, far }}
            onChange={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
