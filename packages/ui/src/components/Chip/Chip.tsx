import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { Pressable } from '../../primitives/Pressable';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { isCategoryHue } from '../Avatar/Avatar.logic';
import type { BadgeProps, ChipProps } from './Chip.types';

interface WebChipProps extends ChipProps {
  className?: string;
  /** `style` lands on the visible PILL in both forms, never on the target (Chip.d.ts). */
  style?: CSSProperties;
}

interface WebBadgeProps extends BadgeProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * Filter chip: a pill, but for `pick`. Active = ink words inside an ink outline; a `count` rides after the words.
 *
 * **With `onClick` it is a `<button>` with a hit box around the smaller pill** — the two-rectangles rule, with the extra height taken back as negative margin so no row
 * grows. **Without `onClick` it is a `<span>`**: a decorative label is not a tab stop and is not
 * announced as a button.
 */
export function Chip({
  children,
  active: on,
  count,
  onClick,
  dot = false,
  tone = 'neutral',
  density = 'expressive',
  glyph,
  leading,
  className,
  style,
}: WebChipProps) {
  const active = on ?? false;
  const lead = glyph !== undefined || (leading !== undefined && leading !== null);
  const pill = (
    <span
      className={classNames('hg-chip', className)}
      data-active={active ? 'true' : undefined}
      data-empty={count === 0 ? 'true' : undefined}
      data-tone={tone}
      data-density={density}
      data-lead={lead ? 'true' : undefined}
      style={style}
    >
      {dot ? <span className="hg-chip-dot" aria-hidden="true" /> : null}
      {glyph === undefined ? null : <ShellGlyph name={glyph} size="sm" />}
      {leading}
      {children}
      {count === undefined ? null : <span className="hg-chip-count">{count}</span>}
    </span>
  );

  if (onClick === undefined) return pill;

  /* The target is the outer rectangle and the pill is the inner one. Pressable owns its
     least size; the class only takes the extra height back as negative margin so no row grows. */
  return (
    <Pressable
      className={`hg-chip-target hg-chip-target--${density}`}
      // A chip given `active` is a switch: it says whether it is on.
      {...(on === undefined ? {} : { accessibilityState: { selected: on } })}
      onPress={onClick}
    >
      {pill}
    </Pressable>
  );
}

/**
 * Tinted semantic badge — semantic bg + `-text` partner. Never interactive; always a span. An iris
 * tone takes Avatar's iris rule (`hg-hue`, `Avatar.css`), so a role and a face share one mix.
 */
export function Badge({
  children,
  tone = 'neutral',
  density = 'expressive',
  glyph,
  className,
  style,
}: WebBadgeProps) {
  const iris = isCategoryHue(tone);
  /* The mark takes the words' ink: a state tone's own, else the quiet one. */
  const ink = iris || tone === 'neutral' ? 'secondary' : tone;
  return (
    <span
      className={classNames('hg-badge', iris ? 'hg-hue' : 'hg-tone', className)}
      data-hue={iris ? tone : undefined}
      data-tone={tone}
      data-density={density}
      style={style}
    >
      {glyph === undefined ? null : <ShellGlyph name={glyph} size="sm" tone={ink} />}
      {children}
    </span>
  );
}
