import { STEEL_DRAW } from '@raylinea/domain';
import {
  type Box3,
  Frustum,
  MathUtils,
  Matrix4,
  type PerspectiveCamera,
  type Vector3,
} from 'three';

/**
 * How much of each table of steel an eye can see (`T-M05-005`, `STEEL_DRAW`): the true shape, plain
 * boxes, or nothing. Every table in sight is plain boxes first; the nearest then take their true
 * shape while the cap lasts. Where the plain boxes of all of them pass the cap, only the tables the view
 * holds count: each shows the bars its panels lie on first, and the near ones the rest. The cap counts everything drawn — true bars, their bolts and clamps, the
 * plain boxes and the feet — and is shared by the steel layers drawn at once (`share`); a device too
 * slow to keep the view moving gives the true shapes half of it. A plain box far off is drawn wider
 * than its bar, so it never thins below `boxLeastPx` on the screen.
 */

const NONE = 0;
const LYING = 1;
const BOX = 2;
const TRUE = 3;
const NO_TABLES: ReadonlySet<number> = new Set();
/** A table never stands nearer than this to the eye, in metres: no width goes to the infinite. */
const NEAREST_M = 0.01;
/**
 * A plain box's least width goes up in steps of a quarter of a doubling, so a camera moving a little
 * fills the meshes again only when a step changes; a box stands at most a fifth over its least.
 */
const WIDTH_STEPS = 4;
/** The field of view a camera has where it says none, in degrees. */
const FIELD_DEG = 50;

export interface SteelEye {
  readonly at: Vector3;
  /** The view's height in CSS pixels, over the tangent of half its field. */
  readonly pxPerUnit: number;
}

/**
 * What each table costs in triangles: in its true shape with its small parts, as plain boxes with its
 * feet, and as the boxes of the bars its panels lie on alone.
 */
export interface RowCost {
  readonly true: readonly number[];
  readonly box: readonly number[];
  readonly lying: readonly number[];
}

/** Each table's look from this eye, and how wide its plain boxes stand at least. */
export interface RowLooks {
  /** Nothing, the bars its panels lie on, plain boxes or the true shape, for each table. */
  readonly look: Uint8Array;
  /** The least width and height of each table's plain boxes, in metres; 0 where they keep their own. */
  readonly leastM: Float32Array;
}

/** A width rounded up to its step. */
const stepped = (m: number): number => 2 ** (Math.ceil(Math.log2(m) * WIDTH_STEPS) / WIDTH_STEPS);

/** How much of the picture the view is once a rim round it is let in: no table comes in at the edge. */
const RIM_SHARE = 0.8;

/** What the view holds, and a rim round it. */
function sightOf(camera: PerspectiveCamera): Frustum {
  const wide = camera.projectionMatrix.clone();
  wide.elements[0] *= RIM_SHARE;
  wide.elements[5] *= RIM_SHARE;
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(wide, camera.matrixWorldInverse),
  );
}

/** The eye a camera is, on a view `heightPx` tall. */
export function steelEyeOf(camera: PerspectiveCamera, heightPx: number): SteelEye {
  const field = MathUtils.degToRad((camera.fov ?? FIELD_DEG) / 2);
  return { at: camera.position, pxPerUnit: heightPx / Math.tan(field) };
}

/**
 * The least width and height a plain box of a table `far` metres off is drawn at, so it never thins
 * below `boxLeastPx` on the screen. What lights a bar in blue stands round this too, or it sinks inside.
 */
export const boxLeastMOf = (far: number, eye: SteelEye): number =>
  stepped((2 * Math.max(far, NEAREST_M) * STEEL_DRAW.boxLeastPx) / eye.pxPerUnit);

/** A frame this long after the one before follows a view that stood still: it says nothing of the pace. */
const STILL_GAP_MS = 250;
/** How much each new frame weighs in the pace. */
const PACE_WEIGHT = 0.1;
/** Frames in a row before the pace is read. */
const PACE_FRAMES = 10;
const MS_A_SECOND = 1_000;

/** The pace of the moving view, from each frame drawn: slow under `STEEL_DRAW.slowFps`. */
export interface FramePace {
  tick(nowMs: number): void;
  readonly slow: boolean;
}

/**
 * The pace a moving view keeps, so a device too slow for it draws fewer true shapes. A view standing
 * still draws no frame and says nothing; once slow, it stays slow until the frames run at
 * `STEEL_DRAW.fastAgainFps`.
 */
export function framePaceOf(): FramePace {
  let last: number | null = null;
  let gap = 0;
  let frames = 0;
  let slow = false;
  return {
    tick(nowMs) {
      const step = last === null ? Number.POSITIVE_INFINITY : nowMs - last;
      last = nowMs;
      if (step > STILL_GAP_MS) {
        frames = 0;
        return;
      }
      gap = frames === 0 ? step : gap + (step - gap) * PACE_WEIGHT;
      frames += 1;
      if (frames < PACE_FRAMES || gap <= 0) return;
      const fps = MS_A_SECOND / gap;
      if (fps < STEEL_DRAW.slowFps) slow = true;
      else if (fps >= STEEL_DRAW.fastAgainFps) slow = false;
    },
    get slow() {
      return slow;
    },
  };
}

