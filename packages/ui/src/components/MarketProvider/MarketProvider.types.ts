import type { UiLanguage } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FormatPack } from '../../utils/format';

export interface MarketProviderProps {
  /** The formats of the company's market, its own time zone put in. */
  pack: FormatPack;
  /** The reader's language: it names a date's month and weekday, and nothing else. */
  language: UiLanguage;
  children?: ReactNode;
}
