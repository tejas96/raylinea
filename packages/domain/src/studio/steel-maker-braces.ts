import type { LegEnd, PartId, SteelSize } from './steel';
import { boltMadeOf, flatPly, plyOf } from './steel-bolt-fit';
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
import { cleatOf, engineerDraws } from './steel-maker-fasten';
import { boltFor, braceStands, sizeFor } from './steel-maker-hand';
import { legOffsetOf, rafterOpenOf } from './steel-maker-leg-place';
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

/** Steel past each end's hole. */
export const BRACE_PAST_M = 0.025;
/** A crossed brace starts this far over a leg's foot and ends this far under its top, clear of its cleat's bolts. */
const BRACE_LOW_M = 0.06;
const BRACE_HIGH_M = 0.1;
/** A front-to-back brace starts this far over its front leg's foot. */
const CROSS_LOW_M = 0.05;
/** A knee across meets the rafter this share of its length along it. */
const KNEE_ALONG = 0.9;
/** A knee shorter down its leg than this does not brace it (ours, confirm). */
const KNEE_LEAST_M = 0.15;
/** The raise a row is offered steps in this much. */
const RAISE_STEP_M = 0.05;

/** What a brace's bolts go through at one end: the brace and a leg (`deep`: how much of a tube), or its cleat. */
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

const sizeAt = (run: FrameRun, id: PartId | null) =>
  sizeFor(run.ask.frame, run.ask.hand, 'brace', placeOf(id)) ?? run.sizes.brace;

/**
 * How high a leg's frame stands over the floor under it — to the rafter's top over it, as the rules
 * measure a frame: a block counts, it lifts the leg.
 */
const topOver = (leg: LegMade | undefined) =>
  leg === undefined ? 0 : leg.frameTop[2] - leg.floor[2];

/**
 * A point on a leg, moved down where it would stand nearer its cleat's bolts than a brace may; on the
 * leg's back (`size`: the brace there), also clear of its cleat plate by the brace's end.
 */
function clearOn(leg: LegMade, at: V3, size?: SteelSize): V3 {
  const under = size === undefined ? leg.clear : Math.min(leg.clear, leg.plateLow - reachOf(size));
  return at[2] > under ? [at[0], at[1], under] : at;
}

/** How far a brace's steel reaches past its hole: its end, and half its width. */
const reachOf = (size: SteelSize) => BRACE_PAST_M + Math.max(sizeH(size), sizeB(size)) / 2;

/** From a leg's middle to a brace on its back, under its cleat plate. */
const backOf3 = (run: FrameRun, size: SteelSize): V3 =>
  times3(rafterOpenOf(run), -(sizeB(run.sizes.leg) + sizeB(size)) / 2);

/**
 * How far down its leg a knee starts: the frame's knee, or shorter where that would hang its steel
 * under the free height (`walkUnderFreeOf`), so long as it still braces; a leg too short for both
 * keeps the least knee, and the checker marks the row's head room.
 */
function kneeDrop(run: FrameRun, leg: LegMade, size: SteelSize): number {
  const most = run.ask.frame.rules.kneeM;
  const below = BRACE_PAST_M + Math.max(sizeH(size), sizeB(size)) / 2;
  const room = topOver(leg) - run.free - below;
  return Math.max(Math.min(most, room), Math.min(most, KNEE_LEAST_M));
}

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

/**
 * A knee from a leg to a bar, and the cleat that holds its end, bolted as a purlin's cleat: through
 * the knee, and through the purlin by its slot or the rafter's underside (`to`).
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
  const cleat = cleatOf(
    pieces,
    run,
    given,
    line.to === 'purlin'
      ? { under: size, held: run.sizes.purlin, slot: true }
      : { under: run.sizes.rafter, held: size, slot: false },
  );
  const far = cleat === null ? null : { cleatMm: cleat.angle.t };
  brace(pieces, run, { kind: 'knee', size, up }, ends, {
    ends: [line.leg, far],
    id: line.id,
    line: line.index,
  });
  if (cleat === null) engineerDraws(notes, 'cleat');
  else
    pieces.spot('cleat', ends[1], run.table.n, up, {
      line: line.index,
      key: cleat.key,
      bolt: cleat.bolt,
    });
}

/**
 * Front to back on one line: knees on a walk-under frame; on a low one, a brace at both ends of the
 * run once its back leg is tall enough, and on any line a hand asks for one.
 */
