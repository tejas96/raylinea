import type { FormatPack } from '../format/pack';
import type { WiringMarketFacts } from '../format/wiring-facts';
import type { PanelFacts, PanelRow } from './panels';
import type { FactPath, InverterFacts, WiringAir } from './wiring';

/**
 * How many panels a string may have, and how many strings an input takes. A panel gives the most volts at the coldest dawn and the least on the hottest day: too many
 * panels break the inverter, too few never start it.
 */

/** What the wiring is worked out by: the market's facts, and how full an inverter may be. */
export interface WiringRules {
  readonly facts: WiringMarketFacts;
  /** The panels' kW as a percent of an inverter's; `null` where the market gives no band. */
  readonly bandPercent: { readonly from: number; readonly to: number } | null;
}

/** The band is the proposal's own: one owner, so a design and its proposal agree. */
export const wiringRulesOf = (formats: Pick<FormatPack, 'wiring' | 'proposal'>): WiringRules => ({
  facts: formats.wiring,
  bandPercent: formats.proposal?.inverterBandPercent ?? null,
});

/** The panel's temperature its datasheet measures it at, in °C. */
const SHEET_C = 25;
/** A whole number that a sum of parts missed by a hair is that number. */
const HAIR = 1e-9;
const PERCENT = 100;
/** An inverter is offered a bit too big from this many percent, where none suits better; under it, it is far too big. */
export const BIT_BIG_PERCENT = 60;

const warmed = (value: number, percentPerC: number, atC: number): number =>
  value * (1 + (percentPerC / PERCENT) * (atC - SHEET_C));

/** What one panel gives at the two ends of the site's weather. */
export interface PanelVolts {
  /** Open, at the coldest dawn. */
  readonly coldV: number;
  /** At work, on the hottest day. */
  readonly hotV: number;
}

type AirSpan = Pick<WiringAir, 'coldC' | 'hotC'>;

/** How much warmer than the air a panel is that is held this way. */
const riseOf = (
  hold: PanelRow['hold'],
  { riseFlatC, riseFrameC }: WiringRules['facts']['strings'],
): number => (hold === 'flat_on' ? riseFlatC : riseFrameC);

/** One panel's volts in this air, held this way; `null` while its datasheet gives no volts. */
export function panelVoltsOf(
  panel: Pick<PanelFacts, 'vocV' | 'vmpV' | 'tempCoeffVocPct' | 'tempCoeffPmaxPct'>,
  hold: PanelRow['hold'],
  { coldC, hotC }: AirSpan,
  { facts }: WiringRules,
): PanelVolts | null {
  const { vocV, vmpV, tempCoeffVocPct, tempCoeffPmaxPct } = panel;
  if (vocV === null || vmpV === null || tempCoeffVocPct === null) return null;
  const coldV = warmed(vocV, tempCoeffVocPct, coldC);
  const guess = facts.strings.tempCoeffPmaxPct;
  const hotV = warmed(vmpV, tempCoeffPmaxPct ?? guess, hotC + riseOf(hold, facts.strings));
  return coldV > 0 && hotV > 0 ? { coldV, hotV } : null;
}

/** One panel's open volts from the hottest day to the coldest dawn, as a meter reads them; `null`: its datasheet lacks them. */
export function openVoltsOf(
  { vocV, tempCoeffVocPct }: Pick<PanelFacts, 'vocV' | 'tempCoeffVocPct'>,
  hold: PanelRow['hold'],
  { coldC, hotC }: AirSpan,
  { facts }: WiringRules,
): { readonly leastV: number; readonly mostV: number } | null {
  if (vocV === null || tempCoeffVocPct === null) return null;
  const at = (celsius: number) => warmed(vocV, tempCoeffVocPct, celsius);
  return { leastV: at(hotC + riseOf(hold, facts.strings)), mostV: at(coldC) };
}

/** The kinds of place a string may touch; the lowest of their limits counts. */
export type WiringSpot = keyof Pick<WiringMarketFacts['dcLimitV'], 'building' | 'fencedGround'>;

/** What stops a string from being longer: the country's rule, the panel or the inverter. */
export type LengthStop = 'place' | 'panel' | 'inverter';

/** How many panels a string may have. */
export interface StringSpan {
  readonly volts: PanelVolts;
  /** Under this many it does not start on a hot day. */
  readonly least: number;
  /** What the maker aims at: above it a cold dawn waits for the inverter to start. */
  readonly most: number;
  /** The volts above which it waits. */
  readonly worksV: number;
  /** Above this many it must not be: `stop` says of what. */
  readonly never: number;
  readonly stop: LengthStop;
  readonly stopV: number;
  /** Above this many the inverter itself breaks. */
  readonly breaks: number;
  /** Optimisers that hold the whole string at one voltage, whatever its length. */
  readonly heldV?: number;
}

