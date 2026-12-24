import type { TranslatedText } from '@raylinea/contracts';
import type { WiringCheck } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { airFrom, CHECK_NOTES, sizesSaid } from './studio-wiring-check-notes';
import { CABLE } from './studio-wiring-fault-cables';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/**
 * *Checks*: each number an engineer wants, and where it is from. It never says that a
 * number is enough: the engineer does.
 */
const HEAD = {
  title: /*i18n*/ { id: 'Checks' },
  line: /*i18n*/ { id: 'Each number, and where it is from' },
  foot: /*i18n*/ { id: 'A draft. An engineer must check it and sign.' },
} as const;

const FROM = {
  sheet: /*i18n*/ { id: 'Inverter datasheet' },
  partGuess: /*i18n*/ { id: 'We guess the {amps}. The rest is from its datasheet' },
  company: /*i18n*/ { id: 'Rule of the power company' },
  yours: /*i18n*/ { id: 'You set it' },
} as const;

const DC = {
  cold: /*i18n*/ { id: 'Coldest dawn {temperature}' },
  volts: /*i18n*/ { id: 'String {string}: {cold} V cold, {hot} V hot' },
  voltsWhy: /*i18n*/ { id: 'It must stay between {from} and {to} V' },
  voltsWait: /*i18n*/ { id: 'The inverter waits until it is under {volts}' },
  input: /*i18n*/ { id: 'Input {input}: {work} of {most}, short circuit {short} of {mostShort}' },
  noFuse: /*i18n*/ { id: 'No string fuse' },
  noFuseWhy: /*i18n*/ {
    id: '{count, plural, one {# string on an input. A fuse starts at {from, number}} other {# strings on an input. A fuse starts at {from, number}}}',
  },
  noFuseAsk: /*i18n*/ { id: 'Does a string need a fuse?' },
  noFuseAskWhy: /*i18n*/ { id: 'The panel datasheet gives no short-circuit current' },
  fuse: /*i18n*/ { id: 'String fuse {amps} on each string' },
  fuseWhy: /*i18n*/ {
    id: '{count, plural, other {# strings on an input can push back more than a panel holds}}',
  },
  cable: /*i18n*/ { id: 'DC cable {size}, {percent} lost' },
  cableWhy: /*i18n*/ { id: 'Our rule: {percent} or less' },
  surge: /*i18n*/ { id: 'Surge parts (SPD) at both ends of the DC cable' },
  surgeOne: /*i18n*/ { id: 'Surge part (SPD) at the inverter, DC side' },
  far: /*i18n*/ { id: 'The way is longer than {length}' },
  near: /*i18n*/ { id: 'The way is shorter than {length}' },
  rod: /*i18n*/ { id: 'Type 1 and 2, because a lightning rod stands here' },
  switchIn: /*i18n*/ { id: 'DC switch: in the inverter' },
  switchBeside: /*i18n*/ {
    id: '{count, plural, one {DC switch beside the inverter} other {DC switch beside # inverters}}',
  },
  switchBesideWhy: /*i18n*/ { id: 'Its datasheet names none inside it' },
  switchInside: /*i18n*/ { id: 'One more DC switch where the cable enters the house' },
  switchInsideWhy: /*i18n*/ {
    id: 'From there a metal pipe marked “Solar DC”, the shortest way',
  },
} as const;

