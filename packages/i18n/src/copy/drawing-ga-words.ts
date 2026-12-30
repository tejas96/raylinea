import type { GaWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { STRUCTURE_DISCLAIMER } from './structure-disclaimer';
import { steelPartWord } from './studio-steel-parts';

type T = Translator['t'];

/** What the MMS GA drawing says: a table from above, from before it and from its side, and what it is made of. */

const VIEWS = {
  top: /*i18n*/ { id: 'Top view, table {tables}' },
  through: /*i18n*/ { id: 'The steel is under the panels. It is drawn over them.' },
  front: /*i18n*/ { id: 'Front view' },
  along: /*i18n*/ { id: 'You look up along the roof.' },
  side: /*i18n*/ { id: 'Side view' },
  solid: /*i18n*/ { id: 'In 3D' },
  noScale: /*i18n*/ { id: 'Not to scale' },
  end: /*i18n*/ { id: 'One end of the table. Not to scale' },
} as const;

const MEMBERS = {
  title: /*i18n*/ { id: 'Members' },
  number: /*i18n*/ { id: 'No.' },
  part: /*i18n*/ { id: 'Part' },
  size: /*i18n*/ { id: 'Size' },
  many: /*i18n*/ { id: 'Pieces' },
  byEngineer: /*i18n*/ { id: 'Engineer gives it' },
} as const;

const TABLE = {
  title: /*i18n*/ { id: '{count, plural, one {This table} other {Each of these # tables}}' },
  oneFrame: /*i18n*/ { id: 'These tables, on one frame' },
  frames: /*i18n*/ { id: 'Each of these {count, number} frames' },
  tables: /*i18n*/ { id: 'Table' },
  panels: /*i18n*/ { id: 'Panels' },
  legs: /*i18n*/ { id: 'Legs' },
  tilt: /*i18n*/ { id: 'Tilt' },
  low: /*i18n*/ { id: 'Low edge over the floor' },
  high: /*i18n*/ { id: 'High edge over the floor' },
  roof: /*i18n*/ { id: 'On' },
  roofs: /*i18n*/ { id: '{count, plural, one {# roof} other {# roofs}}' },
} as const;

const NOTES = {
  exact: /*i18n*/ { id: 'All lengths are in metres, to the millimetre.' },
  edges: /*i18n*/ { id: 'The low edge and the high edge are the under side of the panel.' },
  legs: /*i18n*/ { id: 'A length beside a leg is the leg as it is cut. It ends under its beam.' },
  square: /*i18n*/ { id: 'The roof slopes. Heights are square to it.' },
  beam: /*i18n*/ { id: 'The size of the beams comes from the engineer.' },
  bolts: /*i18n*/ {
    id: 'Bolts, clamps and the plates between two bars are not drawn. The BOM counts them.',
  },
  falls: /*i18n*/ { id: 'The floor falls to its drain. Its line here is its highest place.' },
  offLine: /*i18n*/ { id: 'Supports drawn on one line can stand up to {length} apart.' },
  shared: /*i18n*/ { id: 'A block here also carries the next table. It is one block.' },
  noSteel: /*i18n*/ { id: 'Table {tables} has no steel yet, so it has no drawing.' },
  byEngineer: /*i18n*/ { id: 'An engineer draws the steel of table {tables}.' },
} as const;

export function drawingGaWords(t: T, { unit }: DrawingFigures): GaWords {
  const whole = { maximumFractionDigits: 0 };
  return {
    top: (tables) => t(VIEWS.top, { tables }),
    ...{ through: t(VIEWS.through), front: t(VIEWS.front), along: t(VIEWS.along) },
    ...{ side: t(VIEWS.side), solid: t(VIEWS.solid) },
    solidUnder: (end) => t(end ? VIEWS.end : VIEWS.noScale),
    members: {
      ...{ title: t(MEMBERS.title), number: t(MEMBERS.number) },
      ...{ part: t(MEMBERS.part), size: t(MEMBERS.size), many: t(MEMBERS.many) },
      byEngineer: t(MEMBERS.byEngineer),
      name: (part) => steelPartWord(t, part, 'one') ?? part,
      block: (long, wide, high) => `${long} × ${wide} × ${unit(high, 'mm', whole)}`,
    },
    table: {
      title: (count, frames) => {
        if (count === frames) return t(TABLE.title, { count });
        return frames === 1 ? t(TABLE.oneFrame) : t(TABLE.frames, { count: frames });
      },
      heads: {
        ...{ tables: t(TABLE.tables), panels: t(TABLE.panels), legs: t(TABLE.legs) },
        ...{ tilt: t(TABLE.tilt), low: t(TABLE.low), high: t(TABLE.high), roof: t(TABLE.roof) },
      },
      roofs: (count) => t(TABLE.roofs, { count }),
    },
    notes: {
      ...{ exact: t(NOTES.exact), edges: t(NOTES.edges), legs: t(NOTES.legs) },
      ...{ square: t(NOTES.square), beam: t(NOTES.beam), bolts: t(NOTES.bolts) },
      ...{ shared: t(NOTES.shared), falls: t(NOTES.falls) },
      offLine: (length) => t(NOTES.offLine, { length }),
      estimate: t(STRUCTURE_DISCLAIMER),
      noSteel: (tables) => t(NOTES.noSteel, { tables }),
      byEngineer: (tables) => t(NOTES.byEngineer, { tables }),
    },
  };
}
