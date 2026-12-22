import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** One inverter, and all of them (`T-M05-006`, `A4`, `E45`, `E46`). */
const BOX = {
  name: /*i18n*/ { id: 'Inverter {nth}' },
  count: /*i18n*/ { id: '{count, plural, one {# inverter} other {# inverters}}' },
  load: /*i18n*/ { id: '{panels} of panels on {inverter}' },
  change: /*i18n*/ { id: 'Change' },
  changeAll: /*i18n*/ { id: 'Change all' },
  move: /*i18n*/ { id: 'Move it' },
  moveAll: /*i18n*/ { id: 'Move all' },
  add: /*i18n*/ { id: 'Add inverter' },
  remove: /*i18n*/ { id: 'Remove' },
  less: /*i18n*/ { id: 'One inverter less' },
  more: /*i18n*/ { id: 'One inverter more' },
  tile: /*i18n*/ {
    id: '{panels, plural, one {Inverter {nth}, {kw}, # panel} other {Inverter {nth}, {kw}, # panels}}',
  },
  number: /*i18n*/ { id: 'How many inverters' },
} as const;

const STOPS = {
  half: /*i18n*/ { id: 'If one stops, half still works' },
  other: /*i18n*/ { id: 'If one stops, the other still works' },
  others: /*i18n*/ { id: 'If one stops, the others still work' },
} as const;

/** The one line under − and +. */
const NOTE = {
  swapped: /*i18n*/ { id: '{to} fit better than {from}' },
  /** "2 × 15 kW": so many of so big ones. */
  many: /*i18n*/ { id: '{count, number} × {kw}' },
  keep: /*i18n*/ { id: 'Keep {kw}' },
  better: /*i18n*/ { id: '{kw} fits this number better' },
  betterWhy: /*i18n*/ { id: 'Tap to use it' },
  mostHere: /*i18n*/ {
    id: '{least, plural, one {{most, number} at most here. Each one needs # panel to start.} other {{most, number} at most here. Each one needs # panels to start.}}',
  },
  noMore: /*i18n*/ { id: 'So many do not work here' },
  noMoreWhy: /*i18n*/ { id: 'Your wiring stays as it was.' },
  tapEven: /*i18n*/ { id: 'Tap to share evenly' },
  tapAdd: /*i18n*/ { id: 'Tap to add an inverter' },
} as const;

/** One of several goes away (`E37`): its panels to the others, or to nobody. */
const REMOVE = {
  title: /*i18n*/ { id: 'Take inverter {nth} away?' },
  toOther: /*i18n*/ {
    id: '{count, plural, one {Its # panel goes to the other} other {Its # panels go to the other}}',
  },
  toOthers: /*i18n*/ {
    id: '{count, plural, one {Its # panel goes to the other {others, number}} other {Its # panels go to the other {others, number}}}',
  },
  onIt: /*i18n*/ {
    id: '{count, plural, one {# panel on it then} other {# panels on it then}}',
  },
  each: /*i18n*/ { id: '{count, plural, one {# panel each then} other {# panels each then}}' },
  eachSpan: /*i18n*/ { id: '{from, number} to {to, number} panels each then' },
  noPlace: /*i18n*/ {
    id: '{count, plural, one {Its # panel has no place then} other {Its # panels have no place then}}',
  },
  noPower: /*i18n*/ { id: 'They make no power' },
  away: /*i18n*/ { id: 'Take it away' },
  shareOne: /*i18n*/ { id: 'Share it over' },
  shareMany: /*i18n*/ { id: 'Share over the others' },
  bigger: /*i18n*/ { id: 'Change to one {kw}' },
} as const;

type Span = readonly [number, number];

export function studioWiringBoxesWords(t: T) {
  return {
    name: (nth: number) => t(BOX.name, { nth }),
    count: (count: number) => t(BOX.count, { count }),
    /** "23.4 kW of panels on 20 kW": never a percent, which reads as overloaded. */
    load: (panels: string, inverter: string) => t(BOX.load, { panels, inverter }),
    change: t(BOX.change),
    changeAll: t(BOX.changeAll),
    move: t(BOX.move),
    moveAll: t(BOX.moveAll),
    add: t(BOX.add),
    remove: t(BOX.remove),
    less: t(BOX.less),
    more: t(BOX.more),
    tile: (nth: number, kw: string, panels: number) => t(BOX.tile, { nth, kw, panels }),
    number: t(BOX.number),
    stops: (stops: keyof typeof STOPS) => t(STOPS[stops]),
    note: {
      many: (count: number, kw: string) => t(NOTE.many, { count, kw }),
      swapped: (to: TranslatedText, from: TranslatedText) => t(NOTE.swapped, { to, from }),
      keep: (kw: string) => t(NOTE.keep, { kw }),
      better: (kw: string) => t(NOTE.better, { kw }),
      betterWhy: t(NOTE.betterWhy),
      mostHere: (most: number, least: number) => t(NOTE.mostHere, { most, least }),
      noMore: t(NOTE.noMore),
      noMoreWhy: t(NOTE.noMoreWhy),
      tapEven: t(NOTE.tapEven),
      tapAdd: t(NOTE.tapAdd),
    },
    away: {
      title: (nth: number) => t(REMOVE.title, { nth }),
      /** Its panels go to the others. */
      share: (count: number, others: number): TranslatedText =>
        others === 1 ? t(REMOVE.toOther, { count }) : t(REMOVE.toOthers, { count, others }),
      after: ([from, to]: Span, others: number): TranslatedText => {
        if (others === 1) return t(REMOVE.onIt, { count: to });
        return from === to ? t(REMOVE.each, { count: to }) : t(REMOVE.eachSpan, { from, to });
      },
      noPlace: (count: number) => t(REMOVE.noPlace, { count }),
      noPower: t(REMOVE.noPower),
      away: t(REMOVE.away),
      shareIt: (others: number) => t(others === 1 ? REMOVE.shareOne : REMOVE.shareMany),
      bigger: (kw: string) => t(REMOVE.bigger, { kw }),
    },
  };
}