/** A table the eye can see: how far off, and how wide its bar stands on the screen. */
interface SeenRow {
  readonly row: number;
  readonly far: number;
  readonly px: number;
}

/**
 * The seen tables, nearest first, each taken from the look `from` to `to` for what `more` it costs, down to
 * `leastPx`, until the first that passes what is `left` of the cap; how much they took.
 */
function raise(
  seen: readonly SeenRow[],
  look: Uint8Array,
  [from, to]: readonly [from: number, to: number],
  leastPx: number,
  more: (row: number) => number,
  left: number,
): number {
  let spent = 0;
  for (const { row, px } of seen) {
    const own = more(row);
    if (px < leastPx || look[row] !== from || spent + own > left) break;
    spent += own;
    look[row] = to;
  }
  return spent;
}

/** The tables this eye sees at all, nearest first. */
function seenFrom(
  middles: readonly Vector3[],
  eye: SteelEye,
  over: ReadonlySet<number>,
): readonly SeenRow[] {
  return middles
    .flatMap((middle, row): SeenRow[] => {
      if (over.has(row)) return [];
      const far = Math.max(middle.distanceTo(eye.at), NEAREST_M);
      const px = (STEEL_DRAW.barM * eye.pxPerUnit) / (2 * far);
      return px < STEEL_DRAW.boxFromPx ? [] : [{ row, far, px }];
    })
    .sort((a, b) => a.far - b.far);
}

/** Where each table stands: its middle, and the room its bars take. */
export interface RowPlaces {
  readonly middles: readonly Vector3[];
  readonly boxes: readonly Box3[];
}

/**
 * Each table's look from this camera, inside this layer's share of the cap; on a view too slow to keep
 * moving (`slow`), what the true shapes add over their boxes takes at most `STEEL_DRAW.slowTrueShare`
 * of it, counted apart from the boxes — so the nearest tables keep their true shape on a slow device.
 */
export function rowLooksOf(
  { middles, boxes }: RowPlaces,
  cost: RowCost,
  camera: PerspectiveCamera,
  heightPx: number,
  {
    share,
    slow,
    over = NO_TABLES,
  }: {
    readonly share: number;
    readonly slow: boolean;
    /** The tables another layer draws in this one's place: nothing here. */
    readonly over?: ReadonlySet<number> | undefined;
  },
): RowLooks {
  const cap = STEEL_DRAW.trueTriangles * share;
  const look = new Uint8Array(middles.length);
  const leastM = new Float32Array(middles.length);
  const eye = steelEyeOf(camera, heightPx);
  const shaped = (row: number) => cost.true[row] ?? 0;
  const box = (row: number) => cost.box[row] ?? 0;
  const lying = (row: number) => cost.lying[row] ?? 0;
  const allOf = (rows: readonly SeenRow[]) => rows.reduce((sum, { row }) => sum + box(row), 0);
  let seen = seenFrom(middles, eye, over);
  if (allOf(seen) > cap) {
    const sight = sightOf(camera);
    seen = seen.filter(({ row }) => sight.intersectsBox(boxes[row] as Box3));
  }
  // Plain boxes for every table in sight. Too many for the cap: the bars the panels lie on for every
  // table, then the rest of the near ones.
  let spent = 0;
  if (allOf(seen) <= cap) spent = raise(seen, look, [NONE, BOX], 0, box, cap);
  else {
    spent = raise(seen, look, [NONE, LYING], 0, lying, cap);
    const rest = (row: number) => box(row) - lying(row);
    spent += raise(seen, look, [LYING, BOX], STEEL_DRAW.wholeFromPx, rest, cap - spent);
  }
  // The nearest take their true shape for what it costs over their boxes, within the whole cap and
  // within the true shapes' own share of it.
  const left = Math.min(cap - spent, slow ? cap * STEEL_DRAW.slowTrueShare : cap);
  raise(seen, look, [BOX, TRUE], STEEL_DRAW.trueFromPx, (row) => shaped(row) - box(row), left);
  for (const { row, far } of seen)
    if (look[row] === LYING || look[row] === BOX) leastM[row] = boxLeastMOf(far, eye);
  return { look, leastM };
}

/** A table drawn in its true shape. */
export const showsTrue = (looks: RowLooks, row: number): boolean => looks.look[row] === TRUE;
/** A table drawn whole, true or as plain boxes: its every bar and its feet. */
export const showsWhole = (looks: RowLooks, row: number): boolean =>
  (looks.look[row] ?? NONE) >= BOX;
/** A table drawn at all: the bars its panels lie on. */
export const showsLying = (looks: RowLooks, row: number): boolean =>
  (looks.look[row] ?? NONE) >= LYING;

function sameList(a: Uint8Array | Float32Array, b: Uint8Array | Float32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Two looks are the same, widths and all: nothing to draw again. */
export const sameLooks = (a: RowLooks | null, b: RowLooks): boolean =>
  a !== null && sameList(a.look, b.look) && sameList(a.leastM, b.leastM);
