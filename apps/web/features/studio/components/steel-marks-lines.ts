import type { SizeLaid, WorldPoint } from '@raylinea/data/react';
import type { CameraPose, ScreenBox, ScreenPoint, ScreenProjector } from '@raylinea/domain';
import type { ChromeRoom } from '../hooks/use-chrome-room';

/**
 * The lines under the sizes on the steel (`T-M05-005`, `M04`): a size's own line with a tick at
 * each end, and a thin line from a mark that stands beside its point; and where they go as the view
 * moves, so a mark stays on the steel until it settles again.
 */

/** Half a tick across a size's end, in CSS pixels. */
const TICK_PX = 5;

const middle = (box: ScreenBox): ScreenPoint => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

/** A size's line with its two ticks; `''` for a mark with one point. */
export function sizeLineOf(a: ScreenPoint, b: ScreenPoint | null): string {
  if (b === null) return '';
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (-(b.y - a.y) / long) * TICK_PX;
  const ny = ((b.x - a.x) / long) * TICK_PX;
  const tick = (p: ScreenPoint) => `M${p.x - nx} ${p.y - ny}l${2 * nx} ${2 * ny}`;
  return `M${a.x} ${a.y}L${b.x} ${b.y}${tick(a)}${tick(b)}`;
}

/** The thin line from a mark beside its point to the point; `''` for a mark on its line. */
export const leadOf = (from: ScreenPoint, box: ScreenBox, far: boolean): string =>
  far ? `M${from.x} ${from.y}L${middle(box).x} ${middle(box).y}` : '';

/** A mark as the view moves it: its ends, its point and its box, or `null` once it leaves the eye. */
export function sizeMovedOf(one: SizeLaid, screenOf: (point: WorldPoint) => ScreenPoint | null) {
  const a = screenOf(one.mark.a);
  const b = one.mark.b === undefined ? null : screenOf(one.mark.b);
  if (a === null || (one.mark.b !== undefined && b === null)) return null;
  const from =
    b === null ? a : { x: a.x + (b.x - a.x) * one.along, y: a.y + (b.y - a.y) * one.along };
  const shift = { x: from.x - one.from.x, y: from.y - one.from.y };
  const box = { ...one.box, x: one.box.x + shift.x, y: one.box.y + shift.y };
  return { a, b, from, box, shift };
}

/** A world point (east, north, up) through the scene's projector, which takes east, up and south. */
export const worldOnScreen =
  (screen: ScreenProjector) =>
  (point: WorldPoint): ScreenPoint | null =>
    screen(point[0], point[2], -point[1]);

/** The buttons and bars over the map, as boxes no mark may stand under. */
export function keptOf(room: ChromeRoom): ScreenBox[] {
  const boxes: ScreenBox[] = [{ x: 0, y: 0, w: room.wide, h: room.top }];
  if (room.start > 0) boxes.push({ x: 0, y: 0, w: room.start, h: room.high });
  const { foot } = room;
  if (foot !== null) {
    boxes.push({ x: foot.left, y: room.high - foot.tall, w: foot.right - foot.left, h: foot.tall });
  } else if (room.bottom > 0) {
    boxes.push({ x: 0, y: room.high - room.bottom, w: room.wide, h: room.bottom });
  }
  for (const tools of room.tools) {
    boxes.push({ x: tools.left, y: tools.top, w: tools.wide, h: tools.high });
  }
  return boxes;
}

/** A laid mark's nodes, moved with its point while the view moves; hidden once it leaves the eye. */
export function followMark(
  root: HTMLElement,
  one: SizeLaid,
  moved: ReturnType<typeof sizeMovedOf>,
): void {
  const mark = root.querySelector<HTMLElement>(`.hg-steel-mark[data-mark="${one.mark.id}"]`);
  const lines = root.querySelector<SVGGElement>(`g[data-mark="${one.mark.id}"]`);
  for (const node of [mark, lines]) {
    if (node !== null) node.style.visibility = moved === null ? 'hidden' : '';
  }
  if (moved === null) return;
  if (mark !== null) mark.style.transform = `translate(${moved.shift.x}px, ${moved.shift.y}px)`;
  if (lines === null) return;
  const size = sizeLineOf(moved.a, moved.b);
  const lead = leadOf(moved.from, moved.box, one.far);
  lines.querySelector('[data-line="edge"]')?.setAttribute('d', `${size}${lead}`);
  lines.querySelector('[data-line="size"]')?.setAttribute('d', size);
  lines.querySelector('[data-line="lead"]')?.setAttribute('d', lead);
  const dot = lines.querySelector('circle');
  dot?.setAttribute('cx', String(moved.from.x));
  dot?.setAttribute('cy', String(moved.from.y));
}

/** Where the lens's own scale up the screen stands in its projection's sixteen numbers. */
const LENS_UP = 5;
/** The lens's own scale up the screen: 1 where the view's half height is as far as it is deep. */
export const lensUpOf = ({ projection }: Pick<CameraPose, 'projection'>): number =>
  projection[LENS_UP] ?? 1;

/** The eye's stand, to the mm and the thousandth: a frame drawn for anything else moves no mark. */
const STAND_DIGITS = 3;
/** The lens, finer: a view's middle gliding a pixel moves its numbers by about a thousandth. */
const LENS_DIGITS = 6;

/**
 * Where the view stands, as one word: the eye, its turn, the lens and the screen. The lens counts: a sheet
 * sliding in or a bar growing glides the view's middle by the lens alone (`useGlidingMiddle`), with the
 * camera still, and the marks must go with the steel then too.
 */
export function standOf(
  pose: CameraPose,
  size: { readonly width: number; readonly height: number },
) {
  const { position: at, quaternion: turn } = pose;
  const stand = [at.x, at.y, at.z, turn.x, turn.y, turn.z, turn.w, size.width, size.height];
  const lens = Array.from(pose.projection, (n) => n.toFixed(LENS_DIGITS));
  return [...stand.map((n) => n.toFixed(STAND_DIGITS)), ...lens].join('|');
}
