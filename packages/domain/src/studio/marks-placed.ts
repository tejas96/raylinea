import { boxesMeet, type ScreenBox, type ScreenRoom, screenRoomOf } from './screen-room';
import type { ScreenPoint } from './screen-shapes';

export type { ScreenBox } from './screen-room';

/**
 * Where the size marks on the steel stand: by importance, never on each other, never
 * under a button, never off the screen, and off another size's line and the ends of lines — but for
 * the picked part's own and the most important, which may stand on a line when no clear place is
 * left. Screen maths in pixels, with no geometry, so a phone and a laptop place the same way. The roof
 * labels (`label-layout.ts`) take their room from the same `ScreenRoom` (`screen-room.ts`).
 */

/** A mark's height, and the gap it keeps round it. */
export const MARK_H = 24;
/** The room between two marks, and round a button: one that would stand nearer is hidden. */
export const MARK_GAP = 12;

/** A size on the steel, as the screen measured its ends. A mark with no `b` hangs on its one point. */
export interface MarkAsk {
  readonly id: string;
  readonly text: string;
  readonly a: ScreenPoint;
  readonly b?: ScreenPoint;
  /** Lower stands first: the picked part, then free height and spacing, tilt, leg lengths, weights, names. */
  readonly prio: number;
  /** A size shorter than this on the screen stays hidden; 20 px with none. */
  readonly min?: number;
  /**
   * Placed first and past `most`: the picked part's own. It still stays hidden where no place on the
   * screen is free.
   */
  readonly always?: boolean;
  /** How far it stands from the eye: of two equal sizes, the nearer one is shown. */
  readonly near?: number;
  /** The side of its line it tries first; `-1` the other. */
  readonly side?: 1 | -1;
  /** `false`: never on its own line. */
  readonly on?: boolean;
  /** The farthest it stands out from its size, px: a row's one mark stays at its row, or is hidden. */
  readonly reach?: number;
  /** Its measured size; without one, it is estimated from its text. */
  readonly w?: number;
  readonly h?: number;
  /** Equal sizes of one group join into one mark. */
  readonly group?: string;
  /** `false`: a point's name, not a size (a leg's number on the leg plan): never held back by `most`. */
  readonly counted?: boolean;
  /**
   * It must show, laid in its own order: it tries the far places too, with its thin line, and then any
   * free place, as the most important do (the leg plan's start block, after the tape lengths).
   */
  readonly must?: boolean;
  /** How many equal sizes it stands for (`marksGrouped`). */
  readonly count?: number;
}

export interface MarkPlaced extends MarkAsk {
  readonly box: ScreenBox;
  /** The point its thin line goes to when it stands beside its size. */
  readonly from: ScreenPoint;
  readonly far: boolean;
}

