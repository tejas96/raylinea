import type { TranslatedText } from '@raylinea/contracts';
import type { WiringFault } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** One inverter, and all of them. */
const BOX = {
  name: /*i18n*/ { id: 'Inverter {nth}' },
  count: /*i18n*/ { id: '{count, plural, one {# inverter} other {# inverters}}' },
  load: /*i18n*/ { id: '{panels} of panels on {inverter}' },
  onPhase: /*i18n*/ { id: '{load}, on phase {phase, number}' },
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
  rowBare: /*i18n*/ { id: '{panels, plural, one {# panel} other {# panels}}' },
  /** One whose datasheet gives no kW. */
  tileBare: /*i18n*/ {
    id: '{panels, plural, one {Inverter {nth}, # panel} other {Inverter {nth}, # panels}}',
  },
  /** In a list under its own name. */
  row: /*i18n*/ { id: '{panels, plural, one {{kw}, # panel} other {{kw}, # panels}}' },
  number: /*i18n*/ { id: 'How many inverters' },
} as const;

const STOPS = {
  half: /*i18n*/ { id: 'If one stops, half still works' },
  other: /*i18n*/ { id: 'If one stops, the other still works' },
  others: /*i18n*/ { id: 'If one stops, the others still work' },
} as const;
/** With no meter, the one that all the others need. */
const STOPS_ALL = /*i18n*/ { id: 'If inverter {nth} stops, the house has no power' };

/** The one line over − and +. */
const NOTE = {
  swapped: /*i18n*/ { id: '{to} fit better than {from}' },
  keep: /*i18n*/ { id: 'Keep {kw}' },
  better: /*i18n*/ { id: '{kw} fits this number better' },
  betterWhy: /*i18n*/ { id: 'Tap to use it' },
  mostHere: /*i18n*/ {
    id: '{least, plural, one {{most, number} at most here. Each one needs # panel to start.} other {{most, number} at most here. Each one needs # panels to start.}}',
  },
  noMore: /*i18n*/ { id: 'So many do not work here' },
  noMoreWhy: /*i18n*/ { id: 'Your wiring stays as it was.' },
  same: /*i18n*/ { id: 'The new wiring came out the same · nothing changed' },
  failed: /*i18n*/ { id: 'We could not work that out' },
  failedWhy: /*i18n*/ { id: 'Nothing changed. Tap to try again' },
  tapEven: /*i18n*/ { id: 'Tap to share evenly' },
  tapAdd: /*i18n*/ { id: 'Tap to add an inverter' },
} as const;

/** One of several goes away (`E37`): its panels to the others, or to nobody. */
const REMOVE = {
  title: /*i18n*/ { id: 'Take inverter {nth} away?' },
  toOther: /*i18n*/ {
    id: '{count, plural, one {The other can take its # panel} other {The other can take its # panels}}',
  },
  toOthers: /*i18n*/ {
    id: '{count, plural, one {The other {others, number} can take its # panel} other {The other {others, number} can take its # panels}}',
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
  bent: /*i18n*/ { id: 'The cable that you bent goes too' },
  batteryAway: /*i18n*/ { id: 'If you take it away, its battery goes too' },
  away: /*i18n*/ { id: 'Take it away' },
  shareOne: /*i18n*/ { id: 'Share it over' },
  shareMany: /*i18n*/ { id: 'Share over the others' },
  bigger: /*i18n*/ { id: 'Change to one {kw}' },
  evenly: /*i18n*/ { id: 'Share evenly' },
  evenlyWhy: /*i18n*/ { id: 'It has no string. Share the panels over all inverters' },
} as const;

/** Why the panels of one inverter stand in amber or red, in the least words, under its picture. */
const SHORT = {
  bad: /*i18n*/ { id: 'bad place' },
  sun: /*i18n*/ { id: 'in the sun' },
  room: /*i18n*/ { id: 'little room' },
  over: /*i18n*/ { id: 'too many' },
  full: /*i18n*/ { id: 'a lot' },
  big: /*i18n*/ { id: 'a bit big' },
  tooBig: /*i18n*/ { id: 'too big' },
} as const;

const SHORT_OF: Partial<Record<WiringFault['kind'], (typeof SHORT)[keyof typeof SHORT]>> = {
  ...{ gone: SHORT.bad, blocked: SHORT.bad, indoors: SHORT.bad, in_sun: SHORT.sun },
  ...{ way_out: SHORT.room, walk: SHORT.room, over_panels: SHORT.over, full: SHORT.full },
  ...{ big: SHORT.big, too_big: SHORT.tooBig },
};

type Span = readonly [number, number];

export function studioWiringBoxesWords(t: T) {
  return {
    name: (nth: number) => t(BOX.name, { nth }),
    count: (count: number) => t(BOX.count, { count }),
    /** "23.4 kWp of panels on 20 kW": never a percent, which reads as overloaded. */
    load: (panels: string, inverter: string) => t(BOX.load, { panels, inverter }),
    /** "5 kWp of panels on 5 kW, on phase 1": an inverter of 1 phase on a 3-phase meter. */
    onPhase: (load: TranslatedText, phase: number) => t(BOX.onPhase, { load, phase }),
    change: t(BOX.change),
    changeAll: t(BOX.changeAll),
    move: t(BOX.move),
    moveAll: t(BOX.moveAll),
    add: t(BOX.add),
    remove: t(BOX.remove),
    less: t(BOX.less),
    more: t(BOX.more),
    /** `null` where the note of the card or its own card says it. */
    short: (kind: WiringFault['kind']): TranslatedText | null => {
      const said = SHORT_OF[kind];
      return said === undefined ? null : t(said);
    },
    tile: (nth: number, kw: string | null, panels: number) =>
      kw === null ? t(BOX.tileBare, { nth, panels }) : t(BOX.tile, { nth, kw, panels }),
    row: (kw: string | null, panels: number) =>
      kw === null ? t(BOX.rowBare, { panels }) : t(BOX.row, { kw, panels }),
    number: t(BOX.number),
    stops: (stops: keyof typeof STOPS | { readonly only: number }) =>
      typeof stops === 'string' ? t(STOPS[stops]) : t(STOPS_ALL, { nth: stops.only }),
    note: {
      swapped: (to: TranslatedText, from: TranslatedText) => t(NOTE.swapped, { to, from }),
      keep: (kw: string) => t(NOTE.keep, { kw }),
      better: (kw: string) => t(NOTE.better, { kw }),
      betterWhy: t(NOTE.betterWhy),
      mostHere: (most: number, least: number) => t(NOTE.mostHere, { most, least }),
      noMore: t(NOTE.noMore),
      noMoreWhy: t(NOTE.noMoreWhy),
      same: t(NOTE.same),
      failed: t(NOTE.failed),
      failedWhy: t(NOTE.failedWhy),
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
      bent: t(REMOVE.bent),
      /** One bigger inverter in its place keeps the battery. */
      batteryAway: t(REMOVE.batteryAway),
      away: t(REMOVE.away),
      shareIt: (others: number) => t(others === 1 ? REMOVE.shareOne : REMOVE.shareMany),
      bigger: (kw: string) => t(REMOVE.bigger, { kw }),
      /** Of one with no string: it stays, and the panels are shared over all of them. */
      evenly: t(REMOVE.evenly),
      evenlyWhy: t(REMOVE.evenlyWhy),
    },
  };
}