const AC = {
  breaker: /*i18n*/ {
    id: '{count, plural, one {AC breaker {amps}, {poles} poles} other {# AC breakers {amps}, {poles} poles}}',
  },
  main: /*i18n*/ {
    id: '{count, plural, one {Main AC breaker {amps}, {poles} poles} other {# main AC breakers {amps}, {poles} poles}}',
  },
  breakerWhy: /*i18n*/ { id: '{times} × {flows}, the next size up' },
  tooBig: /*i18n*/ { id: 'No breaker is big enough' },
  tooBigWhy: /*i18n*/ { id: '{amps} flow here. The engineer splits it' },
  cable: /*i18n*/ { id: 'AC cable {size}, {percent} lost' },
  cableWhy: /*i18n*/ { id: 'It carries more than the {amps} breaker' },
  hot: /*i18n*/ { id: 'AC cable on the roof: with XLPE cover, made for 90 °C' },
  hotWhy: /*i18n*/ { id: 'A roof in the sun is too hot for a cable with PVC cover' },
  switch: /*i18n*/ { id: 'AC switch beside the inverter' },
  switchWhy: /*i18n*/ { id: 'Its breaker is more than {length} away' },
  leak: /*i18n*/ { id: 'Leak switch (RCCB) {size}' },
  leakWhy: /*i18n*/ { id: 'It guards people from a shock' },
  surge: /*i18n*/ { id: 'AC surge part (SPD) at the meter' },
  surgeBoth: /*i18n*/ { id: 'AC surge parts (SPD) at the inverter and at the meter' },
  surgeAlone: /*i18n*/ { id: 'AC surge part (SPD) at the AC board' },
  exportAll: /*i18n*/ { id: 'Goes to the grid: all of it' },
  exportAllWhy: /*i18n*/ { id: 'The power company sets no limit here' },
  exportSome: /*i18n*/ { id: 'Goes to the grid: {kw} at most' },
  exportWhy: /*i18n*/ { id: 'One controller and one meter at the grid hold the rest back' },
  exportOff: /*i18n*/ { id: 'Goes to the grid: nothing' },
  exportMix: /*i18n*/ { id: 'One controller must hold back inverters of two makers' },
  solarMeter: /*i18n*/ { id: 'A meter for the solar power' },
  lock: /*i18n*/ { id: 'A switch the power company can lock' },
  relay: /*i18n*/ { id: 'A relay that cuts the plant off' },
  relayWhy: /*i18n*/ { id: 'The power company asks for it above {kva} kVA' },
} as const;

const REST = {
  earth: /*i18n*/ {
    id: '{count, plural, one {Earth: # pit, panels {size} wire} other {Earth: # pits, panels {size} wire}}',
  },
  earthWhy: /*i18n*/ { id: 'Each under {ohm}, inverter wire {size}' },
  earthRod: /*i18n*/ { id: 'Thicker, because a lightning rod stands here' },
  strength: /*i18n*/ { id: 'How strong each breaker must be is not known' },
  strengthWhy: /*i18n*/ { id: 'Ask the power company for the short circuit current here' },
  joinsMeter: /*i18n*/ { id: 'Solar joins at the meter' },
  joinsMeterWhy: /*i18n*/ {
    id: 'A shop or a factory often has a main electrical panel',
  },
  joinsPanel: /*i18n*/ { id: 'Solar joins at the main electrical panel' },
  bars: /*i18n*/ { id: 'The main electrical panel carries street and sun together' },
  barsWhy: /*i18n*/ { id: 'An engineer looks at its bars' },
  dieselAsk: /*i18n*/ { id: 'Is there a diesel generator?' },
  dieselAskWhy: /*i18n*/ { id: 'Sun power must not push into it' },
  dieselYes: /*i18n*/ { id: 'Diesel generator: a controller holds the sun power back' },
  dieselNo: /*i18n*/ { id: 'No diesel generator' },
  yes: /*i18n*/ { id: 'Yes' },
  no: /*i18n*/ { id: 'No' },
  yesWhy: /*i18n*/ { id: 'We add a controller, so sun power never pushes into it' },
  noWhy: /*i18n*/ { id: 'Nothing to add' },
  inside: /*i18n*/ {
    id: '{count, plural, one {The cable inside # room is not counted} other {The cable inside # rooms is not counted}}',
  },
  insideWhy: /*i18n*/ { id: 'Its length is not known yet' },
  salt: /*i18n*/ { id: 'The sea is {km} away. Ask for IP66' },
  saltWhy: /*i18n*/ { id: 'Salt in the air eats metal' },
} as const;

export interface CheckSaid {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}
const pair = (title: TranslatedText, line: TranslatedText): CheckSaid => ({ title, line });

type OfKind<Kind extends WiringCheck['kind']> = WiringCheck & { readonly kind: Kind };

/** Where the surge parts of the grid's side stand; a house with no meter has them at its board. */
const surgeAcOf = ({ bothEnds, atMeter }: OfKind<'surge_ac'>) =>
  atMeter ? (bothEnds ? AC.surgeBoth : AC.surge) : AC.surgeAlone;

/** A surge part: why both ends of its way carry one, or that a lightning rod asks for the stronger type. */
function surgeWhy(
  t: T,
  { bothEnds, pastM, type }: OfKind<'surge_dc' | 'surge_ac'>,
  say: WiringFigures,
): TranslatedText {
  if (type === 'type_1_2') return t(DC.rod);
  return t(bothEnds ? DC.far : DC.near, { length: say.metres(pastM) });
}

