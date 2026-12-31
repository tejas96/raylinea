import type { SteelNote, V3 } from './steel-maker';
import { inRing, type P2, toSegment } from './steel-maker-input';
import { barCuts, joinSpots } from './steel-maker-joins';
import type { RoofRun } from './steel-maker-roof-run';
import { gridOnPath, pathAlong, pathUp, stripsOn, supportsOf } from './steel-maker-roof-site';
import type { SteelBarKind } from './steel-parts';

/**
 * What a rail on a sloped roof is made of: its supports, each on the roof's own line where a person gave it
 * and at the rail maker's spacing, closer in the edge strip; its pieces and their joins, kept on their own
 * side; and what the table says of a rail that stands on too little.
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
export function rail(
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
export function support(run: RoofRun, under: V3, along: V3) {
  const { pieces, table, foot } = run;
  pieces.spot(foot.spot, under, table.n, along);
  for (let k = 0; k < foot.screws; k++) pieces.spot(foot.fixing, under, table.n, along);
}

/**
 * The stretches of a path in the edge strip, where the rail maker's spacing is closer there: with one
 * spacing everywhere the strip changes nothing, and is not worked out.
 */
export function stripsOf(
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
export function supportsAlong(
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
export function supportsUp(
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

/** A rail up the slope on one purlin alone, and any rail on nothing: each said once a table. */
function noteFew(run: RoofRun, n: number) {
  if (n >= 2 || (n === 1 && (run.foot.grid !== 'purlins' || run.grid === null))) return;
  const kind = n === 0 ? 'no_support' : 'few_supports';
  if (!run.notes.some((note) => note.kind === kind)) run.notes.push({ kind });
}

/** The widest gap and the longest end of a table's supports past the rule, said once each. */
export function noteWide(
  run: RoofRun,
  { wide, hang }: { readonly wide: number; readonly hang: number },
) {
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

/** Whether a rail has a support: with none it is not made, nor what it holds, and the table says so. */
export function stands(run: RoofRun, at: readonly number[]): boolean {
  noteFew(run, at.length);
  return at.length > 0;
}
