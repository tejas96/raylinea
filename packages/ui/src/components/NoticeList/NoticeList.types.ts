import type { TranslatedText } from '@raylinea/contracts';
import type { ShellGlyphName } from '../AppShell/AppShell.types';
import type { ListMore } from '../Button/Button.types';

/** One line of the bell. */
export interface NoticeLine {
  readonly key: string;
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
  /** When it came, in the reader's own way. */
  readonly when: string;
  readonly isRead: boolean;
  /** Read in place, or opened where it leads. */
  readonly onPress: () => void;
}

export interface NoticeListProps {
  readonly label: TranslatedText;
  readonly notices: readonly NoticeLine[];
  /** The way to the older ones, while there are any. */
  readonly earlier?: ListMore;
}
