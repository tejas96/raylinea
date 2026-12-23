import { placeOn, type SteelNote, sizeB, sizeH, type V3 } from './steel-maker';
import { barCuts, joinSpots } from './steel-maker-bars';
import { bandDeepOf, inRing, type P2, toSegment } from './steel-maker-input';
import { stationsOf } from './steel-maker-lines';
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
import {
  gridOnPath,
  onRoof,
  pathAlong,
  pathUp,
  stripsOn,
  supportsOf,
} from './steel-maker-roof-site';
import { BAR_PAST_M } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

/**
 * Rails on a sloped roof's own feet: one layer along the row, or two — on tiles and
 * seams the lower one along the row across the rafters or seams for sideways panels; on sheets with
 * purlins the lower one up the slope on each purlin. Each support stands on the roof's own line where a
 * person gave it (a rafter, a seam, a purlin, a rib's crest), at the rail maker's spacing, closer in
 * the edge strip; a rail on a sheet stands on a crest, never in a valley, once the ribs are known.
 */

/** A rail end stays this far inside its side's edge. */
const EDGE_IN_M = 0.02;

/**
 * A rail's ends, kept on its own side: an end past a ridge, a valley or a hip comes back to the side's
 * edge, and the table says which edge it would have crossed.
 */
function onSide(run: RoofRun, at: (q: number) => V3, q0: number, q1: number): [number, number] {
  const face = run.face;
  if (face === null) return [q0, q1];
  const inside = (q: number) => {
    const p = at(q);
    if (!inRing(face.ring, p[0], p[1])) return false;
    return face.ring.every((a, i) => {
      const kind = face.edges[i];
      const b = face.ring[(i + 1) % face.ring.length] as P2;
      return kind !== 'ridge' && kind !== 'hip' && kind !== 'valley'
        ? true
        : toSegment(a, b, p[0], p[1]) >= EDGE_IN_M;
    });
  };
  const mid = (q0 + q1) / 2;
  if (!inside(mid)) return [q0, q1];
  const pull = (end: number) => {
    if (inside(end)) return end;
    let [good, bad] = [mid, end];
    for (let k = 0; k < 30; k++) {
      const m = (good + bad) / 2;
      if (inside(m)) good = m;
      else bad = m;
    }
    const p = at(bad);
    const edge = face.ring.reduce(
      (best, a, i) => {
        const far = toSegment(a, face.ring[(i + 1) % face.ring.length] as P2, p[0], p[1]);
        return far < best.far ? { far, i } : best;
      },
      { far: Number.POSITIVE_INFINITY, i: 0 },
    );
    const kind = face.edges[edge.i] ?? 'ridge';
    if (!run.notes.some((note) => note.kind === 'crosses'))
      run.notes.push({ kind: 'crosses', edge: kind });
    return good;
  };
  return [pull(q0), pull(q1)];
}

/** A rail from `q0` to `q1` of a path, in pieces of one bar joined clear of its supports. */
function rail(
  run: RoofRun,
  kind: SteelBarKind,
  at: (q: number) => V3,
  ends: readonly [number, number],
  holds: readonly number[],
  used: number[],
) {
  const { pieces, rail: size, table } = run;
  const [q0, q1] = onSide(run, at, ends[0], ends[1]);
  const cuts = barCuts(q0, q1, joinSpots(holds, holds), run.barM, used, [], run.least);
  for (let i = 0; i + 1 < cuts.length; i++) {
    pieces.bar(kind, size, at(cuts[i] as number), at(cuts[i + 1] as number), table.n);
    if (i > 0)
      pieces.spot('splice', at(cuts[i] as number), table.n, table.a, {
        key: pieces.sizeKey(size),
        bolt: run.bolts.join,
      });
  }
}

/** One support on the roof and its fixings, under a rail running the way `along`. */
function support(run: RoofRun, under: V3, along: V3) {
  const { pieces, table, foot } = run;
  pieces.spot(foot.spot, under, table.n, along);
  for (let k = 0; k < foot.screws; k++) pieces.spot(foot.fixing, under, table.n, along);
}

