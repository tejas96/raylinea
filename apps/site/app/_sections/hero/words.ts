import type { Messages } from '../../../i18n/validate';
import { words } from '../../../i18n/words';

export type HeroWords = Messages['Hero'];

/** The scene fills these in while it runs, so they pass through as they are. */
const open = {
  count: '{count}',
  size: '{size}',
  percent: '{percent}',
  height: '{height}',
};

export function heroWords(locale: string): HeroWords {
  return words(locale, 'Home', 'Hero', open);
}
