import { MM_PER_M } from '../format/measurement';
import type { RoofMaterial } from './roof-material';
import { placeOn, SPOT_HALF_M, type SteelNote, type SteelPieces, UP, type V3 } from './steel-maker';
import { cross2, type Laid, linesLaid, plan } from './steel-maker-cable-lines';
import { floorAt } from './steel-maker-floor';
import { NOTHING, type TableMade } from './steel-maker-frame';
import { footClearOf } from './steel-maker-hand';
import {
  bandWideOf,
  clashAt,
  inRing,
  leadOf,
  type P2,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
} from './steel-maker-input';
import { kitCountsOf, kitUnitsOf } from './steel-maker-kits';
import { slopeOf } from './steel-maker-roof-waits';
import { segmentMeets } from './steel-maker-segments';
import type { SteelRoofNote } from './steel-said';

/**
 * A cable frame: a maker's system, laid out from its typed table. Each row's lines run
 * along it to the roof's edge, an anchor at each end, inside the wall's inner face and clear of what
 * stands there. The anchors are as many as the table's anchor part counts on the roof: the line ends
 * first, the rest spread evenly round the roof's edge, each carried by the row nearest it. A table with
 * fewer anchors than line ends, or none, makes the frame wait: no line and no anchor is laid. The app
 * never sizes a cable or an anchor, and never draws a part the table lacks.
 */

/** The roofs a cable frame is offered on: covers where blocks cannot go. */
const CABLE_ON: ReadonlySet<RoofMaterial> = new Set(['membrane', 'gravel_built_up']);

/** One line of a row: on which side's table, how far up it, and where it meets the roof's edge, along the row. */
interface CableLine {
  readonly side: number;
  readonly s: number;
  readonly x0: number;
  readonly x1: number;
}

/** What the roof's plan gives one row of a cable frame. */
export interface CableRow {
  readonly lines: readonly CableLine[];
  /** The anchors past the line ends this row carries, spread round the roof's edge. */
  readonly extras: readonly V3[];
  readonly notes: readonly SteelRoofNote[];
}

/** An anchor moves in from the roof's edge, and off what it meets, in steps this long, at most this far. */
const IN_STEP_M = 0.05;
const IN_MOST_M = 2;

/** Where a line along the row meets the roof's outline before and after the row: places along the row. */
function toEdges(ring: readonly P2[], from: P2, way: P2, x0: number, x1: number): [number, number] {
  let [lo, hi] = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length] as P2;
    const e: P2 = [q[0] - p[0], q[1] - p[1]];
    const den = cross2(way, e);
    if (Math.abs(den) < 1e-12) return;
    const d: P2 = [p[0] - from[0], p[1] - from[1]];
    const [t, u] = [cross2(d, e) / den, cross2(d, way) / den];
    if (u < 0 || u > 1) return;
    if (t <= x0) lo = Math.max(lo, t);
    if (t >= x1) hi = Math.min(hi, t);
  });
  return [Number.isFinite(lo) ? lo : x0, Number.isFinite(hi) ? hi : x1];
}

/** The nearest place from `at` in steps along `way` where an anchor of half-width `half` stands clear. */
function clearFrom(roof: SteelRoofSite, at: (q: number) => P2, way: number, half: number): number {
  for (let q = 0; q <= IN_MOST_M + 1e-9; q += IN_STEP_M) {
    const p = at(q * way);
    if (clashAt(roof, [p[0], p[1], 0], half) === null) return q * way;
  }
  return 0;
}

