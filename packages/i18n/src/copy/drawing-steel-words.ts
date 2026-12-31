import type { SteelWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { drawingGaWords } from './drawing-ga-words';
import { drawingJointsWords } from './drawing-joints-words';
import { drawingLegsWords } from './drawing-legs-words';
import { drawingLoadsWords } from './drawing-loads-words';
import { drawingSectionWords } from './drawing-section-words';
import { drawingSettingWords } from './drawing-setting-words';
import { drawingCutsWords, drawingHolesWords } from './drawing-shop-words';
import { drawingStepsWords } from './drawing-steps-words';

type T = Translator['t'];

/** What the drawings of the steel say, and their lengths to the millimetre. */

const SPAN = /*i18n*/ { id: '{low} to {high}' };

const PER_M = 1000;
const EXACT = 3;

export function drawingSteelWords(t: T, say: DrawingFigures): SteelWords {
  const span = (low: string, high: string) => t(SPAN, { low, high });
  const exact = (metres: number) => assembled((Math.round(metres * PER_M) / PER_M).toFixed(EXACT));
  return {
    exact,
    span,
    ...{ loads: drawingLoadsWords(t, say), setting: drawingSettingWords(t, say) },
    ga: drawingGaWords(t, say),
    section: drawingSectionWords(t, say),
    ...{ cuts: drawingCutsWords(t, say), holes: drawingHolesWords(t) },
    joints: drawingJointsWords(t, say),
    legs: drawingLegsWords(t, say),
    steps: drawingStepsWords(t, say),
  };
}
