import { useT } from '@raylinea/i18n/react';
import { useState } from 'react';
import { Glide } from '../../shadcn/glide';
import { PopoverTitle } from '../../shadcn/popover';
import { Press } from '../../shadcn/press';
import type { DateRange, DateRangePickerProps, DateRangePreset, ISODate } from './DatePicker.types';
import { between, RangeCalendar } from './RangeCalendar';

type ChoicesProps = Omit<DateRangePickerProps, 'label' | 'inBar' | 'disabled' | 'helper' | 'error'>;

/** The ranges by name, and the calendar for any other. */
export function RangeChoices({ value, onChange, presets = [], min, max }: ChoicesProps) {
  const t = useT();
  const [first, setFirst] = useState<ISODate | null>(null);
  return (
    <div className="flex max-md:flex-col">
      {presets.length === 0 ? null : (
        <div className="flex shrink-0 gap-0.5 border-0 border-solid border-border p-2 max-md:overflow-x-auto max-md:border-b md:min-w-36 md:flex-col md:border-e">
          {presets.map((preset) => (
            <Preset
              key={preset.key}
              preset={preset}
              // With a first day in hand, no range is chosen yet.
              chosen={first === null && isSame(preset.range, value)}
              onPick={onChange}
            />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2 p-3">
        <PopoverTitle aria-live="polite" className="px-2 pt-1 text-muted-foreground">
          {first === null ? t('date.firstDay') : t('date.lastDay')}
        </PopoverTitle>
        <RangeCalendar
          {...{ value, first, min, max }}
          onPick={(day) => {
            if (first === null) setFirst(day);
            else onChange(between(first, day));
          }}
        />
      </div>
    </div>
  );
}

const isSame = (one: DateRange | null, other: DateRange | null) =>
  one?.from === other?.from && one?.to === other?.to;

function Preset({
  preset: { label, range },
  chosen,
  onPick,
}: {
  preset: DateRangePreset;
  chosen: boolean;
  onPick: (range: DateRange | null) => void;
}) {
  return (
    <Press
      aria-pressed={chosen}
      className="relative isolate flex min-h-touch shrink-0 cursor-pointer items-center rounded-md px-2.5 text-start text-sm whitespace-nowrap text-foreground transition-colors hover:not-aria-pressed:bg-accent aria-pressed:font-medium"
      onClick={() => onPick(range)}
    >
      {chosen ? <Glide id="date-range-preset" className="-z-1 rounded-md bg-muted" /> : null}
      {label}
    </Press>
  );
}
