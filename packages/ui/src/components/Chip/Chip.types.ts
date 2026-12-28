import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { CategoryHue } from '../Avatar/Avatar.types';

/** The six chip/badge tones — each resolves to a semantic `-text` token (and a `-bg` for Badge). */
export type ChipTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

/**
 * A Badge's tones: the six, and the three brand iris tones, which label a KIND (a role, a
 * category), never a state — a state is success / warning / danger / info (design-system change 7).
 */
export type BadgeTone = ChipTone | CategoryHue;

/**
 * Expressive = a pill (`chip-h`); functional = the dense working set (`badge-h`); pick = a quick
 * choice a form offers (a size, a plan) — a control's height and corner, a strong hairline, ringed in
 * ink when in force; filter = a list's kind, stage or facet chip (`chip-h`).
 */
export type ChipDensity = 'expressive' | 'functional' | 'pick' | 'filter';

export interface ChipProps {
  children?: ReactNode;
  /**
   * Filter chip active state — the accent wash, as every chosen filter is. A pressable chip given it
   * is a switch: it says whether it is on (`aria-pressed`); one without it is
   * an act and says nothing.
   */
  active?: boolean;
  /**
   * How many records the chip's filter holds — drawn in a small slot after the words. A `0`
   * chip stays, quiet: hiding it would hide that the kind exists. Spoken with the words.
   */
  count?: number;
  /** With a handler the chip is a button inside a press target; without one it is a plain span. */
  onClick?: () => void;
  /** show a leading status dot */
  dot?: boolean;
  tone?: ChipTone;
  density?: ChipDensity;
  /** A mark before the words — *New plan*'s plus. */
  glyph?: ShellGlyphName;
  /**
   * A node before the words the caller draws — a filter option's own glyph, a chosen facet's tick.
   * A chip with one takes two of its leading edge back.
   */
  leading?: ReactNode;
}

export interface BadgeProps {
  children?: ReactNode;
  /** `violet` | `blue` | `magenta` are the brand iris tones for a KIND, never a state. */
  tone?: BadgeTone;
  density?: ChipDensity;
  /** The state's mark before the word, in the word's ink: status is glyph + word + tint. */
  glyph?: ShellGlyphName;
}
