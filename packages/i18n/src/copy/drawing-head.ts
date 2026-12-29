import type { DrawingsAbout } from '@raylinea/contracts';
import { type DrawingHeadSaid, formatDate, PAPER_LANGUAGE } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { paperSignLines } from './paper-signs';

/** In a cell of the frame that has nothing to say. */
export const NOT_SAID = '–';

/** The frame of the drawings of a design as it is worked on: made on `now`, and of no version. */
export function drawingHead(
  t: Translator['t'],
  { pack, kwp: sizeOf }: Pick<DrawingFigures, 'pack' | 'kwp'>,
  now: number,
  { company, customer, kwp, site, madeBy, signs }: DrawingsAbout,
): DrawingHeadSaid {
  const dayOf = (day: string | number) => formatDate(pack, day, PAPER_LANGUAGE);
  return {
    ...{ company, site: site ?? NOT_SAID, drawn: madeBy ?? NOT_SAID },
    project: [customer, sizeOf(kwp)].filter(Boolean).join(', '),
    approved: signs && paperSignLines(t, signs, { version: NOT_SAID, dayOf }),
    ...{ date: dayOf(now), version: NOT_SAID },
  };
}
