import {
  type EditRefusal,
  ROOF_HEIGHT_MAX_M,
  ROOF_HEIGHT_MIN_M,
  type RoofName,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { ONLY_NUMBERS } from './only-numbers';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/**
 * A roof's sheet: its height, the slider that changes it, Done.
 */
const HEIGHT = {
  sheetDone: /*i18n*/ { id: 'Done' },
  sheetClose: /*i18n*/ { id: 'Close' },
  heightLow: /*i18n*/ { id: 'A height is at least {height}.' },
  heightHigh: /*i18n*/ { id: 'A height is at most {height}.' },
} as const;

/** The height sheet's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioHeightWords(t: T) {
  return {
    /** The sheet's title: what the roof is called. */
    sheetRoof: (name: RoofName) => roofNameWord(t, name),
    sheetDone: t(HEIGHT.sheetDone),
    sheetClose: t(HEIGHT.sheetClose),
    /** Why a typed height is not kept: its limit already formatted by `heightOf`. */
    heightRefusal: (refusal: EditRefusal, heightOf: (metres: number) => string) => {
      if (refusal === 'not_a_number') return t(ONLY_NUMBERS);
      return refusal === 'too_long'
        ? t(HEIGHT.heightHigh, { height: heightOf(ROOF_HEIGHT_MAX_M) })
        : t(HEIGHT.heightLow, { height: heightOf(ROOF_HEIGHT_MIN_M) });
    },
  };
}
