import type { TranslatedText } from '@raylinea/contracts';
import type { StringFault, WiringFault } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/**
 * What is wrong with a wiring (`T-M05-006`), each in two lines: what it is, and what it does. `{nth}` is an
 * inverter's number, 0 where there is one and it needs none.
 */
const STRING: Readonly<Record<StringFault, readonly [{ id: string }, { id: string }]>> = {
  breaks: [
    /*i18n*/ { id: 'String {string} is too long for this cold place' },
    /*i18n*/ { id: 'It can break the inverter' },
  ],
  over_limit: [
    /*i18n*/ { id: 'String {string} is too long for this cold place' },
    /*i18n*/ { id: 'It has more volts than the rule allows' },
  ],
  stops: [
    /*i18n*/ { id: 'String {string} is too short' },
    /*i18n*/ { id: 'The inverter stops on a hot day' },
  ],
  two_models: [
    /*i18n*/ { id: 'String {string} has two kinds of panel' },
    /*i18n*/ { id: 'Put one kind on each string' },
  ],
  unequal: [
    /*i18n*/ { id: 'String {string} is not equal to the one beside it' },
    /*i18n*/ { id: 'Strings on one input must have the same number of panels' },
  ],
  input_full: [
    /*i18n*/ { id: 'Too many strings on the input of string {string}' },
    /*i18n*/ { id: 'Move one to another input' },
  ],
  two_ways: [
    /*i18n*/ { id: 'Panels of string {string} face two ways' },
    /*i18n*/ { id: 'The weaker side sets its power' },
  ],
  waits: [
    /*i18n*/ { id: 'String {string} is a bit long' },
    /*i18n*/ { id: 'The inverter waits on a cold dawn' },
  ],
  clips: [
    /*i18n*/ { id: 'String {string} gives more than its input takes' },
    /*i18n*/ { id: 'A little power is lost at noon' },
  ],
};

const PLACE = {
  gone: /*i18n*/ {
    id: '{nth, plural, =0 {The wall of the inverter is gone} other {The wall of inverter # is gone}}',
  },
  goneRoof: /*i18n*/ {
    id: '{nth, plural, =0 {The roof under the inverter is gone} other {The roof under inverter # is gone}}',
  },
  goneWhy: /*i18n*/ { id: 'It needs a new place' },
  panel: /*i18n*/ {
    id: '{nth, plural, =0 {A panel stands over the inverter} other {A panel stands over inverter #}}',
  },
  panelWhy: /*i18n*/ { id: 'Move the inverter, or move the panel' },
  thing: /*i18n*/ {
    id: '{nth, plural, =0 {Something stands where the inverter is} other {Something stands where inverter # is}}',
  },
  walkway: /*i18n*/ {
    id: '{nth, plural, =0 {A walkway goes through the inverter} other {A walkway goes through inverter #}}',
  },
  narrow: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter has too little room} other {Inverter # has too little room}}',
  },
  steep: /*i18n*/ {
    id: '{nth, plural, =0 {The roof is too steep for the inverter} other {The roof is too steep for inverter #}}',
  },
  neighbour: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter is on a neighbour’s house} other {Inverter # is on a neighbour’s house}}',
  },
  moveIt: /*i18n*/ { id: 'Move it to a free place' },
  indoors: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter is made for inside} other {Inverter # is made for inside}}',
  },
  indoorsWhy: /*i18n*/ { id: 'Rain breaks it. Move it inside' },
  sun: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter stands in the sun} other {Inverter # stands in the sun}}',
  },
  sunWhy: /*i18n*/ { id: '{count, plural, one {# hour a day} other {# hours a day}}' },
  wayOut: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter stands near the door} other {Inverter # stands near the door}}',
  },
  wayOutWhy: /*i18n*/ { id: 'Keep the way out free' },
  walk: /*i18n*/ {
    id: '{nth, plural, =0 {Less than 1 m to walk past the inverter} other {Less than 1 m to walk past inverter #}}',
  },
  walkWhy: /*i18n*/ { id: 'A person must reach it to repair it' },
} as const;

