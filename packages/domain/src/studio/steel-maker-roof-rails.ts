import { BAR_PAST_M } from './frame-ends';
import { type AtEnds, placeOn, sizeB, sizeH } from './steel-maker';
import { bandDeepOf } from './steel-maker-input';
import { stationsOf } from './steel-maker-lines';
import { pastOf } from './steel-maker-near';
import {
  type ClampPlace,
  clampLines,
  clampPlaces,
  clampsAlong,
  clampsUp,
  columnOf,
  endsPast,
  type RoofRun,
  reachAlong,
  sharePoints,
} from './steel-maker-roof-run';
import { gridOnPath, onRoof, pathAlong, supportsOf } from './steel-maker-roof-site';
import {
  noteWide,
  rail,
  stands,
  stripsOf,
  support,
  supportsAlong,
  supportsUp,
} from './steel-maker-roof-supports';

/**
 * Rails on a sloped roof's own feet: one layer along the row, or two — on tiles and
 * seams the lower one along the row across the rafters or seams for sideways panels; on sheets with
 * purlins the lower one up the slope on each purlin. Each support stands on the roof's own line where a
 * person gave it (a rafter, a seam, a purlin, a rib's crest), at the rail maker's spacing, closer in
 * the edge strip; a rail on a sheet stands on a crest, never in a valley, once the ribs are known. A
 * rail that meets no line to stand on is not made: it would be bought to hang in the air.
 */

/** Two lengths this near are one. */
const SAME_M = 1e-6;

/**
 * How a stretch's rails were laid: a bar `along` the row's length, or only rails `apart` from each other,
 * up the slope or short; `null`: none, as no rail found a thing to stand on.
 */
export type RailsLaid = 'along' | 'apart' | null;

/** Where a rail along the row ends, past its first and its last panel. */
const alongPast = ({ x0, x1, room }: RoofRun): AtEnds => {
  const [before, after] = pastOf(room.along);
  return [x0 - before, x1 + after];
};

/** Where a rail up the slope ends, past its low and its high panel edge. */
const upPast = ({ band, room }: RoofRun): AtEnds => {
  const [under, over] = pastOf(room.up);
  return [band.s - under, band.s + bandDeepOf(band) + over];
};

/** Upright panels on one layer: a rail along each clamp line, on the roof's feet. */
export function oneLayerAlong(run: RoofRun): RailsLaid {
  const h = -sizeH(run.rail) / 2;
  const near = alongPast(run);
  const loads = [run.x0, run.x1] as const;
  const used: number[] = [];
  let laid: RailsLaid = null;
  for (const s of clampLines(run)) {
    const { at, ...past } = supportsAlong(run, [s, h], reachAlong(run, loads, near), loads);
    if (!stands(run, at)) continue;
    laid = 'along';
    noteWide(run, past);
    for (const x of at) support(run, onRoof(run.table, run.ask.lowM, x, s), run.table.a);
    rail(run, 'roof_rail', (x) => placeOn(run.table, x, s, h), endsPast(run, near, at), at, used);
    clampsAlong(run, s);
  }
  return laid;
}

/**
 * A place along the row moved to the nearest rib's crest between `lo` and `hi`, where the ribs are
 * known; where they are not, or none stands there, it stays and the paper says to slide it.
 */
function crested(run: RoofRun, x: number, s: number, [lo, hi] = [x - 1, x + 1]): number {
  if (run.ribs === null) return x;
  const path = pathAlong(run.table, s, 0);
  const near = gridOnPath(run.side, run.ribs, path, run.side.along, [lo, hi]);
  let best: number | null = null;
  for (const q of near) if (best === null || Math.abs(q - x) < Math.abs(best - x)) best = q;
  return best ?? x;
}

/** How far apart the lower rails stand once those on nothing are left out, where that is past the rule. */
function widestOf(run: RoofRun, stood: readonly number[]): number {
  const wide = Math.max(0, ...stood.slice(1).map((x, i) => x - (stood[i] as number)));
  return wide > run.spacing.every + SAME_M ? wide : 0;
}

