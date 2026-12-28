import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** One page above this one: its name and how to go there. */
export interface PageCrumb {
  /** A page's words, or a record's own name as the catalog hands a fact on — a proposal's number, a person. */
  readonly label: TranslatedText;
  readonly onOpen: () => void;
}

/**
 * **The desktop's way back**: the trail of pages above this one, then this
 * page's name, above the title — and no back button. Below the
 * desktop's room the last crumb alone stands as the way back (`backCrumbOf`, `narrow`).
 */
export interface PageTrailProps {
  readonly trail: readonly PageCrumb[];
  /** This page, as the trail names it: its words, or the record's own name. */
  readonly here: string;
  /** The trail's spoken name — "Breadcrumb". */
  readonly label: TranslatedText;
  /**
   * Below the desktop's room: the last crumb alone, as one way back with its chevron.
   */
  readonly narrow?: boolean;
  /** Never a second line, in a bar of one height: names that do not fit are cut. */
  readonly oneLine?: boolean;
  /** What stands at the row's other end: the page's own acts. */
  readonly acts?: ReactNode;
}
