import type { PartId, SteelSize } from './steel';
import { placeOn, type SteelNote, type SteelPieces, sizeB, sizeH, times3 } from './steel-maker';
import {
  clampsOn,
  columnsIn,
  gapsAlong,
  HOLE_IN_M,
  jointClamp,
  panelBolts,
} from './steel-maker-clamps';
import { clampOn, cleatOf, engineerDraws, joinAt, topBolt } from './steel-maker-fasten';
import { boltFor } from './steel-maker-hand';
import { bandDeepOf, pitchOf, type SteelBand, sideWideOf, tierLowOf } from './steel-maker-input';
import { barCuts, joinSpots, joinsKept, withKnees } from './steel-maker-joins';
import { barOver, type RunLine } from './steel-maker-leg-place';
import type { RunBar } from './steel-maker-purlins';
import { type FrameRun, placeOf } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

/**
 * The long bars of a run: purlins along the row, or a sideways row's long bars and its
 * short rails up the tilt, each cut and joined as `steel-maker-joins.ts` says, clear of a cleat, a rail
 * or a clamp.
 */

/** One bar run, its pieces and the joints between them. */
function barRun(
  pieces: SteelPieces,
  run: FrameRun,
  bar: {
    readonly s: number;
    readonly h: number;
    readonly kind: SteelBarKind;
    readonly size: SteelSize;
  },
  cuts: readonly number[],
  notes: SteelNote[],
) {
  const at = (x: number) => placeOn(run.table, x, bar.s, bar.h);
  const bolt = boltFor(run.ask.frame, run.ask.hand, 'bar_join');
  const ways = [run.table.n, run.table.a] as const;
  for (let i = 0; i + 1 < cuts.length; i++) {
    pieces.bar(bar.kind, bar.size, at(cuts[i] as number), at(cuts[i + 1] as number), run.table.n);
    if (i > 0)
      joinAt(pieces, run, notes, { size: bar.size, at: at(cuts[i] as number), ways, bolt });
  }
}

/**
 * The hand's joins of a purlin, by its id, in the run's own ways: a hand says where along the row as
 * side 0 measures it, and a tent's second side measures from its own end.
 */
function joinsOf(run: FrameRun, id: PartId | null): number[] {
  if (id === null) return [];
  const wide = run.side === 0 ? null : sideWideOf(run.ask.sides[0]?.bands ?? []);
  return (run.ask.hand?.joins ?? [])
    .filter((j) => j.purlin === id)
    .map((j) => (wide === null ? j.at : wide - j.at));
}

/**
 * Where each purlin may join: clear of its rafters, of the panels' gaps, and of the knees that end on the
 * purlins over the legs of a walk-under frame.
 */
function purlinSpots(run: FrameRun, xs: readonly number[]) {
  const gaps = gapsAlong(run);
  const free = joinSpots(xs, xs, gaps);
  if (!run.tall) return () => free;
  const kneed = joinSpots(xs, withKnees(xs, run.ask.frame.rules.kneeM), gaps);
  return (bar: RunBar) => (bar === run.bars[0] || bar === run.bars.at(-1) ? kneed : free);
}

/** A purlin's cleats, one on each rafter it crosses. */
function purlinCleats(
  pieces: SteelPieces,
  run: FrameRun,
  bar: RunBar,
  lines: readonly (RunLine & { readonly number: number })[],
  notes: SteelNote[],
) {
  const { purlin } = run.sizes;
  const { frame, hand } = run.ask;
  const [before, after] = run.past.along;
  for (const line of lines) {
    if (line.x < bar.x0 - before || line.x > bar.x1 + after) continue;
    const at = placeOn(run.table, line.x, bar.s - sizeB(purlin) / 2, -sizeH(purlin));
    const under = barOver(run, line.id);
    const given = boltFor(frame, hand, 'rafter_purlin', placeOf(line.id));
    const cleat = cleatOf(pieces, run, given, { under, held: purlin, slot: true });
    if (cleat === null) engineerDraws(notes, 'cleat');
    else
      pieces.spot('cleat', at, run.table.n, times3(run.table.u, -1), {
        line: line.number,
        key: cleat.key,
        bolt: cleat.bolt,
      });
  }
}

/** The purlins of an upright run, their cleats on each rafter, and their clamps or panel bolts. */
function purlins(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
  notes: SteelNote[],
) {
  const { purlin } = run.sizes;
  const xs = lines.map((line) => line.x);
  const numbered = lines.map((line, i) => ({ ...line, number: numbers[i] ?? i }));
  const spotsOf = purlinSpots(run, xs);
  const used: number[] = [];
  /** Each purlin's joins by hand that none of its bars takes. */
  const off = new Map<PartId, readonly number[]>();
  const [before, after] = run.past.along;
  for (const bar of run.bars) {
    const [from, to] = [bar.x0 - before, bar.x1 + after];
    const forced = joinsOf(run, bar.id);
    const kept = joinsKept(from, to, forced, run.least);
    if (bar.id !== null)
      off.set(
        bar.id,
        (off.get(bar.id) ?? forced).filter((x) => !kept.includes(x)),
      );
    const cuts = barCuts(from, to, spotsOf(bar), run.barM, used, kept, run.least);
    const purlinBar = { s: bar.s, h: -sizeH(purlin) / 2, kind: 'purlin', size: purlin } as const;
    barRun(pieces, run, purlinBar, cuts, notes);
    purlinCleats(pieces, run, bar, numbered, notes);
  }
  // A join one side cannot take, the other cannot either: said once, as side 0 measures it.
  if (run.side === 0)
    for (const [purlin, joins] of off)
      for (const at of joins) notes.push({ kind: 'join_off', purlin, at });
  if (run.ask.frame.hold === 'bolts') panelBolts(pieces, run);
  else for (const line of run.clamps) clampsOn(pieces, run, line);
}

