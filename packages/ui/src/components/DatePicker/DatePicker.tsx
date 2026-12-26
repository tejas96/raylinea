import type { CSSProperties } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { classNames } from '../../primitives/class-names';
import { clipBoxOf } from '../../primitives/clip-box';
import { fieldBox } from '../../primitives/FieldBox';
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
 * Borderless field that opens the calendar in an `e4` popover. The displayed date is the active
 * market's — "12 Mar 2026" under the shipped India pack, the pack's own order and language
 * elsewhere. There is no `firstDayOfWeek` prop: the week start is a market fact.
 */
export function DatePicker({
  words,
  value,
  onChange,
  mode = 'single',
  label,
  placeholder = words.selectDate,
  min,
  max,
  markers,
  disabledDates,
  lockedDates,
  onBlocked,
  density = 'expressive',
  disabled = false,
  helper,
  error,
  className,
  style,
}: WebDatePickerProps) {
  const mkt = useFormat();
  const [open, setOpen] = useState(false);
  /* How far the calendar stands from the field's start, in px: back from the edge that would cut it;
     `null` until it is measured. */
  const [shift, setShift] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  useOverlayLayer(open);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDoc = (event: MouseEvent) => {
      const node = event.target;
      if (wrapRef.current !== null && node instanceof Node && !wrapRef.current.contains(node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // This Esc is the calendar's: the form it stands on stays open.
        event.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Measured before the first paint, so an open calendar never shows where an edge cuts it.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const pop = popRef.current;
    if (!open || wrap === null || pop === null) {
      setShift(null);
      return;
    }
    const field = wrap.getBoundingClientRect();
    const clip = clipBoxOf(wrap, 'overflowX');
    const start = Math.max(0, clip?.left ?? 0);
    const end = Math.min(window.innerWidth, clip?.right ?? window.innerWidth);
    const spare = end - start - pop.offsetWidth;
    // In less room than it is wide it stands in the middle: only its padding is cut, never a day.
    const left =
      spare < 0 ? start + spare / 2 : Math.max(start, Math.min(field.left, end - pop.offsetWidth));
    setShift(left - field.left);
  }, [open]);

  // A form that scrolls brings it up from its foot, once it stands where no edge cuts it.
  useLayoutEffect(() => {
    if (shift !== null) popRef.current?.scrollIntoView({ block: 'nearest' });
  }, [shift]);

  const text = triggerText(mode, value, mkt, words);

  return (
    <div ref={wrapRef} className={classNames('hg-date-picker', className)} style={style}>
      {label === undefined ? null : <span className="hg-date-picker-label">{label}</span>}
      <button
        type="button"
        className="hg-date-picker-trigger"
        data-density={density}
        data-empty={text === '' ? 'true' : undefined}
        {...fieldBox({
          focused: open,
          tone: error === undefined ? 'none' : 'error',
          disabled,
          density,
        })}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="hg-date-picker-value">{text === '' ? placeholder : text}</span>
        <span className="hg-date-picker-glyph">
          <ShellGlyph name="calendar" size="sm" tone="current" />
        </span>
      </button>
      {helper === undefined && error === undefined ? null : (
        <p className="hg-date-picker-note" data-error={error === undefined ? undefined : 'true'}>
          {error ?? helper}
        </p>
      )}
      {open ? (
        <div
          ref={popRef}
          className="hg-date-picker-popover"
          style={{ left: shift ?? 0 }}
          role="dialog"
          aria-label={label ?? words.chooseDate}
        >
          <div className="hg-date-picker-card">
            <Calendar
              words={words}
              value={value}
              onChange={(next) => {
                onChange?.(next);
                if (closesPicker(mode, next)) {
                  setOpen(false);
                }
              }}
              mode={mode}
              min={min}
              max={max}
              markers={markers}
              disabledDates={disabledDates}
              lockedDates={lockedDates}
              onBlocked={onBlocked}
              density={density}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
