import { useId, useRef, useState } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { Popover, PopoverContent, PopoverTrigger } from '../../shadcn/popover';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider/market-context';
import { Calendar } from './Calendar';
import type { DatePickerProps } from './DatePicker.types';

/**
 * A field that opens the calendar over the page. The date it shows is the active market's — "12 Mar
 * 2026" in one, that market's own order and language in another. A date chosen closes it.
 */
export function DatePicker({
  words,
  value,
  onChange,
  min,
  max,
  label,
  disabled = false,
  helper,
  error,
}: DatePickerProps) {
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
        <PopoverTrigger
          className={cn(
            'flex min-h-control w-full cursor-pointer items-center justify-between gap-3 px-3 text-start text-field text-foreground tabular-nums off:cursor-not-allowed',
            chosen === undefined && 'not-off:text-placeholder',
          )}
          disabled={disabled}
          aria-labelledby={label === undefined ? undefined : `${id}-label ${id}-value`}
          aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
          {...fieldBox({
            focused: open,
            tone: error === undefined ? 'none' : 'error',
            disabled,
            density: 'expressive',
          })}
        >
          <span id={`${id}-value`}>
            {chosen === undefined ? words.selectDate : mkt.date(chosen)}
          </span>
          <span className="inline-flex shrink-0 text-placeholder">
            <ShellGlyph name="calendar" size="sm" tone="current" />
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={label ?? words.chooseDate}
          initialFocus={() => dayInHand(calendar.current)}
        >
          <div ref={calendar} className="p-3">
            <Calendar
              {...{ words, value, min, max }}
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

/** Where the keyboard lands: the calendar's one tab stop among its days (the one chosen, else today). */
function dayInHand(calendar: HTMLElement | null): HTMLElement | true {
  return calendar?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') ?? true;
}
