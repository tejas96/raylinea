import { useRef, useState } from 'react';
import type { Started } from '../../primitives/late';
import type { OpenerProps } from '../../shadcn/opener';
import { Popover, PopoverContent, PopoverTrigger } from '../../shadcn/popover';
import type { DateRangePickerProps } from './DatePicker.types';
import { dayInHand } from './day-in-hand';
import { RangeChoices } from './RangeChoices';
import { RangeDays } from './RangeDays';

/** The field with its calendar, as soon as the calendar's code is there. */
export function OpenedRange({
  presets,
  min,
  max,
  startsOpen = false,
  ...field
}: Started<DateRangePickerProps>) {
  const [open, setOpen] = useState(startsOpen);
  const calendar = useRef<HTMLDivElement>(null);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={field.disabled}
        render={(opener: OpenerProps) => <RangeDays {...field} {...{ open, opener }} />}
      />
      <PopoverContent align="start" initialFocus={() => dayInHand(calendar.current)}>
        {/* Shut, it forgets a first day that got no last one. */}
        <div ref={calendar}>
          <RangeChoices
            {...{ presets, min, max }}
            value={field.value}
            onChange={(next) => {
              field.onChange(next);
              setOpen(false);
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
