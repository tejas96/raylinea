import type { TranslatedText } from '@raylinea/contracts';
import type { CompassWay, KnownHold, ObjectKind, RowNumber, RowStop } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { nameInLine } from './in-line';
import { panelHoldWord } from './studio-panels-card';

type T = Translator['t'];

/** A row in hand: its bar, its − and +, its distances and why it stopped. */
const ROW = {
  of: /*i18n*/ { id: 'Row of {count, number}' },
  figures: /*i18n*/ { id: '{kwp}\u00a0kWp, {tilt}°' },
  held: /*i18n*/ { id: '{figures}, {hold}' },
  panels: /*i18n*/ { id: 'Take panels out or put them in' },
  other: /*i18n*/ { id: 'Use another panel' },
  turn: /*i18n*/ { id: 'Turn 90°' },
  copy: /*i18n*/ { id: 'Copy' },
  split: /*i18n*/ { id: 'Split in two' },
  lock: /*i18n*/ { id: 'Lock' },
  delete: /*i18n*/ { id: 'Delete the row' },
  letGo: /*i18n*/ { id: 'Let the row go' },
  touch: /*i18n*/ { id: 'Tap − to take a panel out, + to put one in' },
  touchShort: /*i18n*/ { id: 'Tap − or + on the roof' },
  done: /*i18n*/ { id: 'Done' },
  takeOut: /*i18n*/ { id: 'Take panel {number} out' },
  putIn: /*i18n*/ { id: 'Put panel {number} in' },
  longer: /*i18n*/ { id: 'Add a panel at this end' },
  drag: /*i18n*/ { id: 'Drag the row. Tap a distance to type it.' },
  dragShort: /*i18n*/ { id: 'Tap a distance to type it' },
  type: /*i18n*/ { id: 'Type the distance: {length}' },
  distance: /*i18n*/ { id: 'Distance' },
  closeDistance: /*i18n*/ { id: 'Close the distance' },
  facing: /*i18n*/ { id: '{degrees}° {way}' },
  raise: /*i18n*/ { id: 'Raise the row' },
  numbers: /*i18n*/ { id: 'Tilt and gaps' },
  numbersHeld: /*i18n*/ { id: 'Tilt and gaps · {hold}' },
  tooHigh: /*i18n*/ { id: 'Too high for blocks: bolts hold it now. Seal every hole in the roof.' },
  forAll: /*i18n*/ { id: 'Use for all rows' },
  clear: /*i18n*/ { id: 'No row shades the next on {date}, from {from} to {to} sun time' },
  shades: /*i18n*/ {
    id: '{count, plural, one {# row shades the next in winter. It needs {gap}.} other {# rows shade the next in winter. They need {gap}.}}',
  },
  shaded: /*i18n*/ {
    id: 'The row in front shades this one in winter. Keep {gap} between them.',
  },
  shadedMany: /*i18n*/ {
    id: 'The row in front shades these in winter. Keep {gap} between them.',
  },
  heater: /*i18n*/ { id: 'This row shades the solar water heater in winter.' },
  heaterMany: /*i18n*/ { id: 'These rows shade the solar water heater in winter.' },
} as const;

const NUMBER = {
  tilt: /*i18n*/ { id: 'Tilt' },
  low: /*i18n*/ { id: 'Low edge height' },
  between: /*i18n*/ { id: 'Gap between rows' },
  gap: /*i18n*/ { id: 'Gap between panels' },
} as const;
const OVER_ROOF = /*i18n*/ { id: 'Height over the roof' };

const STOP = {
  no_panels: /*i18n*/ { id: 'This roof takes no panels.' },
  off: /*i18n*/ { id: 'The row stops here. This is the edge of the roof.' },
  edge: /*i18n*/ { id: 'The row stops here. This is the edge gap.' },
  row: /*i18n*/ { id: 'The row stops here. Another row is in the way.' },
  free: /*i18n*/ { id: 'The row stops here. You keep this place free.' },
  rod: /*i18n*/ { id: 'The row stops here. An LA stands there.' },
  box: /*i18n*/ { id: 'The row stops here. The inverter stands there.' },
  battery: /*i18n*/ { id: 'The row stops here. The battery stands there.' },
  thing: /*i18n*/ { id: 'The row stops here. In the way: {thing}.' },
  opens: /*i18n*/ { id: 'The row stops here. This must open to the sky: {thing}.' },
  locked: /*i18n*/ { id: 'This row is locked.' },
  no_room: /*i18n*/ { id: 'There is no free place for it on this roof.' },
  fewer: /*i18n*/ { id: 'Only {left} of {of} panels fit here · Undo brings them back' },
} as const;