/**
 * The amps and the volts a string works at; `null` while the datasheet does not say. Its volts are those of the
 * hottest day; held at one voltage by its optimisers, its amps follow from the watts of its panels.
 */
export function worksAt(
  { watt, impA }: Pick<PanelFacts, 'watt' | 'impA'>,
  { volts, heldV }: Pick<StringSpan, 'volts' | 'heldV'>,
  count: number,
): { readonly amps: number; readonly volts: number } | null {
  if (heldV !== undefined) {
    return watt === null ? null : { amps: (watt * count) / heldV, volts: heldV };
  }
  return impA === null ? null : { amps: impA, volts: volts.hotV * count };
}

/** The facts of a box that a string's length is worked out by. A small inverter is never one. */
export type BoxFacts = Extract<InverterFacts, { readonly kind: 'inverter' }>;

const known = <Value>(value: Value | null | undefined): Value | null => value ?? null;

/**
 * How many panels a string of `panel` may have on `box`; `null` while a datasheet gives no volts. The
 * limit is the lowest of the inverter's, the panel's and the country's for the places the string touches.
 */
export function stringSpanOf(
  panel: PanelFacts,
  hold: PanelRow['hold'],
  box: BoxFacts,
  air: AirSpan,
  rules: WiringRules,
  spots: readonly WiringSpot[] = ['building'],
): StringSpan | null {
  const volts = panelVoltsOf(panel, hold, air, rules);
  const maxDcV = known(box.maxDcV);
  const mppt = known(box.mppt);
  if (volts === null || maxDcV === null || mppt === null) return null;
  const { strings, dcLimitV } = rules.facts;
  const place = Math.min(...spots.map((spot) => dcLimitV[spot] ?? Number.POSITIVE_INFINITY));
  const limits: readonly (readonly [LengthStop, number])[] = [
    ['place', place],
    ['panel', known(panel.maxSystemV) ?? strings.panelMaxSystemV],
    ['inverter', maxDcV],
  ];
  const stopV = Math.min(...limits.map(([, volt]) => volt));
  const [stop] = limits.find(([, volt]) => volt === stopV) ?? limits[0] ?? ['inverter'];
  const fits = (volt: number) => Math.floor(volt / volts.coldV + HAIR);
  const starts = Math.max(known(box.startV) ?? 0, mppt.minV);
  const least = Math.max(1, Math.ceil(starts / volts.hotV - HAIR));
  const never = fits(stopV);
  const worksV = Math.min(stopV, mppt.maxV);
  const works = fits(worksV);
  // An inverter of `lateStartV` or more starts later on a cold dawn by design: where its working top is
  // under what its start asks, its strings go by its largest volts.
  const late = works < least && least <= never && maxDcV >= strings.lateStartV;
  const most = late ? never : works;
  return { volts, least, most, worksV, never, stop, stopV, breaks: fits(maxDcV) };
}

/** One input of a box: how many strings it takes, and its current limits. */
export interface InverterInput {
  readonly strings: number;
  readonly maxA: number;
  readonly shortCircuitA: number;
  /** The fact of the datasheet that says it. */
  readonly limit: FactPath;
  /** The datasheet gives no short-circuit limit: it is taken from the current one. */
  readonly guessed: boolean;
}

/**
 * A box's inputs, one by one, the big ones first, then the small ones: the one reader of the catalog's
 * `mppt` and `smallInputs`. None while its datasheet does not say.
 */
export function inverterInputsOf(
  { mppt, smallInputs }: Pick<BoxFacts, 'mppt' | 'smallInputs'>,
  { facts }: WiringRules,
): readonly InverterInput[] {
  if (mppt == null) return [];
  const inputOf = (
    from: {
      readonly stringsPerMppt: number;
      readonly maxCurrentA: number;
      readonly maxShortCircuitA?: number;
    },
    limit: FactPath,
  ): InverterInput => ({
    limit,
    strings: from.stringsPerMppt,
    maxA: from.maxCurrentA,
    shortCircuitA: from.maxShortCircuitA ?? from.maxCurrentA * facts.strings.shortCircuitTimes,
    guessed: from.maxShortCircuitA === undefined,
  });
  const small = Math.min(smallInputs?.count ?? 0, mppt.count);
  return [
    ...Array.from({ length: mppt.count - small }, () => inputOf(mppt, 'mppt.maxShortCircuitA')),
    ...(smallInputs == null
      ? []
      : Array.from({ length: small }, () => inputOf(smallInputs, 'smallInputs.maxShortCircuitA'))),
  ];
}