/** A text's width in the marks' type, a little wide: what the screen measures replaces it. */
export function markWidthOf(text: string): number {
  let w = 0;
  for (const ch of text)
    w += /[iIl.,·'’  ]/.test(ch) ? 3.8 : /[mwMW×%]/.test(ch) ? 10.2 : /[0-9]/.test(ch) ? 7.4 : 7;
  return Math.ceil(w) + 16;
}

/** Whether a line passes through a box (Liang–Barsky). */
export function cutsBox(box: ScreenBox, a: ScreenPoint, b: ScreenPoint): boolean {
  let [t0, t1] = [0, 1];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const edges = [
    [-dx, a.x - box.x],
    [dx, box.x + box.w - a.x],
    [-dy, a.y - box.y],
    [dy, box.y + box.h - a.y],
  ] as const;
  for (const [p, d] of edges) {
    if (Math.abs(p) < 1e-9) {
      if (d < 0) return false;
      continue;
    }
    const r = d / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    if (t0 > t1) return false;
  }
  return true;
}

/**
 * How far out from a size's middle a mark tries, px, in each of its ways: square to the size on both
 * sides, slanting, then up, down, right, left.
 */
const OUT_STEPS = [16, 30, 46, 66, 90];
/**
 * A mark that must show (the picked part's own, the most important) tries these too, with its thin line,
 * before it would stand on a line.
 */
const FAR_STEPS = [120, 160];
/** On its line, the mark tries these shares of it. */
const ON_LINE = [0.5, 0.35, 0.65];
/** A mark out to the side reaches back over its way out by this much of its half width, px. */
const HALF_IN = 8;
const SLANT = 0.7;
/** A mark whose middle stands farther than this and its half height from its point draws a thin line to it. */
const FAR_PX = 12;
/** A line end this near a box is on it. */
const END_PX = 2;
/** Two points this near are one: a figure laid before already names it. */
const SAME_PX = 2;

/** A mark placed past `most`, or on a line where no clear place is left. */
const mustShow = (mark: MarkAsk): boolean =>
  mark.always === true || mark.must === true || mark.prio <= 1;

/** The places a mark tries, in order: its centre and the point it stands for. */
function spotsOf(mark: MarkAsk, tw: number): [number, number, ScreenPoint][] {
  const b = mark.b ?? mark.a;
  const length = Math.hypot(b.x - mark.a.x, b.y - mark.a.y) || 1;
  const mid = { x: (mark.a.x + b.x) / 2, y: (mark.a.y + b.y) / 2 };
  let [nx, ny] =
    mark.b === undefined ? [0, -1] : [-(b.y - mark.a.y) / length, (b.x - mark.a.x) / length];
  if (mark.side === -1) [nx, ny] = [-nx, -ny];
  const spots: [number, number, ScreenPoint][] = [];
  if (mark.on !== false && mark.b !== undefined) {
    for (const t of ON_LINE) {
      const p = { x: mark.a.x + (b.x - mark.a.x) * t, y: mark.a.y + (b.y - mark.a.y) * t };
      spots.push([p.x, p.y, p]);
    }
  }
  const ways = [
    [nx, ny],
    [-nx, -ny],
    [(nx + ny) * SLANT, (ny - nx) * SLANT],
    [(nx - ny) * SLANT, (ny + nx) * SLANT],
    [0, -1],
    [0, 1],
    [1, 0],
    [-1, 0],
  ] as const;
  const steps = mustShow(mark) ? [...OUT_STEPS, ...FAR_STEPS] : OUT_STEPS;
  for (const d of steps.filter((step) => step <= (mark.reach ?? Number.POSITIVE_INFINITY))) {
    for (const [qx, qy] of ways)
      spots.push([mid.x + qx * (d + Math.abs(qx) * (tw / 2 - HALF_IN)), mid.y + qy * d, mid]);
  }
  return spots;
}

/** What the placer keeps while it lays the marks. */
interface Laying {
  readonly room: ScreenRoom<null>;
  readonly w: number;
  readonly h: number;
  readonly edge: number;
  readonly ends: readonly ScreenPoint[];
  readonly lines: readonly MarkAsk[];
  /** The marks laid so far, in order. */
  readonly placed: readonly MarkPlaced[];
}

const onScreen = (box: ScreenBox, { w, h, edge }: Laying) =>
  box.x >= edge && box.y >= edge && box.x + box.w <= w - edge && box.y + box.h <= h - edge;
const clearOfEnds = (box: ScreenBox, { ends }: Laying) =>
  ends.every(
    (e) =>
      e.x < box.x - END_PX ||
      e.x > box.x + box.w + END_PX ||
      e.y < box.y - END_PX ||
      e.y > box.y + box.h + END_PX,
  );
const alone = (box: ScreenBox, me: string, { lines }: Laying) =>
  lines.every((line) => line.id === me || line.b === undefined || !cutsBox(box, line.a, line.b));

/**
 * Whether a box is free for a mark: on the screen, clear of what is laid by `MARK_GAP`, so no two marks
 * touch on a phone or a laptop; tidy, off every line and line end.
 */
const fits = (box: ScreenBox, mark: MarkAsk, laying: Laying, tidy: boolean) =>
  onScreen(box, laying) &&
  !laying.room.meets(box, MARK_GAP) &&
  (!tidy || (clearOfEnds(box, laying) && alone(box, mark.id, laying)));

/**
 * Whether the thin line from a mark's box back to its point passes over a mark laid before it: tested
 * at points this far apart, px, outside the box itself.
 */
const LEAD_STEP_PX = 8;

/** The points of a mark's thin line outside its box, from its point to the box, `LEAD_STEP_PX` apart. */
function leadPoints(box: ScreenBox, from: ScreenPoint): ScreenBox[] {
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  const steps = Math.floor(Math.hypot(cx - from.x, cy - from.y) / LEAD_STEP_PX);
  const points: ScreenBox[] = [];
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const p = { x: from.x + (cx - from.x) * t, y: from.y + (cy - from.y) * t, w: 0, h: 0 };
    if (!boxesMeet(p, box, 0)) points.push(p);
  }
  return points;
}

const leadMeets = (box: ScreenBox, from: ScreenPoint, { room }: Laying): boolean =>
  leadPoints(box, from).some((p) => room.meets(p, 0));

/**
 * The places a mark tries, in passes: tidy, with its thin line (when it stands beside its point) off the
 * marks laid before it; where it must show or matters most, then tidy with its line over one; then
 * anywhere free.
 */
const PASSES = [
  { tidy: true, leadClear: true },
  { tidy: true, leadClear: false },
  { tidy: false, leadClear: false },
] as const;

/** The figure laid before that names a point mark's own point (a leg's number under its start block). */
const namedBefore = (mark: MarkAsk, { placed }: Laying): MarkPlaced | undefined =>
  mark.b === undefined
    ? placed.find(
        (one) =>
          one.b === undefined && Math.hypot(one.a.x - mark.a.x, one.a.y - mark.a.y) < SAME_PX,
      )
    : undefined;

