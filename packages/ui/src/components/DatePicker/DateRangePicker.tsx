import { useT } from '@raylinea/i18n/react';
import { useId, useRef, useState } from 'react';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { Glide } from '../../shadcn/glide';
import { Popover, PopoverContent, PopoverTitle } from '../../shadcn/popover';
import { Press } from '../../shadcn/press';
import { useFormat } from '../LanguageProvider/use-format';
import type { DateRange, DateRangePickerProps, DateRangePreset, ISODate } from './DatePicker.types';
import { DateTrigger, dayInHand } from './DateTrigger';
import { between, RangeCalendar } from './RangeCalendar';

export function DateRangePicker({
  label,
  value,
  disabled = false,
  helper,
  error,
  onChange,
  inBar = false,
  ...choices
}: DateRangePickerProps) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const [open, setOpen] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  return (
    <div className="min-w-0">
      <span id={`${id}-label`} className={inBar ? 'rl-spoken-only' : FIELD_LABEL}>
        {label}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <DateTrigger
          id={id}
          shown={value === null ? null : format.dateRange(value.from, value.to)}
          placeholder={inBar ? label : t('date.selectRange')}
          labelled
          noted={(error ?? helper) !== undefined}
          wrong={error !== undefined}
          {...{ open, disabled }}
        />
        <PopoverContent align="start" initialFocus={() => dayInHand(calendar.current)}>
          {/* Shut, it forgets a first day that got no last one. */}
          <div ref={calendar}>
            <Choices
              {...choices}
              value={value}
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

type ChoicesProps = Omit<DateRangePickerProps, 'label' | 'inBar' | 'disabled' | 'helper' | 'error'>;

/** The ranges by name, and the calendar for any other. */
function Choices({ value, onChange, presets = [], min, max }: ChoicesProps) {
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
