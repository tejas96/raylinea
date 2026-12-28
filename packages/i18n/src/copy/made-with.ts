import type { TranslatedText } from '@raylinea/contracts';
import { FIGURE_SLOT } from '@raylinea/domain';
import type { Translator } from '../runtime';

const MADE_WITH = /*i18n*/ { id: 'Made with {mark}' };

/** At the foot of what a customer reads: the words, the logo's place as a `FIGURE_SLOT` where the language puts it. */
export const madeWithLine = (t: Translator['t']): TranslatedText =>
  t(MADE_WITH, { mark: FIGURE_SLOT });
