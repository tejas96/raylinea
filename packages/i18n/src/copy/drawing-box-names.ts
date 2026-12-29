import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';

/** The boxes of a wiring as every drawing calls them. */
const NAME = {
  nth: /*i18n*/ { id: '{box} {nth}' },
  main: /*i18n*/ { id: 'Main {box}' },
  mainNth: /*i18n*/ { id: 'Main {box} {nth}' },
  scb: /*i18n*/ { id: 'SCB' },
  scbNth: /*i18n*/ { id: 'SCB {nth}' },
} as const;

type Named = (numbers: string | null) => TranslatedText;

/** Each by its numbers; `null`: the only one of its kind. */
export function drawingBoxNames(
  t: Translator['t'],
  { acBox: box, dcBox }: DrawingFigures['names'],
): Readonly<Record<'dcdb' | 'acdb' | 'main' | 'combiner', Named>> {
  return {
    dcdb: (nth) => (nth === null ? assembled(dcBox) : t(NAME.nth, { box: dcBox, nth })),
    acdb: (nth) => (nth === null ? assembled(box) : t(NAME.nth, { box, nth })),
    main: (nth) => (nth === null ? t(NAME.main, { box }) : t(NAME.mainNth, { box, nth })),
    combiner: (nth) => (nth === null ? t(NAME.scb) : t(NAME.scbNth, { nth })),
  };
}