/** The same of several rows in hand. */
const STOP_MANY = {
  no_panels: STOP.no_panels,
  off: /*i18n*/ { id: 'The rows stop here. This is the edge of the roof.' },
  edge: /*i18n*/ { id: 'The rows stop here. This is the edge gap.' },
  row: /*i18n*/ { id: 'The rows stop here. Another row is in the way.' },
  free: /*i18n*/ { id: 'The rows stop here. You keep this place free.' },
  rod: /*i18n*/ { id: 'The rows stop here. An LA stands there.' },
  box: /*i18n*/ { id: 'The rows stop here. The inverter stands there.' },
  battery: /*i18n*/ { id: 'The rows stop here. The battery stands there.' },
  thing: /*i18n*/ { id: 'The rows stop here. In the way: {thing}.' },
  opens: /*i18n*/ { id: 'The rows stop here. This must open to the sky: {thing}.' },
  locked: STOP.locked,
  no_room: /*i18n*/ { id: 'There is no free place for them on this roof.' },
  fewer: STOP.fewer,
} as const;

/** The eight ways as a compass writes them. */
const SHORT_WAY: Readonly<Record<CompassWay, { id: string }>> = {
  north: /*i18n*/ { id: 'N' },
  north_east: /*i18n*/ { id: 'NE' },
  east: /*i18n*/ { id: 'E' },
  south_east: /*i18n*/ { id: 'SE' },
  south: /*i18n*/ { id: 'S' },
  south_west: /*i18n*/ { id: 'SW' },
  west: /*i18n*/ { id: 'W' },
  north_west: /*i18n*/ { id: 'NW' },
};

/** "188° S": a bearing with its compass way, as a row's low edge or a floor's fall looks. */
export const compassFacing = (t: T, degrees: string, way: CompassWay): TranslatedText =>
  t(ROW.facing, { degrees, way: t(SHORT_WAY[way]) });

export function studioPanelsRowWords(t: T, kindName: (kind: ObjectKind) => TranslatedText) {
  return {
    rowOf: (count: number) => t(ROW.of, { count }),
    /** `tilt`: `null` for a row that lies flat, which has none of its own. */
    rowFigures: (kwp: string, tilt: string | null): TranslatedText =>
      tilt === null ? assembled(`${kwp}\u00a0kWp`) : t(ROW.figures, { kwp, tilt }),
    /** A row's figures with how the roof holds it; `null` where rows in hand are held in two ways. */
    rowHeld: (figures: TranslatedText, hold: KnownHold | null): TranslatedText =>
      hold === null ? figures : t(ROW.held, { figures, hold: nameInLine(panelHoldWord(t, hold)) }),
    rowPanels: t(ROW.panels),
    rowOther: t(ROW.other),
    rowTurn: t(ROW.turn),
    rowCopy: t(ROW.copy),
    rowSplit: t(ROW.split),
    rowLock: t(ROW.lock),
    rowDelete: t(ROW.delete),
    rowLetGo: t(ROW.letGo),
    rowTouch: (short: boolean) => t(short ? ROW.touchShort : ROW.touch),
    rowDone: t(ROW.done),
    rowSpot: (cell: number | 'first' | 'last', filled: boolean) => {
      if (typeof cell !== 'number') return t(ROW.longer);
      return t(filled ? ROW.takeOut : ROW.putIn, { number: cell + 1 });
    },
    rowDrag: (short: boolean) => t(short ? ROW.dragShort : ROW.drag),
    rowType: (length: string) => t(ROW.type, { length }),
    rowDistanceTitle: t(ROW.distance),
    rowDistanceClose: t(ROW.closeDistance),
    /** "188° S": which way the row's low edge looks. */
    rowFacing: (degrees: string, way: CompassWay) => compassFacing(t, degrees, way),
    rowRaise: t(ROW.raise),
    rowNumbers: t(ROW.numbers),
    rowNumbersHeld: (hold: KnownHold | null): TranslatedText =>
      hold === null ? t(ROW.numbers) : t(ROW.numbersHeld, { hold: panelHoldWord(t, hold) }),
    rowTooHigh: t(ROW.tooHigh),
    /** `sloped`: the row lies on a sloped side, so its height is over the roof. */
    rowNumber: (key: RowNumber, sloped: boolean) =>
      t(key === 'low' && sloped ? OVER_ROOF : NUMBER[key]),
    rowForAll: t(ROW.forAll),
    rowsClear: (from: string, to: string, date: string) => t(ROW.clear, { from, to, date }),
    rowsShade: (count: number, gap: string) => t(ROW.shades, { count, gap }),
    rowShaded: (many: boolean, gap: string) => t(many ? ROW.shadedMany : ROW.shaded, { gap }),
    rowShadesHeater: (many: boolean) => t(many ? ROW.heaterMany : ROW.heater),
    rowStop: (
      said: RowStop & { readonly kind: ObjectKind | null; readonly opens: boolean },
      many: boolean,
    ): TranslatedText => {
      const stop = many ? STOP_MANY : STOP;
      if (said.why === 'fewer') return t(stop.fewer, { left: said.left, of: said.of });
      if (said.why !== 'thing') return t(stop[said.why]);
      if (said.kind === null) return t(stop.row);
      return t(said.opens ? stop.opens : stop.thing, { thing: nameInLine(kindName(said.kind)) });
    },
  };
}