/**
 * The stretches of a path in the edge strip, where the rail maker's spacing is closer there: with one
 * spacing everywhere the strip changes nothing, and is not worked out.
 */
function stripsOf(
  run: RoofRun,
  path: { readonly start: V3; readonly way: V3 },
  ends: readonly [number, number],
): [number, number][] {
  const { every, edge } = run.spacing;
  return edge !== null && edge < every ? stripsOn(run.side, path, ends) : [];
}

/**
 * A run of supports along the row at `s`, `h` under the panels, on the side's rafters or seams; its end
 * hangs only past the last place it carries a load (`loads`).
 */
function supportsAlong(
  run: RoofRun,
  [s, h]: readonly [number, number],
  ends: readonly [number, number],
  loads: readonly [number, number],
) {
  const path = pathAlong(run.table, s, h);
  const grid =
    run.grid === null || run.foot.grid === 'purlins'
      ? null
      : gridOnPath(run.side, run.grid, path, run.side.along, ends);
  return supportsOf(ends, run.spacing, stripsOf(run, path, ends), grid, loads);
}

/**
 * Supports up the table at `x`: on each purlin it crosses, with the widest gap and the longest end
 * past its last load (`loads`) beyond the rail maker's spacing; else at the rule's spacing for rail feet.
 */
function supportsUp(
  run: RoofRun,
  [x, h]: readonly [number, number],
  ends: readonly [number, number],
  loads: readonly [number, number],
) {
  const path = pathUp(run.table, x, h);
  const strips = stripsOf(run, path, ends);
  if (run.foot.grid === 'purlins' && run.grid !== null)
    return supportsOf(
      ends,
      run.spacing,
      strips,
      gridOnPath(run.side, run.grid, path, run.side.up, ends),
      loads,
    );
  const spacing = run.foot.grid === 'purlins' ? { every: run.footM, edge: null } : run.spacing;
  return supportsOf(ends, spacing, strips, null);
}

/** A rail up the slope on fewer than two purlins: the fewest any rail of the table stands on, said once. */
function noteFew(run: RoofRun, n: number) {
  if (run.foot.grid !== 'purlins' || run.grid === null || n >= 2) return;
  const had = run.notes.findIndex((note) => note.kind === 'few_supports');
  const was = run.notes[had];
  if (was === undefined) run.notes.push({ kind: 'few_supports', n });
  else if (was.kind === 'few_supports' && n < was.n) run.notes[had] = { kind: 'few_supports', n };
}

/** The widest gap and the longest end of a table's supports past the rule, said once each. */
function noteWide(run: RoofRun, { wide, hang }: { readonly wide: number; readonly hang: number }) {
  const had = (kind: 'grid_wide' | 'hang_long') =>
    run.notes.find((note): note is Extract<SteelNote, { kind: typeof kind }> => note.kind === kind);
  for (const [kind, m] of [
    ['grid_wide', wide],
    ['hang_long', hang],
  ] as const) {
    if (m <= 0) continue;
    const note = had(kind);
    if (note === undefined) run.notes.push({ kind, m });
    else if (m > note.m) run.notes[run.notes.indexOf(note)] = { kind, m };
  }
}