/** A panel's short-circuit amps as an input meets them: a two-sided one gives more, by what its back takes in. */
export function panelShortAmpsOf(
  { iscA, bifacialityPct }: Pick<PanelFacts, 'iscA' | 'bifacialityPct'>,
  { facts }: WiringRules,
): number | null {
  if (iscA === null || iscA <= 0) return null;
  return iscA * (1 + facts.strings.rearShare * ((bifacialityPct ?? 0) / PERCENT));
}

/** The string fuse that fits a panel, in amps; `null` where no size does. */
export function stringFuseOf(
  { iscA, maxFuseA }: Pick<PanelFacts, 'iscA' | 'maxFuseA'>,
  { facts }: WiringRules,
): number | null {
  if (iscA === null) return null;
  const { leastTimes, mostTimes, sizesA } = facts.fuse;
  const most = Math.min(iscA * mostTimes, maxFuseA ?? facts.strings.panelMaxFuseA);
  return sizesA.find((size) => size >= iscA * leastTimes - HAIR && size <= most + HAIR) ?? null;
}

/**
 * How many strings of this panel an input takes: no more than its places, never past its short-circuit
 * limit, and where a fuse is needed and none fits, no more than do without one.
 */
export function stringsOnInput(
  input: InverterInput,
  panel: Pick<PanelFacts, 'iscA' | 'bifacialityPct' | 'maxFuseA'>,
  rules: WiringRules,
): number {
  const shortA = panelShortAmpsOf(panel, rules);
  if (shortA === null || panel.iscA === null) return input.strings;
  const carries = Math.min(input.strings, Math.floor(input.shortCircuitA / shortA + HAIR));
  if (stringFuseOf(panel, rules) !== null) return carries;
  const fuseA = panel.maxFuseA ?? rules.facts.strings.panelMaxFuseA;
  return Math.min(carries, 1 + Math.floor(fuseA / panel.iscA + HAIR));
}

/** The most panel kW a box is given: by its datasheet, and by the band. */
export interface MostOnBox {
  /** Its datasheet's largest panel kW: never above. */
  readonly sheetKw: number;
  /** The band's top: the app starts no new string past it; a person may, and is told. */
  readonly bandKw: number;
}

export const mostOnBox = (
  { acKw, maxPanelKw }: Pick<BoxFacts, 'acKw' | 'maxPanelKw'>,
  { bandPercent }: WiringRules,
): MostOnBox => ({
  sheetKw: maxPanelKw ?? Number.POSITIVE_INFINITY,
  bandKw:
    bandPercent === null || acKw == null
      ? Number.POSITIVE_INFINITY
      : (acKw * bandPercent.to) / PERCENT,
});

/** Strings of one length on an input: how many, and how long. */
export interface EqualCut {
  readonly strings: number;
  readonly length: number;
}

/**
 * Another cut of an input is taken only where it keeps a panel more for each string there is, within this:
 * a small change stays small, and an input of many strings still leaves few panels out.
 */
const WORTH_ANOTHER = { least: 2, most: 4 };

/**
 * `panels` as equal strings on one input that is cut as `now`: as many strings, or as long ones, where that
 * leaves about as few panels out as any cut, so few strings change; else the cut that leaves the fewest,
 * then the one with the fewest strings. `null` where no string of them would start.
 */
export function equalCutOf(
  panels: number,
  { least, most }: Pick<StringSpan, 'least' | 'most'>,
  room: number,
  now: EqualCut,
): EqualCut | null {
  const cutInto = (strings: number, longest = most): EqualCut | null => {
    const length = Math.min(longest, Math.floor(panels / strings));
    return strings < 1 || strings > room || length < least ? null : { strings, length };
  };
  const used = (cut: EqualCut | null) => (cut === null ? 0 : cut.strings * cut.length);
  let best: EqualCut | null = null;
  for (let strings = 1; strings <= room && strings * least <= panels; strings++) {
    const cut = cutInto(strings);
    if (used(cut) > used(best)) best = cut;
  }
  const asMany = cutInto(now.strings);
  const long = Math.max(1, Math.min(now.length, most));
  const asLong = cutInto(Math.min(now.strings, Math.floor(panels / long)), long);
  const same = used(asLong) > used(asMany) ? asLong : asMany;
  const worth = Math.min(WORTH_ANOTHER.most, Math.max(WORTH_ANOTHER.least, now.strings));
  return same !== null && used(best) - used(same) < worth ? same : best;
}

/** A typed short-circuit current this many times ours, or under this share of it, is said: ours, confirm. */
const FAR_TIMES = 2;

/** The short-circuit current a person typed is far from the one we guess: a figure of another line, or a slip. */
export const shortCircuitFar = (amps: number, oursA: number): boolean =>
  amps > oursA * FAR_TIMES || amps < oursA / FAR_TIMES;
