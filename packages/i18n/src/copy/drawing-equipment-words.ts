import { compassOf, type EquipmentWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/** What the equipment layout says: each box on its wall, or on its stand. */

const EQUIPMENT = {
  look: /*i18n*/ { id: 'Wall {letter}. You look to the {way}' },
  lookInside: /*i18n*/ { id: 'Wall {letter}, from in the room. You look to the {way}' },
  inRoom: /*i18n*/ { id: 'On your right: {way}. You stand in the room.' },
  onGround: /*i18n*/ { id: 'On your right: {way}. You stand on the ground.' },
  onRoof: /*i18n*/ { id: 'On your right: {way}. You stand on: {roof}.' },
  fromLeft: /*i18n*/ {
    id: 'The middle of {box} is {length} from the left end of the wall.',
  },
  fromRight: /*i18n*/ {
    id: 'The middle of {box} is {length} from the right end of the wall.',
  },
  standing: /*i18n*/ { id: 'Boxes on stands' },
  toMiddle: /*i18n*/ { id: 'Right and Up go to the middle of a box' },
  battery: /*i18n*/ { id: 'Battery' },
  batteryNth: /*i18n*/ { id: 'Battery {nth}' },
  boxes: /*i18n*/ { id: 'Equipment' },
  box: /*i18n*/ { id: 'Box' },
  size: /*i18n*/ { id: 'Wide × high' },
  low: /*i18n*/ { id: 'Low' },
  top: /*i18n*/ { id: 'Top' },
  noPlace: /*i18n*/ { id: 'No place' },
  where: /*i18n*/ { id: 'Place of each box' },
  right: /*i18n*/ { id: 'Right' },
  up: /*i18n*/ { id: 'Up' },
  looks: /*i18n*/ { id: 'Front' },
  stands: /*i18n*/ { id: 'Stands' },
  standsUnder: /*i18n*/ { id: 'Not to scale' },
  standsMore: /*i18n*/ {
    id: 'Not to scale. {many, plural, one {# more: see the list} other {# more: see the list}}',
  },
  pipes: /*i18n*/ { id: 'Conduit' },
  free: /*i18n*/ { id: 'Free space, inverter' },
  beside: /*i18n*/ { id: 'At each side' },
  above: /*i18n*/ { id: 'Above' },
  below: /*i18n*/ { id: 'Below' },
  front: /*i18n*/ { id: 'In front' },
} as const;

const LEGEND = {
  dc: /*i18n*/ { id: 'DC cable' },
  ac: /*i18n*/ { id: 'AC cable' },
  earth: /*i18n*/ { id: 'Earthing cable' },
} as const;

const NOTE = {
  heights: /*i18n*/ { id: 'Low and Top are heights over the floor.' },
  cables: /*i18n*/ { id: 'W numbers: see the cable schedule.' },
  room: /*i18n*/ { id: 'Cables on the other side of the wall are not shown.' },
  ours: /*i18n*/ {
    id: 'No datasheet gives the size of: {names}. The sizes here are ours. Measure the real boxes.',
  },
} as const;

export function drawingEquipmentWords(t: T, say: DrawingFigures): EquipmentWords {
  const way = (deg: number) => compassWord(t, compassOf(deg));
  return {
    look: (letter, deg, inside) =>
      t(inside ? EQUIPMENT.lookInside : EQUIPMENT.look, { letter, way: way(deg) }),
    before: (deg, on) => {
      if (on === 'room') return t(EQUIPMENT.inRoom, { way: way(deg) });
      if (on === 'ground') return t(EQUIPMENT.onGround, { way: way(deg) });
      return t(EQUIPMENT.onRoof, { way: way(deg), roof: on.roof });
    },
    fromEnd: (end, box, length) =>
      t(end === 'left' ? EQUIPMENT.fromLeft : EQUIPMENT.fromRight, { box, length }),
    ...{ standing: t(EQUIPMENT.standing), toMiddle: t(EQUIPMENT.toMiddle) },
    battery: (nth) => (nth === null ? t(EQUIPMENT.battery) : t(EQUIPMENT.batteryNth, { nth })),
    boxes: {
      title: t(EQUIPMENT.boxes),
      heads: {
        ...{ box: t(EQUIPMENT.box), size: t(EQUIPMENT.size) },
        ...{ low: t(EQUIPMENT.low), top: t(EQUIPMENT.top) },
      },
      noPlace: t(EQUIPMENT.noPlace),
    },
    where: {
      title: t(EQUIPMENT.where),
      heads: {
        ...{ box: t(EQUIPMENT.box), right: t(EQUIPMENT.right) },
        ...{ up: t(EQUIPMENT.up), looks: t(EQUIPMENT.looks) },
      },
      looks: say.bearing,
    },
    stand: {
      ...{ title: t(EQUIPMENT.stands), under: t(EQUIPMENT.standsUnder) },
      more: (many) => t(EQUIPMENT.standsMore, { many }),
    },
    pipes: t(EQUIPMENT.pipes),
    free: {
      ...{ title: t(EQUIPMENT.free), beside: t(EQUIPMENT.beside), above: t(EQUIPMENT.above) },
      ...{ below: t(EQUIPMENT.below), front: t(EQUIPMENT.front) },
    },
    legend: { dc: t(LEGEND.dc), ac: t(LEGEND.ac), earth: t(LEGEND.earth) },
    notes: {
      ...{ heights: t(NOTE.heights), cables: t(NOTE.cables), room: t(NOTE.room) },
      ours: (names) => t(NOTE.ours, { names: names.join(', ') }),
    },
  };
}
