import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { CategoryHue } from '../Avatar/Avatar.types';

export interface ChipProps {
  children?: ReactNode;
  /**
   * Whether it is chosen. A chip given it is a switch and says whether it is on (`aria-pressed`);
   * one without it is an act and says nothing.
   */
  active?: boolean;
  onClick: () => void;
  /** A quick choice a form offers (a size, a plan): a control's height and corner, not a pill. */
  pick?: boolean;
  /** A mark before the words: *New plan*'s plus. */
  glyph?: ShellGlyphName;
}

/**
 * A state's tone, or one of the three hues that label a KIND (a role, a category) and never a state.
 */
export type BadgeTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'accent'
  | CategoryHue;

/** A label a record has. Never pressed. */
export interface BadgeProps {
  children?: ReactNode;
  tone?: BadgeTone;
}
