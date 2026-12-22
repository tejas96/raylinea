import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

type T = Translator['t'];

/** A thing in hand, a cable, a number and the earth (`T-M05-006`): where each stands, and what that does. */
const WHAT = {
  box: /*i18n*/ { id: 'The inverter' },
  nth: /*i18n*/ { id: 'Inverter {nth}' },
  all: /*i18n*/ { id: 'All {count, number}' },
  meter: /*i18n*/ { id: 'The meter' },
  board: /*i18n*/ { id: 'The breaker box' },
  main: /*i18n*/ { id: 'The main breaker box' },
  joins: /*i18n*/ { id: 'The main electrical panel' },
} as const;

const ON = {
  wall: /*i18n*/ { id: 'On the wall' },
  roof: /*i18n*/ { id: 'On the roof' },
  ground: /*i18n*/ { id: 'On the ground' },
  inside: /*i18n*/ { id: 'Inside a room' },
} as const;

const SUN = {
  hours: /*i18n*/ { id: '{count, plural, one {# hour of sun a day} other {# hours of sun a day}}' },
  full: /*i18n*/ {
    id: '{count, plural, one {Full sun: # hour a day} other {Full sun: # hours a day}}',
  },
  none: /*i18n*/ { id: 'No sun' },
  room: /*i18n*/ { id: 'Inside a room: no sun' },
  bedroom: /*i18n*/ { id: 'It needs fresh air. Not in a bedroom or living room.' },
  working: /*i18n*/ { id: 'Working out the sun' },
} as const;

/** Why it cannot be where the finger holds it. */
const NO = {
  panel: /*i18n*/ { id: 'Panels are here' },
  thing: /*i18n*/ { id: 'Something stands here' },
  narrow: /*i18n*/ { id: 'Too narrow here' },
  steep: /*i18n*/ { id: 'Too steep here' },
  neighbour: /*i18n*/ { id: 'This is a neighbour’s house' },
  stays: /*i18n*/ { id: 'It stays at its last good place' },
} as const;

const WARN = {
  rain: /*i18n*/ { id: 'Made for inside. Rain breaks it' },
  wayOut: /*i18n*/ { id: 'Keep the way out free' },
  loses: /*i18n*/ { id: '{percent} lost. Take a thicker cable' },
  walk: /*i18n*/ { id: 'Less than 1 m to walk' },
  gone: /*i18n*/ { id: 'The wall of the inverter is gone' },
  goneRoof: /*i18n*/ { id: 'The roof under the inverter is gone' },
  goneWhy: /*i18n*/ { id: 'The nearest good place is in blue' },
} as const;

const MOVE = {
  cable: /*i18n*/ { id: '{length} of cable, {percent} lost' },
  length: /*i18n*/ { id: '{length} of cable' },
  how: /*i18n*/ { id: 'Drag it, or tap a place' },
  howAll: /*i18n*/ {
    id: '{count, plural, other {All # go to one place. Drag them, or tap a place}}',
  },
  inside: /*i18n*/ { id: 'Inside' },
  outside: /*i18n*/ { id: 'Outside' },
  back: /*i18n*/ { id: 'Put it back' },
  putHere: /*i18n*/ { id: 'Put it here' },
  meterWhere: /*i18n*/ { id: 'Tap the place where the meter is' },
  meterGuess: /*i18n*/ { id: 'We guessed the place. The cable goes there.' },
  meterHere: /*i18n*/ { id: 'It is here' },
  keysWall: /*i18n*/ { id: 'Wall' },
  keysRoof: /*i18n*/ { id: 'Roof' },
  keysGround: /*i18n*/ { id: 'Ground' },
  keys: /*i18n*/ { id: 'Arrow keys move it 10 cm' },
} as const;

const CABLE = {
  title: /*i18n*/ { id: '{length} of cable' },
  coming: /*i18n*/ { id: 'Working out the cable' },
  toMeter: /*i18n*/ { id: 'Cable to the meter' },
  toBoard: /*i18n*/ { id: 'Cable to the breaker box' },
  other: /*i18n*/ { id: 'Cable' },
  lost: /*i18n*/ { id: '{percent} lost' },
  cannot: /*i18n*/ { id: 'Too thin for the current' },
  bend: /*i18n*/ { id: 'Pull a white dot to bend the cable.' },
  bent: /*i18n*/ { id: 'You bent this cable' },
  next: /*i18n*/ { id: 'Next cable' },
  last: /*i18n*/ { id: 'Cable before' },
  dot: /*i18n*/ { id: 'Bend {nth} of the cable. Pull it' },
} as const;

