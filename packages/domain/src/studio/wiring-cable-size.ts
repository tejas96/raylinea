import type { BreakerRule, CableSize, CableTable, WiringMarketFacts } from '../format/wiring-facts';

/**
 * How thick a cable of the wiring is: the smallest size of the market's list that carries
 * its fuse or its breaker in the heat there, and loses little enough.
 */

const PERCENT = 100;
const M_PER_KM = 1000;
const HAIR = 1e-9;
/** The most equal cables laid side by side as one: so many carry the largest breaker of a big site. */
const SIDE_BY_SIDE_MOST = 40;

export const CABLE_METALS = ['copper', 'aluminium'] as const;
export type CableMetal = (typeof CABLE_METALS)[number];

/** A cable as it is bought: its size, its metal, and how many lie side by side as one. */
export interface CablePick {
  readonly mm2: number;
  readonly metal: CableMetal;
  readonly sideBySide: number;
}

/** The cables a part is chosen from, the thinnest first. */
export interface CableList extends Pick<CableTable, 'heat' | 'beside' | 'hotKindPastC'> {
  readonly sizes: readonly (CableSize & { readonly metal: CableMetal })[];
}

const madeOf = (metal: CableMetal, sizes: readonly CableSize[]): CableList['sizes'] =>
  sizes.map((size) => ({ ...size, metal }));

/** Copper alone: the panels' side, and the cable between a battery and its hybrid. */
export const copperOf = (table: CableTable): CableList => ({
  ...table,
  sizes: madeOf('copper', table.sizes),
});

/**
 * The grid's side and the combiner boxes: copper while the cable is thin, aluminium from there; none thicker
 * than `mostMm2`.
 */
export const thickList = (
  { acCable, aluminium }: WiringMarketFacts,
  mostMm2 = Number.POSITIVE_INFINITY,
): CableList => ({
  ...acCable,
  sizes: [
    ...madeOf(
      'copper',
      acCable.sizes.filter(({ mm2 }) => mm2 <= aluminium.pastMm2),
    ),
    ...madeOf('aluminium', aluminium.sizes),
  ].filter(({ mm2 }) => mm2 <= mostMm2),
});

/** What a cable has to do. */
export interface CableWork {
  /** It must carry this: its fuse's or its breaker's size, never only what flows. */
  readonly carryA: number;
  /** How hot the air round it gets. */
  readonly heatC: number;
  /** What it loses in percent at 1 ohm: the amps that flow, over the volts. */
  readonly percentPerOhm: number;
  /** Its length as the current meets it: there and back on two wires, once on a 3-phase one. */
  readonly metres: number;
}

/** The share of its amps a cable still carries in this heat; past the table, the last one. */
export function heatShare({ heat }: Pick<CableList, 'heat'>, heatC: number): number {
  const step = heat.find(({ upToC }) => heatC <= upToC + HAIR) ?? heat.at(-1);
  return step?.share ?? 1;
}

/** The share of its amps each still carries with so many side by side; past the table, the last one. */
const besideShare = ({ beside }: Pick<CableList, 'beside'>, sideBySide: number): number =>
  beside[sideBySide - 1] ?? beside.at(-1) ?? 1;

/** Whether the air here is too hot for all but a cable made for 90 °C. */
export const needsHotKind = (
  { hotKindPastC }: Pick<CableList, 'hotKindPastC'>,
  heatC: number,
): boolean => hotKindPastC !== null && heatC > hotKindPastC + HAIR;

const sizeOf = ({ sizes }: CableList, mm2: number) => sizes.find((size) => size.mm2 === mm2);

/** The size a person picked by hand. */
export const pickOf = (list: CableList, mm2: number): CablePick => ({
  mm2,
  metal: sizeOf(list, mm2)?.metal ?? 'copper',
  sideBySide: 1,
});

/** What a cable carries in this heat, those that lie side by side together; `null`: the market does not list its size. */
export function carriedA(
  table: CableList,
  { mm2, sideBySide }: CablePick,
  heatC: number,
): number | null {
  const size = sizeOf(table, mm2);
  return size === undefined
    ? null
    : size.amps * besideShare(table, sideBySide) * sideBySide * heatShare(table, heatC);
}

/** Whether a cable carries its work; one of a size the market does not list never does. */
export function carriesIt(
  table: CableList,
  pick: CablePick,
  { heatC, carryA }: Pick<CableWork, 'heatC' | 'carryA'>,
): boolean {
  return (carriedA(table, pick, heatC) ?? 0) + HAIR >= carryA;
}

/** What a cable loses of its power, in percent. */
export function lossPercent(
  table: CableList,
  { mm2, sideBySide }: CablePick,
  work: CableWork,
): number {
  const ohmKm = sizeOf(table, mm2)?.ohmKm ?? 0;
  return (((ohmKm * work.metres) / M_PER_KM) * work.percentPerOhm) / sideBySide;
}

/** A loss is said to a tenth of a percent: one that reads as what the rule allows is right. */
const TENTHS = 10;
export const losesTooMuch = (lostPercent: number, mostPercent: number): boolean =>
  Math.round(lostPercent * TENTHS) > Math.round(mostPercent * TENTHS);

/** The picks a cable may be, the fewest first: one of each size, the thinnest first, then two of each. */
function* picksOf({ sizes }: CableList): Generator<CablePick> {
  for (let sideBySide = 1; sideBySide <= SIDE_BY_SIDE_MOST; sideBySide++) {
    for (const { mm2, metal } of sizes) yield { mm2, metal, sideBySide };
  }
}

/**
 * The fewest and thinnest cables that carry their work and lose `mostPercent` at most; else the thickest
 * there is. `besideMost`: up to so many lie side by side only to lose less.
 */
export function cableFor(
  table: CableList,
  work: CableWork,
  mostPercent = Number.POSITIVE_INFINITY,
  besideMost = 1,
) {
  let last: CablePick | null = null;
  for (const pick of picksOf(table)) {
    last = pick;
    if (!carriesIt(table, pick, work)) continue;
    if (lossPercent(table, pick, work) <= mostPercent + HAIR) return pick;
    // Past that, one that carries it and only loses a little too much is not doubled for it.
    if (table.sizes.at(-1)?.mm2 === pick.mm2 && pick.sideBySide >= besideMost) return pick;
  }
  return last;
}

/** The next size up, then one more beside those of the thickest, up to `besideMost`; `null` past that. */
export function thicker(list: CableList, pick: CablePick, besideMost: number): CablePick | null {
  const next = list.sizes[list.sizes.findIndex(({ mm2 }) => mm2 === pick.mm2) + 1];
  if (next !== undefined) return { ...pick, mm2: next.mm2, metal: next.metal };
  return pick.sideBySide < besideMost ? { ...pick, sideBySide: pick.sideBySide + 1 } : null;
}

/** The breaker of a cable: the next size above the rule's times its largest amps; `null` past the last. */
export const breakerOf = ({ times, sizesA }: BreakerRule, amps: number): number | null =>
  sizesA.find((size) => size + HAIR >= amps * times) ?? null;

/** A miniature breaker (MCB), one in a moulded case (MCCB), or past those one that opens in air (ACB). */
export type BreakerKind = 'mcb' | 'mccb' | 'acb';
export function breakerKindOf(
  { smallToA, mouldedToA }: Pick<BreakerRule, 'smallToA' | 'mouldedToA'>,
  amps: number,
): BreakerKind {
  if (amps <= smallToA + HAIR) return 'mcb';
  return amps <= mouldedToA + HAIR ? 'mccb' : 'acb';
}

export const percentPerOhm = (amps: number, volts: number): number => (amps * PERCENT) / volts;
