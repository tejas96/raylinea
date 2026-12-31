// biome-ignore lint/plugin: a wheel on a sheet is read as the map reads it; the phone opens the studio in its web view
import { wheelZoomFactor } from '@raylinea/domain';
import { gestureReader, WEBKIT_PINCH, wheelUnitOf } from './use-studio-wheel';

/** A finger that went no further than this has tapped, in pixels. */
const TAP_PX = 10;
/** Two taps this near to each other, in time and in place, are one double tap. */
const TAPS_APART_MS = 320;
const TAPS_APART_PX = 36;

type Point = readonly [x: number, y: number];

/** What a hand asks of the sheet; a point is counted from the middle of the room. */
export interface SheetAsks {
  readonly zoom: (times: number, at: Point) => void;
  readonly move: (by: Point) => void;
  readonly tapTwice: (at: Point) => void;
}

const apart = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);

/** The middle of the fingers, and how far they are from each other. */
function handOf(fingers: ReadonlyMap<number, Point>): { middle: Point; spread: number } {
  const [a, b] = [...fingers.values()];
  if (a === undefined) return { middle: [0, 0], spread: 0 };
  if (b === undefined) return { middle: a, spread: 0 };
  return { middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], spread: apart(a, b) };
}

/** Hears the hands on a sheet's room: a drag, a pinch, a double tap, and a wheel. Answers with its end. */
export function hearHands(room: HTMLElement, asks: SheetAsks): () => void {
  const fingers = new Map<number, Point>();
  let down: Point | null = null;
  let tapped: { readonly at: Point; readonly when: number } | null = null;
  const placeOf = (event: MouseEvent): Point => {
    const box = room.getBoundingClientRect();
    return [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
  };
  const press = (event: PointerEvent) => {
    if (event.button !== 0 || (event.target as Element).closest('button') !== null) return;
    const at = placeOf(event);
    fingers.set(event.pointerId, at);
    room.setPointerCapture(event.pointerId);
    down = fingers.size === 1 ? at : null;
  };
  const drag = (event: PointerEvent) => {
    if (!fingers.has(event.pointerId)) return;
    const was = handOf(fingers);
    const at = placeOf(event);
    fingers.set(event.pointerId, at);
    const now = handOf(fingers);
    if (down !== null && apart(down, at) > TAP_PX) down = null;
    if (was.spread > 0 && now.spread > 0) asks.zoom(now.spread / was.spread, was.middle);
    asks.move([now.middle[0] - was.middle[0], now.middle[1] - was.middle[1]]);
  };
  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId) || down === null) return;
    const at = down;
    down = null;
    const again =
      tapped !== null &&
      event.timeStamp - tapped.when < TAPS_APART_MS &&
      apart(tapped.at, at) < TAPS_APART_PX;
    tapped = again ? null : { at, when: event.timeStamp };
    if (again) asks.tapTwice(at);
  };
  const lost = (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    down = null;
  };
  const readingFor = gestureReader();
  const wheel = (event: WheelEvent) => {
    event.preventDefault();
    if (!event.ctrlKey && readingFor(event) === 'pan') asks.move([-event.deltaX, 0]);
    else asks.zoom(1 / wheelZoomFactor(event.deltaY, wheelUnitOf(event)), placeOf(event));
  };
  /** WebKit's own pinch would zoom the page. */
  const held = (event: Event) => event.preventDefault();
  const end = new AbortController();
  const { signal } = end;
  room.addEventListener('pointerdown', press, { signal });
  room.addEventListener('pointermove', drag, { signal });
  room.addEventListener('pointerup', lift, { signal });
  room.addEventListener('pointercancel', lost, { signal });
  room.addEventListener('wheel', wheel, { signal, passive: false });
  for (const kind of WEBKIT_PINCH) room.addEventListener(kind, held, { signal, passive: false });
  return () => end.abort();
}
