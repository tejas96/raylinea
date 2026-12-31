import type { DrawingsAbout, PaperSigns } from '@raylinea/contracts';
import {
  type DrawingHeadSaid,
  type DrawingPage,
  drawingGroupOf,
  formatDate,
  PAPER_LANGUAGE,
  signStandsOn,
  signsOnSheet,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { paperSignLines } from './paper-signs';

/** In a cell of the frame that has nothing to say. */
export const NOT_SAID = '–';

/** What a set of drawings is of: made that day, of this version; `null`: of the design as it is worked on. */
export interface DrawingsIssue {
  readonly day: string | number;
  readonly version: number | null;
}

/** The signs as one sheet has them. */
function signsOn(code: DrawingPage['code'], { steel, electric }: PaperSigns): PaperSigns {
  const own = (sign: PaperSigns['steel']) => (sign && signStandsOn(code, sign) ? sign : null);
  return { steel: own(steel), electric: own(electric) };
}

/** The frame of the drawings of a design. */
export function drawingHead(
  t: Translator['t'],
  { pack, kwp: sizeOf }: Pick<DrawingFigures, 'pack' | 'kwp'>,
  { day: made, version }: DrawingsIssue,
  { company, customer, kwp, site, madeBy, signs, wiringFaults, stage }: DrawingsAbout,
): DrawingHeadSaid {
  const dayOf = (day: string | number) => formatDate(pack, day, PAPER_LANGUAGE);
  const issue = version === null ? NOT_SAID : `${version}`;
  return {
    ...{ company, site: site ?? NOT_SAID, drawn: madeBy ?? NOT_SAID },
    project: [customer, sizeOf(kwp)].filter(Boolean).join(', '),
    approved: (code) =>
      signs &&
      paperSignLines(t, signsOn(code, signs), {
        ...{ version, dayOf, kinds: signsOnSheet(code) },
        faults: drawingGroupOf(code) === 'electrical' ? wiringFaults : 0,
      }),
    ...{ date: dayOf(made), version: issue, stage },
  };
}
