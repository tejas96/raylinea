import type { SteelLine } from './steel';
import { legEndCode, type SteelNote, type SteelTable, type V3 } from './steel-maker';
import { endShareMostOf, RULE_STARTS, typedEndOf } from './steel-maker-hand';
import { clashOf, type SteelRoofSite, type SteelRowAsk } from './steel-maker-input';
import { feetOf, onStubAt, stubNear, stubUnder } from './steel-maker-leg-foot';
import type { RunLine } from './steel-maker-leg-place';
import type { FrameRun } from './steel-maker-run';
import type { SteelClash, SteelFootStuck } from './steel-said';

/**
 * Where the leg lines of a run stand: the fewest that keep each span inside the rule,
 * the ends hanging the frame's share of a span (a fifth to start) and never more than the pack's most
 * (a third), or a typed end length; on the beams below where a person marked them; moved along the row
 * onto a column stub near a foot, or off what a foot must not stand on.
 */

/** A run this short gets a line at each end, this share in. */
const SHORT_RUN_M = 0.9;
const SHORT_IN = 0.15;
/** A line moved off a thing may make a span this much longer than the rule. */
export const SPAN_SLACK_M = 0.25;
/** A line moves in steps this long, at most this share of a span. */
const MOVE_STEP_M = 0.05;
const MOVE_REACH = 0.6;
/** A line stays this far inside its run's bars, and a foot this far inside its rafter. */
export const KEEP_IN_M = 0.08;
/** Beams that cross the row more slanting than this run along it: a spreader beam, an engineer's. */
const ALONG_COS = 0.5;

/**
 * The fewest stations that keep each span at most `span` on a run `w` long, the ends hanging `share`
 * of it and never more than `most` of it; or `endM` at each end, where it leaves room between them.
 */
export function stationsOf(
  w: number,
  span: number,
  share: number,
  endM: number | null,
  most: number = RULE_STARTS.endShareMost,
): number[] {
  if (w < SHORT_RUN_M) return [w * SHORT_IN, w * (1 - SHORT_IN)];
  let n = 1;
  if (endM !== null && w - 2 * endM > 0) {
    n = Math.max(1, Math.ceil((w - 2 * endM) / span - 1e-9));
    const s = (w - 2 * endM) / n;
    return Array.from({ length: n + 1 }, (_, i) => endM + s * i);
  }
  while (w / (n + 2 * most) > span + 1e-9) n++;
  const s = Math.min(span, w / (n + 2 * share));
  const end = (w - n * s) / 2;
  return Array.from({ length: n + 1 }, (_, i) => end + s * i);
}

/**
 * The most an end of a run `w` long may hang past its last line: a typed end length where it leaves
 * room, else the pack's most share of a span; a run too short for a span hangs its own share.
 */
export function endHangMost(ask: Pick<SteelRowAsk, 'frame' | 'hand'>, span: number, w: number) {
  const typed = typedEndOf(ask);
  const most = typed !== null && w - 2 * typed > 0 ? typed : span * endShareMostOf(ask.frame);
  return w < SHORT_RUN_M ? Math.max(most, w * SHORT_IN) : most;
}

/**
 * Where each beam below crosses a stretch of a table from `x0` to `x1` along it; `along` where they
 * run with the row.
 */
export function beamsAcross(
  beams: NonNullable<SteelRoofSite['beams']>,
  table: Pick<SteelTable, 'a' | 'corner'>,
  x0: number,
  x1: number,
): number[] | 'along' {
  const turn = (beams.deg * Math.PI) / 180;
  // Square to the beams, seen from above.
  const m = [Math.cos(turn), -Math.sin(turn)] as const;
  const { a, corner } = table;
  const ma = m[0] * a[0] + m[1] * a[1];
  if (Math.abs(ma) < ALONG_COS) return 'along';
  const base = m[0] * (beams.from[0] - corner[0]) + m[1] * (beams.from[1] - corner[1]);
  const [lo, hi] = [x0 * ma - base, x1 * ma - base].sort((p, q) => p - q) as [number, number];
  const out: number[] = [];
  for (let k = Math.ceil(lo / beams.every); k * beams.every <= hi; k++) {
    out.push((base + k * beams.every) / ma);
  }
  return out.sort((p, q) => p - q);
}

/**
 * Lines on the beams below a stretch: the fewest that keep each bay at `span` and each end at most
 * `end`; `null` where none can.
 */