const LOAD = {
  over: /*i18n*/ {
    id: '{nth, plural, =0 {Too many panels for this inverter} other {Inverter # has too many panels}}',
  },
  overWhy: /*i18n*/ { id: '{panels}. It takes {most} at most' },
  empty: /*i18n*/ {
    id: '{nth, plural, =0 {The inverter has no string} other {Inverter # has no string}}',
  },
  emptyWhy: /*i18n*/ { id: 'Share evenly, or take it away' },
  full: /*i18n*/ {
    id: '{nth, plural, =0 {A lot of panels for this inverter} other {A lot of panels for inverter #}}',
  },
  fullWhy: /*i18n*/ { id: 'It works, but it holds power back at noon' },
  big: /*i18n*/ {
    id: '{nth, plural, =0 {This inverter is a bit big} other {Inverter # is a bit big}}',
  },
  bigWhy: /*i18n*/ { id: 'It works, but it costs more' },
  three: /*i18n*/ {
    id: '{nth, plural, =0 {This inverter needs a 3-phase meter} other {Inverter # needs a 3-phase meter}}',
  },
  threeWhy: /*i18n*/ { id: 'The meter here is 1-phase' },
  single: /*i18n*/ {
    id: '{nth, plural, =0 {This inverter gives 1 phase} other {Inverter # gives 1 phase}}',
  },
  singleWhy: /*i18n*/ { id: 'From {kw} it must be 3-phase here' },
  volts: /*i18n*/ {
    id: '{nth, plural, =0 {This inverter gives {volts} volts} other {Inverter # gives {volts} volts}}',
  },
  voltsWhy: /*i18n*/ { id: 'The street has other volts. It needs a transformer' },
  gap: /*i18n*/ { id: 'The 3 phases are not even' },
  gapWhy: /*i18n*/ { id: 'One of them carries {kw} more' },
  guessed: /*i18n*/ { id: 'One number is missing: most current for a short circuit' },
  guessedWhy: /*i18n*/ { id: 'We guess {amps}. Tap to type it' },
} as const;

/** What every inverter has in the same way. */
const ALL: Partial<Record<WiringFault['kind'], { id: string }>> = {
  full: /*i18n*/ { id: 'A lot of panels for these inverters' },
  big: /*i18n*/ { id: 'These inverters are a bit big' },
  three_phase: /*i18n*/ { id: 'These inverters need a 3-phase meter' },
  one_phase: /*i18n*/ { id: 'These inverters give 1 phase' },
  other_volts: /*i18n*/ { id: 'These inverters do not give the volts of the street' },
};

const CABLE = {
  thin: /*i18n*/ { id: 'The cable of string {string} is too thin' },
  thinGrid: /*i18n*/ { id: 'The cable to the meter is too thin' },
  thinWhy: /*i18n*/ { id: 'It cannot carry the current' },
  loses: /*i18n*/ { id: 'The cable of string {string} loses {percent}' },
  losesGrid: /*i18n*/ { id: 'The cable to the meter loses {percent}' },
  losesWhy: /*i18n*/ { id: 'A thicker cable loses less' },
  noWay: /*i18n*/ { id: 'The cable of string {string} finds no way' },
  noWayWhy: /*i18n*/ { id: 'Move the inverter, or bend the cable' },
} as const;

const SITE = {
  onePhase: /*i18n*/ { id: 'Too big for a 1-phase meter' },
  onePhaseWhy: /*i18n*/ { id: 'It takes less than {most}. You have {kw}' },
  free: /*i18n*/ {
    id: '{count, plural, one {# panel is on no string} other {# panels are on no string}}',
  },
  freeWhy: /*i18n*/ { id: '{count, plural, one {It makes no power} other {They make no power}}' },
  cold: /*i18n*/ { id: 'We guess {temperature} for the coldest dawn' },
  coldFar: /*i18n*/ { id: 'The nearest weather station is {km} away. Tap to type it' },
  coldNone: /*i18n*/ { id: 'No weather station is near. Tap to type it' },
  load: /*i18n*/ { id: 'The bill allows {load}. You have {kw}' },
  loadWhy: /*i18n*/ { id: 'Ask for more, or use fewer panels' },
  shutOff: /*i18n*/ { id: 'Each panel needs a shut-off part here' },
  shutOffWhy: /*i18n*/ { id: 'Your engineer adds it' },
  transformer: /*i18n*/ { id: 'An engineer groups these by transformer' },
  transformerWhy: /*i18n*/ { id: 'Above {kw} the line is high voltage' },
} as const;

