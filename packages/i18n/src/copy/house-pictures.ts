import type { Translator } from '../runtime';

/** The pictures of the customer's own house, taken of its design. */
const HOUSE = {
  top: /*i18n*/ { id: 'From the top' },
  close: /*i18n*/ { id: 'The panels, close' },
  imagery: /*i18n*/ { id: 'Imagery © Google' },
  cover: /*i18n*/ { id: 'The customer’s house' },
  none: /*i18n*/ { id: 'No picture of the house yet' },
} as const;

export function housePictureWords(t: Translator['t']) {
  return {
    /** Under the two small ones. */
    top: t(HOUSE.top),
    close: t(HOUSE.close),
    /** Whose map lies under the house. */
    imagery: t(HOUSE.imagery),
    /** The name of the house among the cover pictures. */
    cover: t(HOUSE.cover),
    /** Where the picture would be. */
    none: t(HOUSE.none),
  };
}
