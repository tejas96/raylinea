import type { TranslatedText } from '@raylinea/contracts';
import type { WalkOffersLook, WalksReach, WalkWhy } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { studioSteelWalkOneWords } from './studio-steel-walks-one';

type T = Translator['t'];

/**
 * The Structure step's walkways: the paths offered, how often people come, drawing one,
 * and the line at the top. Lengths, heights and kilos arrive in the reader's own units; a code's name
 * (IS 4912, CEA 2023, MNRE) is never translated. Never a word that says safe.
 */

const TITLE: Readonly<Record<WalkOffersLook, { id: string }>> = {
  floor: /*i18n*/ { id: 'Walkways' },
  sheet: /*i18n*/ { id: 'Walkways for this sheet roof' },
  tiles: /*i18n*/ { id: 'Walkways for this tile roof' },
  cover: /*i18n*/ { id: 'Walkways on the cover' },
  fragile: /*i18n*/ { id: 'A staging on this roof' },
  tall: /*i18n*/ { id: 'Add a way to clean it?' },
};

const NOTE: Readonly<Record<Exclude<WalkOffersLook, 'tall'>, { id: string }>> = {
  floor: /*i18n*/ { id: 'Legs and things keep off every path.' },
  sheet: /*i18n*/ { id: 'No one may step on the sheet or the panels.' },
  tiles: /*i18n*/ { id: 'No one may step on the tiles or the panels.' },
  cover: /*i18n*/ {
    id: 'Loose rubber tiles only where they are held down, never in the windy edge strips. Nothing is drilled.',
  },
  fragile: /*i18n*/ {
    id: 'Crawling boards and a lifeline for work off the staging, never the sheet.',
  },
};
/** A tall roof's note counts its panels in reach: some, or all. */
const REACH = {
  some: /*i18n*/ {
    id: '{inReach} of {panels} panels lie within {reach} of these walkways or the floor (a start value). Your engineer sees each part.',
  },
  all: /*i18n*/ {
    id: 'All {panels} panels lie within {reach} of these walkways or the floor (a start value). Your engineer sees each part.',
  },
} as const;

const OFFER = {
  failed: /*i18n*/ { id: 'Walkways could not be worked out.' },
  failedAgain: /*i18n*/ {
    id: 'The walkways could not be worked out again: the list below is from before.',
  },
  asking: /*i18n*/ { id: 'Working out the walkways' },
  paths: /*i18n*/ { id: '{count, plural, one {# path} other {# paths}}' },
  wayInAnd: /*i18n*/ {
    id: '{more, plural, =0 {The way in} one {The way in and # path more} other {The way in and # paths more}}',
  },
  fromDoor: /*i18n*/ { id: 'From the roof door, {length}' },
  fromUp: /*i18n*/ { id: 'From the way up, {length}' },
  between: /*i18n*/ { id: 'Between rows {a} and {b}, {length}' },
  front: /*i18n*/ { id: 'In front of row {row}, {length}' },
  behind: /*i18n*/ { id: 'Behind row {row}, {length}' },
  ridge: /*i18n*/ { id: 'Along the ridge, {length}' },
  beside: /*i18n*/ { id: 'Down beside the rows, {length}' },
  raisedFront: /*i18n*/ { id: 'Walkway in front of row {row}' },
  raisedBehind: /*i18n*/ { id: 'A second walkway, behind row {row}' },
  raisedBetween: /*i18n*/ { id: 'Walkway between rows {a} and {b}' },
  wayIn: /*i18n*/ { id: '{width} wide, with hand rails: {source}' },
  freeGroup: /*i18n*/ {
    id: '{count, plural, one {# free path between rows} other {# free paths between rows}}',
  },
  freeGroupAny: /*i18n*/ { id: '{count, plural, one {# free path} other {# free paths}}' },
  freeWhat: /*i18n*/ { id: 'Nothing to build: legs and things keep off them.' },
  freeNarrow: /*i18n*/ { id: 'Nothing to build. Only {free} free at the narrowest.' },
  kindGroup: /*i18n*/ { id: '{kind} · {count, plural, one {# walkway} other {# walkways}}' },
  leftOut: /*i18n*/ {
    id: '{count, plural, one {# of them is left out} other {# of them are left out}}: a design keeps at most {most} walkways.',
  },
  brings: /*i18n*/ {
    id: '{count, plural, one {Raised grating: brings # more panel in reach} other {Raised grating: brings # more panels in reach}}',
  },
  rails: /*i18n*/ { id: 'Rails on both sides, ends closed' },
  railsWhat: /*i18n*/ { id: 'Toe boards, a gate at the way up' },
  stairs: /*i18n*/ { id: 'Stairs up' },
  ladder: /*i18n*/ { id: 'A ladder up' },
  stairsWhy: /*i18n*/ { id: 'People clean monthly or more' },
  ladderWhy: /*i18n*/ { id: 'People clean less than monthly' },
  noStairs: /*i18n*/ { id: 'No room for stairs here, so a ladder.' },
  noStairsAt: /*i18n*/ { id: 'No room for stairs at {count} of them, so a ladder there.' },
  noRule: /*i18n*/ { id: "Check your country's rule: none is named here for walkways." },
  none: /*i18n*/ { id: 'No more walkways to offer.' },
  noneAll: /*i18n*/ { id: 'Every panel is in reach. Draw your own if you want one.' },
  noneSome: /*i18n*/ {
    id: '{panels, plural, one {No more walkways to offer. {off} of # panel is not in reach. Draw your own.} other {No more walkways to offer. {off} of # panels are not in reach. Draw your own.}}',
  },
  draw: /*i18n*/ { id: 'Draw your own' },
  notNow: /*i18n*/ { id: 'Not now' },
  addOne: /*i18n*/ { id: 'Add it' },
  addThese: /*i18n*/ { id: 'Add these' },
  addThem: /*i18n*/ { id: 'Add them' },
  addPads: /*i18n*/ { id: 'Add the pads' },
} as const;