const switchSaid = (t: T, { beside }: OfKind<'dc_switch'>): CheckSaid =>
  beside > 0
    ? pair(t(DC.switchBeside, { count: beside }), t(DC.switchBesideWhy))
    : pair(t(DC.switchIn), t(FROM.sheet));

/** The breaker and the cable of each thing that feeds the grid's side, and of the last way to the meter. */
const FEEDS: Readonly<
  Record<OfKind<'breaker'>['at'], { readonly breaker: MessageRef; readonly cable: MessageRef }>
> = {
  box: { breaker: AC.breaker, cable: AC.cable },
  line: {
    breaker: /*i18n*/ {
      id: '{count, plural, one {Small inverters: AC breaker {amps}, {poles} poles} other {Small inverters: # AC breakers {amps}, {poles} poles}}',
    },
    cable: /*i18n*/ { id: 'Small inverters: AC cable {size}, {percent} lost' },
  },
  battery: {
    breaker: /*i18n*/ { id: 'Battery: AC breaker {amps}, {poles} poles' },
    cable: /*i18n*/ { id: 'Battery: AC cable {size}, {percent} lost' },
  },
  board: {
    breaker: /*i18n*/ {
      id: '{count, plural, one {Breaker boxes: AC breaker {amps}, {poles} poles} other {Breaker boxes: # AC breakers {amps}, {poles} poles}}',
    },
    cable: /*i18n*/ { id: 'Breaker boxes: AC cable {size}, {percent} lost' },
  },
  main: { breaker: AC.main, cable: /*i18n*/ { id: 'Main AC cable {size}, {percent} lost' } },
};

function breakerSaid(t: T, check: OfKind<'breaker'>, say: WiringFigures): CheckSaid {
  const { at, breakerA, amps, times, count, phases } = check;
  if (breakerA === null) return pair(t(AC.tooBig), t(AC.tooBigWhy, { amps: say.amps(amps) }));
  const size = say.amps(breakerA);
  const title = FEEDS[at].breaker;
  return pair(
    t(title, { amps: size, count, poles: phases === 3 ? 4 : 2 }),
    t(AC.breakerWhy, { times: say.number(times), flows: say.amps(amps) }),
  );
}

function acCableSaid(t: T, check: OfKind<'ac_cable'>, say: WiringFigures): CheckSaid {
  const { at, picks, thin, lossPercent, breakerA } = check;
  const title = t(FEEDS[at].cable, {
    size: sizesSaid(t, picks, say),
    percent: say.percent(lossPercent),
  });
  if (breakerA === null) return pair(title, t(AC.tooBig));
  return pair(title, thin ? t(CABLE.thinWhy) : t(AC.cableWhy, { amps: say.amps(breakerA) }));
}

function exportSaid(t: T, { kw, brands }: OfKind<'export'>, say: WiringFigures): CheckSaid {
  if (kw === null) return pair(t(AC.exportAll), t(AC.exportAllWhy));
  const title = kw === 0 ? t(AC.exportOff) : t(AC.exportSome, { kw: say.kw(kw) });
  return pair(title, t(brands > 1 ? AC.exportMix : AC.exportWhy));
}

function fuseSaid(t: T, { fuseA, strings, from }: OfKind<'fuse'>, say: WiringFigures): CheckSaid {
  if (from === null) return pair(t(DC.noFuseAsk), t(DC.noFuseAskWhy));
  return fuseA === null
    ? pair(t(DC.noFuse), t(DC.noFuseWhy, { count: strings, from }))
    : pair(t(DC.fuse, { amps: say.amps(fuseA) }), t(DC.fuseWhy, { count: strings }));
}

function dieselSaid(t: T, { has }: OfKind<'diesel'>): CheckSaid {
  if (has === null) return pair(t(REST.dieselAsk), t(REST.dieselAskWhy));
  return pair(t(has ? REST.dieselYes : REST.dieselNo), t(FROM.yours));
}

type Say = {
  readonly [Kind in WiringCheck['kind']]: (
    t: T,
    check: OfKind<Kind>,
    say: WiringFigures,
  ) => CheckSaid;
};

