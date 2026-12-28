import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ShellGlyphName } from '../AppShell/AppShell.types';

/** One row: a record that was found, a page, or something to make new. */
export interface SearchHit {
  readonly key: string;
  // biome-ignore lint/plugin: a fact — a customer's name, a proposal's number, or a page's translated name
  readonly label: string;
  /** What tells two alike apart: a place, a phone number, a stage. */
  readonly about?: string;
  readonly glyph: ShellGlyphName;
}

export interface SearchHitGroup {
  readonly key: string;
  readonly label: TranslatedText;
  readonly items: readonly SearchHit[];
}

/** What the search answered, with the words it was asked. */
export interface SearchFound {
  readonly query: string;
  readonly groups: readonly SearchHitGroup[];
}

export interface SearchPaletteWords {
  /** The search's spoken name. */
  readonly title: TranslatedText;
  /** What can be found: "Search customers, projects and pages". */
  readonly placeholder: TranslatedText;
  readonly close: TranslatedText;
  /** What the keys do, at the foot. */
  readonly move: TranslatedText;
  readonly open: TranslatedText;
  readonly count: (count: number) => TranslatedText;
  readonly waiting: TranslatedText;
  readonly none: (query: string) => TranslatedText;
  readonly noneHint: TranslatedText;
  readonly failed: TranslatedText;
  readonly retry: TranslatedText;
}

/**
 * **The one search over everything**, opened from the bar or by Ctrl or Cmd with K. With no words yet
 * its groups are what the person opened last, then what they can do; never a row they may not use.
 */
export interface SearchPaletteProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly query: string;
  readonly onQuery: (query: string) => void;
  /**
   * The last answer. While it is for other words than `query`, or loads, its rows stay so the list does
   * not jump, and none of them opens: Enter would open what the person did not type.
   */
  readonly found: Read<SearchFound>;
  readonly onPick: (hit: SearchHit) => void;
  readonly words: SearchPaletteWords;
}
