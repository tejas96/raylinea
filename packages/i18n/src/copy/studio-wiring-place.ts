import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { sentencesOf } from './list-of';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** A thing in hand, a cable, a number and the earth: where each stands, and what that does. */
const WHAT = {
  box: /*i18n*/ { id: 'The inverter' },
  nth: /*i18n*/ { id: 'Inverter {nth}' },
  all: /*i18n*/ { id: 'All {count, number}' },
  meter: /*i18n*/ { id: 'The meter' },
  board: /*i18n*/ { id: 'The {box}' },
  main: /*i18n*/ { id: 'The main {box}' },
  joins: /*i18n*/ { id: 'The main electrical panel' },
  solarMeter: /*i18n*/ { id: 'The generation meter' },
  lock: /*i18n*/ { id: 'The AC isolator (lockable)' },
  controller: /*i18n*/ { id: 'The zero-export device' },
  battery: /*i18n*/ { id: 'The battery' },
  backup: /*i18n*/ { id: 'The changeover switch' },
  combiner: /*i18n*/ { id: 'The combiner box (SCB)' },
} as const;

const BOARD: Readonly<Record<string, (typeof WHAT)[keyof typeof WHAT]>> = {
  ...{ main: WHAT.main, solar_meter: WHAT.solarMeter, lock_switch: WHAT.lock },
  ...{ controller: WHAT.controller, backup: WHAT.backup, dc: WHAT.combiner },
};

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
  bedroom: /*i18n*/ { id: 'Not in a bedroom or living room' },
  battery: /*i18n*/ {
    id: 'Never in a bedroom or living room, under the stairs or on the way out',
  },
  hut: /*i18n*/ { id: 'In a small room. It needs fresh air' },
  working: /*i18n*/ { id: 'Working out the sun' },
} as const;

/** Why it cannot be where the finger holds it. */
const NO = {
  panel: /*i18n*/ { id: 'Panels are here' },
  thing: /*i18n*/ { id: 'Something stands here' },
  walkway: /*i18n*/ { id: 'A walkway is here' },
  narrow: /*i18n*/ { id: 'Too narrow here' },
  steep: /*i18n*/ { id: 'Too steep here' },
  neighbour: /*i18n*/ { id: 'This is a neighbour’s house' },
  /** Of all inverters in a row: the first one has its place, another one has none. */
  no_room: /*i18n*/ { id: 'No room for all of them here' },
  stays: /*i18n*/ { id: 'It stays at its last good place' },
  allStay: /*i18n*/ { id: 'They stay at their last good place' },
  /** In another step, over what a person put there. */
  box_here: /*i18n*/ { id: 'The inverter stands here' },
  battery_here: /*i18n*/ { id: 'The battery stands here' },
} as const;

const WARN = {
  rain: /*i18n*/ { id: 'Made for inside. Rain breaks it' },
  wayOut: /*i18n*/ { id: 'Keep the way out free' },
  loses: /*i18n*/ { id: '{percent} lost. Take a thicker cable' },
  nearer: /*i18n*/ { id: '{percent} lost. Take a place nearer' },
  walk: /*i18n*/ { id: 'Less than {length} to walk' },
  goneWhy: /*i18n*/ { id: 'A good place is in blue' },
} as const;

/** Where it hung is gone, the wall or the roof: *Move* says it, and the meter's stand in the list of faults too. */
const GONE = {
  box: {
    wall: /*i18n*/ { id: 'The wall of the inverter is gone' },
    roof: /*i18n*/ { id: 'The roof under the inverter is gone' },
  },
  battery: {
    wall: /*i18n*/ { id: 'The wall of the battery is gone' },
    roof: /*i18n*/ { id: 'The roof under the battery is gone' },
  },
  meter: {
    wall: /*i18n*/ { id: 'The wall of the meter is gone' },
    roof: /*i18n*/ { id: 'The roof under the meter is gone' },
  },
  joins: {
    wall: /*i18n*/ { id: 'The wall of the main electrical panel is gone' },
    roof: /*i18n*/ { id: 'The roof under the main electrical panel is gone' },
  },
} as const;