/**
 * One short rail up the tilt of a sideways run, its cleat on each long bar, and what holds the panels
 * on it: a clamp at each tier's joint, or with bolts one through each panel's hole near its long sides.
 */
function sidewaysRail(
  pieces: SteelPieces,
  run: FrameRun,
  band: SteelBand,
  x: number,
  notes: SteelNote[],
) {
  const on = { size: run.sizes.purlin, joints: run.joints };
  const { purlin } = run.sizes;
  const deep = bandDeepOf(band);
  const p = Math.floor((x - band.x) / pitchOf(band));
  const [under, over] = run.past.up;
  const low = placeOn(run.table, x, band.s - under, -sizeH(purlin) / 2);
  const high = placeOn(run.table, x, band.s + deep + over, -sizeH(purlin) / 2);
  pieces.bar('rail', purlin, low, high, run.table.n);
  const filled = (k: number) => k >= 0 && k < band.tiers && band.filled.has(k * band.across + p);
  if (run.ask.frame.hold === 'bolts') {
    const bolt = pieces.boltKey(topBolt(boltFor(run.ask.frame, run.ask.hand, 'panel_bolt'), on, 1));
    for (let k = 0; k < band.tiers; k++) {
      if (!filled(k)) continue;
      for (const s of [HOLE_IN_M, band.size.upM - HOLE_IN_M]) {
        const at = placeOn(run.table, x, tierLowOf(band, k) + s, 0);
        pieces.spot('panel_bolt', at, run.table.n, run.table.a, { bolt });
      }
    }
  } else {
    const bolt = clampOn(pieces, run.ask, { frame: band, pastMm: run.clampPastMm }, on);
    for (let k = 0; k <= band.tiers; k++) {
      const at = (offset: number) => placeOn(run.table, x, tierLowOf(band, k) + offset, 0);
      const places = { l: filled(k - 1), r: filled(k), gap: band.gapM };
      jointClamp(pieces, places, at, run.table.n, run.table.u, bolt);
    }
  }
  const given = boltFor(run.ask.frame, run.ask.hand, 'rafter_purlin');
  const cleat = cleatOf(pieces, run, given, { under: run.sizes.rafter, held: purlin, slot: false });
  if (cleat === null) {
    engineerDraws(notes, 'cleat');
    return;
  }
  for (const bar of run.bars) {
    const at = placeOn(run.table, x - sizeB(purlin) / 2, bar.s, -sizeH(purlin));
    const { key, bolt } = cleat;
    pieces.spot('cleat', at, run.table.n, times3(run.table.a, -1), { key, bolt });
  }
}

/**
 * A sideways run: long bars on the legs, and two short rails up the tilt under each panel — at the
 * panel's own holes when it is bolted and its hole spacing is known, else at the frame's clamp share.
 */
function sideways(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  notes: SteelNote[],
) {
  const band = run.bands[0] as SteelBand;
  const [p0, p1] = columnsIn(run, band);
  const { frame } = run.ask;
  const long = band.size.alongM;
  const holes = band.holeSpacingM;
  const bolted = frame.hold === 'bolts' && holes !== null && holes < long;
  const pair = bolted
    ? [(long - holes) / 2, (long + holes) / 2]
    : [long * frame.clampShare.share, long * (1 - frame.clampShare.share)];
  const rails = Array.from(
    { length: p1 - p0 + 1 },
    (_, k) => band.x + (p0 + k) * pitchOf(band),
  ).flatMap((left) => pair.map((q) => left + q));
  const xs = lines.map((line) => line.x);
  const kneed = run.tall ? withKnees(xs, frame.rules.kneeM) : [];
  const spots = joinSpots(xs, [...rails, ...kneed]);
  const used: number[] = [];
  const [before, after] = run.past.along;
  for (const bar of run.bars) {
    const cuts = barCuts(bar.x0 - before, bar.x1 + after, spots, run.barM, used, [], run.least);
    const longBar = { s: bar.s, h: run.hRaf, kind: 'long', size: run.sizes.rafter } as const;
    barRun(pieces, run, longBar, cuts, notes);
  }
  for (const x of rails) sidewaysRail(pieces, run, band, x, notes);
}

/**
 * The long bars and what they hold, for one run. `numbers` are the table's numbers of the run's
 * lines; the bays joined in are kept across the run's bars.
 */
export function runBars(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
  notes: SteelNote[],
) {
  if (run.sideways) sideways(pieces, run, lines, notes);
  else purlins(pieces, run, lines, numbers, notes);
}