/** Upright panels on a sheet with purlins: rails up the slope on each purlin, rails along the row on them. */
export function twoLayersOnPurlins(run: RoofRun): RailsLaid {
  const { band, table } = run;
  const [hTop, hLow] = [-sizeH(run.rail) / 2, -sizeH(run.rail) * 1.5];
  const deep = bandDeepOf(band);
  const mid = band.s + deep / 2;
  const across = alongPast(run);
  const stations = supportsOf(
    across,
    run.spacing,
    stripsOf(run, pathAlong(table, mid, hLow), across),
    null,
  ).at.map((x) => crested(run, x, mid));
  const ups = upPast(run);
  const lines = clampLines(run);
  const carried = [Math.min(...lines), Math.max(...lines)] as const;
  const usedUp: number[] = [];
  const stood: number[] = [];
  for (const x of stations) {
    const { at, ...past } = supportsUp(run, [x, hLow], ups, carried);
    if (!stands(run, at)) continue;
    stood.push(x);
    noteWide(run, past);
    for (const s of at) support(run, onRoof(table, run.ask.lowM, x, s), table.u);
    rail(run, 'under_rail', (s) => placeOn(table, x, s, hLow), ups, at, usedUp);
  }
  if (stood.length === 0) return null;
  if (stood.length < stations.length) noteWide(run, { wide: widestOf(run, stood), hang: 0 });
  const used: number[] = [];
  const cleat = run.pieces.sizeKey(run.rail);
  for (const s of lines) {
    rail(run, 'roof_rail', (x) => placeOn(table, x, s, hTop), across, stood, used);
    for (const x of stood)
      run.pieces.spot('cleat', placeOn(table, x, s, -sizeH(run.rail)), table.n, table.a, {
        key: cleat,
        bolt: run.bolts.cleat,
      });
    clampsAlong(run, s);
  }
  return 'along';
}

/** A sideways rail up the slope on a crest inside its clamp range, where the ribs are known. */
function onCrest(run: RoofRun, place: ClampPlace): number {
  const mid = run.band.s + bandDeepOf(run.band) / 2;
  return crested(run, place.want, mid, [place.lo, place.hi]);
}

/**
 * Sideways panels on one layer: rails up the slope at each panel's clamp share, each on a crest inside
 * the panel's clamp range on a sheet, on the roof's feet.
 */
export function oneLayerUp(run: RoofRun): RailsLaid {
  const { band, table } = run;
  const h = -sizeH(run.rail) / 2;
  const ups = upPast(run);
  const loads = [band.s, band.s + bandDeepOf(band)] as const;
  const used: number[] = [];
  let laid: RailsLaid = null;
  for (const place of clampPlaces(run)) {
    const x = onCrest(run, place);
    const { at, ...past } = supportsUp(run, [x, h], ups, loads);
    if (!stands(run, at)) continue;
    laid = 'apart';
    noteWide(run, past);
    for (const s of at) support(run, onRoof(table, run.ask.lowM, x, s), table.u);
    rail(run, 'roof_rail', (s) => placeOn(table, x, s, h), ups, at, used);
    clampsUp(run, x, columnOf(band, place.want));
  }
  return laid;
}

/**
 * Sideways panels on tiles or seams: the lower rails along the row across the rafters or seams, on
 * their feet, each ending its cleat's allowance past the first and the last rail up the slope it
 * carries; the rails up the slope on them, at each panel's clamp share.
 */
export function twoLayersAcross(run: RoofRun): RailsLaid {
  const { band, table } = run;
  const [hTop, hLow] = [-sizeH(run.rail) / 2, -sizeH(run.rail) * 1.5];
  const deep = bandDeepOf(band);
  const share = run.ask.frame.endShare.share;
  const lows = stationsOf(deep, run.footM, share, null).map((s) => band.s + s);
  const ups = sharePoints(run);
  const carried =
    ups.length === 0
      ? ([run.x0, run.x1] as const)
      : ([Math.min(...ups), Math.max(...ups)] as const);
  // Past the cross rail's far face by the bars' own allowance: its cleat stands wholly on the rail.
  const allow = sizeB(run.rail) / 2 + BAR_PAST_M;
  const near = [carried[0] - allow, carried[1] + allow] as const;
  const used: number[] = [];
  const stood: number[] = [];
  for (const s of lows) {
    const { at, ...past } = supportsAlong(run, [s, hLow], reachAlong(run, carried, near), carried);
    if (!stands(run, at)) continue;
    stood.push(s);
    noteWide(run, past);
    for (const x of at) support(run, onRoof(table, run.ask.lowM, x, s), table.a);
    rail(run, 'under_rail', (x) => placeOn(table, x, s, hLow), endsPast(run, near, at), at, used);
  }
  if (stood.length === 0) return null;
  const upEnds = upPast(run);
  const usedUp: number[] = [];
  const cleat = run.pieces.sizeKey(run.rail);
  for (const x of ups) {
    rail(run, 'roof_rail', (s) => placeOn(table, x, s, hTop), upEnds, stood, usedUp);
    for (const s of stood)
      run.pieces.spot('cleat', placeOn(table, x, s, -sizeH(run.rail)), table.n, table.u, {
        key: cleat,
        bolt: run.bolts.cleat,
      });
    clampsUp(run, x);
  }
  return 'along';
}
