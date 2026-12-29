import type { CableMarked, DrawingWords, ElectricWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { drawingBoxNames } from './drawing-box-names';
import { drawingClientWords } from './drawing-client-words';
import { drawingEarthWords, drawingLightningWords } from './drawing-earth-words';
import { drawingEquipmentWords } from './drawing-equipment-words';
import type { DrawingFigures } from './drawing-figures';
import { NOT_SAID } from './drawing-head';
import { drawingLineListWords } from './drawing-line-list-words';
import { drawingLineWords } from './drawing-line-words';
import { drawingSignWords } from './drawing-sign-words';
import { drawingStringWords } from './drawing-string-words';
import { drawingSwitchWords } from './drawing-switch-words';
import { bomLeftSaid, bomPartSaid } from './studio-bom';
import { bomUnitSaid } from './studio-bom-items';

type T = Translator['t'];

/** The words of every cable, and of the cable schedule. */

const HEAD = {
  title: /*i18n*/ { id: 'Cables' },
  cable: /*i18n*/ { id: 'Cable' },
  way: /*i18n*/ { id: 'From, to' },
  size: /*i18n*/ { id: 'Size' },
  made: /*i18n*/ { id: 'Kind' },
  metres: /*i18n*/ { id: 'Length' },
  loss: /*i18n*/ { id: 'Loss' },
  pipe: /*i18n*/ { id: 'Conduit' },
} as const;

const SCHEDULE = {
  under: /*i18n*/ { id: 'Length of one way, with no wastage' },
  order: /*i18n*/ { id: 'Order qty, as in the BOM' },
  qty: /*i18n*/ { id: 'Qty' },
  wastage: /*i18n*/ { id: 'Wastage' },
  orderQty: /*i18n*/ { id: 'Order qty' },
  drawn: /*i18n*/ { id: '{cable}, by hand. The drawings have {size}.' },
  more: /*i18n*/ { id: '{cable}: {amount} more, by hand.' },
  fewer: /*i18n*/ { id: '{cable}: {amount} fewer, by hand.' },
  off: /*i18n*/ { id: '{cable}: not in the order.' },
  marks: /*i18n*/ { id: 'Marks on site' },
  red: /*i18n*/ { id: '{mark} red' },
  black: /*i18n*/ { id: '{mark} black' },
  rules: /*i18n*/ { id: 'Rules used' },
  lossDc: /*i18n*/ { id: 'Loss, DC' },
  lossAc: /*i18n*/ { id: 'Loss, AC' },
  hot: /*i18n*/ { id: 'Hot roof' },
  solar: /*i18n*/ { id: 'Solar cable' },
  copper: /*i18n*/ { id: 'AC cable' },
  laying: /*i18n*/ { id: 'Laying' },
  most: /*i18n*/ { id: '{percent} at most' },
  atBoth: /*i18n*/ { id: 'Put the mark of a cable at both ends.' },
  inPipe: /*i18n*/ { id: 'Cables go in conduit or tray.' },
  held: /*i18n*/ { id: 'A clip each {metres}.' },
  noJoint: /*i18n*/ { id: 'No joint inside a conduit.' },
  short: /*i18n*/ {
    id: 'String {numbers}: no way found between two rows. The length is without that cable.',
  },
} as const;

const GOES = {
  stringBox: /*i18n*/ { id: 'String {nth} to {end}' },
  lineBox: /*i18n*/ { id: 'Line {nth} to {end}' },
  scbBox: /*i18n*/ { id: 'SCB {nth} to {end}' },
  scbAlone: /*i18n*/ { id: 'SCB to {end}' },
  battery: /*i18n*/ { id: 'Battery to {end}' },
  inverter: /*i18n*/ { id: 'inverter' },
  inverterNth: /*i18n*/ { id: 'inverter {nth}' },
  fromInverter: /*i18n*/ { id: 'Inverter to {end}' },
  fromInverterNth: /*i18n*/ { id: 'Inverter {nth} to {end}' },
  boxTo: /*i18n*/ { id: '{box} to {end}' },
  toMeter: /*i18n*/ { id: '{box} to net meter' },
  frames: /*i18n*/ { id: 'Panels and MMS to earth pit' },
  boxes: /*i18n*/ { id: 'Inverter and boxes to earth pit' },
  lightning: /*i18n*/ { id: 'LA to its earth pit' },
  joint: /*i18n*/ { id: 'Earth pit to earth pit' },
  wires: /*i18n*/ { id: '{way}, {count, plural, one {# wire} other {# wires}}' },
} as const;

const MADE = {
  solar: /*i18n*/ { id: 'Solar' },
  copper: /*i18n*/ { id: 'Copper' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  earth: /*i18n*/ { id: 'Earth' },
  strip: /*i18n*/ { id: 'GI strip' },
  noWay: /*i18n*/ { id: 'No way found' },
  tray: /*i18n*/ { id: 'Tray' },
} as const;

/** Where a cable goes, from its start to its end. */
function goesWords(
  t: T,
  names: ReturnType<typeof drawingBoxNames>,
): (goes: CableMarked['goes']) => string {
  const inverter = (nth: number | null) =>
    nth === null ? t(GOES.inverter) : t(GOES.inverterNth, { nth: `${nth}` });
  const named = (box: keyof typeof names) => (nth: number | null) =>
    names[box](nth === null ? null : `${nth}`);
  const [board, main] = [named('acdb'), named('main')];
  const ends = { inverter, board, combiner: named('combiner') };
  return (goes) => {
    switch (goes.from) {
      case 'string':
        return t(goes.to === 'board' ? GOES.lineBox : GOES.stringBox, {
          nth: `${goes.nth}`,
          end: ends[goes.to](goes.at),
        });
      case 'combiner':
        return goes.nth === null
          ? t(GOES.scbAlone, { end: inverter(goes.at) })
          : t(GOES.scbBox, { nth: `${goes.nth}`, end: inverter(goes.at) });
      case 'battery':
        return t(GOES.battery, { end: inverter(goes.at) });
      case 'ac_battery':
        return t(GOES.battery, { end: board(goes.at) });
      case 'inverter':
        return goes.nth === null
          ? t(GOES.fromInverter, { end: board(goes.at) })
          : t(GOES.fromInverterNth, { nth: `${goes.nth}`, end: board(goes.at) });
      case 'board':
        return t(GOES.boxTo, { box: board(goes.nth), end: main(goes.at) });
      case 'last':
        return t(GOES.toMeter, { box: goes.main ? main(null) : board(null) });
      case 'earth':
        return t(GOES[goes.part]);
    }
  };
}

/** Its size as it is written on the drum, and what it is made of. */
function cableWords(t: T, say: DrawingFigures): ElectricWords['cable'] {
  const mm2 = (size: number) => `${say.number(size)} mm²`;
  return {
    list: {
      title: t(HEAD.title),
      heads: {
        ...{ cable: t(HEAD.cable), way: t(HEAD.way), size: t(HEAD.size), made: t(HEAD.made) },
        ...{ metres: t(HEAD.metres), loss: t(HEAD.loss), pipe: t(HEAD.pipe) },
      },
    },
    goes: goesWords(t, drawingBoxNames(t, say.names)),
    wires: (way, count) => (count < 2 ? way : t(GOES.wires, { way, count })),
    size: (made) => {
      if (made === null) return NOT_SAID;
      if (made.is === 'strip') return made.size;
      if (made.is === 'earth') return `1 × ${mm2(made.mm2)}`;
      const { mm2: size, sideBySide } = made.pick;
      const wires = made.is === 'ac' ? made.cores : 2;
      const each = made.is === 'ac' ? `${wires} × ${mm2(size)}` : `2 × 1 × ${mm2(size)}`;
      return sideBySide > 1 ? `${sideBySide} × (${each})` : each;
    },
    made: (made) => {
      if (made === null) return NOT_SAID;
      if (made.is === 'solar') return t(MADE.solar);
      if (made.is === 'earth') return t(MADE.earth);
      if (made.is === 'strip') return t(MADE.strip);
      const metal = made.pick.metal === 'copper' ? t(MADE.copper) : t(MADE.aluminium);
      return `${metal}, ${made.hot ? 'XLPE' : 'PVC'}`;
    },
    ...{ metres: say.metres, lost: t(MADE.noWay) },
    percent: (percent) => (percent === null ? NOT_SAID : say.percent(percent)),
    pipe: (pipe) => (pipe === null ? NOT_SAID : pipe === 'tray' ? t(MADE.tray) : `${pipe} mm`),
    bought: (name) => bomPartSaid(t, name, say.names),
    under: t(SCHEDULE.under),
    order: {
      title: t(SCHEDULE.order),
      heads: {
        ...{ cable: t(HEAD.cable), qty: t(SCHEDULE.qty), wastage: t(SCHEDULE.wastage) },
        order: t(SCHEDULE.orderQty),
      },
      amount: (count, unit) => `${say.number(count)} ${bomUnitSaid(t, unit, count)}`,
      drawn: (cable, size) => t(SCHEDULE.drawn, { cable, size }),
      byHand: (cable, amount, more) => t(more ? SCHEDULE.more : SCHEDULE.fewer, { cable, amount }),
      off: (cable) => t(SCHEDULE.off, { cable }),
    },
    marks: {
      title: t(SCHEDULE.marks),
      plus: (nth) => t(SCHEDULE.red, { mark: `${nth}+` }),
      minus: (nth) => t(SCHEDULE.black, { mark: `${nth}−` }),
    },
    rules: {
      ...{ title: t(SCHEDULE.rules), lossDc: t(SCHEDULE.lossDc), lossAc: t(SCHEDULE.lossAc) },
      ...{ hot: t(SCHEDULE.hot), solar: t(SCHEDULE.solar), copper: t(SCHEDULE.copper) },
      laying: t(SCHEDULE.laying),
      most: (percent) => t(SCHEDULE.most, { percent: `${say.number(percent)} %` }),
      hotRoof: (air, more) => `${say.celsius(air)} + ${say.celsius(more)}`,
    },
    notes: (held) => [
      ...[t(SCHEDULE.atBoth), t(SCHEDULE.inPipe)],
      ...[t(SCHEDULE.held, { metres: say.lengthUnit(held) }), t(SCHEDULE.noJoint)],
    ],
    short: (numbers) => t(SCHEDULE.short, { numbers }),
    noEarth: (count) => bomLeftSaid(t, { kind: 'no_earth', count }),
  };
}

export function drawingElectricWords(
  t: T,
  say: DrawingFigures,
  caseOf: DrawingWords['place']['company'],
): ElectricWords {
  const { line, part } = drawingLineWords(t, say, caseOf);
  const switchOff = drawingSwitchWords(t, say);
  return {
    ...{ line, ...drawingLineListWords(t, say, part) },
    ...{ cable: cableWords(t, say), strings: drawingStringWords(t, say) },
    safety: {
      switchOff,
      client: drawingClientWords(t, say),
      signs: drawingSignWords(t, say, switchOff),
    },
    build: {
      equipment: drawingEquipmentWords(t, say),
      ...{ earth: drawingEarthWords(t), lightning: drawingLightningWords(t) },
    },
  };
}