export const wiringGoneSaid = (
  t: T,
  of: keyof typeof GONE,
  from: 'wall' | 'roof',
): TranslatedText => t(GONE[of][from]);

/** What to know of a place with nothing wrong: the second line of the bar. */
const TIP = {
  door_side: /*i18n*/ { id: 'Not on the side of the door' },
  water: /*i18n*/ { id: 'Keep it 50 cm above the highest water here' },
  under_panels: /*i18n*/ { id: 'Under the panels: shade, and room to work' },
} as const;

const MOVE = {
  cable: /*i18n*/ { id: '{length} of cable, {percent} lost' },
  length: /*i18n*/ { id: '{length} of cable' },
  how: /*i18n*/ { id: 'Drag it, or tap a place' },
  howNew: /*i18n*/ { id: 'Tap the place where it is' },
  unbent: /*i18n*/ { id: 'The cable you bent goes a new way' },
  howAll: /*i18n*/ {
    id: '{count, plural, other {All # go to one place. Drag them, or tap a place}}',
  },
  inside: /*i18n*/ { id: 'Inside' },
  outside: /*i18n*/ { id: 'Outside' },
  back: /*i18n*/ { id: 'Put it back' },
  putHere: /*i18n*/ { id: 'Put it here' },
  later: /*i18n*/ { id: 'Not now' },
  allOn: /*i18n*/ { id: 'All {count, number}. {place}' },
  meterWhere: /*i18n*/ { id: 'Tap the place where the meter is' },
  meterGuess: /*i18n*/ { id: 'We guessed the place. The cable goes there.' },
  meterHere: /*i18n*/ { id: 'It is here' },
  keysWall: /*i18n*/ { id: 'Wall' },
  keysRoof: /*i18n*/ { id: 'Roof' },
  keysGround: /*i18n*/ { id: 'Ground' },
  keys: /*i18n*/ { id: 'Arrow keys move it a little' },
} as const;

const CABLE = {
  title: /*i18n*/ { id: '{length} of cable' },
  coming: /*i18n*/ { id: 'Working out the cable' },
  toMeter: /*i18n*/ { id: 'Cable to the meter' },
  toMeterLost: /*i18n*/ { id: 'Cable to the meter, {percent} lost' },
  toBoard: /*i18n*/ { id: 'Cable to the {box}' },
  toBoardLost: /*i18n*/ { id: 'Cable to the {box}, {percent} lost' },
  toBattery: /*i18n*/ { id: 'Cable to the battery' },
  toBatteryLost: /*i18n*/ { id: 'Cable to the battery, {percent} lost' },
  toInverter: /*i18n*/ { id: 'Cable to the inverter' },
  toInverterLost: /*i18n*/ { id: 'Cable to the inverter, {percent} lost' },
  lost: /*i18n*/ { id: '{percent} lost' },
  cannot: /*i18n*/ { id: 'Too thin for the current' },
  bend: /*i18n*/ { id: 'Pull a white dot to bend the cable.' },
  bent: /*i18n*/ { id: 'You bent this cable' },
  next: /*i18n*/ { id: 'Next cable' },
  last: /*i18n*/ { id: 'Cable before' },
} as const;

/** Where a cable ends that is no string's, without its loss and with it. */
const ENDS = {
  meter: [CABLE.toMeter, CABLE.toMeterLost],
  board: [CABLE.toBoard, CABLE.toBoardLost],
  battery: [CABLE.toBattery, CABLE.toBatteryLost],
  inverter: [CABLE.toInverter, CABLE.toInverterLost],
} as const;

/** A number on its slider, and what it does (`E63`, `E16`). */
const NUMBER = {
  cold: /*i18n*/ { id: 'Coldest dawn' },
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
  title: /*i18n*/ {
    id: '{count, plural, one {# earth pit · {length} of earthing} other {# earth pits · {length} of earthing}}',
  },
  how: /*i18n*/ { id: 'Drag a pit to move it' },
  lost: /*i18n*/ {
    id: '{count, plural, one {# part has no way to earth} other {# parts have no way to earth}}',
  },
  panels: /*i18n*/ { id: 'Panels' },
  inverter: /*i18n*/ { id: 'Inverter' },
  lightning: /*i18n*/ { id: 'Lightning arrestor (LA)' },
} as const;

