import type { LineSlides, PartId } from './steel';
import { onOneTop } from './steel-leg-places';
import { takesShield } from './steel-made-by';
import {
  type AtEnds,
  legEndCode,
  placeOn,
  raised3,
  type SteelNote,
  type SteelPieces,
  sizeH,
  UP,
} from './steel-maker';
import { runBars } from './steel-maker-bars';
import { bayBraces, lineBraces } from './steel-maker-braces';
import { bareOf, carryOf, handBeams, pieceLeastOf, shieldOn } from './steel-maker-hand';
import {
  askOnSide,
  bandDeepOf,
  bandWideOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRowAsk,
  type SteelSite,
  sideWideOf,
} from './steel-maker-input';
import { mirrored, type RunLine, stubbedOf } from './steel-maker-leg-place';
import { type LegMade, type LineMade, lineSteel } from './steel-maker-legs';
import { linesOf, sideClashes } from './steel-maker-lines';
import { longRunOf } from './steel-maker-long-run';
import {
  type FrameRun,
  frameRunOf,
  frameSizesOf,
  purlinNotes,
  tableRunsOf,
} from './steel-maker-run';

/**
 * A tilted frame on legs: the order of work for each run of each side of a table — its
 * lines, each line's rafter and legs, the braces, the long bars and what they hold, a hand's beams over
 * a thing, sag rods, the wind shield. What a screen reads of the table comes back.
 */

/** What a table's frame gives besides its parts. */
export interface TableMade {
  readonly lines: readonly number[];
  readonly ids: readonly (PartId | null)[];
  /** What each line slid onto a column stub (`SteelRowMade.stubbed`). */
  readonly stubbed: readonly (LineSlides | null)[];
  readonly spans: readonly number[];
  /** How far its long bars pass its first and its last panel (`SteelRowMade.past`). */
  readonly past: AtEnds | null;
  readonly legs: number;
  /** The row whose posts it stands on (`SteelRowMade.postsOf`). */
  readonly postsOf?: string;
  /** Whether a hand's leg lines place its legs (`SteelRowMade.handLines`). */
  readonly handLines: boolean;
  readonly notes: readonly SteelNote[];
}

/** A table with no steel; a maker adds what it says. */
export const NOTHING: TableMade = {
  lines: [],
  ids: [],
  stubbed: [],
  spans: [],
  past: null,
  legs: 0,
  handLines: false,
  notes: [],
};

/** A hand's beams of one run, each from the head of one leg to the head of the other, under the rafters. */
function beams(pieces: SteelPieces, run: FrameRun, made: readonly LineMade[]) {
  for (const beam of handBeams(
    run.ask.hand,
    made.map((line) => line.id),
    onOneTop(run.ask.form, run.sideways),
  )) {
    const legOf = (line: LineMade | undefined) =>
      line?.legs.find((leg) => legEndCode(leg.end, leg.mid) === beam.end);
    const [a, b] = [legOf(made[beam.from]), legOf(made[beam.to])];
    if (a === undefined || b === undefined) continue;
    const under = (leg: LegMade) =>
      raised3(leg.frameTop, -(sizeH(leg.over) + sizeH(beam.size) / 2));
    pieces.bar('beam', beam.size, under(a), under(b), run.table.u);
  }
}

/**
 * Sag rods: in every bay past the rule's span, and where a hand put one — by the bay's first line in
 * the table's order (`numbers`), which on a tent's second side is the bay's far line in its own order.
 */
function rods(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
) {
  const first = run.bars[0];
  const last = run.bars.at(-1);
  if (run.sideways || first === undefined || last === undefined || first === last) return;
  const { rules } = run.ask.frame;
  const hand = new Set(run.ask.hand?.rods ?? []);
  lines.forEach((line, i) => {
    const next = lines[i + 1];
    if (next === undefined) return;
    const lead = (numbers[i] ?? i) <= (numbers[i + 1] ?? i + 1) ? line : next;
    if (next.x - line.x <= rules.sagRodM + 1e-6 && !(lead.id !== null && hand.has(lead.id))) return;
    const x = (line.x + next.x) / 2;
    const h = -sizeH(run.sizes.purlin) / 2;
    pieces.bar(
      'rod',
      null,
      placeOn(run.table, x, first.s, h),
      placeOn(run.table, x, last.s, h),
      run.table.a,
    );
  });
}

/** The wind shield along the table's upper edge (MNRE 3.7): a strip, with a small gap at both ends. */
const SHIELD_GAP_M = 0.02;
function shield(pieces: SteelPieces, run: FrameRun) {
  const { hold, frame, hand } = run.ask;
  if (!takesShield(hold, frame.ready, run.tent) || !shieldOn(frame, hand)) return;
  const topOf = (band: SteelBand) => band.s + bandDeepOf(band);
  const back = run.bands.reduce((high, band) => (topOf(band) > topOf(high) ? band : high));
  const top = topOf(back);
  // Where the back row is shorter than the front one, no panel stands over a sheet past its ends.
  const high = run.bands.filter((band) => band.s > back.s - back.size.upM / 2);
  const x0 = Math.max(run.x0, Math.min(...high.map((band) => band.x)));
  const x1 = Math.min(run.x1, Math.max(...high.map((band) => band.x + bandWideOf(band))));
  const from = placeOn(run.table, x0 + SHIELD_GAP_M, top, 0);
  const to = placeOn(run.table, x1 - SHIELD_GAP_M, top, 0);
  pieces.bar('shield', null, from, to, run.table.n);
}