const USE = {
  ask: /*i18n*/ { id: 'How often do people clean, and for how long?' },
  rare: /*i18n*/ { id: 'A few times a year' },
  monthly: /*i18n*/ { id: 'Monthly' },
  twice: /*i18n*/ { id: 'Twice a month' },
  weekly: /*i18n*/ { id: 'Weekly' },
  hour: /*i18n*/ { id: 'An hour' },
  half: /*i18n*/ { id: 'Half a day' },
  day: /*i18n*/ { id: 'All day' },
  told: /*i18n*/ {
    id: 'People clean {days, plural, one {# day} other {# days}} a year, {hours, plural, one {# hour} other {# hours}} a day',
  },
  change: /*i18n*/ { id: 'Change' },
} as const;

const DRAW = {
  tap: /*i18n*/ { id: 'Tap along the roof' },
  points: /*i18n*/ { id: '{count, plural, one {# point} other {# points}}, {length}' },
  back: /*i18n*/ { id: 'Take back a point' },
  elsewhere: /*i18n*/ { id: 'One walkway stays on one roof. Tap on the roof of the first point.' },
} as const;

const LINE = {
  legs: /*i18n*/ {
    id: 'The legs under the walkway: size not from {code}, whose table counts no people. An engineer sizes them.',
  },
  legsShort: /*i18n*/ {
    id: 'Legs under the walkway: size not from {code}. An engineer sizes them.',
  },
  legsOwn: /*i18n*/ { id: 'People walk on the walkway over these legs: an engineer sizes them.' },
  railRoof: /*i18n*/ {
    id: '{count, plural, one {No rail on this walkway. A fall of {fall} to the roof here.} other {No rail on # walkways. A fall of up to {fall} to the roof here.}} {clause} asks a rail from {from}.',
  },
  railGround: /*i18n*/ {
    id: '{count, plural, one {No rail on this walkway. A fall of {fall} to the ground here.} other {No rail on # walkways. A fall of up to {fall} to the ground here.}} {clause} asks a rail from {from}.',
  },
  railRoofShort: /*i18n*/ {
    id: '{count, plural, one {No rail. A fall of {fall} to the roof.} other {No rail on # walkways. A fall of up to {fall} to the roof.}} {clause}: a rail from {from}.',
  },
  railGroundShort: /*i18n*/ {
    id: '{count, plural, one {No rail. A fall of {fall} to the ground.} other {No rail on # walkways. A fall of up to {fall} to the ground.}} {clause}: a rail from {from}.',
  },
  railEdge: /*i18n*/ {
    id: '{count, plural, one {No rail on this walkway, near an edge with a fall of {fall}.} other {No rail on # walkways, near an edge with a fall of up to {fall}.}} {clause} asks one there.',
  },
  noRule: /*i18n*/ {
    id: "{count, plural, one {No rail on this walkway. A fall of {fall} here.} other {No rail on # walkways. A fall of up to {fall} here.}} Check your country's rule.",
  },
  addRail: /*i18n*/ { id: 'Add a rail' },
} as const;

const MORE = {
  walks: /*i18n*/ { id: 'Walkways' },
  walksWhat: /*i18n*/ { id: 'paths, rails and the way up' },
} as const;

/** One offered path's bold line: where it runs, and how long. */
function offerTitle(
  t: T,
  offer: {
    readonly why: WalkWhy;
    readonly rows: readonly number[];
    readonly raised: boolean;
    readonly ridge: boolean;
    readonly door: boolean;
  },
  length: string,
): TranslatedText {
  const [a = 0, b = a] = offer.rows;
  if (offer.why === 'way_in') return t(offer.door ? OFFER.fromDoor : OFFER.fromUp, { length });
  if (offer.raised) {
    if (offer.why === 'between') return t(OFFER.raisedBetween, { a, b });
    return t(offer.why === 'behind' ? OFFER.raisedBehind : OFFER.raisedFront, { row: a });
  }
  if (offer.why === 'between') return t(OFFER.between, { a, b, length });
  if (offer.why === 'behind')
    return offer.ridge ? t(OFFER.ridge, { length }) : t(OFFER.behind, { row: a, length });
  if (offer.why === 'front') return t(OFFER.front, { row: a, length });
  return t(OFFER.beside, { length });
}