export function onBeams(
  at: readonly number[],
  { x0, x1, span, end }: { x0: number; x1: number; span: number; end: number },
): number[] | null {
  const reach = (from: number, most: number) =>
    at.filter((x) => x > from + 1e-6 && x <= most).at(-1);
  const lines: number[] = [];
  let last = reach(x0 - 1e-6, x0 + end);
  while (last !== undefined) {
    lines.push(last);
    if (x1 - last <= end) return lines;
    last = reach(last, last + span);
  }
  return null;
}

/**
 * A tall frame's lines over the beams below, where a person marked them, and what is said where they
 * cannot stand there: beams along the row or wider apart than a bay ask a spreader beam, an engineer's;
 * beams not known stand the lines where the bay puts them. `null` where the lines stand by the bay.
 */
export function beamLines(
  beams: SteelRoofSite['beams'],
  stretch: {
    table: Pick<SteelTable, 'a' | 'corner'>;
    x0: number;
    x1: number;
    span: number;
    end: number;
  },
  notes: SteelNote[],
): number[] | null {
  if (beams === null) {
    noteOnce(notes, { kind: 'beams_unknown' });
    return null;
  }
  // Nobody said how far apart they stand: nothing is found wrong with them.
  if (beams.ours) noteOnce(notes, { kind: 'beams_taken', m: beams.every });
  const across = beamsAcross(beams, stretch.table, stretch.x0, stretch.x1);
  if (across === 'along') {
    if (!beams.ours) noteOnce(notes, { kind: 'beams_along' });
    return null;
  }
  const snapped = across.length > 0 ? onBeams(across, stretch) : null;
  if (snapped === null && !beams.ours) noteOnce(notes, { kind: 'beams_apart' });
  return snapped;
}

const plainLine = (x: number): RunLine => ({
  x,
  id: null,
  hand: false,
  front: 0,
  back: 0,
  mid: [],
});

function handLine(line: SteelLine): RunLine {
  return {
    x: line.at,
    id: line.id,
    hand: line.hand === true,
    front: line.front ?? 0,
    back: line.back ?? 0,
    mid: line.mid ?? [],
  };
}

/** A note once a table: a later run of the table says nothing new. */
function noteOnce(notes: SteelNote[], note: SteelNote) {
  if (!notes.some((one) => one.kind === note.kind)) notes.push(note);
}

/** The lines the run starts from: a hand's, the beams', or the stations. */
function startLines(run: FrameRun, notes: SteelNote[]): RunLine[] {
  const { hand, frame } = run.ask;
  if (hand?.lines !== undefined) {
    return hand.lines.filter((l) => l.at >= run.x0 - 1e-6 && l.at <= run.x1 + 1e-6).map(handLine);
  }
  const wantsBeams = run.roof !== undefined && (run.roof.onBeams || run.tall);
  const stretch = { table: run.table, x0: run.x0, x1: run.x1, span: run.span };
  const snapped = wantsBeams
    ? beamLines(run.roof?.beams ?? null, { ...stretch, end: run.span * run.endMost }, notes)
    : null;
  if (snapped !== null) return snapped.map(plainLine);
  const endM = typedEndOf(run.ask);
  const w = run.x1 - run.x0;
  if (endM !== null && w >= SHORT_RUN_M && w - 2 * endM <= 0)
    noteOnce(notes, { kind: 'end_no_room', endM });
  return stationsOf(w, run.span, frame.endShare.share, endM, run.endMost).map((x) =>
    plainLine(run.x0 + x),
  );
}

/** What a foot meets at a point: a foot on a column stub stands on its cap, and meets nothing. */
function footClash(run: FrameRun, at: V3) {
  if (run.roof === undefined || stubUnder(run, at) !== null) return null;
  return clashOf(run.roof, at, run.half);
}

/** What the first foot of a line that meets something meets; `null`: every foot stands clear. */
function lineClash(run: FrameRun, line: RunLine, x = line.x): SteelClash | null {
  for (const { at } of feetOf(run, line, x)) {
    const hit = footClash(run, at);
    if (hit !== null) return hit.why;
  }
  return null;
}

/**
 * The feet of a line that meet something where it stands, each with what it meets: a line across a slab
 * joint stands on it twice, and one between two tanks on both. `at`: its number in the table; `null`: none.
 */
function stuckNote(
  run: FrameRun,
  line: RunLine,
  at: number,
): Extract<SteelNote, { kind: 'stuck' }> | null {
  const [first, ...rest] = feetOf(run, line).flatMap((foot): SteelFootStuck[] => {
    const hit = footClash(run, foot.at);
    if (hit === null) return [];
    const met = { end: legEndCode(foot.end, foot.mid), why: hit.why };
    return [hit.id === undefined ? met : { ...met, thing: hit.id }];
  });
  return first === undefined ? null : { kind: 'stuck', line: at, feet: [first, ...rest] };
}

