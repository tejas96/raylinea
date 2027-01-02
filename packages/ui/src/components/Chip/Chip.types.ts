import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { CategoryHue } from '../Avatar/Avatar.types';
import type { Filter, FilterOption } from '../FilterBar/FilterBar.types';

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

/** One of a list, found by typing, where the chip itself is the question: *For me*. */
export interface ChipMenuProps {
  readonly children: ReactNode;
  readonly glyph: ShellGlyphName;
  /** The list's spoken name. */
  readonly label: TranslatedText;
  /** What can be typed over the list, which the server finds in. */
  readonly finds: NonNullable<Filter['finds']>;
  readonly options: Read<readonly FilterOption[]>;
  /** In place of the rows when nobody has the typed letters. */
  readonly none: TranslatedText;
  readonly onPick: (option: FilterOption) => void;
}

/**
 * A state's tone, or one of the three hues that label a KIND (a category) and never a state.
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
