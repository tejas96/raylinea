import type { SteelBolt, SteelSize } from './steel';
import { type AtEnds, placeOn, sizeH } from './steel-maker';
import { clampsOn, gapsAlong } from './steel-maker-clamps';
import { joinAt } from './steel-maker-fasten';
import { bandWideOf, type SteelBand, type SteelRowAsk, tierLowOf } from './steel-maker-input';
import { barCuts, joinSpots, withKnees } from './steel-maker-joins';
import type { PergolaJoin, PurlinAt } from './steel-maker-pergola-joints';
import { type ClampLine, joinedBars } from './steel-maker-purlins';

/** The purlins of a pergola's rows on its beams, and the clamps on them. */

/** What every purlin of a pergola row reads: its section, its bar, where its beams stand, its bolts. */
export interface PurlinRun {
  readonly size: SteelSize;
  /** How far each passes the row's first and its last panel. */
  readonly past: AtEnds;
  readonly barM: number;
  readonly least: number;
  readonly beamsAt: readonly number[];
  /** A clamp's bolt reaches this far past the panel's frame height, mm. */
  readonly clampPastMm: number;
  /** Where two pieces of a purlin are joined, and the joint's bolt. */
  readonly join: PergolaJoin;
  readonly joinBolt: SteelBolt;
}

/** Every purlin of a tier, both of them under its clamps. */
function clampLines(ask: SteelRowAsk, bands: readonly SteelBand[]): ClampLine[] {
  const { share } = ask.frame.clampShare;
  return bands.flatMap((band) =>
    Array.from({ length: band.tiers }, (_, tier) => tier).flatMap((tier) =>
      [share, 1 - share].map((at) => ({
        s: tierLowOf(band, tier) + band.size.upM * at,
        band,
        tier,
      })),
    ),
  );
}

/**
 * The purlins of a pergola row on its beams, one bar under bands that stand side by side, each joined where
 * cut; and their clamps. Gives where each runs.
 */
export function pergolaPurlins(
  ask: SteelRowAsk,
  bands: readonly SteelBand[],
  run: PurlinRun,
): readonly PurlinAt[] {
  const { pieces, table, notes, joints } = run.join;
  const clamps = clampLines(ask, bands);
  const own = clamps.map(({ s, band }) => ({
    ...{ s, id: null },
    ...{ x0: band.x, x1: band.x + bandWideOf(band) },
  }));
  const bars = joinedBars(own, Math.max(0, ...bands.map((band) => band.gapM)));
  const [x0, x1] = [Math.min(...bars.map((bar) => bar.x0)), Math.max(...bars.map((bar) => bar.x1))];
  const [before, after] = run.past;
  // Cut clear of the beams, of the knees that end on a purlin, and of the clamps.
  const bolted = withKnees(run.beamsAt, ask.frame.rules.kneeM);
  const spots = joinSpots(run.beamsAt, bolted, gapsAlong({ bands, x0, x1 }));
  const used: number[] = [];
  const ways = [table.n, table.a] as const;
  for (const bar of bars) {
    const at = (x: number) => placeOn(table, x, bar.s, -sizeH(run.size) / 2);
    const [from, to] = [bar.x0 - before, bar.x1 + after];
    const cuts = barCuts(from, to, spots, run.barM, used, [], run.least);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [at(cuts[i] as number), at(cuts[i + 1] as number)];
      pieces.bar('purlin', run.size, a, b, table.n);
      const join = { size: run.size, at: a, ways, bolt: run.joinBolt };
      if (i > 0) joinAt(pieces, run.join, notes, join);
    }
  }
  const { clampPastMm } = run;
  const on = { ask, table, x0, x1, clamps, clampPastMm, joints, sizes: { purlin: run.size } };
  for (const line of clamps) clampsOn(pieces, on, line);
  return bars.map(({ s, x0, x1 }) => ({ s, x0: x0 - before, x1: x1 + after }));
}
