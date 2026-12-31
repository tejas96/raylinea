import type { LegEnd, LegsWords, StoodOn } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { eachWord, type Words } from './each-word';

type T = Translator['t'];

/** What the foundation layout says: where each leg stands, or what holds the rails of a sloped roof. */

const TITLE: Words<StoodOn> = {
  legs: /*i18n*/ { id: 'Where each leg stands' },
  holders: /*i18n*/ { id: 'Where each rail holder stands' },
};
const EACH: Words<StoodOn> = {
  legs: /*i18n*/ { id: 'Legs of each table, in metres' },
  holders: /*i18n*/ { id: 'Rail holders of each table, in metres' },
};
const MANY: Words<StoodOn> = {
  legs: /*i18n*/ { id: 'Legs' },
  holders: /*i18n*/ { id: 'Rail holders' },
};
const LOAD: Words<StoodOn> = {
  legs: /*i18n*/ { id: 'On one leg' },
  holders: /*i18n*/ { id: 'On one rail holder' },
};
const ROW: Words<LegEnd> = {
  front: /*i18n*/ { id: '{table}F' },
  middle: /*i18n*/ { id: '{table}M' },
  back: /*i18n*/ { id: '{table}B' },
  top: /*i18n*/ { id: '{table}T' },
};
const LETTER: Words<LegEnd> = {
  front: /*i18n*/ { id: 'F: front legs.' },
  middle: /*i18n*/ { id: 'M: middle legs.' },
  back: /*i18n*/ { id: 'B: back legs.' },
  top: /*i18n*/ { id: 'T: legs under the top of a tent.' },
};

const HEAD = {
  table: /*i18n*/ { id: 'Table' },
  leg: /*i18n*/ { id: 'No.' },
  from: /*i18n*/ { id: 'From' },
  along: /*i18n*/ { id: 'Along' },
  square: /*i18n*/ { id: 'Square' },
  each: /*i18n*/ { id: 'Each' },
  deep: /*i18n*/ { id: 'Deep' },
  front: /*i18n*/ { id: 'Front' },
  middle: /*i18n*/ { id: 'Mid' },
  back: /*i18n*/ { id: 'Back' },
  top: /*i18n*/ { id: 'Top' },
  high: /*i18n*/ { id: 'High' },
} as const;

const SAYS = {
  under: /*i18n*/ {
    id: 'Start at the red letter. Measure along the edge, then square from it.',
  },
  one: /*i18n*/ { id: 'Tables that differ, in metres' },
  varies: /*i18n*/ { id: 'List' },
  concrete: /*i18n*/ { id: 'Concrete' },
  block: /*i18n*/ { id: 'Block {long} × {wide} × {high} mm' },
  blocks: /*i18n*/ { id: '{count, number} nos, {kg} each' },
} as const;

const LEGEND = {
  leg: /*i18n*/ { id: 'Middle of a leg' },
  holder: /*i18n*/ { id: 'Rail holder' },
  purlin: /*i18n*/ { id: 'Bar over the legs' },
  rail: /*i18n*/ { id: 'Rail' },
  start: /*i18n*/ { id: 'Place to measure from' },
  edge: /*i18n*/ { id: 'End of the roof to measure from' },
} as const;

const PLACES: Words<StoodOn> = {
  legs: /*i18n*/ {
    id: 'Along and Square: from the corner to the first leg of the table. Place the others from it.',
  },
  holders: /*i18n*/ {
    id: 'Along and Square: from the corner to the first rail holder of the table. Place the others from it.',
  },
};
const APART: Words<StoodOn> = {
  legs: /*i18n*/ {
    id: 'Each: from one leg to the next along the table. Deep: from one line of legs to the next.',
  },
  holders: /*i18n*/ {
    id: 'Each: from one rail holder to the next along the table. Deep: from one line of them to the next.',
  },
};
const DIFFER: Words<StoodOn> = {
  legs: /*i18n*/ { id: '“List”: these legs are not all the same. The list of them has each one.' },
  holders: /*i18n*/ {
    id: '“List”: these rail holders are not all the same. The list of them has each line.',
  },
};
const NOTE = {
  walls: /*i18n*/ { id: 'Measure from the inside of the wall.' },
  slope: /*i18n*/ { id: 'On a sloped roof, lay the tape on the roof.' },
  level: /*i18n*/ { id: 'Level each block first. Then stand the leg on it.' },
  next: /*i18n*/ { id: 'The other lists are on the next sheets.' },
  noBars: /*i18n*/ { id: 'The bars over them are not drawn here. Drawing S-01 has them.' },
} as const;
const HEIGHTS = /*i18n*/ {
  id: '{lines}: the height of these legs, from the floor or the soil to the top of the leg.',
};
const PAST = /*i18n*/ {
  id: 'Table {tables}: a leg stands past the end of the wall. Hold a line along the wall.',
};
const CARRIED = /*i18n*/ {
  id: 'Table {tables}: it has no legs of its own. The legs of the table beside it carry it.',
};

export function drawingLegsWords(t: T, { unit }: DrawingFigures): LegsWords {
  return {
    title: (on) => t(TITLE[on]),
    under: t(SAYS.under),
    row: (table, end) => (end === null ? assembled(`${table}`) : t(ROW[end], { table })),
    heads: eachWord(t, HEAD),
    each: (on) => t(EACH[on]),
    ...{ one: t(SAYS.one), varies: t(SAYS.varies) },
    facts: {
      concrete: t(SAYS.concrete),
      ...{ many: (on) => t(MANY[on]), load: (on) => t(LOAD[on]) },
      block: (long, wide, high) => t(SAYS.block, { long, wide, high }),
      blocks: (count, kg) =>
        t(SAYS.blocks, { count, kg: unit(kg, 'kg', { maximumFractionDigits: 0 }) }),
    },
    legend: eachWord(t, LEGEND),
    notes: {
      ...eachWord(t, NOTE),
      ...{ places: (on) => t(PLACES[on]), each: (on) => t(APART[on]) },
      varies: (on) => t(DIFFER[on]),
      ends: (ends) => ends.map((end) => t(LETTER[end])).join(' '),
      heights: (ends) => t(HEIGHTS, { lines: ends.map((end) => t(HEAD[end])).join(', ') }),
      ...{ past: (tables) => t(PAST, { tables }), carried: (tables) => t(CARRIED, { tables }) },
    },
  };
}