/** The lines either side of one, and the most its end may hang. */
interface Near {
  readonly prev: number | null;
  readonly next: number | null;
  readonly hang: number;
}

/**
 * Whether a line may stand at `x`: inside its run, both its spans in the rule, its feet clear of the
 * lines beside it, an end line's hang in the rule too, and its feet clear of what stands there.
 */
function standsAt(run: FrameRun, line: RunLine, x: number, near: Near) {
  const most = run.span + SPAN_SLACK_M;
  const least = 2 * run.half - 1e-6;
  const { prev, next, hang } = near;
  if (x < run.x0 + KEEP_IN_M || x > run.x1 - KEEP_IN_M) return false;
  if ((prev !== null && x - prev > most) || (next !== null && next - x > most)) return false;
  if ((prev !== null && x - prev < least) || (next !== null && next - x < least)) return false;
  if ((prev === null && x - run.x0 > hang + 1e-6) || (next === null && run.x1 - x > hang + 1e-6))
    return false;
  return lineClash(run, line, x) === null;
}

/** A line off what it meets: the shortest way along the row that keeps its spans and hang in the rule. */
function moved(run: FrameRun, line: RunLine, near: Near) {
  for (let k = 1; k * MOVE_STEP_M < run.span * MOVE_REACH; k++) {
    for (const sign of [1, -1]) {
      const x = line.x + sign * k * MOVE_STEP_M;
      if (standsAt(run, line, x, near)) return x;
    }
  }
  return null;
}

/** A line moved so a foot stands on the middle of a column stub near it; `null`: it cannot. */
function onStub(run: FrameRun, line: RunLine, near: Near): RunLine | null {
  const moved = line.hand ? null : onStubAt(run, line);
  return moved !== null && standsAt(run, moved, moved.x, near) ? moved : null;
}

/** The feet of a line that stand near a column stub but not on it: each keeps its own foot beside it. */
function besideStubs(run: FrameRun, line: RunLine, at: number, notes: SteelNote[]) {
  for (const { at: p, end, mid } of feetOf(run, line)) {
    const stub = stubNear(run, p);
    if (stub !== null && stubUnder(run, p) === null)
      notes.push({ kind: 'stub_off', line: at, end: legEndCode(end, mid), thing: stub.id });
  }
}

/**
 * Where one line stands at last (`at`, its number in the table): on a column stub near a foot, else
 * where it was, or moved off what a foot meets — with what moved, what could not, and a stub left beside.
 */
function placed(run: FrameRun, line: RunLine, near: Near, at: number, notes: SteelNote[]): RunLine {
  const stubbed = onStub(run, line, near);
  if (stubbed !== null) return stubbed;
  const clash = lineClash(run, line);
  // A line a person put stands where they put it; its foot is marked.
  const to = clash === null || line.hand ? null : moved(run, line, near);
  if (clash === null) return line;
  if (to === null) {
    const stuck = stuckNote(run, line, at);
    if (stuck !== null) notes.push(stuck);
    return line;
  }
  notes.push({ kind: 'moved', line: at, why: clash, by: to - line.x });
  return { ...line, x: to };
}

/**
 * Each line of a run where it stands at last, with what moved and what could not. `first` is the
 * table's number of the run's first line.
 */
export function linesOf(run: FrameRun, notes: SteelNote[], first: number): RunLine[] {
  const start = startLines(run, notes);
  const hang = endHangMost(run.ask, run.span, run.x1 - run.x0);
  const out: RunLine[] = [];
  for (const [i, line] of start.entries()) {
    const near = { prev: out.at(-1)?.x ?? null, next: start[i + 1]?.x ?? null, hang };
    const at = placed(run, line, near, first + i, notes);
    besideStubs(run, at, first + i, notes);
    out.push(at);
  }
  return out;
}

/**
 * The feet of a tent's second side that meet something: its lines stand where the first side's do, so
 * each such leg is marked where it stands, with its side (`numbers`: the table's number of each line).
 */
export function sideClashes(
  run: FrameRun,
  lines: readonly RunLine[],
  numbers: readonly number[],
  notes: SteelNote[],
) {
  lines.forEach((line, i) => {
    const stuck = stuckNote(run, line, numbers[i] ?? i);
    if (stuck !== null) notes.push({ ...stuck, side: run.side });
  });
}