/** Points evenly round a ring, `n` of them, each with the way into the ring there. */
function roundRing(ring: readonly P2[], n: number): { at: P2; inward: P2 }[] {
  const sides = ring.map((a, i) => [a, ring[(i + 1) % ring.length] as P2] as const);
  const long = ([a, b]: readonly [P2, P2]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const total = sides.reduce((sum, side) => sum + long(side), 0);
  return Array.from({ length: n }, (_, k) => {
    let at = ((k + 0.5) * total) / n;
    for (const side of sides) {
      const [a, b] = side;
      const l = long(side);
      if (at > l) {
        at -= l;
        continue;
      }
      const p: P2 = [a[0] + ((b[0] - a[0]) * at) / l, a[1] + ((b[1] - a[1]) * at) / l];
      const normal: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const left = inRing(ring, p[0] + normal[0] * 0.01, p[1] + normal[1] * 0.01);
      return { at: p, inward: left ? normal : [-normal[0], -normal[1]] };
    }
    return { at: ring[0] ?? [0, 0], inward: [0, 0] };
  });
}

/** The row an anchor round the edge belongs to: the nearest one. */
function nearestAsk(asks: readonly SteelRowAsk[], p: P2): SteelRowAsk | undefined {
  let best: { ask: SteelRowAsk; far: number } | undefined;
  for (const ask of asks) {
    const table = ask.sides[0]?.table;
    if (table === undefined) continue;
    const c = placeOn(table, 0, 0, 0);
    const far = Math.hypot(c[0] - p[0], c[1] - p[1]);
    if (best === undefined || far < best.far) best = { ask, far };
  }
  return best?.ask;
}

/** The hatches, skylights and drains a line from `a` to `b` would cross or pass: the row splits there. */
function crossings(roof: SteelRoofSite, a: P2, b: P2): SteelRoofNote[] {
  return roof.keepOff.flatMap((off): SteelRoofNote[] =>
    (off.why === 'opening' || off.why === 'drain') && segmentMeets(off, a, b)
      ? [
          {
            kind: 'cable_crosses',
            why: off.why,
            ...(off.id === undefined ? {} : { thing: off.id }),
          },
        ]
      : [],
  );
}

const sameCrossing = (a: SteelRoofNote, b: SteelRoofNote) =>
  a.kind === 'cable_crosses' &&
  b.kind === 'cable_crosses' &&
  a.why === b.why &&
  a.thing === b.thing;

/** One holding band's lines run to the roof's edge, their ends clear; a line over an opening is said once. */
function oneLines(roof: SteelRoofSite, one: Laid, half: number, notes: SteelRoofNote[]) {
  const { table, band } = one;
  const way: P2 = [table.a[0], table.a[1]];
  const step = Math.hypot(way[0], way[1]) || 1;
  const side = one.ask.sides.findIndex((own) => own.table === table);
  return one.lines.map(({ s }): CableLine => {
    const from = plan(placeOn(table, 0, s, 0));
    const at = (x: number): P2 => [from[0] + way[0] * x, from[1] + way[1] * x];
    const [lo, hi] = toEdges(roof.ring, from, way, band.x, band.x + bandWideOf(band));
    const x0 = lo + clearFrom(roof, (q) => at(lo + q), 1 / step, half);
    const x1 = hi + clearFrom(roof, (q) => at(hi + q), -1 / step, half);
    for (const note of crossings(roof, at(x0), at(x1)))
      if (!notes.some((had) => sameCrossing(had, note))) notes.push(note);
    return { side, s, x0, x1 };
  });
}

/** One row's lines, and what it says: the next frame where it cannot hold, a line over an opening. */
function rowLines(roof: SteelRoofSite, own: readonly Laid[], half: number, notes: SteelRoofNote[]) {
  return own.flatMap((one) => {
    if (one.cannot === null) return oneLines(roof, one, half, notes);
    if (!notes.some((note) => note.kind === 'cable_cannot' && note.why === one.cannot))
      notes.push({ kind: 'cable_cannot', why: one.cannot });
    return [];
  });
}

/** The anchors past the line ends, spread round the roof's edge inside its walls and clear of things. */
function spreadOf(roof: SteelRoofSite, n: number, half: number): P2[] {
  return roundRing(roof.ring, n).map(({ at, inward }) => {
    const p = (q: number): P2 => [at[0] + inward[0] * q, at[1] + inward[1] * q];
    return p(clearFrom(roof, p, 1, half));
  });
}

/**
 * The plan of one roof's cable frame of one maker: each row's lines, its share of the anchors and what
 * it says, by the row's lead. Where the table holds fewer anchors than line ends, nothing is laid.
 */
export function cableRowsOf(
  site: SteelMakerSite,
  asks: readonly SteelRowAsk[],
): Map<string, CableRow> {
  const out = new Map<string, CableRow>();
  const first = asks[0];
  const roof = first === undefined ? undefined : site.roofs[first.roof];
  const cable = first?.frame.cable;
  if (first === undefined || roof === undefined || cable === undefined) return out;
  const half = SPOT_HALF_M + footClearOf(first.frame);
  const laid = linesLaid(asks, cable.anchorGapMm.value / MM_PER_M);
  const ends = 2 * laid.reduce((sum, one) => sum + (one.cannot === null ? one.lines.length : 0), 0);
  const { anchors } = kitCountsOf(cable.parts, kitUnitsOf(asks, site, first.roof));
  if (anchors === null || anchors < ends) {
    const short: SteelRoofNote = { kind: 'cable_anchors', anchors: anchors ?? 0, ends };
    for (const ask of asks) out.set(leadOf(ask), { lines: [], extras: [], notes: [short] });
    return out;
  }
  const spread = spreadOf(roof, anchors - ends, half);
  for (const ask of asks) {
    const notes: SteelRoofNote[] = [];
    const own = laid.filter((one) => one.ask === ask);
    const lines = rowLines(roof, own, half, notes);
    const deck = ask.sides[0]?.table.deck;
    const extras =
      deck === undefined
        ? []
        : spread
            .filter((p) => nearestAsk(asks, p) === ask)
            .map((p): V3 => [p[0], p[1], floorAt(roof, deck, p[0], p[1])]);
    out.set(leadOf(ask), { lines, extras, notes });
  }
  return out;
}

/** Why a cable frame stops short on this roof; what it waits on and says goes into `notes`. */
function cableWaits(ask: SteelRowAsk, roof: SteelRoofSite, notes: SteelNote[]): boolean {
  const no = (why: 'not_here' | 'too_steep' | 'brick') => {
    notes.push({ kind: 'no_frame', why, material: roof.material });
    return true;
  };
  // A roof the frame does not stand on says so first: no maker's table would change that.
  if (!CABLE_ON.has(roof.material)) return no('not_here');
  const cable = ask.frame.cable;
  if (cable === undefined) {
    notes.push({ kind: 'asks', fact: 'maker' });
    return true;
  }
  const pull = roof.floors.find((floor) => floor.cableAnchor !== undefined)?.cableAnchor;
  if (slopeOf(ask) > cable.mostDeg.value + 1e-9) return no('too_steep');
  if (pull === 'brick') return no('brick');
  if (pull === undefined) notes.push({ kind: 'asks', fact: 'cable_anchor' });
  if (pull === 'unknown') notes.push({ kind: 'pull_unknown' });
  if (ask.sides.some((side) => side.bands.some((band) => band.clamp === null)))
    notes.push({ kind: 'asks', fact: 'clamp_range' });
  return false;
}

/** A cable frame's lines and anchors for one row, from its roof's plan. */
export function cableSteel(
  pieces: SteelPieces,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  rows: ReadonlyMap<string, CableRow>,
): TableMade {
  const notes: SteelNote[] = [];
  const out: TableMade = { ...NOTHING, notes };
  const own = rows.get(leadOf(ask));
  if (cableWaits(ask, roof, notes) || own === undefined) return out;
  notes.push(...own.notes);
  for (const line of own.lines) {
    const table = ask.sides[line.side]?.table;
    if (table === undefined) continue;
    const floor = (x: number): V3 => {
      const p = placeOn(table, x, line.s, 0);
      return [p[0], p[1], floorAt(roof, table.deck, p[0], p[1])];
    };
    const ends = [floor(line.x0), floor(line.x1)] as const;
    pieces.bar('cable', null, ends[0], ends[1], UP);
    for (const at of ends) pieces.spot('line_anchor', at, UP, table.a);
  }
  for (const at of own.extras) pieces.spot('line_anchor', at, UP, UP);
  return out;
}
