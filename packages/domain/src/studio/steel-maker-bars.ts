import type { PartId, SteelSize } from './steel';
import {
  NO_KEY,
  placeOn,
  type SteelNote,
  type SteelPieces,
  sizeB,
  sizeH,
  times3,
  type V3,
} from './steel-maker';
import {
  type ClampHold,
  clampOn,
  cleatOf,
  engineerDraws,
  joinAt,
  topBolt,
} from './steel-maker-fasten';
import { boltFor, sizeFor } from './steel-maker-hand';
import { bandDeepOf, pitchOf, type SteelBand, sideWideOf, tierLowOf } from './steel-maker-input';
import { barCuts, joinSpots, joinsKept } from './steel-maker-joins';
import type { RunLine } from './steel-maker-leg-place';
import { BAR_PAST_M, type ClampLine, type FrameRun, placeOf } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

/**
 * The long bars of a run: purlins along the row, or a sideways row's long bars and its
 * short rails up the tilt, each cut and joined as `steel-maker-joins.ts` says, clear of a cleat or a
 * rail; the clamps or the panel bolts on them.
 */

// The rails of the sloped roofs read the joins from here too, and the other makers the clamps' bolt.
export { type ClampHold, clampOn, joinAt } from './steel-maker-fasten';
export { barCuts, joinSpots, joinsKept } from './steel-maker-joins';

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

/** A band's columns that stand in the run. */
function columnsIn(run: FrameRun, band: SteelBand): [number, number] {
  const p0 = Math.max(0, Math.round((run.x0 - band.x) / pitchOf(band)));
  const p1 = Math.min(
    band.across - 1,
    Math.round((run.x1 + band.gapM - band.x) / pitchOf(band)) - 1,
  );
  return [p0, p1];
}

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

/** The clamps of one line on the purlins, at each joint of its tier along the run. */
function clampsOn(pieces: SteelPieces, run: FrameRun, { s, band, tier }: ClampLine) {
  const [p0, p1] = columnsIn(run, band);
  const filled = (p: number) => p >= p0 && p <= p1 && band.filled.has(tier * band.across + p);
  const frame = { frame: band, pastMm: run.clampPastMm };
  const bolt = clampOn(pieces, run.ask, frame, { size: run.sizes.purlin, joints: run.joints });
  for (let j = p0; j <= p1 + 1; j++) {
    const at = (offset: number) => placeOn(run.table, band.x + j * pitchOf(band) + offset, s, 0);
    const places = { l: filled(j - 1), r: filled(j), gap: band.gapM };
    jointClamp(pieces, places, at, run.table.n, run.table.a, bolt);
  }
}

/** A panel's own mounting holes stand 17.5 mm in from each long side, in its frame. */
const HOLE_IN_M = 0.0175;

/** Held by bolts: four through each panel's own holes, where its purlins cross its long sides. */
function panelBolts(pieces: SteelPieces, run: FrameRun) {
  const on = { size: run.sizes.purlin, joints: run.joints };
  const bolt = pieces.boltKey(topBolt(boltFor(run.ask.frame, run.ask.hand, 'panel_bolt'), on, 1));
  for (const band of run.bands) {
    const [p0, p1] = columnsIn(run, band);
    for (let tier = 0; tier < band.tiers; tier++) {
      const low = tierLowOf(band, tier);
      const ss = run.bars.map((bar) => bar.s).filter((s) => s > low && s < low + band.size.upM);
      for (let p = p0; p <= p1; p++) {
        if (!band.filled.has(tier * band.across + p)) continue;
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

/** The purlins of an upright run, their cleats on each rafter, and their clamps or panel bolts. */
function purlins(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
  notes: SteelNote[],
) {
  const { purlin } = run.sizes;
  const { frame, hand } = run.ask;
  const xs = lines.map((line) => line.x);
  const spots = joinSpots(xs, xs);
  const used: number[] = [];
  /** Each purlin's joins by hand that none of its bars takes. */
  const off = new Map<PartId, readonly number[]>();
  for (const bar of run.bars) {
    const [from, to] = [bar.x0 - BAR_PAST_M, bar.x1 + BAR_PAST_M];
    const forced = joinsOf(run, bar.id);
    const kept = joinsKept(from, to, forced, run.least);
    if (bar.id !== null)
      off.set(
        bar.id,
        (off.get(bar.id) ?? forced).filter((x) => !kept.includes(x)),
      );
    const cuts = barCuts(from, to, spots, run.barM, used, kept, run.least);
    const purlinBar = { s: bar.s, h: -sizeH(purlin) / 2, kind: 'purlin', size: purlin } as const;
    barRun(pieces, run, purlinBar, cuts, notes);
    lines.forEach((line, i) => {
      if (line.x < from || line.x > to) return;
      const at = placeOn(run.table, line.x, bar.s - sizeB(purlin) / 2, -sizeH(purlin));
      const under = sizeFor(frame, hand, 'rafter', placeOf(line.id)) ?? run.sizes.rafter;
      const given = boltFor(frame, hand, 'rafter_purlin', placeOf(line.id));
      const cleat = cleatOf(pieces, run, given, { under, held: purlin, slot: true });
      if (cleat === null) engineerDraws(notes, 'cleat');
      else
        pieces.spot('cleat', at, run.table.n, times3(run.table.u, -1), {
          line: numbers[i] ?? i,
          key: cleat.key,
          bolt: cleat.bolt,
        });
    });
  }
  // A join one side cannot take, the other cannot either: said once, as side 0 measures it.
  if (run.side === 0)
    for (const [purlin, joins] of off)
      for (const at of joins) notes.push({ kind: 'join_off', purlin, at });
  if (frame.hold === 'bolts') panelBolts(pieces, run);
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
  const low = placeOn(run.table, x, band.s - BAR_PAST_M, -sizeH(purlin) / 2);
  const high = placeOn(run.table, x, band.s + deep + BAR_PAST_M, -sizeH(purlin) / 2);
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
  const spots = joinSpots(
    lines.map((line) => line.x),
    rails,
  );
  const used: number[] = [];
  for (const bar of run.bars) {
    const ends = [bar.x0 - BAR_PAST_M, bar.x1 + BAR_PAST_M] as const;
    const cuts = barCuts(ends[0], ends[1], spots, run.barM, used, [], run.least);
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
