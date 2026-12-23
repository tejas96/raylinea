import type { PartId } from './steel';
import { purlinsUnderTier } from './steel-edit-purlins';
import type { SteelNote } from './steel-maker';
import {
  askOnSide,
  bandWideOf,
  isSideways,
  type SteelBand,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';

/**
 * The purlins of a tilted frame (`T-M05-005`): under each tier of panels at the frame's clamp share, or
 * under a bolted panel's own holes, or where a hand placed them; the lines their clamps stand on; and
 * what they leave unsaid.
 */

/** A bar along the run, `s` up the table, from `x0` to `x1` along it (panel edges). */
export interface RunBar {
  readonly s: number;
  readonly x0: number;
  readonly x1: number;
  readonly id: PartId | null;
}

/** A line along the purlins, where clamps hold one tier of one band. */
export interface ClampLine {
  readonly s: number;
  readonly band: SteelBand;
  readonly tier: number;
}

/** Where the purlins of one tier hold its panels: the one rule a hand's purlins are written by too. */
const tierPurlins = (ask: SteelRowAsk, band: SteelBand, tier: number): number[] =>
  purlinsUnderTier(
    ask.frame,
    band.size,
    band.holeSpacingM,
    tierLowOf(band, tier),
    ask.frame.purlins,
  );

/** The purlins under one tier: a hand's, where it placed them under the tier, else the tier's own. */
function tierUnder(ask: SteelRowAsk, band: SteelBand, tier: number): number[] {
  const hand = ask.hand?.purlins;
  if (hand === undefined) return tierPurlins(ask, band, tier);
  const low = tierLowOf(band, tier);
  return hand.map(({ at }) => at).filter((s) => s >= low && s <= low + band.size.upM);
}

type Stretch = { readonly x0: number; readonly x1: number };

/** Purlins and the lines their clamps stand on: a hand's places, or each tier's own. */
export function purlinsOf(ask: SteelRowAsk, bands: readonly SteelBand[], run: Stretch) {
  const hand = ask.hand?.purlins;
  const clamps: ClampLine[] = [];
  const bars: RunBar[] = [];
  for (const band of bands) {
    // A band's purlins run where its own panels stand in the run.
    const along = {
      x0: Math.max(run.x0, band.x),
      x1: Math.min(run.x1, band.x + bandWideOf(band)),
    };
    for (let tier = 0; tier < band.tiers; tier++) {
      const under = tierUnder(ask, band, tier);
      if (hand === undefined) bars.push(...under.map((s) => ({ s, ...along, id: null })));
      // Clamps hold a tier on its outer purlins.
      const ends = under.length === 0 ? [] : [under[0] as number, under.at(-1) as number];
      if (ask.frame.hold === 'clamps')
        clamps.push(...[...new Set(ends)].map((s) => ({ s, band, tier })));
    }
  }
  const gapM = Math.max(0, ...bands.map((band) => band.gapM));
  const lines =
    hand === undefined
      ? joinedBars(bars, gapM)
      : hand.map(({ at, id }): RunBar => ({ s: at, x0: run.x0, x1: run.x1, id }));
  return { bars: lines.sort((p, q) => p.s - q.s), clamps };
}

/** Purlins this near each other, up the table or along it, meet. */
const MEET_M = 0.01;

/** The purlins of rows side by side in one line, a panel gap apart, made one bar. */
function joinedBars(bars: readonly RunBar[], gapM: number): RunBar[] {
  const joined: RunBar[] = [];
  const nearM = gapM + MEET_M;
  for (const bar of [...bars].sort((p, q) => p.x0 - q.x0)) {
    const at = joined.findIndex(
      (one) => Math.abs(one.s - bar.s) < MEET_M && bar.x0 <= one.x1 + nearM,
    );
    const one = joined[at];
    if (one === undefined) joined.push(bar);
    else joined[at] = { ...one, x1: Math.max(one.x1, bar.x1) };
  }
  return joined;
}

/**
 * What a table's purlins leave unsaid: each upright tier with fewer than two purlins under it, and a
 * hand's purlins placed for a row of another number of tiers.
 */
export function purlinNotes(ask: SteelRowAsk): SteelNote[] {
  const notes: SteelNote[] = [];
  const bands = ask.sides[0]?.bands ?? [];
  // A tent's two sides hold the same panels: a tier short on either is said once, at its fewest.
  const sides = ask.sides.map((_, k) => askOnSide(ask, k));
  bands.forEach((band, k) => {
    if (bands.length === 1 && isSideways(band)) return;
    for (let tier = 0; tier < band.tiers; tier++) {
      const n = Math.min(...sides.map((side) => tierUnder(side, band, tier).length));
      if (n < 2) notes.push({ kind: 'purlins_short', band: k, tier, n });
    }
  });
  const was = ask.hand?.was.up;
  const tiers = bands[0]?.tiers;
  const byHand = sides.some(({ hand }) => hand?.purlins !== undefined);
  if (byHand && was !== undefined && tiers !== undefined && was !== tiers)
    notes.push({ kind: 'purlins_old', was, tiers });
  return notes;
}