/** Upright panels on one layer: a rail along each clamp line, on the roof's feet. */
export function oneLayerAlong(run: RoofRun) {
  const h = -sizeH(run.rail) / 2;
  const near = [run.x0 - BAR_PAST_M, run.x1 + BAR_PAST_M] as const;
  const loads = [run.x0, run.x1] as const;
  const used: number[] = [];
  for (const s of clampLines(run)) {
    const { at, ...past } = supportsAlong(run, [s, h], reachAlong(run, loads, near), loads);
    noteWide(run, past);
    for (const x of at) support(run, onRoof(run.table, run.ask.lowM, x, s), run.table.a);
    rail(run, 'roof_rail', (x) => placeOn(run.table, x, s, h), endsPast(near, at), at, used);
    clampsAlong(run, s);
  }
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

/** Upright panels on a sheet with purlins: rails up the slope on each purlin, rails along the row on them. */
export function twoLayersOnPurlins(run: RoofRun) {
  const { band, table } = run;
  const [hTop, hLow] = [-sizeH(run.rail) / 2, -sizeH(run.rail) * 1.5];
  const deep = bandDeepOf(band);
  const mid = band.s + deep / 2;
  const across = [run.x0 - BAR_PAST_M, run.x1 + BAR_PAST_M] as const;
  const stations = supportsOf(
    across,
    run.spacing,
    stripsOf(run, pathAlong(table, mid, hLow), across),
    null,
  ).at.map((x) => crested(run, x, mid));
  const ups = [band.s - BAR_PAST_M, band.s + deep + BAR_PAST_M] as const;
  const lines = clampLines(run);
  const carried = [Math.min(...lines), Math.max(...lines)] as const;
  const usedUp: number[] = [];
  for (const x of stations) {
    const { at, ...past } = supportsUp(run, [x, hLow], ups, carried);
    noteWide(run, past);
    noteFew(run, at.length);
    for (const s of at) support(run, onRoof(table, run.ask.lowM, x, s), table.u);
    rail(run, 'under_rail', (s) => placeOn(table, x, s, hLow), ups, at, usedUp);
  }
  const used: number[] = [];
  const cleat = run.pieces.sizeKey(run.rail);
  for (const s of clampLines(run)) {
    rail(run, 'roof_rail', (x) => placeOn(table, x, s, hTop), across, stations, used);
    for (const x of stations)
      run.pieces.spot('cleat', placeOn(table, x, s, -sizeH(run.rail)), table.n, table.a, {
        key: cleat,
        bolt: run.bolts.cleat,
      });
    clampsAlong(run, s);
  }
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
export function oneLayerUp(run: RoofRun) {
  const { band, table } = run;
  const h = -sizeH(run.rail) / 2;
  const ups = [band.s - BAR_PAST_M, band.s + bandDeepOf(band) + BAR_PAST_M] as const;
  const loads = [band.s, band.s + bandDeepOf(band)] as const;
  const used: number[] = [];
  for (const place of clampPlaces(run)) {
    const x = onCrest(run, place);
    const { at, ...past } = supportsUp(run, [x, h], ups, loads);
    noteWide(run, past);
    noteFew(run, at.length);
    for (const s of at) support(run, onRoof(table, run.ask.lowM, x, s), table.u);
    rail(run, 'roof_rail', (s) => placeOn(table, x, s, h), ups, at, used);
    clampsUp(run, x, columnOf(band, place.want));
  }
}

/**
 * Sideways panels on tiles or seams: the lower rails along the row across the rafters or seams, on
 * their feet, each ending its cleat's allowance past the first and the last rail up the slope it
 * carries; the rails up the slope on them, at each panel's clamp share.
 */
export function twoLayersAcross(run: RoofRun) {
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
  for (const s of lows) {
    const { at, ...past } = supportsAlong(run, [s, hLow], reachAlong(run, carried, near), carried);
    noteWide(run, past);
    for (const x of at) support(run, onRoof(table, run.ask.lowM, x, s), table.a);
    rail(run, 'under_rail', (x) => placeOn(table, x, s, hLow), endsPast(near, at), at, used);
  }
  const upEnds = [band.s - BAR_PAST_M, band.s + deep + BAR_PAST_M] as const;
  const usedUp: number[] = [];
  const cleat = run.pieces.sizeKey(run.rail);
  for (const x of ups) {
    rail(run, 'roof_rail', (s) => placeOn(table, x, s, hTop), upEnds, lows, usedUp);
    for (const s of lows)
      run.pieces.spot('cleat', placeOn(table, x, s, -sizeH(run.rail)), table.n, table.u, {
        key: cleat,
        bolt: run.bolts.cleat,
      });
    clampsUp(run, x);
  }
}
