import { NO_KEY, placeOn, type SteelPieces, type V3 } from './steel-maker';
import { type ClampHold, clampOn, topBolt } from './steel-maker-fasten';
import { boltFor } from './steel-maker-hand';
import { pitchOf, type SteelBand, tierLowOf } from './steel-maker-input';
import type { ClampLine, FrameRun } from './steel-maker-run';

/**
 * What holds the panels on the long bars of a run: a clamp at each joint between panels, or bolts
 * through the panels' own holes; and where along a bar they stand, so no bar is cut there.
 */

/** What clamps read of the run they stand on. */
export type ClampRun = Pick<
  FrameRun,
  'ask' | 'table' | 'x0' | 'x1' | 'clamps' | 'clampPastMm' | 'joints'
> & { readonly sizes: Pick<FrameRun['sizes'], 'purlin'> };

/** A panel's own mounting holes stand 17.5 mm in from each long side, in its frame. */
export const HOLE_IN_M = 0.0175;
/** Two places this near are one. */
const SAME_M = 0.01;

/** A band's columns that stand in the run. */
export function columnsIn(run: Pick<FrameRun, 'x0' | 'x1'>, band: SteelBand): [number, number] {
  const p0 = Math.max(0, Math.round((run.x0 - band.x) / pitchOf(band)));
  const p1 = Math.min(
    band.across - 1,
    Math.round((run.x1 + band.gapM - band.x) / pitchOf(band)) - 1,
  );
  return [p0, p1];
}

/** The middle of each gap between the panels of a run, along it: a clamp's bolt or two panels' holes stand there. */
export const gapsAlong = (run: Pick<FrameRun, 'bands' | 'x0' | 'x1'>): number[] =>
  run.bands.flatMap((band) => {
    const [p0, p1] = columnsIn(run, band);
    return Array.from(
      { length: p1 - p0 + 2 },
      (_, i) => band.x + (p0 + i) * pitchOf(band) - band.gapM / 2,
    );
  });

/**
 * A clamp where two places meet, either of which may be empty: a mid clamp between two panels, an end
 * clamp at the edge of one alone, keyed by the height of the frame it holds. `at` gives the clamp's
 * place from its offset to the joint's far side; `clamp` its bolt and the panel's frame height.
 */
export function jointClamp(
  pieces: SteelPieces,
  places: { readonly l: boolean; readonly r: boolean; readonly gap: number },
  at: (offset: number) => V3,
  up: V3,
  along: V3,
  clamp: ClampHold,
) {
  const { l, r, gap } = places;
  if (!l && !r) return;
  const offset = l && r ? -gap / 2 : l ? -gap : 0;
  const side = l && r ? 0 : l ? 1 : -1;
  const { bolt, frameMm } = clamp;
  if (l && r) pieces.spot('mid', at(offset), up, along, { side, bolt });
  else pieces.spot('end', at(offset), up, along, { side, bolt, key: frameMm ?? NO_KEY });
}

/** Whether a band has a panel in a column of a tier. */
const filledIn = (band: SteelBand, tier: number, p: number) =>
  p >= 0 && p < band.across && band.filled.has(tier * band.across + p);

/**
 * Whether a panel of another band stands right beside a joint at `x`, on the same line and as high in its
 * frame: one mid clamp then holds both. `way`: the panel before the joint, or the one after it.
 */
function besideAt(run: ClampRun, line: ClampLine, x: number, way: 'before' | 'after'): boolean {
  return run.clamps.some(({ s, band, tier }) => {
    if (band === line.band || Math.abs(s - line.s) > SAME_M) return false;
    if (band.frameMm !== line.band.frameMm) return false;
    const p = Math.round((x - band.x) / pitchOf(band));
    const meets = Math.abs(band.x + p * pitchOf(band) - x) < SAME_M;
    return meets && filledIn(band, tier, way === 'before' ? p - 1 : p);
  });
}

/** The clamps of one line on the purlins, at each joint of its tier along the run. */
export function clampsOn(pieces: SteelPieces, run: ClampRun, line: ClampLine) {
  const { s, band, tier } = line;
  const [p0, p1] = columnsIn(run, band);
  const filled = (p: number) => p >= p0 && p <= p1 && filledIn(band, tier, p);
  const frame = { frame: band, pastMm: run.clampPastMm };
  const bolt = clampOn(pieces, run.ask, frame, { size: run.sizes.purlin, joints: run.joints });
  for (let j = p0; j <= p1 + 1; j++) {
    const x = band.x + j * pitchOf(band);
    const [l, r] = [filled(j - 1), filled(j)];
    // The band after the joint makes the clamp that holds both.
    if (l && !r && besideAt(run, line, x, 'after')) continue;
    const at = (offset: number) => placeOn(run.table, x + offset, s, 0);
    const places = { l: l || (r && besideAt(run, line, x, 'before')), r, gap: band.gapM };
    jointClamp(pieces, places, at, run.table.n, run.table.a, bolt);
  }
}

/** Held by bolts: four through each panel's own holes, where its purlins cross its long sides. */
export function panelBolts(pieces: SteelPieces, run: FrameRun) {
  const on = { size: run.sizes.purlin, joints: run.joints };
  const bolt = pieces.boltKey(topBolt(boltFor(run.ask.frame, run.ask.hand, 'panel_bolt'), on, 1));
  for (const band of run.bands) {
    const [p0, p1] = columnsIn(run, band);
    for (let tier = 0; tier < band.tiers; tier++) {
      const low = tierLowOf(band, tier);
      const ss = run.bars.map((bar) => bar.s).filter((s) => s > low && s < low + band.size.upM);
      for (let p = p0; p <= p1; p++) {
        if (!filledIn(band, tier, p)) continue;
        const left = band.x + p * pitchOf(band);
        const xs = [left + HOLE_IN_M, left + band.size.alongM - HOLE_IN_M];
        for (const [x, s] of xs.flatMap((x) => ss.map((one) => [x, one] as const))) {
          pieces.spot('panel_bolt', placeOn(run.table, x, s, 0), run.table.n, run.table.u, {
            bolt,
          });
        }
      }
    }
  }
}
