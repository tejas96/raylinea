import type { TranslatedText } from '@raylinea/contracts';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { SKELETON_CELLS } from './calendar-grid';
import type { CalendarCellProps } from './DatePicker.types';
import { spokenDayOf } from './date-text';

interface CalendarNavProps {
  /** -1 previous, 1 next. The chevron is one path, rotated. */
  dir: -1 | 1;
  label: TranslatedText;
  onClick: () => void;
}

/** A month arrow. 44px, and drawn only when the month is actually movable. */
export function CalendarNav({ dir, label, onClick }: CalendarNavProps) {
  return (
    <button
      type="button"
      className="hg-calendar-nav"
      data-dir={dir < 0 ? 'prev' : 'next'}
      aria-label={label}
      onClick={onClick}
    >
      <ShellGlyph name="chevron-right" size="sm" tone="current" />
    </button>
  );
}

/**
 * One day: the `gridcell` role and the chosen/locked states are declared here alone.
 *
 * The second channel for a locked member is a BAR, never a tone and never a tooltip.
 */
export function CalendarCell({
  date,
  selected,
  between,
  disabled,
  locked,
  today,
  marker,
  spokenDate,
  onPick,
  words,
}: CalendarCellProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: the cell is a real button inside a CSS grid, not a table cell — see the grid comment in Calendar.tsx.
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: `aria-pressed` on a gridcell is the DS's own spelling of "this date is chosen"; kept verbatim and reported as a DS defect.
    <button
      type="button"
      role="gridcell"
      className="hg-calendar-cell"
      data-selected={selected ? 'true' : undefined}
      data-between={between ? 'true' : undefined}
      data-today={today ? 'true' : undefined}
      disabled={disabled}
      aria-disabled={locked ? true : undefined}
      aria-pressed={selected}
      aria-label={spokenDayOf(words, spokenDate, marker, locked)}
      onClick={() => onPick(date)}
    >
      {date.getDate()}
      {locked ? <span aria-hidden="true" className="hg-calendar-lock-bar" /> : null}
      {marker !== undefined && !locked ? (
        <span
          aria-hidden="true"
          className="hg-calendar-marker"
          data-tone={marker.tone ?? 'neutral'}
        />
      ) : null}
    </button>
  );
}

/** Loading is the grid's own state, not a surface's — five weeks of shimmering cells. */
export function CalendarSkeleton({ label }: { label: TranslatedText }) {
  return (
    <div className="hg-calendar-skeleton" role="status" aria-label={label}>
      {Array.from({ length: SKELETON_CELLS }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton cells have no identity but their slot.
        <span key={`skeleton-${i}`} className="hg-calendar-skeleton-cell hg-skeleton" />
      ))}
    </div>
  );
}
