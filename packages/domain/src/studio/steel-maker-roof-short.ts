import { MM_PER_M } from '../format/measurement';
import { BARS_APART_M } from './frame-ends';
import { dot3, placeOn, sizeB, sizeH, type V3 } from './steel-maker';
import { jointClamp } from './steel-maker-clamps';
import { isSideways, pitchOf, tierLowOf } from './steel-maker-input';
import {
  clampIn,
  clampLines,
  columnOf,
  type RoofRun,
  sharePoints,
  tierOf,
} from './steel-maker-roof-run';
import { gridOnPath, onRoof, pathAlong } from './steel-maker-roof-site';

/**
 * Short rails: one under each clamp place, always across the ribs — along the row,
 * for upright and sideways panels alike — reaching over two ribs and screwed to each, of the length
 * and with the screws of the market's sheet rail. Where the ribs are known each short rail is centred
 * between the two nearest its place; where not, the paper says to slide each to the nearest crest. Beside
 * the next frame, those of one of the two step out of the way of the other's (`besideNext`). A curved roof
 * takes short rails only, so no bar is bent, each on two crest brackets into its purlins.
 */

/** A short rail passes each rib it is screwed to by this much. */
const RIB_PAST_M = 0.05;

/** Where a short rail at a place stands along the row, how long it is, and the two places it is screwed. */
function placed(run: RoofRun, x: number, s: number) {
  const least = run.sheetRail.shortMm / MM_PER_M;
  const plain = { mid: x, long: least, at: [x - least / 3, x + least / 3] };
  if (run.ribs === null) return plain;
  const near = gridOnPath(run.side, run.ribs, pathAlong(run.table, s, 0), run.side.along, [
    x - 2 * run.ribs.every - 1,
    x + 2 * run.ribs.every + 1,
  ]);
  let best: readonly [number, number] | null = null;
  for (let i = 0; i + 1 < near.length; i++) {
    const pair = [near[i] as number, near[i + 1] as number] as const;
    if (
      best === null ||
      Math.abs((pair[0] + pair[1]) / 2 - x) < Math.abs((best[0] + best[1]) / 2 - x)
    )
      best = pair;
  }
  if (best === null) return plain;
  const mid = (best[0] + best[1]) / 2;
  return { mid, long: Math.max(least, best[1] - best[0] + 2 * RIB_PAST_M), at: [...best] };
}

/** One short rail along the row at a place, its screws on the ribs, and on a curved roof its brackets. */
function shortRail(run: RoofRun, x: number, s: number, curved: boolean) {
  const { pieces, table, ask } = run;
  const h = -sizeH(run.rail) / 2;
  const one = placed(run, x, s);
  const end = (q: number): V3 => placeOn(table, q, s, h);
  pieces.bar(
    'short_rail',
    run.rail,
    end(one.mid - one.long / 2),
    end(one.mid + one.long / 2),
    table.n,
  );
  // The sheet rail's screws, shared between the two ribs it is screwed to.
  const screws = run.sheetRail.screws;
  one.at.forEach((q, k) => {
    const under = onRoof(table, ask.lowM, q, s);
    const here = Math.floor(screws / 2) + (k === 0 ? screws % 2 : 0);
    for (let n = 0; n < here; n++) pieces.spot('screw', under, table.n, table.a);
    if (curved) pieces.spot('bracket', under, table.n, table.a);
  });
}

/** A sideways band's clamped long sides run along the row: a short rail at each clamp place of each joint up it. */
function sidewaysShort(run: RoofRun, curved: boolean) {
  const { band, table, pieces } = run;
  for (const x of sharePoints(run)) {
    const p = columnOf(band, x);
    const filled = (k: number) => k >= 0 && k < band.tiers && band.filled.has(k * band.across + p);
    for (let k = 0; k <= band.tiers; k++) {
      const [l, r] = [filled(k - 1), filled(k)];
      if (!l && !r) continue;
      const joint = tierLowOf(band, k);
      shortRail(run, x, joint - clampIn(l, r, band.gapM), curved);
      const at = (offset: number) => placeOn(table, x, joint + offset, 0);
      jointClamp(pieces, { l, r, gap: band.gapM }, at, table.n, table.u, run.bolts.clamp);
    }
  }
}

/** The farthest a short rail passes its clamp: half its length, off the clamp by half a rib's pitch at most. */
function mostPast({ ribs, sheetRail }: RoofRun): number {
  const least = sheetRail.shortMm / MM_PER_M;
  return ribs === null
    ? least / 2
    : (ribs.every + Math.max(least, ribs.every + 2 * RIB_PAST_M)) / 2;
}

/**
 * Where up the table the short rail at a joint stands: on its clamp line, but one rail's width off it at a
 * frame's outer end where it could reach the next frame's. Of two ends that meet only the one that points
 * onward along the roof steps aside, whichever way round each frame lies. Towards the middle of the panel, or
 * away from it where its maker lets no clamp stand there. `held`: whether a panel lies on each side of the joint.
 */
function besideNext(run: RoofRun, x: number, s: number, held: readonly [boolean, boolean]): number {
  const { band, rail, room, side, table, x0, x1 } = run;
  // Read slantwise, as a row lies along the roof or up it and may be a degree or two off either.
  const onward = 2 * dot3(table.a, side.along) + dot3(table.a, side.up) > 0;
  if (held[onward ? 1 : 0]) return s;
  const restM = onward ? x1 + 2 * room.along[1] - x : x - x0 + 2 * room.along[0];
  if (restM >= 2 * mostPast(run)) return s;
  const from = s - tierLowOf(band, tierOf(band, s));
  const { upM } = band.size;
  const off = sizeB(rail) + BARS_APART_M;
  const inward = band.clamp === null || Math.min(from, upM - from) + off <= band.clamp.toM;
  return from < upM / 2 === inward ? s + off : s - off;
}

/** An upright band: a short rail at each joint along each clamp line. */
function uprightShort(run: RoofRun, curved: boolean) {
  const { band, table, pieces } = run;
  const pitch = pitchOf(band);
  for (const s of clampLines(run)) {
    const tier = tierOf(band, s);
    const filled = (p: number) =>
      p >= 0 && p < band.across && band.filled.has(tier * band.across + p);
    for (let j = 0; j <= band.across; j++) {
      const joint = band.x + j * pitch;
      const [l, r] = [filled(j - 1), filled(j)];
      const outside = joint < run.x0 - pitch || joint > run.x1 + pitch;
      if ((!l && !r) || outside) continue;
      const x = joint - clampIn(l, r, band.gapM);
      const up = besideNext(run, x, s, [l, r]);
      shortRail(run, x, up, curved);
      const at = (offset: number) => placeOn(table, joint + offset, up, 0);
      jointClamp(pieces, { l, r, gap: band.gapM }, at, table.n, table.a, run.bolts.clamp);
    }
  }
}

/** The short rails of one stretch of a table, and the clamps on them. */
export function shortRails(run: RoofRun, curved: boolean) {
  if (isSideways(run.band)) sidewaysShort(run, curved);
  else uprightShort(run, curved);
}
