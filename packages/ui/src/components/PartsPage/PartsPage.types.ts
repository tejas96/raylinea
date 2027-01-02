import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** One part of a page that has several: its own address, so it can be sent and come back to. */
export interface PagePart {
  readonly key: string;
  readonly label: TranslatedText;
  readonly href: string;
  /** Parts that belong together stand under one name. A narrow page leaves the names out. */
  readonly group?: TranslatedText;
}

export interface PartsPageProps {
  /** The list's spoken name. */
  readonly label: TranslatedText;
  readonly parts: readonly PagePart[];
  /** The `key` of the part in view. */
  readonly current: string;
  readonly onNavigate: (part: PagePart) => void;
  readonly children: ReactNode;
  /** What the form changes, live, beside it: a paper, a message. Under it on a narrow page. */
  readonly beside?: ReactNode;
  /** The part is a list, which takes the whole width. */
  readonly wide?: boolean;
}