/** The walkways' words, a group of the Structure step's. */
export function studioSteelWalksWords(t: T) {
  return {
    /**
     * The sheet's title by what it shows: on a tall roof it asks for a way to clean it until one is
     * laid, then it lists the walkways, so it names them.
     */
    title: (look: WalkOffersLook, laid: boolean) =>
      t(look === 'tall' && laid ? TITLE.floor : TITLE[look]),
    /** The sheet's note: on a tall roof, how many panels its walkways bring in reach, once counted. */
    note: (look: WalkOffersLook, counted: WalksReach | null, reach: string) => {
      if (look !== 'tall') return t(NOTE[look]);
      if (counted === null) return null;
      const { inReach, panels } = counted;
      return t(inReach === panels ? REACH.all : REACH.some, { inReach, panels, reach });
    },
    paths: (count: number, wayIn: boolean) =>
      wayIn ? t(OFFER.wayInAnd, { more: count - 1 }) : t(OFFER.paths, { count }),
    failed: t(OFFER.failed),
    failedAgain: t(OFFER.failedAgain),
    asking: t(OFFER.asking),
    offerTitle: (offer: Parameters<typeof offerTitle>[1], length: string) =>
      offerTitle(t, offer, length),
    wayIn: (width: string, source: string) => t(OFFER.wayIn, { width, source }),
    /** The free paths' line: how many, between rows or not; nothing to build, the narrowest gap. */
    freeGroup: (count: number, between: boolean) =>
      t(between ? OFFER.freeGroup : OFFER.freeGroupAny, { count }),
    freeWhat: (narrowest: string | null) =>
      narrowest === null ? t(OFFER.freeWhat) : t(OFFER.freeNarrow, { free: narrowest }),
    /** A kind's paths on one line, on a big site: "Raised grating · 40 walkways". */
    kindGroup: (kind: TranslatedText, count: number) => t(OFFER.kindGroup, { kind, count }),
    leftOut: (count: number, most: number) => t(OFFER.leftOut, { count, most }),
    brings: (count: number) => t(OFFER.brings, { count }),
    rails: t(OFFER.rails),
    railsWhat: t(OFFER.railsWhat),
    up: (stairs: boolean) => t(stairs ? OFFER.stairs : OFFER.ladder),
    upWhy: (stairs: boolean) => t(stairs ? OFFER.stairsWhy : OFFER.ladderWhy),
    noStairs: t(OFFER.noStairs),
    noStairsAt: (count: number) => t(OFFER.noStairsAt, { count }),
    noRule: t(OFFER.noRule),
    /** Nothing left to offer, by the panels counted in reach; `null`: this roof counts none. */
    none: (counted: WalksReach | null) => {
      if (counted === null) return t(OFFER.none);
      const off = counted.panels - counted.inReach;
      return off === 0 ? t(OFFER.noneAll) : t(OFFER.noneSome, { off, panels: counted.panels });
    },
    draw: t(OFFER.draw),
    notNow: t(OFFER.notNow),
    add: (count: number, look: WalkOffersLook): TranslatedText => {
      if (look === 'cover') return t(OFFER.addPads);
      if (count === 1) return t(OFFER.addOne);
      return t(look === 'floor' || look === 'tall' ? OFFER.addThese : OFFER.addThem);
    },
    use: {
      ask: t(USE.ask),
      days: [
        { days: 4, label: t(USE.rare) },
        { days: 12, label: t(USE.monthly) },
        { days: 24, label: t(USE.twice) },
        { days: 52, label: t(USE.weekly) },
      ],
      hours: [
        { hours: 1, label: t(USE.hour) },
        { hours: 4, label: t(USE.half) },
        { hours: 8, label: t(USE.day) },
      ],
      told: (days: number, hours: number) => t(USE.told, { days, hours }),
      change: t(USE.change),
    },
    drawing: {
      tap: t(DRAW.tap),
      points: (count: number, length: string) => t(DRAW.points, { count, length }),
      back: t(DRAW.back),
      elsewhere: t(DRAW.elsewhere),
    },
    line: {
      legs: (code: string | null, short: boolean): TranslatedText => {
        if (code === null) return t(LINE.legsOwn);
        return t(short ? LINE.legsShort : LINE.legs, { code });
      },
      /** One line for every walkway that lacks a rail: `count` of them, the highest fall. */
      rail: (
        rail: {
          readonly count: number;
          readonly fall: string;
          readonly toGround: boolean;
          readonly clause: string;
          readonly from: string | null;
        },
        short: boolean,
      ): TranslatedText => {
        const { count, fall, toGround, clause, from } = rail;
        if (from === null) return t(LINE.railEdge, { count, fall, clause });
        const values = { count, fall, clause, from };
        if (short) return t(toGround ? LINE.railGroundShort : LINE.railRoofShort, values);
        return t(toGround ? LINE.railGround : LINE.railRoof, values);
      },
      noRule: (count: number, fall: string) => t(LINE.noRule, { count, fall }),
      addRail: t(LINE.addRail),
    },
    more: { walks: t(MORE.walks), walksWhat: t(MORE.walksWhat) },
    ...studioSteelWalkOneWords(t),
  };
}