const SAID: Say = {
  cold: (t, { air }, say) =>
    pair(t(DC.cold, { temperature: say.celsius(air.coldC) }), airFrom(t, air, say)),
  volts: (t, { string, coldV, hotV, fromV, toV, waits }, say) =>
    pair(
      t(DC.volts, { string, cold: say.number(coldV), hot: say.number(hotV) }),
      waits
        ? t(DC.voltsWait, { volts: say.number(toV) })
        : t(DC.voltsWhy, { from: say.number(fromV), to: say.number(toV) }),
    ),
  input: (t, { input, workA, maxA, shortA, mostShortA, guessed }, say) =>
    pair(
      t(DC.input, {
        ...{ input: input + 1, work: say.amps(workA), most: say.amps(maxA) },
        ...{ short: say.amps(shortA), mostShort: say.amps(mostShortA) },
      }),
      guessed ? t(FROM.partGuess, { amps: say.amps(mostShortA) }) : t(FROM.sheet),
    ),
  fuse: (t, check, say) => fuseSaid(t, check, say),
  dc_cable: (t, { mm2, lossPercent, mostPercent }, say) =>
    pair(
      t(DC.cable, { size: mm2.map(say.mm2).join(', '), percent: say.percent(lossPercent) }),
      t(DC.cableWhy, { percent: say.percent(mostPercent) }),
    ),
  surge_dc: (t, check, say) =>
    pair(t(check.bothEnds ? DC.surge : DC.surgeOne), surgeWhy(t, check, say)),
  surge_ac: (t, check, say) => pair(t(surgeAcOf(check)), surgeWhy(t, check, say)),
  dc_switch: (t, check) => switchSaid(t, check),
  dc_inside: (t) => pair(t(DC.switchInside), t(DC.switchInsideWhy)),
  breaker: (t, check, say) => breakerSaid(t, check, say),
  ac_cable: (t, check, say) => acCableSaid(t, check, say),
  ac_switch: (t, { pastM }, say) =>
    pair(t(AC.switch), t(AC.switchWhy, { length: say.metres(pastM) })),
  leak: (t, { mA, byCompany }, say) =>
    pair(t(AC.leak, { size: `${say.number(mA)} mA` }), t(byCompany ? FROM.company : AC.leakWhy)),
  hot_cable: (t) => pair(t(AC.hot), t(AC.hotWhy)),
  export: (t, check, say) => exportSaid(t, check, say),
  solar_meter: (t) => pair(t(AC.solarMeter), t(FROM.company)),
  lock_switch: (t) => pair(t(AC.lock), t(FROM.company)),
  relay: (t, { aboveKva }, say) => pair(t(AC.relay), t(AC.relayWhy, { kva: say.number(aboveKva) })),
  earth: (t, { pits, mostOhm, mm2, boxMm2, rod }, say) =>
    pair(
      t(REST.earth, { count: pits, size: say.mm2(mm2) }),
      rod ? t(REST.earthRod) : t(REST.earthWhy, { ohm: say.ohm(mostOhm), size: say.mm2(boxMm2) }),
    ),
  breaker_strength: (t) => pair(t(REST.strength), t(REST.strengthWhy)),
  joins: (t, { own }) =>
    own ? pair(t(REST.joinsPanel), t(FROM.yours)) : pair(t(REST.joinsMeter), t(REST.joinsMeterWhy)),
  panel_bars: (t) => pair(t(REST.bars), t(REST.barsWhy)),
  diesel: (t, check) => dieselSaid(t, check),
  inside_metres: (t, { count }) => pair(t(REST.inside, { count }), t(REST.insideWhy)),
  salt: (t, { km }, say) => pair(t(REST.salt, { km: say.km(km) }), t(REST.saltWhy)),
  ...CHECK_NOTES,
};

export function studioWiringChecksWords(t: T) {
  return {
    title: t(HEAD.title),
    line: t(HEAD.line),
    foot: t(HEAD.foot),
    diesel: {
      title: t(REST.dieselAsk),
      yes: t(REST.yes),
      yesWhy: t(REST.yesWhy),
      no: t(REST.no),
      noWhy: t(REST.noWhy),
    },
    said: (check: WiringCheck, say: WiringFigures): CheckSaid => {
      // One function a kind: the check's own kind picks the one that takes it.
      const line = SAID[check.kind] as (t: T, check: WiringCheck, say: WiringFigures) => CheckSaid;
      return line(t, check, say);
    },
  };
}