export function studioWiringPlaceWords(t: T) {
  return {
    what: {
      box: (nth: number | null): TranslatedText =>
        nth === null ? t(WHAT.box) : t(WHAT.nth, { nth }),
      all: (count: number) => t(WHAT.all, { count }),
      meter: t(WHAT.meter),
      /** By its kind; a kind of a later release reads as an AC box. */
      board: (kind: string, say: WiringFigures) =>
        t(BOARD[kind] ?? WHAT.board, { box: say.names.acBox }),
      joins: t(WHAT.joins),
      battery: t(WHAT.battery),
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
    /** A battery holds more than an inverter: what a room may not be. */
    batteryRoom: t(SUN.battery),
    hut: t(SUN.hut),
    no: (why: Exclude<keyof typeof NO, 'stays' | 'allStay'>) => t(NO[why]),
    stays: (all: boolean) => t(all ? NO.allStay : NO.stays),
    rain: t(WARN.rain),
    wayOut: t(WARN.wayOut),
    /** `thickest`: no cable is thicker, so only a nearer place helps. */
    loses: (percent: string, thickest: boolean) =>
      t(thickest ? WARN.nearer : WARN.loses, { percent }),
    walk: (length: string) => t(WARN.walk, { length }),
    gone: (of: keyof typeof GONE, from: 'wall' | 'roof') => wiringGoneSaid(t, of, from),
    goneWhy: t(WARN.goneWhy),
    tip: (tip: keyof typeof TIP) => t(TIP[tip]),
    /** "On the wall. 158 m of cable, 1.0 % lost": what it is not known yet is left out. */
    stands: (on: TranslatedText, length: string | null, percent: string | null): TranslatedText => {
      if (length === null) return on;
      const cable =
        percent === null ? t(MOVE.length, { length }) : t(MOVE.cable, { length, percent });
      return sentencesOf(t, on, cable);
    },
    how: t(MOVE.how),
    howNew: t(MOVE.howNew),
    unbent: t(MOVE.unbent),
    howAll: (count: number) => t(MOVE.howAll, { count }),
    inside: t(MOVE.inside),
    outside: t(MOVE.outside),
    back: t(MOVE.back),
    putHere: t(MOVE.putHere),
    later: t(MOVE.later),
    /** "All 5. On the ground". */
    allOn: (count: number, place: string) => t(MOVE.allOn, { count, place }),
    meterWhere: t(MOVE.meterWhere),
    meterGuess: t(MOVE.meterGuess),
    meterHere: t(MOVE.meterHere),
    keys: {
      wall: t(MOVE.keysWall),
      roof: t(MOVE.keysRoof),
      ground: t(MOVE.keysGround),
      how: t(MOVE.keys),
    },
    cable: {
      title: (length: string | null): TranslatedText =>
        length === null ? t(CABLE.coming) : t(CABLE.title, { length }),
      /** Where a cable of the grid's side goes; `percent` `null` until it is worked out. */
      to: (to: keyof typeof ENDS, percent: string | null, say: WiringFigures): TranslatedText => {
        const [plain, lost] = ENDS[to];
        const { acBox: box } = say.names;
        return percent === null ? t(plain, { box }) : t(lost, { box, percent });
      },
      lost: (percent: string) => t(CABLE.lost, { percent }),
      cannot: t(CABLE.cannot),
      bend: t(CABLE.bend),
      bent: t(CABLE.bent),
      next: t(CABLE.next),
      last: t(CABLE.last),
    },
    number: {
      cold: t(NUMBER.cold),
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
      title: (count: number, length: string) => t(EARTH.title, { count, length }),
      lost: (count: number) => t(EARTH.lost, { count }),
      how: t(EARTH.how),
      pit: (of: 'panels' | 'inverter' | 'lightning') => t(EARTH[of]),
    },
  };
}
