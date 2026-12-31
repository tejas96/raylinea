import { compassOf, type DrawingWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { compassFacing } from './studio-panels-row';

type T = Translator['t'];

/** What an array layout says: its facts, its lists and its notes. */
const LAYOUT = {
  panels: /*i18n*/ { id: 'Panels' },
  make: /*i18n*/ { id: 'Make and model' },
  one: /*i18n*/ { id: 'One panel' },
  panel: /*i18n*/ { id: '{watt}, {size}' },
  countPower: /*i18n*/ { id: 'Count, power' },
  many: /*i18n*/ { id: '{count, number}, {power}' },
  tiltFacing: /*i18n*/ { id: 'Tilt, facing' },
  tilted: /*i18n*/ { id: '{tilt}, {way}' },
  tiltedBoth: /*i18n*/ { id: '{tilt}, both ways' },
  level: /*i18n*/ { id: 'level' },
  ways: /*i18n*/ { id: '{count, plural, one {# kind} other {# kinds}}' },
  tables: /*i18n*/ { id: 'Tables' },
  tablesLegs: /*i18n*/ { id: 'Tables, legs' },
  legs: /*i18n*/ { id: '{tables, number}, {legs, number}' },
  someLegs: /*i18n*/ {
    id: '{tables, number}, {legs, number}, {left, plural, one {# table not made} other {# tables not made}}',
  },
  noLegs: /*i18n*/ { id: '{tables, number}, legs not made' },
  legless: /*i18n*/ { id: '{tables, number}, no legs' },
  onRoof: /*i18n*/ { id: '{count, plural, one {# panel, {area}} other {# panels, {area}}}' },
  leastGap: /*i18n*/ { id: 'Least gap beside a table' },
  where: /*i18n*/ { id: 'Tables: place and size' },
  table: /*i18n*/ { id: 'Table' },
  right: /*i18n*/ { id: 'Right' },
  up: /*i18n*/ { id: 'Up' },
  wide: /*i18n*/ { id: 'Wide' },
  deep: /*i18n*/ { id: 'Deep' },
  high: /*i18n*/ { id: 'High' },
  tilt: /*i18n*/ { id: 'Tilt' },
  faces: /*i18n*/ { id: 'Faces' },
  both: /*i18n*/ { id: 'both' },
  inList: /*i18n*/ { id: 'see the list' },
  things: /*i18n*/ { id: 'On the roof' },
  thing: /*i18n*/ { id: 'Thing' },
  wall: /*i18n*/ { id: 'Parapet' },
  railing: /*i18n*/ { id: 'Railing' },
  tableNumber: /*i18n*/ { id: 'Table number' },
  lineNumbers: /*i18n*/ { id: 'Tables in this line' },
  aThing: /*i18n*/ { id: 'Thing on the roof' },
  gapUnder: /*i18n*/ { id: 'Gap under {length}' },
  guard: /*i18n*/ { id: 'Walkway or rail' },
  mark: /*i18n*/ { id: 'Right and Up start here' },
  tight: /*i18n*/ { id: 'Narrow gaps' },
  places: /*i18n*/ { id: '{count, plural, one {# place} other {# places}}' },
  toTable: /*i18n*/ { id: 'table {table} to table {other}' },
  toEdge: /*i18n*/ { id: 'table {table} to the edge' },
  toThing: /*i18n*/ { id: 'table {table} to a thing' },
  fromMark: /*i18n*/ {
    id: 'Right and Up are from the red mark to the nearest corner of the table.',
  },
  highFrom: /*i18n*/ { id: 'High is from the roof to the top edge of the table.' },
  noGuard: /*i18n*/ { id: 'No walkway and no rail is on the roofs of this sheet.' },
  toStairs: /*i18n*/ { id: 'The way to the stairs needs {length}. Check it.' },
  slope: /*i18n*/ { id: '{roof} slopes: along the slope a length is {times} times as long.' },
  allSlope: /*i18n*/ { id: 'The roofs slope: along the slope a length is longer than here.' },
} as const;

/** Flatter than this a panel lies level, in degrees. */
const LEVEL = 0.05;

export function drawingLayoutWords(t: T, say: DrawingFigures): DrawingWords['layout'] {
  const { degrees, bearing, watt } = say;
  return {
    ...{ panels: t(LAYOUT.panels), make: t(LAYOUT.make), one: t(LAYOUT.one) },
    panel: (power, size) => {
      if (power === null) return size ?? '–';
      return size === null ? watt(power) : t(LAYOUT.panel, { watt: watt(power), size });
    },
    countPower: t(LAYOUT.countPower),
    many: (count, power) => t(LAYOUT.many, { count, power }),
    tiltFacing: t(LAYOUT.tiltFacing),
    tilted: (tiltDeg, facingDeg, both) => {
      if (tiltDeg < LEVEL) return t(LAYOUT.level);
      const tilt = degrees(tiltDeg);
      if (both) return t(LAYOUT.tiltedBoth, { tilt });
      const way = compassFacing(t, say.wholeBearing(facingDeg), compassOf(facingDeg));
      return t(LAYOUT.tilted, { tilt, way });
    },
    ways: (count) => t(LAYOUT.ways, { count }),
    ...{ tables: t(LAYOUT.tables), tablesLegs: t(LAYOUT.tablesLegs) },
    legs: (tables, made) => {
      if (made === null || made.tablesLeft >= tables) return t(LAYOUT.noLegs, { tables });
      const { legs, tablesLeft: left } = made;
      if (left > 0) return t(LAYOUT.someLegs, { tables, legs, left });
      return legs === 0 ? t(LAYOUT.legless, { tables }) : t(LAYOUT.legs, { tables, legs });
    },
    onRoof: (count, area) => t(LAYOUT.onRoof, { count, area }),
    ...{ leastGap: t(LAYOUT.leastGap), where: t(LAYOUT.where) },
    columns: [
      ...([t(LAYOUT.table), t(LAYOUT.right), t(LAYOUT.up)] as const),
      ...([t(LAYOUT.wide), t(LAYOUT.deep), t(LAYOUT.high)] as const),
    ],
    eachWay: [t(LAYOUT.tilt), t(LAYOUT.faces)],
    degrees: bearing,
    ...{ bothWays: t(LAYOUT.both), inList: t(LAYOUT.inList), things: t(LAYOUT.things) },
    ...{ thing: t(LAYOUT.thing), high: t(LAYOUT.high) },
    over: (metres) => (metres < 0 ? `−${say.length(-metres)}` : say.length(metres)),
    wall: (build, roof) => {
      const wall = t(build === 'railing' ? LAYOUT.railing : LAYOUT.wall);
      return roof === null ? wall : assembled(`${wall}, ${roof}`);
    },
    ...{ tableNumber: t(LAYOUT.tableNumber), lineNumbers: t(LAYOUT.lineNumbers) },
    aThing: t(LAYOUT.aThing),
    gapUnder: (length) => t(LAYOUT.gapUnder, { length }),
    ...{ guard: t(LAYOUT.guard), mark: t(LAYOUT.mark), tight: t(LAYOUT.tight) },
    places: (count) => t(LAYOUT.places, { count }),
    between: (table, to) => {
      if (to.is === 'edge') return t(LAYOUT.toEdge, { table });
      if (to.is === 'thing') return t(LAYOUT.toThing, { table });
      return t(LAYOUT.toTable, { table, other: to.number });
    },
    ...{ fromMark: t(LAYOUT.fromMark), highFrom: t(LAYOUT.highFrom), noGuard: t(LAYOUT.noGuard) },
    toStairs: (length) => t(LAYOUT.toStairs, { length }),
    seenAbove: (roof, times) => t(LAYOUT.slope, { roof, times }),
    allSlope: t(LAYOUT.allSlope),
  };
}