/** One run's steel, its lines given with the table's number of each. */
function runSteel(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
  notes: SteelNote[],
) {
  const bare = bareOf(
    handBeams(
      run.ask.hand,
      lines.map((line) => line.id),
      onOneTop(run.ask.form, run.sideways),
    ),
  );
  pieces.tentSide(run.side);
  if (run.side > 0) sideClashes(run, lines, numbers, notes);
  const made = lines.map((line, i) =>
    lineSteel(pieces, run, line, numbers[i] ?? i, notes, bare.get(i) ?? new Set()),
  );
  for (const i of made.keys()) lineBraces(pieces, run, made, i, notes);
  bayBraces(pieces, run, made, notes);
  runBars(pieces, run, lines, numbers, notes);
  beams(pieces, run, made);
  rods(pieces, run, lines, numbers);
  shield(pieces, run);
  const long =
    run.side === 0 ? longRunOf(run.ask.frame, run.bands[0] as SteelBand, run.x0, run.x1) : null;
  if (long !== null) notes.push(long);
  return made;
}

/**
 * Two earth points a stretch of steel, at its first and its last leg, the one after the other (ours,
 * confirm): past an empty place of the table no bar carries the earth on.
 */
function earths(pieces: SteelPieces, made: readonly LineMade[]) {
  const ends = [made[0]?.legs[0], made.at(-1)?.legs.at(-1)];
  for (const leg of ends) if (leg !== undefined) pieces.spot('earth', leg.base, UP, UP);
}

/** What a table's frame says before its parts: a carried piece shorter than the shortest piece. */
function frameNotes(site: SteelSite, ask: SteelRowAsk): SteelNote[] {
  const carry = carryOf(ask.frame, site.carryM);
  const least = pieceLeastOf(ask.frame);
  return carry !== null && carry < least ? [{ kind: 'carry_short', m: carry }] : [];
}

/** How far a table's bars pass its first panel, on its first stretch, and its last one, on its last. */
function pastEnds(pasts: readonly AtEnds[]): AtEnds | null {
  const [first, last] = [pasts[0], pasts.at(-1)];
  return first === undefined || last === undefined ? null : [first[0], last[1]];
}

/**
 * The steel of a table's sides, run by run; a tent's second side stands on the first side's lines, its
 * parts marked as its own (`tentSide`) and its feet checked where they stand.
 */
function sidesSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  notes: SteelNote[],
) {
  const out = {
    lines: [] as number[],
    ids: [] as (PartId | null)[],
    stubbed: [] as (LineSlides | null)[],
    spans: [] as number[],
    legs: 0,
  };
  const firstSide: { lines: RunLine[]; first: number }[] = [];
  const stretches: LineMade[][] = [];
  const pasts: AtEnds[] = [];
  const wide = sideWideOf(ask.sides[0]?.bands ?? []);
  tableRunsOf(ask).forEach((runs, k) => {
    runs.forEach((one, r) => {
      const run = frameRunOf(site, ask, k, one);
      if (run === null) return;
      // A tent's sides run over the same stretches, the second's from its own end of the row.
      const mate = k === 1 ? firstSide[runs.length - 1 - r] : undefined;
      const first = mate?.first ?? out.lines.length;
      const lines =
        mate === undefined ? linesOf(run, notes, first) : mirrored(mate.lines, wide, ask.hand);
      const numbers = lines.map((_, i) =>
        mate === undefined ? first + i : first + lines.length - 1 - i,
      );
      const made = runSteel(pieces, run, lines, numbers, notes);
      out.legs += made.reduce((sum, line) => sum + line.legs.length, 0);
      if (k > 0) return;
      pasts.push(run.past.along);
      firstSide.push({ lines, first });
      stretches.push(made);
      lines.forEach((line, i) => {
        out.lines.push(line.x);
        out.ids.push(line.id);
        out.stubbed.push(stubbedOf(line));
        const next = lines[i + 1];
        if (next !== undefined) out.spans.push(next.x - line.x);
      });
    });
  });
  pieces.tentSide(0);
  for (const made of stretches) earths(pieces, made);
  return { ...out, past: pastEnds(pasts) };
}

/** A tilted frame's steel for one table. */
export function frameSteel(pieces: SteelPieces, site: SteelMakerSite, ask: SteelRowAsk): TableMade {
  const roof = site.roofs[ask.roof];
  // A stone slab with its beams not known: no steel is drawn until a person marks them.
  if (roof?.onBeams === true && roof.beams === null)
    return { ...NOTHING, notes: [{ kind: 'beams_unknown' }] };
  for (const [side] of ask.sides.entries()) {
    const sizes = frameSizesOf(askOnSide(ask, side));
    if ('missing' in sizes)
      return { ...NOTHING, notes: [{ kind: 'no_size', part: sizes.missing }] };
  }
  const notes: SteelNote[] = [...frameNotes(site, ask), ...purlinNotes(ask)];
  const out = sidesSteel(pieces, site, ask, notes);
  // Held by bolts with no hole spacing in the panel's datasheet: the purlins stand at the clamp share.
  const holes = ask.sides.flatMap((side) => side.bands).some((band) => band.holeSpacingM === null);
  if (ask.frame.hold === 'bolts' && holes) notes.push({ kind: 'no_holes' });
  const placed = new Set(out.ids);
  for (const line of ask.hand?.lines ?? [])
    if (!placed.has(line.id)) notes.push({ kind: 'line_off', id: line.id });
  return { ...out, handLines: true, notes };
}