/** A number on its slider, and what it does (`E63`, `E16`). */
const NUMBER = {
  cold: /*i18n*/ { id: 'Coldest dawn' },
  hot: /*i18n*/ { id: 'Hottest day' },
  export: /*i18n*/ { id: 'Most that goes to the grid' },
  inside: /*i18n*/ { id: 'Cable inside the room' },
  short: /*i18n*/ { id: 'Most current for a short circuit' },
  fit: /*i18n*/ { id: '{from, number} to {to, number} panels fit in a string' },
  station: /*i18n*/ { id: 'The nearest weather station is {km} away' },
  exportAll: /*i18n*/ { id: 'All of it goes out' },
  exportSome: /*i18n*/ { id: 'The inverter holds the rest back' },
  insideWhy: /*i18n*/ { id: 'It is not drawn. It counts in the cable to buy.' },
  sheet: /*i18n*/ { id: 'The datasheet names it “max. short-circuit current”.' },
  guess: /*i18n*/ { id: 'We guess {figure}' },
  useGuess: /*i18n*/ { id: 'Use the guess' },
  engineer: /*i18n*/ { id: 'A guess lets you go on. The engineer sees it.' },
} as const;

const EARTH = {
  title: /*i18n*/ { id: '{count, plural, one {# earth pit} other {# earth pits}}' },
  how: /*i18n*/ { id: 'Drag a pit to move it' },
  panels: /*i18n*/ { id: 'Panels' },
  inverter: /*i18n*/ { id: 'Inverter' },
  lightning: /*i18n*/ { id: 'Lightning' },
} as const;

export function studioWiringPlaceWords(t: T) {
  return {
    what: {
      box: (nth: number | null): TranslatedText =>
        nth === null ? t(WHAT.box) : t(WHAT.nth, { nth }),
      all: (count: number) => t(WHAT.all, { count }),
      meter: t(WHAT.meter),
      board: (main: boolean) => t(main ? WHAT.main : WHAT.board),
      joins: t(WHAT.joins),
    },
    on: (on: keyof typeof ON) => t(ON[on]),
    /** The sun a day where it stands, `full` for most of the day; `null` while it is worked out. */
    sun: (hours: number | null, room: boolean, full: boolean): TranslatedText => {
      if (room) return t(SUN.room);
      if (hours === null) return t(SUN.working);
      const count = Math.round(hours);
      if (count === 0) return t(SUN.none);
      return t(full ? SUN.full : SUN.hours, { count });
    },
    bedroom: t(SUN.bedroom),
    no: (why: Exclude<keyof typeof NO, 'stays'>) => t(NO[why]),
    stays: t(NO.stays),
    rain: t(WARN.rain),
    wayOut: t(WARN.wayOut),
    loses: (percent: string) => t(WARN.loses, { percent }),
    walk: t(WARN.walk),
    gone: (from: 'wall' | 'roof') => t(from === 'wall' ? WARN.gone : WARN.goneRoof),
    goneWhy: t(WARN.goneWhy),
    /** "On the wall. 158 m of cable, 1.0 % lost": what it is not known yet is left out. */
    stands: (on: TranslatedText, length: string | null, percent: string | null): TranslatedText => {
      if (length === null) return on;
      const cable =
        percent === null ? t(MOVE.length, { length }) : t(MOVE.cable, { length, percent });
      return assembled(`${on}. ${cable}`);
    },
    how: t(MOVE.how),
    howAll: (count: number) => t(MOVE.howAll, { count }),
    inside: t(MOVE.inside),
    outside: t(MOVE.outside),
    back: t(MOVE.back),
    putHere: t(MOVE.putHere),
    meterWhere: t(MOVE.meterWhere),
    meterGuess: t(MOVE.meterGuess),
    meterHere: t(MOVE.meterHere),
    keys: {
      wall: t(MOVE.keysWall),
      roof: t(MOVE.keysRoof),
      ground: t(MOVE.keysGround),
      inside: t(MOVE.inside),
      how: t(MOVE.keys),
    },
    cable: {
      title: (length: string | null): TranslatedText =>
        length === null ? t(CABLE.coming) : t(CABLE.title, { length }),
      to: (to: 'meter' | 'board' | 'other') =>
        t(to === 'meter' ? CABLE.toMeter : to === 'board' ? CABLE.toBoard : CABLE.other),
      lost: (percent: string) => t(CABLE.lost, { percent }),
      cannot: t(CABLE.cannot),
      bend: t(CABLE.bend),
      bent: t(CABLE.bent),
      next: t(CABLE.next),
      last: t(CABLE.last),
      dot: (nth: number) => t(CABLE.dot, { nth }),
    },
    number: {
      cold: t(NUMBER.cold),
      hot: t(NUMBER.hot),
      export: t(NUMBER.export),
      inside: t(NUMBER.inside),
      fact: t(NUMBER.short),
      fit: ([from, to]: readonly [number, number]) => t(NUMBER.fit, { from, to }),
      station: (km: string) => t(NUMBER.station, { km }),
      goesOut: (all: boolean) => t(all ? NUMBER.exportAll : NUMBER.exportSome),
      insideWhy: t(NUMBER.insideWhy),
      sheet: t(NUMBER.sheet),
      guess: (figure: string) => t(NUMBER.guess, { figure }),
      useGuess: t(NUMBER.useGuess),
      engineer: t(NUMBER.engineer),
    },
    earth: {
      title: (count: number) => t(EARTH.title, { count }),
      how: t(EARTH.how),
      pit: (of: 'panels' | 'inverter' | 'lightning') => t(EARTH[of]),
    },
  };
}