export function lineBraces(
  pieces: SteelPieces,
  run: FrameRun,
  line: LineMade,
  atEnd: boolean,
  notes: SteelNote[],
) {
  const back = backOf(line);
  const { rules } = run.ask.frame;
  const auto = run.tall || (atEnd && topOver(back) > rules.braceFromM);
  if (!braceStands(run.ask.hand, run.ask.frame, line.id, 'across', auto)) return;
  const size = sizeAt(run, line.id);
  const under = run.hRaf - sizeH(run.sizes.rafter) / 2;
  // On the legs' backs, beside the rafter's web, under the cleat plates.
  const side = plus3(backOf3(run, size), legOffsetOf(run, run.sizes));
  if (run.tall) {
    for (const leg of line.legs) {
      const drop = kneeDrop(run, leg, size);
      for (const way of kneeWays(leg.end)) {
        const to = placeOn(run.table, line.x, leg.s + way * rules.kneeM * KNEE_ALONG, under);
        const from = clearOn(leg, raised3(leg.frameTop, -drop), size);
        const ends = [plus3(from, backOf3(run, size)), plus3(to, side)] as const;
        const on = { leg, deep: 'b' } as const;
        knee(pieces, run, size, ends, run.table.a, { ...line, to: 'rafter', leg: on }, notes);
      }
    }
    return;
  }
  const front = line.legs.find(({ end }) => end === 'front');
  if (front === undefined || back === undefined) return;
  const holes = [raised3(front.base, CROSS_LOW_M), highOn(back, size)] as const;
  const onBack = backOf3(run, size);
  const ends = [
    { leg: front, deep: 'b' },
    { leg: back, deep: 'b' },
  ] as const;
  // Along the row, away from the legs' backs it stands on, so its flat leg lies on them.
  const up = times3(run.table.a, Math.sign(dot3(onBack, run.table.a)) || 1);
  const part = { kind: 'cross', size, up } as const;
  const at = [plus3(holes[0], onBack), plus3(holes[1], onBack)] as const;
  brace(pieces, run, part, at, { ends, id: line.id, line: line.index });
}

/** Where a knee along the row ends: on the purlin over its leg, or a sideways row's long bar. */
function kneeEnd(run: FrameRun, leg: LegMade): { readonly s: number; readonly h: number } {
  if (run.sideways) return { s: leg.s, h: run.hRaf - sizeH(run.sizes.rafter) / 2 };
  const bar = leg.end === 'front' ? run.bars[0] : run.bars.at(-1);
  return { s: bar?.s ?? leg.s, h: -sizeH(run.sizes.purlin) };
}

/**
 * Along the row in one bay of a walk-under frame: a knee from each leg to the purlin over it, each on
 * the bay's first line in the table's order (`lead`).
 */
function bayKnees(
  pieces: SteelPieces,
  run: FrameRun,
  lines: readonly [LineMade, LineMade],
  lead: LineMade,
  notes: SteelNote[],
) {
  const { rules } = run.ask.frame;
  const beside = legOffsetOf(run, run.sizes);
  const size = sizeAt(run, lead.id);
  for (const end of ['front', 'back', 'top'] as const) {
    lines.forEach((line, k) => {
      const leg = line.legs.find((one) => one.end === end);
      if (leg === undefined) return;
      const { s, h } = kneeEnd(run, leg);
      const along = (k === 0 ? 1 : -1) * rules.kneeM;
      const to = plus3(placeOn(run.table, line.x + along, s, h), beside);
      const from = clearOn(leg, raised3(leg.frameTop, -kneeDrop(run, leg, size)));
      const on = { leg, deep: 'h' } as const;
      const onPurlin = { ...lead, to: 'purlin', leg: on } as const;
      knee(pieces, run, size, [from, to], run.table.u, onPurlin, notes);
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
  const size = sizeAt(run, lead.id);
  const face = times3(flat3(run.table.u), sizeH(run.sizes.leg) / 2 + sizeB(size) / 2);
  const low = (leg: LegMade) => raised3(leg.base, BRACE_LOW_M);
  const high = (leg: LegMade) => highOn(leg);
  // Each brace's `up` points away from the faces it stands on, so its flat leg lies on them.
  const part = (up: V3) => ({ kind: 'brace', size, up }) as const;
  const on = (leg: LegMade) => ({ leg, deep: 'h' }) as const;
  const { id } = lead;
  brace(pieces, run, part(run.table.u), [plus3(low(l), face), plus3(high(r), face)], {
    ends: [on(l), on(r)],
    id,
  });
  const otherFace = times3(run.table.u, -1);
  brace(pieces, run, part(otherFace), [minus3(low(r), face), minus3(high(l), face)], {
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
    const lead = pair[0].index <= pair[1].index ? pair[0] : pair[1];
    const auto = row && (lead.index - first) % every === 0;
    if (!braceStands(run.ask.hand, run.ask.frame, lead.id, 'along', auto)) continue;
    if (run.tall) bayKnees(pieces, run, pair, lead, notes);
    else bayCross(pieces, run, pair, lead);
  }
}
