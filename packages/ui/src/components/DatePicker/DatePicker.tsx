import type { CSSProperties } from 'react';
import { useId, useRef, useState } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldNote } from '../../shadcn/field';
import { Popover, PopoverContent, PopoverTrigger } from '../../shadcn/popover';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider/market-context';
import { useOverlayLayer } from '../Sheet/use-overlay-dismiss';
import { Calendar } from './Calendar';
import { closesPicker } from './calendar-selection';
import type { DatePickerProps } from './DatePicker.types';
import { triggerText } from './date-text';

interface WebDatePickerProps extends DatePickerProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * A field that opens the calendar over the page. The date it shows is the active market's — "12 Mar
 * 2026" in one, that market's own order and language in another. There is no `firstDayOfWeek` prop:
 * the week's start is a market fact.
 */
export function DatePicker({
  words,
  value,
  onChange,
  mode = 'single',
  label,
  placeholder = words.selectDate,
  density = 'expressive',
  disabled = false,
  helper,
  error,
  className,
  style,
  ...days
}: WebDatePickerProps) {
  const mkt = useFormat();
  const id = useId();
  const [open, setOpen] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  useOverlayLayer(open);
  const text = triggerText(mode, value, mkt, words);
  const note = error ?? helper;
  return (
    <div className={cn('min-w-0', className)} style={style}>
      {label === undefined ? null : (
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </span>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className={cn(
            'flex min-h-control w-full cursor-pointer items-center justify-between gap-3 px-3 text-left text-field text-foreground tabular-nums off:cursor-not-allowed',
            text === '' && 'not-off:text-placeholder',
          )}
          disabled={disabled}
          aria-labelledby={label === undefined ? undefined : `${id}-label ${id}-value`}
          aria-describedby={note === undefined ? undefined : `${id}-note`}
          {...fieldBox({
            focused: open,
            tone: error === undefined ? 'none' : 'error',
            disabled,
            density,
          })}
        >
          <span id={`${id}-value`}>{text === '' ? placeholder : text}</span>
          <span className="inline-flex shrink-0 text-placeholder">
            <ShellGlyph name="calendar" size="sm" tone="current" />
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={label ?? words.chooseDate}
          initialFocus={() => dayInHand(calendar.current)}
        >
          <div ref={calendar}>
            <Calendar
              words={words}
              value={value}
              mode={mode}
              density={density}
              onChange={(next) => {
                onChange?.(next);
                if (closesPicker(mode, next)) {
                  setOpen(false);
                }
              }}
              {...days}
            />
          </div>
        </PopoverContent>
      </Popover>
      {note === undefined ? null : (
        <FieldNote id={`${id}-note`} error={error !== undefined}>
          {note}
        </FieldNote>
      )}
    </div>
  );
}

/** Where the keyboard lands in the calendar: the day chosen, else today, else its first control. */
function dayInHand(calendar: HTMLElement | null): HTMLElement | true {
  return (
    calendar?.querySelector<HTMLElement>('[data-selected="true"]:not(:disabled)') ??
    calendar?.querySelector<HTMLElement>('[data-today="true"]:not(:disabled)') ??
    true
  );
}
