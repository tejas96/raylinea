import type { TranslatedText } from '@raylinea/contracts';
import type { WordmarkProps } from '../Wordmark/Wordmark.types';

export interface MadeWithProps extends Pick<WordmarkProps, 'ground'> {
  /** `Made with`, the logo's place in it as a `FIGURE_SLOT`. */
  line: TranslatedText;
}
