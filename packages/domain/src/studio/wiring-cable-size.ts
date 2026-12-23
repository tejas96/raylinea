import type { BreakerRule, CableSize, CableTable } from '../format/wiring-facts';

/**
 * How thick a cable of the wiring is (`T-M05-006`): the smallest size of the market's list that carries
 * its fuse or its breaker in the heat there, and loses little enough.
 */

const PERCENT = 100;
const M_PER_KM = 1000;
const HAIR = 1e-9;
/** The most equal cables laid side by side as one. */
const SIDE_BY_SIDE_MOST = 12;

/** A cable as it is bought: its size, and how many lie side by side as one. */
export interface CablePick {
  readonly mm2: number;
  readonly sideBySide: number;
}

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
export function heatShare({ heat }: CableTable, heatC: number): number {
  const step = heat.find(({ upToC }) => heatC <= upToC + HAIR) ?? heat.at(-1);
  return step?.share ?? 1;
}

/** Whether the air here is too hot for all but a cable made for 90 °C. */
export const needsHotKind = ({ hotKindPastC }: CableTable, heatC: number): boolean =>
  hotKindPastC !== null && heatC > hotKindPastC + HAIR;

const sizeOf = ({ sizes }: CableTable, mm2: number): CableSize | undefined =>
  sizes.find((size) => size.mm2 === mm2);

/** Whether a cable carries its work; one of a size the market does not list never does. */
export function carriesIt(
  table: CableTable,
  { mm2, sideBySide }: CablePick,
  work: CableWork,
): boolean {
  const amps = sizeOf(table, mm2)?.amps ?? 0;
  return amps * sideBySide * heatShare(table, work.heatC) + HAIR >= work.carryA;
}

/** What a cable loses of its power, in percent. */
export function lossPercent(
  table: CableTable,
  { mm2, sideBySide }: CablePick,
  work: CableWork,
): number {
  const ohmKm = sizeOf(table, mm2)?.ohmKm ?? 0;
  return (((ohmKm * work.metres) / M_PER_KM) * work.percentPerOhm) / sideBySide;
}

/** The picks a cable may be, the thinnest first: one of each size, then more of them side by side. */
function* picksOf({ sizes }: CableTable): Generator<CablePick> {
  for (const { mm2 } of sizes) yield { mm2, sideBySide: 1 };
  const thick = sizes.at(-1);
  if (thick === undefined) return;
  for (let sideBySide = 2; sideBySide <= SIDE_BY_SIDE_MOST; sideBySide++) {
    yield { mm2: thick.mm2, sideBySide };
  }
}

/** The thinnest cable that carries its work and loses `mostPercent` at most; else the thickest there is. */
export function cableFor(
  table: CableTable,
  work: CableWork,
  mostPercent = Number.POSITIVE_INFINITY,
) {
  let last: CablePick | null = null;
  for (const pick of picksOf(table)) {
    last = pick;
    if (!carriesIt(table, pick, work)) continue;
    // A cable that carries it and only loses a little too much is never doubled for that.
    if (pick.sideBySide > 1 || lossPercent(table, pick, work) <= mostPercent + HAIR) return pick;
    if (table.sizes.at(-1)?.mm2 === pick.mm2) return pick;
  }
  return last;
}

/** The next size up; `null` at the thickest one. */
export function thicker({ sizes }: CableTable, pick: CablePick): CablePick | null {
  const next = sizes[sizes.findIndex(({ mm2 }) => mm2 === pick.mm2) + 1];
  return next === undefined || pick.sideBySide > 1 ? null : { mm2: next.mm2, sideBySide: 1 };
}

/** The breaker of a cable: the next size above the rule's times its largest amps; `null` past the last. */
export const breakerOf = ({ times, sizesA }: BreakerRule, amps: number): number | null =>
  sizesA.find((size) => size + HAIR >= amps * times) ?? null;

export const percentPerOhm = (amps: number, volts: number): number => (amps * PERCENT) / volts;
