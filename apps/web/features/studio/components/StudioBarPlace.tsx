'use client';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { WaitingCount } from './StudioSteelTile';

/** A place on the bar of a step: its glyph over its word, and a count where something waits there. */
export function BarPlace({
  glyph,
  label,
  count = 0,
  coming = false,
  said,
  on,
  open,
  disabled = false,
  className = '',
  onPress,
}: {
  glyph: ShellGlyphName;
  label: string;
  count?: number;
  /** What the count is of is worked out again: the ring beside it. */
  coming?: boolean;
  /** What the count says to a screen reader. */
  said?: string;
  /** A place that is a switch (*Sizes*): whether it is on; absent for a place that opens. */
  on?: boolean;
  /** A place whose part opens over it (More on a laptop): whether that part stands open. */
  open?: boolean;
  /** Off for now, still in its place (Undo with nothing to take back). */
  disabled?: boolean;
  className?: string;
  onPress: () => void;
}) {
  const state = {
    ...(on === undefined ? {} : { selected: on }),
    ...(open === undefined ? {} : { expanded: open }),
  };
  return (
    <Pressable
      className={`hg-steel-place ${className}`.trim()}
      accessibilityLabel={count > 0 && said !== undefined ? `${label}, ${said}` : label}
      accessibilityState={state}
      disabled={disabled}
      onPress={onPress}
    >
      <span className="hg-steel-place-glyph">
        <ShellGlyph name={glyph} size="md" tone="current" />
        {count > 0 ? <WaitingCount count={count} coming={coming} /> : null}
      </span>
      <span>{label}</span>
    </Pressable>
  );
}

/** One line and its acts in the bar's place, while a step has nothing of its own to show. */
export function BarSaid({
  glyph,
  line,
  under = null,
  acts,
  tone,
}: {
  glyph: ReactNode;
  line: string;
  /** What comes after it, smaller. */
  under?: string | null;
  acts: ReactNode;
  /** Something is wrong, and it holds the way on. */
  tone?: 'danger' | undefined;
}) {
  return (
    <span className="hg-panels-pill hg-steel-said" data-tone={tone}>
      {glyph}
      <span className="hg-steel-said-line">
        {line}
        {under === null ? null : <small>{under}</small>}
      </span>
      {acts === null ? null : <span className="hg-steel-said-acts">{acts}</span>}
    </span>
  );
}
