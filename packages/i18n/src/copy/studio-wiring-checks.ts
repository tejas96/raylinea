import type { TranslatedText } from '@raylinea/contracts';
import type { CablePick, WiringCheck } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { sentencesOf } from './list-of';
import { CHECK_GUARDS } from './studio-wiring-check-guards';
import { airFrom, CHECK_NOTES, portAsked, sizesSaid } from './studio-wiring-check-notes';
import { smallSaid } from './studio-wiring-check-small';
import { CABLE } from './studio-wiring-fault-cables';
import { BREAKER_NAME, type WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/**
 * *Checks*: each number an engineer wants, and where it is from. It never says that a
 * number is enough: the engineer does.
 */
const HEAD = {
  title: /*i18n*/ { id: 'Checks' },
  line: /*i18n*/ { id: 'Each number, and where it is from' },
  foot: /*i18n*/ { id: 'An engineer checks this list and signs in Result' },
  coming: /*i18n*/ { id: 'Working out the cables' },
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
  inputNoShort: /*i18n*/ { id: 'Input {input}: {work} of {most}, short circuit not known' },
  inputCuts: /*i18n*/ { id: 'A little power is lost at noon' },
  inputBreaks: /*i18n*/ { id: 'It is more than the input takes in a short circuit' },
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
} as const;

const AC = {
  breaker: /*i18n*/ {
    id: '{count, plural, one {{breaker}, {poles} poles} other {# × {breaker}, {poles} poles}}',
  },
  main: /*i18n*/ {
    id: '{count, plural, one {Main {breaker}, {poles} poles} other {# × main {breaker}, {poles} poles}}',
  },
  breakerWhy: /*i18n*/ { id: '{times} × {flows}, the next size up' },
  tooBig: /*i18n*/ { id: 'No breaker is big enough' },
  tooBigWhy: /*i18n*/ { id: '{amps} flow here. The engineer splits it' },
  cable: /*i18n*/ { id: 'AC cable {size}, {percent} lost' },
  cableWhy: /*i18n*/ { id: 'It carries more than the {amps} breaker' },
  cableOver: /*i18n*/ {
    id: 'More than {percent} is lost on the whole way. A thicker cable loses less',
  },
  hot: /*i18n*/ { id: 'AC cable on the roof: with XLPE cover, made for 90 °C' },
  hotWhy: /*i18n*/ { id: 'A roof in the sun is too hot for a cable with PVC cover' },
  switch: /*i18n*/ { id: 'AC isolator beside the inverter' },
  switchWhy: /*i18n*/ { id: 'Its breaker is out of sight, or more than {length} away' },
  leak: /*i18n*/ { id: 'RCCB, if the inverter has no leak protection inside' },
  leakWhy: /*i18n*/ { id: 'The inverter’s manual says its size and its type' },
  leakRelay: /*i18n*/ { id: 'Earth leakage relay: an RCCB is too small here' },
  leakRelayWhy: /*i18n*/ { id: 'An engineer sets it' },
  exportAll: /*i18n*/ { id: 'Goes to the grid: all of it' },
  exportAllWhy: /*i18n*/ { id: 'The power company sets no limit here' },
  exportSome: /*i18n*/ { id: 'Goes to the grid: {kw} at most' },
  exportWhy: /*i18n*/ { id: 'One zero-export device and one meter at the grid hold the rest back' },
  exportOff: /*i18n*/ { id: 'Goes to the grid: nothing' },
  exportMix: /*i18n*/ { id: 'One zero-export device must hold back inverters of two makers' },
  solarMeter: /*i18n*/ { id: 'Generation meter' },
  lock: /*i18n*/ { id: 'AC isolator (lockable)' },
  relay: /*i18n*/ { id: 'A relay that cuts the plant off' },
  relayWhy: /*i18n*/ { id: 'The power company asks for it above {kva} kVA' },
} as const;

const REST = {
  earth: /*i18n*/ {
    id: '{count, plural, one {Earth: # pit, panels {size} wire} other {Earth: # pits, panels {size} wire}}',
  },
  earthWhy: /*i18n*/ { id: 'Each under {ohm}, inverter wire {size}' },
  earthRod: /*i18n*/ { id: 'Thicker, because an LA stands here' },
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
  dieselYes: /*i18n*/ { id: 'Diesel generator: a zero-export device holds the sun power back' },
  dieselNo: /*i18n*/ { id: 'No diesel generator' },
  yes: /*i18n*/ { id: 'Yes' },
  no: /*i18n*/ { id: 'No' },
  yesWhy: /*i18n*/ { id: 'We add a zero-export device, so sun power never pushes into it' },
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

/** The breaker and the cable of each thing that feeds the grid's side, and of the last way to the meter. */
const FEEDS: Readonly<
  Record<OfKind<'breaker'>['at'], { readonly breaker: MessageRef; readonly cable: MessageRef }>
> = {
  box: { breaker: AC.breaker, cable: AC.cable },
  line: {
    breaker: /*i18n*/ {
      id: '{count, plural, one {Small inverters: {breaker}, {poles} poles} other {Small inverters: # × {breaker}, {poles} poles}}',
    },
    cable: /*i18n*/ { id: 'Small inverters: AC cable {size}, {percent} lost' },
  },
  battery: {
    breaker: /*i18n*/ { id: 'Battery: {breaker}, {poles} poles' },
    cable: /*i18n*/ { id: 'Battery: AC cable {size}, {percent} lost' },
  },
  board: {
    breaker: /*i18n*/ {
      id: '{count, plural, one {{box}: {breaker}, {poles} poles} other {{box}: # × {breaker}, {poles} poles}}',
    },
    cable: /*i18n*/ { id: '{box}: AC cable {size}, {percent} lost' },
  },
  main: { breaker: AC.main, cable: /*i18n*/ { id: 'Main AC cable {size}, {percent} lost' } },
};

function breakerSaid(t: T, check: OfKind<'breaker'>, say: WiringFigures): CheckSaid {
  const { at, breaker, amps, times, count, poles } = check;
  if (breaker === null) return pair(t(AC.tooBig), t(AC.tooBigWhy, { amps: say.amps(amps) }));
  return pair(
    t(FEEDS[at].breaker, {
      ...{ breaker: `${BREAKER_NAME[breaker.kind]} ${say.amps(breaker.amps)}`, count },
      ...{ poles, box: say.names.acBox },
    }),
    t(AC.breakerWhy, { times: say.number(times), flows: say.amps(amps) }),
  );
}

function acCableSaid(t: T, check: OfKind<'ac_cable'>, say: WiringFigures): CheckSaid {
  const { at, picks, thin, overPercent, lossPercent, breakerA } = check;
  const title = t(FEEDS[at].cable, {
    size: sizesSaid(t, picks, say),
    ...{ percent: say.percent(lossPercent), box: say.names.acBox },
  });
  if (breakerA === null) return pair(title, t(AC.tooBig));
  if (thin) return pair(title, t(CABLE.thinWhy));
  return overPercent === null
    ? pair(title, t(AC.cableWhy, { amps: say.amps(breakerA) }))
    : pair(title, t(AC.cableOver, { percent: say.percent(overPercent) }));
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

/** The input that is nearest its limits, with what is over them, and where they are from. */
function inputSaid(t: T, check: OfKind<'input'>, say: WiringFigures): CheckSaid {
  const { input, workA, maxA, shortA, mostShortA, guessed, over } = check;
  const from = guessed ? t(FROM.partGuess, { amps: say.amps(mostShortA) }) : t(FROM.sheet);
  // 0: the datasheet of the panels does not say it.
  const title = t(shortA === 0 ? DC.inputNoShort : DC.input, {
    ...{ input: input + 1, work: say.amps(workA), most: say.amps(maxA) },
    ...{ short: say.amps(shortA), mostShort: say.amps(mostShortA) },
  });
  if (over === null) return pair(title, from);
  return pair(title, sentencesOf(t, t(over === 'short' ? DC.inputBreaks : DC.inputCuts), from));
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
  cold: (t, { air, ours }, say) =>
    pair(t(DC.cold, { temperature: say.celsius(air.coldC) }), airFrom(t, air, ours, say)),
  volts: (t, { string, coldV, hotV, fromV, toV, waits }, say) =>
    pair(
      t(DC.volts, { string, cold: say.number(coldV), hot: say.number(hotV) }),
      waits
        ? t(DC.voltsWait, { volts: say.number(toV) })
        : t(DC.voltsWhy, { from: say.number(fromV), to: say.number(toV) }),
    ),
  input: (t, check, say) => inputSaid(t, check, say),
  small: (t, check, say) => smallSaid(t, check, say, t(FROM.sheet)),
  fuse: (t, check, say) => fuseSaid(t, check, say),
  dc_cable: (t, { mm2, lossPercent, mostPercent }, say) =>
    pair(
      t(DC.cable, { size: mm2.map(say.mm2).join(', '), percent: say.percent(lossPercent) }),
      t(DC.cableWhy, { percent: say.percent(mostPercent) }),
    ),
  breaker: (t, check, say) => breakerSaid(t, check, say),
  ac_cable: (t, check, say) => acCableSaid(t, check, say),
  ac_switch: (t, { pastM }, say) =>
    pair(t(AC.switch), t(AC.switchWhy, { length: say.metres(pastM) })),
  leak: (t, { guard }) =>
    guard === 'rccb' ? pair(t(AC.leak), t(AC.leakWhy)) : pair(t(AC.leakRelay), t(AC.leakRelayWhy)),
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
  ...CHECK_GUARDS,
  ...CHECK_NOTES,
};

export function studioWiringChecksWords(t: T) {
  return {
    title: t(HEAD.title),
    line: t(HEAD.line),
    foot: t(HEAD.foot),
    coming: t(HEAD.coming),
    /** "Check that the battery port of the inverter takes 95 mm² copper". */
    port: (pick: CablePick, say: WiringFigures) => portAsked(t, pick, say),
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
