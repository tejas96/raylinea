import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/AppShell.types';
import type { ListMore } from '../Button/Button.types';
import type { ISODate } from '../DatePicker/DatePicker.types';
import type { MenuItem } from '../Menu/Menu.types';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

/** What an entry is about, where a person can open it. */
export interface TimelineLink {
  readonly href: string;
  readonly onOpen: () => void;
}

/** One thing that happened. */
export interface TimelineEntry {
  readonly key: string;
  /** The instant, as ISO writes it. Its day and its hour are the company's. */
  readonly at: string;
  /** What kind it is: a call, a visit, a paper. */
  readonly glyph: ShellGlyphName;
  /** Who did what, as one line: *Anna Keller called Priya Shah*. */
  readonly title: TranslatedText;
  readonly link?: TimelineLink;
  /** What a person wrote about it, in their words and on their lines. */
  // biome-ignore lint/plugin/copy-prop-type: a fact — what a person wrote
  readonly note?: string;
  /** What came with it: the photos of a visit, a file. */
  readonly more?: ReactNode;
  /** *Change*, *Delete*. An entry the system wrote has none. */
  readonly acts?: MenuItem[];
}

/** The part's own words: `timelineWords`. */
export interface TimelineWords extends ReadFrameWords {
  readonly today: TranslatedText;
  readonly yesterday: TranslatedText;
  readonly earlier: TranslatedText;
  readonly earlierFailed: TranslatedText;
  readonly acts: (title: string) => TranslatedText;
}

/**
 * **What happened, the newest first, day by day**: on a project, with a customer. A new entry unfolds
 * at its place. What is still to come is a list of work, or a calendar.
 */
export interface TimelineProps {
  /** Whose it is, said and not drawn. */
  readonly label: TranslatedText;
  /** The newest first. */
  readonly entries: Read<readonly TimelineEntry[]>;
  /** The company's day now (`useFormat().dayAt`), for *Today* and *Yesterday*. */
  readonly today: ISODate;
  /** The entries before these. Leave it out once the first one is in. */
  readonly earlier?: ListMore;
  /** In place of the entries when there are none: an `EmptyState`. */
  readonly empty: ReactNode;
  readonly words: TimelineWords;
}
