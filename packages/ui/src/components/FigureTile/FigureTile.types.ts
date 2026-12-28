import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

export interface FigureChange {
  readonly way: 'up' | 'down';
  /** Whether that is good news: more money is, more late jobs are not. Left out, it is neither. */
  readonly good?: boolean;
  /** How much, and since when: *12% more than November*. */
  readonly said: TranslatedText;
}

export interface Figure {
  /** As it is read: *₹18.4 L*, *32*. */
  readonly value: string;
  readonly change?: FigureChange;
  /** The months up to now, for the small bars: the last one is this figure's own. */
  readonly past?: readonly number[];
}

/** **One figure a page leads with**: what it is, how much, how it changed, and the way to its records. */
export interface FigureTileProps {
  readonly label: TranslatedText;
  readonly glyph: ShellGlyphName;
  readonly figure: Read<Figure>;
  /** What stands there while there is nothing to count yet. */
  readonly none: TranslatedText;
  readonly open?: { readonly href: string; readonly onOpen: () => void };
  readonly words: Pick<ReadFrameWords, 'failed' | 'retry'>;
}
