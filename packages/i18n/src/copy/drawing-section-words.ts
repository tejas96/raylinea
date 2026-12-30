import { compassOf, type SectionWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/** What the sections say: a building where it is cut, and two of its rows close up. */

const VIEWS = {
  title: /*i18n*/ { id: 'Section {letter}–{letter}' },
  under: /*i18n*/ { id: 'From the {from} to the {to}. You look to the {look}.' },
  inside: /*i18n*/ { id: 'The inside of the house is not drawn' },
  rows: /*i18n*/ { id: 'Two rows, close up' },
  december: /*i18n*/ { id: 'Noon sun, 21 December: {degrees}' },
  june: /*i18n*/ { id: 'Noon sun, 21 June: {degrees}' },
} as const;

const HEIGHTS = {
  title: /*i18n*/ { id: 'Heights' },
  measured: /*i18n*/ { id: '{height}, measured' },
  derived: /*i18n*/ { id: '{height}, from the 3D scan' },
  estimated: /*i18n*/ { id: '{height}, typed' },
  assumed: /*i18n*/ { id: '{height}, not measured' },
  wall: /*i18n*/ { id: 'Wall, over the roof' },
  eave: /*i18n*/ { id: '{roof}, low edge' },
  slab: /*i18n*/ { id: '{roof}, slab' },
} as const;

const ROWS = {
  title: /*i18n*/ { id: 'Rows in this section' },
  tables: /*i18n*/ { id: 'Tables' },
  tilt: /*i18n*/ { id: 'Tilt' },
  gap: /*i18n*/ { id: 'Row to row, clear' },
  december: /*i18n*/ { id: 'Sun at noon, 21 December' },
  june: /*i18n*/ { id: 'Sun at noon, 21 June' },
  limit: /*i18n*/ { id: 'No row shade' },
  limitNoon: /*i18n*/ { id: 'No row shade at noon' },
  over: /*i18n*/ { id: 'when the sun is over {degrees}' },
} as const;

const LEGEND = {
  cut: /*i18n*/ { id: 'House, where it is cut' },
  behind: /*i18n*/ { id: 'Stands behind the cut' },
  panel: /*i18n*/ { id: 'Panel' },
  la: /*i18n*/ { id: 'LA' },
  before: /*i18n*/ { id: 'LA that stands before the cut' },
} as const;

const NOTES = {
  cut: /*i18n*/ { id: 'What is light stands behind the cut.' },
  broken: /*i18n*/ { id: 'The walls are broken: the house is higher than it is drawn.' },
  slab: /*i18n*/ { id: 'The slab is one line. Its thickness is not measured. Check it.' },
  fall: /*i18n*/ {
    id: '{roof} falls 1 in {n} to its drain. The section draws it level. Heights in the list are over its highest place.',
  },
  level: /*i18n*/ { id: 'The roof slopes. Lengths along it are read from above.' },
  december: /*i18n*/ { id: 'At noon on 21 December one row shades the row behind it.' },
  june: /*i18n*/ { id: 'At noon on 21 June one row shades the row behind it.' },
  turned: /*i18n*/ { id: 'The rows are turned from the sun, so its line is steeper here.' },
  aside: /*i18n*/ {
    id: 'The noon sun does not shine on the front of these rows, so its line is not drawn.',
  },
  noPin: /*i18n*/ { id: 'The site has no place on the map, so the sun is not drawn.' },
  byEngineer: /*i18n*/ { id: 'An engineer draws the steel of table {tables}.' },
  noSteel: /*i18n*/ { id: 'A table with no steel yet is drawn with its panels only.' },
  guess: /*i18n*/ { id: 'Nobody measured the height of {names}. Measure it.' },
  someNumbers: /*i18n*/ { id: 'Not every table has its number here. G-03 has them all.' },
  site: /*i18n*/ { id: 'Measure the heights on site before you order the steel.' },
} as const;

/** The letter at both ends of a cut. */
const LETTER = 'A';

export function drawingSectionWords(
  t: T,
  { degrees }: Pick<DrawingFigures, 'degrees'>,
): SectionWords {
  const way = (deg: number) => compassWord(t, compassOf(deg));
  return {
    title: t(VIEWS.title, { letter: LETTER }),
    under: (from, to, look) => t(VIEWS.under, { from: way(from), to: way(to), look: way(look) }),
    letter: LETTER,
    inside: t(VIEWS.inside),
    rows: {
      title: t(VIEWS.rows),
      sun: (high, june) => t(june ? VIEWS.june : VIEWS.december, { degrees: degrees(high) }),
    },
    heights: {
      ...{ title: t(HEIGHTS.title), wall: t(HEIGHTS.wall) },
      from: (height, from) => t(HEIGHTS[from], { height }),
      eave: (roof) => t(HEIGHTS.eave, { roof }),
      slab: (roof) => t(HEIGHTS.slab, { roof }),
    },
    facts: {
      ...{ title: t(ROWS.title), tables: t(ROWS.tables), tilt: t(ROWS.tilt) },
      gap: t(ROWS.gap),
      limit: (noon) => t(noon ? ROWS.limitNoon : ROWS.limit),
      noon: (june) => t(june ? ROWS.june : ROWS.december),
      over: (sun) => t(ROWS.over, { degrees: degrees(sun) }),
    },
    legend: {
      ...{ cut: t(LEGEND.cut), behind: t(LEGEND.behind), panel: t(LEGEND.panel) },
      ...{ la: t(LEGEND.la), before: t(LEGEND.before) },
    },
    notes: {
      ...{ cut: t(NOTES.cut), broken: t(NOTES.broken) },
      ...{ slab: t(NOTES.slab), level: t(NOTES.level) },
      ...{ turned: t(NOTES.turned), noSteel: t(NOTES.noSteel) },
      ...{ aside: t(NOTES.aside), noPin: t(NOTES.noPin), site: t(NOTES.site) },
      guess: (names) => t(NOTES.guess, { names }),
      someNumbers: t(NOTES.someNumbers),
      shade: (june) => t(june ? NOTES.june : NOTES.december),
      fall: (roof, n) => t(NOTES.fall, { roof, n }),
      byEngineer: (tables) => t(NOTES.byEngineer, { tables }),
    },
  };
}
