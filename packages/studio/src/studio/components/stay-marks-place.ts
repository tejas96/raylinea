import { type Camera, Matrix4, type Object3D, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { barsOver, type MarkBox, overlaps } from './row-handle-place';

/** Where the words about the rows a person moved stand on the screen. */

export type ScenePoint = readonly [number, number, number];
type Corner = readonly [number, number];
interface Size {
  readonly width: number;
  readonly height: number;
}

/** Every row as the scene has it: those the words are about, the others, and the middle of them all. */
export interface StayRings {
  readonly own: readonly (readonly ScenePoint[])[];
  readonly others: readonly (readonly ScenePoint[])[];
  readonly from: ScenePoint;
}

/** Where one word stands: beside its row, or its lock alone on the row; `out`: no room for that either. */
export type StayStand = MarkBox & { readonly look: 'word' | 'alone' | 'out' };

/** A mark's box as its corners, in turn. */
const cornersOf = ({ x, y, halfX, halfY }: MarkBox): readonly Corner[] => [
  [x - halfX, y - halfY],
  [x + halfX, y - halfY],
  [x + halfX, y + halfY],
  [x - halfX, y + halfY],
];

/** Whether a line along one side of `a` has all of `b` beyond it: then the two do not meet. */
const keptApart = (a: readonly Corner[], b: readonly Corner[]): boolean =>
  a.some(([x, y], i) => {
    const [nextX, nextY] = a[(i + 1) % a.length] as Corner;
    const out = (corners: readonly Corner[]) =>
      corners.map(([cx, cy]) => (cx - x) * (nextY - y) - (cy - y) * (nextX - x));
    const own = out(a);
    const other = out(b);
    return Math.min(...other) >= Math.max(...own) - 1 || Math.max(...other) <= Math.min(...own) + 1;
  });

/** A word's gap to its row, and a lock's half side, in CSS pixels. */
const WORD_OUT_PX = 4;
const LOCK_HALF_PX = 12;

/** The box round some corners, by its ends. */
function boundsOf(corners: readonly Corner[]) {
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return {
    ...{ left: Math.min(...xs), right: Math.max(...xs) },
    ...{ top: Math.min(...ys), foot: Math.max(...ys) },
  };
}

/**
 * Past the row's end away from `fromX`, else past the other, over it or under it: the first place where a
 * word is whole on the map and covers nothing of `taken`.
 */
function placeBeside(
  row: readonly Corner[],
  fromX: number,
  word: { readonly wide: number; readonly high: number },
  taken: readonly (readonly Corner[])[],
  isFree: (box: MarkBox) => boolean,
): MarkBox | undefined {
  const { left, right, top, foot } = boundsOf(row);
  const [x, y] = [(left + right) / 2, (top + foot) / 2];
  const half = { halfX: word.wide / 2, halfY: word.high / 2 };
  const [outX, outY] = [half.halfX + WORD_OUT_PX, half.halfY + WORD_OUT_PX];
  const start = { ...half, x: left - outX, y };
  const end = { ...half, x: right + outX, y };
  const places = [
    ...(x <= fromX ? [start, end] : [end, start]),
    { ...half, x, y: top - outY },
    { ...half, x, y: foot + outY },
  ];
  return places.find((place) => {
    const box = cornersOf(place);
    return isFree(place) && taken.every((ring) => keptApart(box, ring) || keptApart(ring, box));
  });
}

/** Where every word stands, each clear of the rows, of the words before it and of the bars over the map. */
function standsOn(
  rings: StayRings,
  seen: (point: ScenePoint) => Corner,
  /** The word's own size; `null`: each row keeps its lock alone. */
  word: { readonly wide: number; readonly high: number } | null,
  { free, size }: { readonly free: ChromeRoom; readonly size: Size },
): readonly StayStand[] {
  const bars = barsOver(free, size.height);
  const isFree = (box: MarkBox) =>
    box.x >= box.halfX &&
    box.x <= size.width - box.halfX &&
    box.y >= free.top + box.halfY &&
    !bars.some((bar) => overlaps(bar, box));
  const own = rings.own.map((ring) => ring.map(seen));
  const others = word === null ? [] : rings.others.map((ring) => ring.map(seen));
  const [fromX] = seen(rings.from);
  const stands: StayStand[] = [];
  for (const row of own) {
    const words = stands.filter(({ look }) => look === 'word').map(cornersOf);
    const taken = [...others, ...own.filter((each) => each !== row), ...words];
    const place = word === null ? undefined : placeBeside(row, fromX, word, taken, isFree);
    if (place !== undefined) {
      stands.push({ ...place, look: 'word' });
      continue;
    }
    const { left, right, top, foot } = boundsOf(row);
    const lock = {
      x: (left + right) / 2,
      y: (top + foot) / 2,
      halfX: LOCK_HALF_PX,
      halfY: LOCK_HALF_PX,
    };
    stands.push({ ...lock, look: isFree(lock) ? 'alone' : 'out' });
  }
  return stands;
}

/**
 * Where the words stand for the view as it is drawn: worked out once for each view, whichever of them asks
 * first, so a still map costs nothing and a moving one reads the rows once a frame.
 */
export function stayStands(): (
  el: Object3D,
  camera: Camera,
  asked: {
    readonly rings: StayRings;
    readonly word: { readonly wide: number; readonly high: number } | null;
    readonly free: ChromeRoom;
    readonly size: Size;
  },
) => readonly StayStand[] {
  const [view, last] = [new Matrix4(), new Matrix4()];
  const point = new Vector3();
  let of: readonly unknown[] = [];
  let stands: readonly StayStand[] = [];
  return (el, camera, { rings, word, free, size }) => {
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (el.parent !== null) view.multiply(el.parent.matrixWorld);
    const now = [rings, free, size.width, size.height, word?.wide, word?.high];
    if (view.equals(last) && now.every((each, i) => each === of[i])) return stands;
    last.copy(view);
    of = now;
    const seen = (at: ScenePoint): Corner => {
      point.set(...at).applyMatrix4(view);
      return [(point.x + 1) * (size.width / 2), (1 - point.y) * (size.height / 2)];
    };
    stands = standsOn(rings, seen, word, { free, size });
    return stands;
  };
}
