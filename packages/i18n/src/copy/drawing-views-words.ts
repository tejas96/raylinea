import type { DrawingViewSaid, ViewsWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';
import { listOf } from './list-of';

type T = Translator['t'];

/** What the sheet of the 3D views says: under each picture, beside them, and in its notes. */

const CORNER = {
  se: /*i18n*/ { id: 'From the south-east' },
  sw: /*i18n*/ { id: 'From the south-west' },
  ne: /*i18n*/ { id: 'From the north-east' },
  nw: /*i18n*/ { id: 'From the north-west' },
} as const;

const VIEW = {
  caption: /*i18n*/ { id: '{nth} {shows}' },
  steel: /*i18n*/ { id: 'The steel, without the panels' },
  close: /*i18n*/ { id: 'Table {number}, close up' },
  plant: /*i18n*/ { id: 'The plant' },
  roofs: /*i18n*/ { id: 'Roofs with panels' },
  rods: /*i18n*/ { id: 'LA' },
  itself: /*i18n*/ { id: 'Each picture is the 3D design itself, not an artist’s picture.' },
  noSize: /*i18n*/ { id: 'Read no size here. The sizes stand on {sheets}.' },
  buildingsLeft: /*i18n*/ {
    id: 'Buildings 1 to {shown} have a sheet of their own. {left, plural, one {# more building has none.} other {# more buildings have none.}}',
  },
} as const;

function showsOf(t: T, shows: DrawingViewSaid) {
  if (shows.is === 'corner') return t(CORNER[shows.from]);
  return shows.is === 'steel' ? t(VIEW.steel) : t(VIEW.close, { number: `${shows.table}` });
}

export const drawingViewsWords = (t: T): ViewsWords => ({
  ...{ plant: t(VIEW.plant), roofs: t(VIEW.roofs), rods: t(VIEW.rods), itself: t(VIEW.itself) },
  caption: (nth, shows) => t(VIEW.caption, { nth: `${nth}`, shows: showsOf(t, shows) }),
  noSize: (sheets) =>
    t(VIEW.noSize, {
      sheets: listOf(
        t,
        sheets.map((code) => shownAsSent(code)),
      ),
    }),
  buildingsLeft: (shown, left) => t(VIEW.buildingsLeft, { shown: `${shown}`, left }),
});
