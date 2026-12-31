import { MM_PER_M } from '../format/measurement';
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
import { inPanelLine, type PanelReach } from './steel-panel-line';

/**
 * The purlins of a tilted frame: under each tier of panels at the frame's clamp share, or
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

/** Where `n` purlins of one tier hold its panels: the one rule a hand's purlins are written by too. */
const tierPurlins = (ask: SteelRowAsk, band: SteelBand, tier: number, n: number): number[] =>
  purlinsUnderTier(ask.frame, band.size, band.holeSpacingM, tierLowOf(band, tier), n);

/** The purlins under one tier, lowest first: a hand's, where it placed them under the tier, else its own. */
function tierUnder(ask: SteelRowAsk, band: SteelBand, tier: number): Pick<RunBar, 's' | 'id'>[] {
  const hand = ask.hand?.purlins;
  if (hand === undefined)
    return tierPurlins(ask, band, tier, ask.frame.purlins).map((s) => ({ s, id: null }));
  const from = tierLowOf(band, tier);
  const line = { from, to: from + band.size.upM };
  return hand
    .map(({ at, id }) => ({ s: at, id }))
    .filter(({ s }) => inPanelLine(line, s))
    .sort((p, q) => p.s - q.s);
}

/** What `read` gives for each tier of each band, in order. */
const eachTier = <Got>(
  bands: readonly SteelBand[] | undefined,
  read: (band: SteelBand, tier: number) => Got,
): Got[] =>
  (bands ?? []).flatMap((band) =>
    Array.from({ length: band.tiers }, (_, tier) => read(band, tier)),
  );

/**
 * Where a table's purlins stand up it from its low edge, `n` under each tier of every row it joins: what
 * a hand writes down. One place where two rows ask the same.
 */
export function purlinPlacesOf(ask: SteelRowAsk, n: number = ask.frame.purlins): number[] {
  const places = eachTier(ask.sides[0]?.bands, (band, tier) => tierPurlins(ask, band, tier, n));
  return places
    .flat()
    .sort((p, q) => p - q)
    .filter((s, i, all) => i === 0 || s - (all[i - 1] as number) >= MEET_M);
}

/** How many purlins stand under each tier of a table, side by side. */
export const purlinCountsOf = (ask: SteelRowAsk): number[] =>
  ask.sides.flatMap(({ bands }, k) => {
    const own = askOnSide(ask, k);
    return eachTier(bands, (band, tier) => tierUnder(own, band, tier).length);
  });

/**
 * The lines of panels a table's purlins may hold, lowest first: from each line's low edge to its high
 * one. One line where two rows stand side by side.
 */
export function panelLinesOf(ask: SteelRowAsk): PanelReach[] {
  const lines = eachTier(ask.sides[0]?.bands, (band, tier): PanelReach => {
    const from = tierLowOf(band, tier);
    return { from, to: from + band.size.upM };
  });
  return lines
    .sort((p, q) => p.from - q.from || p.to - q.to)
    .filter((line, i, all) => {
      const before = all[i - 1];
      return (
        before === undefined ||
        line.from - before.from >= MEET_M ||
        Math.abs(line.to - before.to) >= MEET_M
      );
    });
}

type Stretch = { readonly x0: number; readonly x1: number };

/**
 * Purlins and the lines their clamps stand on: a hand's places, or each tier's own. Each runs under the
 * panels it holds; one a hand placed under no panel of the table runs the whole run.
 */
export function purlinsOf(ask: SteelRowAsk, bands: readonly SteelBand[], run: Stretch) {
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
      bars.push(...under.map((one) => ({ ...one, ...along })));
      // Clamps hold a tier on its outer purlins.
      const ends = under.length === 0 ? [] : [under[0]?.s as number, under.at(-1)?.s as number];
      if (ask.frame.hold === 'clamps')
        clamps.push(...[...new Set(ends)].map((s) => ({ s, band, tier })));
    }
  }
  const gapM = Math.max(0, ...bands.map((band) => band.gapM));
  const holding = new Set(
    eachTier(ask.sides[0]?.bands, (band, tier) =>
      tierUnder(ask, band, tier).map(({ id }) => id),
    ).flat(),
  );
  const free = (ask.hand?.purlins ?? [])
    .filter(({ id }) => !holding.has(id))
    .map(({ at, id }): RunBar => ({ s: at, x0: run.x0, x1: run.x1, id }));
  return { bars: [...joinedBars(bars, gapM), ...free].sort((p, q) => p.s - q.s), clamps };
}

/** Purlins this near each other, up the table or along it, meet. */
const MEET_M = 0.01;
/** Purlins a hand put nearer than this leave no room for a clamp and a spanner between them. */
const PURLINS_APART_M = 0.1;

/** A hand's purlins that hold no panel, and the two nearest each other where they stand too near. */
function handPurlinNotes(sides: readonly SteelRowAsk[]): SteelNote[] {
  const notes: SteelNote[] = [];
  let off = 0;
  let nearM = PURLINS_APART_M;
  for (const side of sides) {
    const lines = panelLinesOf(side);
    const places = (side.hand?.purlins ?? []).map(({ at }) => at).sort((p, q) => p - q);
    off = Math.max(off, places.filter((at) => !lines.some((line) => inPanelLine(line, at))).length);
    places.forEach((at, i) => {
      if (i > 0) nearM = Math.min(nearM, at - (places[i - 1] as number));
    });
  }
  if (off > 0) notes.push({ kind: 'purlin_off', n: off });
  if (nearM < PURLINS_APART_M)
    notes.push({ kind: 'purlins_touch', mm: Math.round(nearM * MM_PER_M) });
  return notes;
}

/** The purlins of rows side by side in one line, a panel gap apart, made one bar. */
export function joinedBars(bars: readonly RunBar[], gapM: number): RunBar[] {
  const joined: RunBar[] = [];
  const nearM = gapM + MEET_M;
  for (const bar of [...bars].sort((p, q) => p.x0 - q.x0)) {
    const at = joined.findIndex(
      (one) => one.id === bar.id && Math.abs(one.s - bar.s) < MEET_M && bar.x0 <= one.x1 + nearM,
    );
    const one = joined[at];
    if (one === undefined) joined.push(bar);
    else joined[at] = { ...one, x1: Math.max(one.x1, bar.x1) };
  }
  return joined;
}

/**
 * What a table's purlins leave unsaid: each upright tier with fewer than two purlins under it, a hand's
 * purlins placed for a row of another number of tiers, and one that holds nothing or almost touches the
 * next.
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
  return [...notes, ...handPurlinNotes(sides)];
}
