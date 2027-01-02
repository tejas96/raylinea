import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { MenuItem } from '../Menu/Menu.types';

/** The head of a page: what it is, and what can be done with the whole of it. */
export interface PageHeadProps {
  /** The page's name, or the record's own. */
  // biome-ignore lint/plugin/copy-prop-type: a fact where the page is one record — its own name
  readonly title: string;
  /** One sentence under it, where the name alone does not say enough. */
  readonly lead?: TranslatedText;
  /** The one main act. Every other act goes into `more`. */
  readonly act?: ReactNode;
  readonly more?: { readonly label: TranslatedText; readonly items: MenuItem[] };
}