/** The point of a box nearest to a point. */
const nearestOn = (box: ScreenBox, x: number, y: number): ScreenPoint => ({
  x: Math.min(Math.max(x, box.x), box.x + box.w),
  y: Math.min(Math.max(y, box.y), box.y + box.h),
});

/**
 * The first place a mark fits, pass by pass. Where a figure laid before names the mark's own point, its
 * thin line goes to that figure's nearest edge: it points at it, and never runs behind it.
 */
function placeOne(mark: MarkAsk, laying: Laying): MarkPlaced | null {
  const tw = mark.w ?? markWidthOf(mark.text);
  const th = mark.h ?? MARK_H;
  const spots = spotsOf(mark, tw);
  const named = namedBefore(mark, laying);
  for (const { tidy, leadClear } of mustShow(mark) ? PASSES : PASSES.slice(0, 1)) {
    for (const [cx, cy, point] of spots) {
      const box = { x: Math.round(cx - tw / 2), y: Math.round(cy - th / 2), w: tw, h: th };
      const from = named === undefined ? point : nearestOn(named.box, cx, cy);
      const far = Math.hypot(cx - from.x, cy - from.y) > FAR_PX + th / 2;
      if (fits(box, mark, laying, tidy) && !(leadClear && far && leadMeets(box, from, laying)))
        return { ...mark, box, from, far };
    }
  }
  return null;
}

/** A placed mark laid in the room, and its thin line with it: no later mark stands on either. */
function layPlaced(room: ScreenRoom<null>, placed: MarkPlaced): void {
  room.lay(placed.box, null);
  if (placed.far) for (const p of leadPoints(placed.box, placed.from)) room.lay(p, null);
}

/** Held back untried: a size past the cap, or one too short to read; never one that must show. */
const heldBack = ({ a, b, always, counted, min = 20 }: MarkAsk, full: boolean) =>
  always !== true &&
  ((full && counted !== false) || (b !== undefined && Math.hypot(b.x - a.x, b.y - a.y) < min));

/**
 * The marks that stand, each with its box, and how many stay hidden: at most `most` sizes (40 with
 * none; a phone asks 9 and a laptop 18), though the picked part's own and a point's name are never held
 * back by it; the buttons' boxes `keep` laid first.
 */
export function marksPlacedOf(
  marks: readonly MarkAsk[],
  screen: {
    readonly w: number;
    readonly h: number;
    readonly keep?: readonly ScreenBox[];
    readonly most?: number;
    readonly edge?: number;
  },
): { readonly out: readonly MarkPlaced[]; readonly hidden: number } {
  const room = screenRoomOf<null>();
  for (const box of screen.keep ?? []) room.lay(box, null);
  const lines = marks.filter((mark) => mark.b !== undefined);
  const ends = lines.flatMap((mark) => (mark.b === undefined ? [] : [mark.a, mark.b]));
  const out: MarkPlaced[] = [];
  const edge = screen.edge ?? 6;
  const laying: Laying = { room, w: screen.w, h: screen.h, edge, ends, lines, placed: out };
  const most = screen.most ?? 40;
  const order = [...marks].sort(
    (p, q) =>
      Number(q.always === true) - Number(p.always === true) ||
      p.prio - q.prio ||
      (p.near ?? 0) - (q.near ?? 0),
  );
  let hidden = 0;
  let sizes = 0;
  for (const mark of order) {
    const got = heldBack(mark, sizes >= most) ? null : placeOne(mark, laying);
    if (got === null) {
      hidden += 1;
      continue;
    }
    layPlaced(room, got);
    out.push(got);
    if (mark.counted !== false) sizes += 1;
  }
  return { out, hidden };
}

/**
 * Equal sizes of one group become one mark on the nearest of them, `count` the whole group's, not only
 * what is in sight (`all`), so a phone and a laptop say the same. The screen writes "0.82 m × 4".
 */
export function marksGrouped(
  marks: readonly MarkAsk[],
  all: readonly MarkAsk[] = marks,
): MarkAsk[] {
  const key = (mark: MarkAsk) => `${mark.group}|${mark.text}`;
  const total = new Map<string, number>();
  for (const mark of all)
    if (mark.group !== undefined && mark.always !== true)
      total.set(key(mark), (total.get(key(mark)) ?? 0) + 1);
  const groups = new Map<string | number, MarkAsk[]>();
  marks.forEach((mark, i) => {
    const own = mark.group === undefined || mark.always === true ? i : key(mark);
    groups.set(own, [...(groups.get(own) ?? []), mark]);
  });
  return [...groups.values()].map((list) => {
    const one = list.reduce((p, q) => ((q.near ?? 0) < (p.near ?? 0) ? q : p));
    const count = one.always === true ? 1 : Math.max(list.length, total.get(key(one)) ?? 1);
    return count > 1 ? { ...one, count } : one;
  });
}