export interface FaultSaid {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

const pair = (title: TranslatedText, line: TranslatedText): FaultSaid => ({ title, line });

type OfKind<Kind extends WiringFault['kind']> = WiringFault & { readonly kind: Kind };

function blockedSaid(t: T, { why }: OfKind<'blocked'>, nth: number): FaultSaid {
  return pair(t(PLACE[why], { nth }), t(why === 'panel' ? PLACE.panelWhy : PLACE.moveIt));
}

function cableSaid(t: T, fault: OfKind<'thin_cable' | 'loses'>, say: WiringFigures): FaultSaid {
  const { string } = fault;
  if (fault.kind === 'thin_cable') {
    const title = string === null ? t(CABLE.thinGrid) : t(CABLE.thin, { string });
    return pair(title, t(CABLE.thinWhy));
  }
  const percent = say.percent(fault.lossPercent);
  const title =
    string === null ? t(CABLE.losesGrid, { percent }) : t(CABLE.loses, { string, percent });
  return pair(title, t(CABLE.losesWhy));
}

const coldSaid = (t: T, { coldC, km }: OfKind<'cold_guess'>, say: WiringFigures): FaultSaid =>
  pair(
    t(SITE.cold, { temperature: say.celsius(coldC) }),
    km === null ? t(SITE.coldNone) : t(SITE.coldFar, { km: say.km(km) }),
  );

type Say = {
  readonly [Kind in WiringFault['kind']]: (
    t: T,
    fault: OfKind<Kind>,
    /** The inverter's number, or 0 with one. */
    nth: number,
    say: WiringFigures,
  ) => FaultSaid;
};

/** The two lines of each kind. */
const SAID: Say = {
  string: (t, { string, fault }) => pair(t(STRING[fault][0], { string }), t(STRING[fault][1])),
  gone: (t, { from }, nth) =>
    pair(t(from === 'wall' ? PLACE.gone : PLACE.goneRoof, { nth }), t(PLACE.goneWhy)),
  blocked: (t, fault, nth) => blockedSaid(t, fault, nth),
  indoors: (t, _fault, nth) => pair(t(PLACE.indoors, { nth }), t(PLACE.indoorsWhy)),
  over_panels: (t, { panelKw, mostKw }, nth, say) =>
    pair(t(LOAD.over, { nth }), t(LOAD.overWhy, { panels: say.kw(panelKw), most: say.kw(mostKw) })),
  three_phase: (t, _fault, nth) => pair(t(LOAD.three, { nth }), t(LOAD.threeWhy)),
  one_phase: (t, { underKw }, nth, say) =>
    pair(t(LOAD.single, { nth }), t(LOAD.singleWhy, { kw: say.kw(underKw) })),
  other_volts: (t, { volts }, nth, say) =>
    pair(t(LOAD.volts, { nth, volts: say.number(volts) }), t(LOAD.voltsWhy)),
  thin_cable: (t, fault, _nth, say) => cableSaid(t, fault, say),
  loses: (t, fault, _nth, say) => cableSaid(t, fault, say),
  no_way: (t, { string }) => pair(t(CABLE.noWay, { string }), t(CABLE.noWayWhy)),
  free: (t, { panels: count }) => pair(t(SITE.free, { count }), t(SITE.freeWhy, { count })),
  cold_guess: (t, fault, _nth, say) => coldSaid(t, fault, say),
  in_sun: (t, { hours }, nth) =>
    pair(t(PLACE.sun, { nth }), t(PLACE.sunWhy, { count: Math.round(hours) })),
  way_out: (t, _fault, nth) => pair(t(PLACE.wayOut, { nth }), t(PLACE.wayOutWhy)),
  walk: (t, _fault, nth) => pair(t(PLACE.walk, { nth }), t(PLACE.walkWhy)),
  empty: (t, _fault, nth) => pair(t(LOAD.empty, { nth }), t(LOAD.emptyWhy)),
  full: (t, _fault, nth) => pair(t(LOAD.full, { nth }), t(LOAD.fullWhy)),
  big: (t, _fault, nth) => pair(t(LOAD.big, { nth }), t(LOAD.bigWhy)),
  guessed: (t, { amps }, _nth, say) =>
    pair(t(LOAD.guessed), t(LOAD.guessedWhy, { amps: say.amps(amps) })),
  phase_gap: (t, { kw }, _nth, say) => pair(t(LOAD.gap), t(LOAD.gapWhy, { kw: say.kw(kw) })),
  one_phase_meter: (t, { kw, underKw }, _nth, say) =>
    pair(t(SITE.onePhase), t(SITE.onePhaseWhy, { most: say.kw(underKw), kw: say.kw(kw) })),
  over_load: (t, { kw, loadKw }, _nth, say) =>
    pair(t(SITE.load, { load: say.kw(loadKw), kw: say.kw(kw) }), t(SITE.loadWhy)),
  shut_off: (t) => pair(t(SITE.shutOff), t(SITE.shutOffWhy)),
  transformer: (t, { mostKw }, _nth, say) =>
    pair(t(SITE.transformer), t(SITE.transformerWhy, { kw: say.kw(mostKw) })),
};

const LIST = {
  title: /*i18n*/ { id: '{count, plural, one {# thing to look at} other {# things to look at}}' },
  red: /*i18n*/ { id: 'Red holds Next. The others do not.' },
  amber: /*i18n*/ { id: 'You can go on with these.' },
} as const;

export function studioWiringFaultWords(t: T) {
  return {
    /** A fault in two lines; `count` inverters stand, so one alone is not numbered; `'all'` have it. */
    said: (fault: WiringFault, count: number | 'all', say: WiringFigures): FaultSaid => {
      const nth = 'box' in fault && count !== 1 ? fault.box : 0;
      // One function a kind: the fault's own kind picks the one that takes it.
      const line = SAID[fault.kind] as (
        t: T,
        fault: WiringFault,
        nth: number,
        say: WiringFigures,
      ) => FaultSaid;
      const said = line(t, fault, nth, say);
      const all = count === 'all' ? ALL[fault.kind] : undefined;
      return all === undefined ? said : { ...said, title: t(all) };
    },
    title: (count: number) => t(LIST.title, { count }),
    /** What the list does to the way on: only a red one holds it. */
    foot: (red: boolean) => t(red ? LIST.red : LIST.amber),
  };
}
