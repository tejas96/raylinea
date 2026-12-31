import type { LegEnd, PartId, SteelSize } from './steel';
import { boltMadeOf, flatPly, holeMmOf, plyOf } from './steel-bolt-fit';
import {
  dot3,
  flat3,
  minus3,
  placeOn,
  plus3,
  raised3,
  type SteelNote,
  type SteelPieces,
  sizeB,
  sizeH,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import {
  BRACE_PAST_M,
  braceAt,
  clearOn,
  kneeAcrossFrom,
  kneeAlongFrom,
  type LineKneed,
  topOver,
} from './steel-maker-brace-places';
import { cleatOf, engineerDraws } from './steel-maker-fasten';
import { boltFor, braceStands } from './steel-maker-hand';
import { angleGaugeMm } from './steel-maker-joint-parts';
import { barAt, barOver, legOffsetOf, legOpenOf } from './steel-maker-leg-place';
import type { LegMade, LineMade } from './steel-maker-legs';
import { type FrameRun, placeOf } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

/**
 * The braces of a tilted frame: a crossed pair between back legs in the first bay and
 * every few bays after it, one on each of the legs' closed faces so they pass each other, and one
 * front to back at both ends of a run, once a leg's top stands over `braceFromM`, on the legs' backs
 * under their cleat plates. A walk-under frame has a short knee on both sides of each leg instead,
 * each ending on a purlin or the rafter with a cleat, so a person does not hit a cross; each knee
 * hangs no lower than the free height the frame asks where its leg is tall enough. A brace is cut
 * 25 mm longer than its holes at each end.
 */

/** A crossed brace starts this far over a leg's foot and ends this far under its top, clear of its cleat's bolts. */
const BRACE_LOW_M = 0.06;
const BRACE_HIGH_M = 0.1;
/** A front-to-back brace starts this far over its front leg's foot. */
const CROSS_LOW_M = 0.05;
/** A knee across meets the rafter this share of its length along it. */
const KNEE_ALONG = 0.9;
/** The raise a row is offered steps in this much. */
const RAISE_STEP_M = 0.05;

/** What a brace's bolts go through at one end: the brace and a leg (`deep`: how much of a tube), or the cleat a knee ends on (its thickness); `null`: no bolt there, an engineer draws that end. */
type BraceEnd =
  | { readonly leg: LegMade; readonly deep: 'h' | 'b' }
  | { readonly cleatMm: number }
  | null;

/** A brace's bolts at both ends and the line it stands on (`id`, a person's bolt; `line`, its number). */
interface BraceBolted {
  readonly ends: readonly [BraceEnd, BraceEnd];
  readonly id: PartId | null;
  readonly line?: number;
}

/**
 * A brace from hole to hole, its steel 25 mm past each, and its bolts at each hole: through the brace
 * and the leg there — a tube wall to wall, a crush sleeve between — or the cleat a knee ends on. Its
 * `up` points away from the face it is bolted to: an angle lies with its flat leg against that face.
 */
function brace(
  pieces: SteelPieces,
  run: FrameRun,
  part: { readonly kind: SteelBarKind; readonly size: SteelSize; readonly up: V3 },
  holes: readonly [V3, V3],
  bolted: BraceBolted,
) {
  const { kind, size, up } = part;
  const way = unit3(minus3(holes[1], holes[0]));
  const past = times3(way, BRACE_PAST_M);
  pieces.bar(kind, size, minus3(holes[0], past), plus3(holes[1], past), up, bolted.line);
  const given = boltFor(run.ask.frame, run.ask.hand, 'brace', placeOf(bolted.id));
  const own = flatPly(size.t);
  bolted.ends.forEach((end, k) => {
    if (end === null) return;
    const through =
      'cleatMm' in end ? flatPly(end.cleatMm) : plyOf(end.leg.size, end.leg.size[end.deep]);
    const made = boltMadeOf(given, [{ plies: [own, through] }], given.n, run.joints);
    const line = bolted.line === undefined ? {} : { line: bolted.line };
    pieces.spot('brace_bolt', holes[k] as V3, up, way, { ...line, bolt: pieces.boltKey(made) });
  });
}

/** From a leg's middle to a brace on its back, under its cleat plate. */
const onBackOf = (run: FrameRun, leg: LegMade, size: SteelSize): V3 =>
  times3(legOpenOf(run), -(sizeB(leg.size) + sizeB(size)) / 2);

/** The under side of the bar over a leg, from the panels' back. */
const underBar = (run: FrameRun, { over }: LegMade): number => barAt(run, over) - sizeH(over) / 2;

/** From the line of that bar to the leg's middle. */
const besideBar = (run: FrameRun, { size, over }: LegMade): V3 =>
  legOffsetOf(run, { leg: size, rafter: over });

/** How far a row is raised so its lowest steel clears `freeM`: the gap, up to the next 5 cm; 0 where it does. */
export const raiseOf = (lowestM: number, freeM: number): number =>
  lowestM >= freeM - 1e-9 ? 0 : Math.ceil((freeM - lowestM) / RAISE_STEP_M - 1e-9) * RAISE_STEP_M;

/** Where a brace's high hole meets a leg: under its top, clear of its cleat's bolts, and on its back of its plate. */
const highOn = (leg: LegMade, back?: SteelSize): V3 =>
  clearOn(leg, raised3(leg.top, -BRACE_HIGH_M), back);

/** The back leg of a line: its top on a tent. */
const backOf = (line: LineMade) => line.legs.find(({ end }) => end === 'back' || end === 'top');

/** The ways a knee across a line leaves a leg: toward the back from the front, both from a middle. */
const kneeWays = (end: LegEnd): readonly number[] =>
  end === 'front' ? [1] : end === 'middle' ? [1, -1] : [-1];

/** The line that leads a bay: its first in the table's order, whose braces run along the bay. */
const leadOf = (one: LineMade, next: LineMade): LineMade => (one.index <= next.index ? one : next);

/** The line `i` as its knees read it. */
const kneedOf = (lines: readonly LineMade[], i: number): LineKneed => ({
  id: lines[i]?.id ?? null,
  leads: [i - 1, i].flatMap((at) => {
    const [one, next] = [lines[at], lines[at + 1]];
    return one === undefined || next === undefined ? [] : [leadOf(one, next).id];
  }),
});

/**
 * A knee from a leg to a bar, and the cleat that holds its end, bolted as a purlin's cleat: through
 * the knee, and through the purlin by its slot or the rafter's underside (`to`). `up` points away from the
 * leg's face; under a rafter the cleat hangs on the knee's own face, its lying leg on the rafter. Front to
 * back in a sideways row no bar stands over the leg line: an engineer draws where that knee ends.
 */
function knee(
  pieces: SteelPieces,
  run: FrameRun,
  size: SteelSize,
  ends: readonly [V3, V3],
  up: V3,
  line: {
    readonly index: number;
    readonly id: PartId | null;
    readonly to: 'purlin' | 'rafter';
    readonly leg: BraceEnd;
  },
  notes: SteelNote[],
) {
  const given = boltFor(run.ask.frame, run.ask.hand, 'rafter_purlin', placeOf(line.id));
  const toPurlin = line.to === 'purlin';
  const on = toPurlin
    ? { under: size, held: run.sizes.purlin, slot: true, own: 'under' as const }
    : { under: barOver(run, line.id), held: size, slot: false, own: 'held' as const };
  const cut = run.sideways && !toPurlin ? null : cleatOf(pieces, run, given, on);
  // On a rafter its lying leg starts at the web's back: a narrow rafter has no steel where its bolt would stand.
  const seated = (angle: SteelSize) =>
    toPurlin || angleGaugeMm(angle) + holeMmOf(given) / 2 <= on.under.b;
  const cleat = cut !== null && seated(cut.angle) ? cut : null;
  const far = cleat === null ? null : { cleatMm: cleat.angle.t };
  brace(pieces, run, { kind: 'knee', size, up }, ends, {
    ends: [line.leg, far],
    id: line.id,
    line: line.index,
  });
  if (cleat === null) {
    engineerDraws(notes, 'cleat');
    return;
  }
  const more = { line: line.index, key: cleat.key, bolt: cleat.bolt };
  if (toPurlin) pieces.spot('cleat', ends[1], run.table.n, run.table.u, more);
  else {
    const face = minus3(ends[1], times3(up, sizeB(size) / 2));
    pieces.spot('cleat', face, times3(run.table.n, -1), times3(up, -1), more);
  }
}

/**
 * Front to back on one line: knees on a walk-under frame; on a low one, a brace at both ends of the
 * run once its back leg is tall enough, and on any line a hand asks for one.
 */
export function lineBraces(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly LineMade[],
  i: number,
  notes: SteelNote[],
) {
  const line = lines[i];
  if (line === undefined) return;
  const atEnd = i === 0 || i === lines.length - 1;
  const back = backOf(line);
  const { rules } = run.ask.frame;
  const auto = run.tall || (atEnd && topOver(back) > rules.braceFromM);
  if (!braceStands(run.ask.hand, run.ask.frame, line.id, 'across', auto)) return;
  const size = braceAt(run, line.id);
  // Along the row, away from the legs' backs it stands on, so its flat leg lies on them.
  const up = times3(run.table.a, -Math.sign(dot3(legOpenOf(run), run.table.a)) || 1);
  if (run.tall) {
    for (const leg of line.legs) {
      const from = kneeAcrossFrom(run, leg, kneedOf(lines, i));
      // On the leg's back, beside the rafter's web, under the cleat plate.
      const onBack = onBackOf(run, leg, size);
      const side = plus3(onBack, besideBar(run, leg));
      for (const way of kneeWays(leg.end)) {
        const s = leg.s + way * rules.kneeM * KNEE_ALONG;
        const to = placeOn(run.table, line.x, s, underBar(run, leg));
        const ends = [plus3(from, onBack), plus3(to, side)] as const;
        const on = { leg, deep: 'b' } as const;
        knee(pieces, run, size, ends, up, { ...line, to: 'rafter', leg: on }, notes);
      }
    }
    return;
  }
  const front = line.legs.find(({ end }) => end === 'front');
  if (front === undefined || back === undefined) return;
  const ends = [
    { leg: front, deep: 'b' },
    { leg: back, deep: 'b' },
  ] as const;
  const part = { kind: 'cross', size, up } as const;
  const at = [
    plus3(raised3(front.base, CROSS_LOW_M), onBackOf(run, front, size)),
    plus3(highOn(back, size), onBackOf(run, back, size)),
  ] as const;
  brace(pieces, run, part, at, { ends, id: line.id, line: line.index });
}

/** Where a knee along the row ends: on the purlin over its leg, or a sideways row's long bar. */
function kneeEnd(run: FrameRun, leg: LegMade): { readonly s: number; readonly h: number } {
  if (run.sideways) return { s: leg.s, h: underBar(run, leg) };
  const bar = leg.end === 'front' ? run.bars[0] : run.bars.at(-1);
  return { s: bar?.s ?? leg.s, h: -sizeH(run.sizes.purlin) };
}

/**
 * Along the row in the bay from the line `i` of a walk-under frame: a knee from each leg to the purlin over it,
 * each on the line that leads the bay.
 */
function bayKnees(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly LineMade[],
  i: number,
  lead: LineMade,
  notes: SteelNote[],
) {
  const { rules } = run.ask.frame;
  const size = braceAt(run, lead.id);
  for (const end of ['front', 'back', 'top'] as const) {
    lines.slice(i, i + 2).forEach((line, k) => {
      const leg = line.legs.find((one) => one.end === end);
      if (leg === undefined) return;
      const { s, h } = kneeEnd(run, leg);
      const along = (k === 0 ? 1 : -1) * rules.kneeM;
      const to = plus3(placeOn(run.table, line.x + along, s, h), besideBar(run, leg));
      const from = kneeAlongFrom(run, leg, size, kneedOf(lines, i + k));
      const on = { leg, deep: 'h' } as const;
      const onPurlin = { ...lead, to: 'purlin', leg: on } as const;
      knee(pieces, run, size, [from, to], flat3(run.table.u), onPurlin, notes);
    });
  }
}

/**
 * Along the row in one bay of a low frame: two braces crossed between the back legs, one on each of
 * their closed faces (a C leg turned web to web with its rafter shows its flanges along the row).
 */
function bayCross(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly [LineMade, LineMade],
  lead: LineMade,
) {
  const [l, r] = [backOf(lines[0]), backOf(lines[1])];
  if (l === undefined || r === undefined) return;
  const size = braceAt(run, lead.id);
  const out = flat3(run.table.u);
  // On the closed face of each leg that a side looks out of: 1 toward the back, −1 toward the front.
  const on3 = (leg: LegMade, at: V3, way: 1 | -1) =>
    plus3(at, times3(out, (way * (sizeH(leg.size) + sizeB(size))) / 2));
  const low = (leg: LegMade, way: 1 | -1) => on3(leg, raised3(leg.base, BRACE_LOW_M), way);
  const high = (leg: LegMade, way: 1 | -1) => on3(leg, highOn(leg), way);
  // Each brace's `up` points away from the faces it stands on, so its flat leg lies on them.
  const part = (up: V3) => ({ kind: 'brace', size, up }) as const;
  const on = (leg: LegMade) => ({ leg, deep: 'h' }) as const;
  const { id } = lead;
  brace(pieces, run, part(out), [low(l, 1), high(r, 1)], {
    ends: [on(l), on(r)],
    id,
  });
  const otherFace = times3(out, -1);
  brace(pieces, run, part(otherFace), [low(r, -1), high(l, -1)], {
    ends: [on(r), on(l)],
    id,
  });
}

/**
 * Along the row: in the first bay and every `braceEvery` bays after it, once a back leg is tall enough.
 * A bay is its first line in the table's order, and counted from the run's first: a tent's second side
 * runs from its own end of the row, so both sides brace the same bays.
 */
export function bayBraces(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly LineMade[],
  notes: SteelNote[],
) {
  const { rules } = run.ask.frame;
  const tallest = Math.max(0, ...lines.map((line) => topOver(backOf(line))));
  const row = run.tall || tallest > rules.braceFromM;
  const every = Math.max(1, Math.round(rules.braceEvery));
  const first = Math.min(...lines.map((line) => line.index));
  for (let i = 0; i + 1 < lines.length; i++) {
    const pair = [lines[i], lines[i + 1]] as [LineMade, LineMade];
    const lead = leadOf(...pair);
    const auto = row && (lead.index - first) % every === 0;
    if (!braceStands(run.ask.hand, run.ask.frame, lead.id, 'along', auto)) continue;
    if (run.tall) bayKnees(pieces, run, lines, i, lead, notes);
    else bayCross(pieces, run, pair, lead);
  }
}
