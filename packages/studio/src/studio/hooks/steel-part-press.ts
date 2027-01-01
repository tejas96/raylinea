'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { STEEL_FINGER_PX, steelBarsNear } from '@raylinea/data/react/studio';
import type { GroundPoint, ScreenProjector } from '@raylinea/domain';
import { type PointerEvent, type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import { legHeld, onPageAway, type PartPullHeld } from './steel-leg-held';

/**
 * A finger on the picked purlin, join or lightning rod, as a leg
 * is pulled: a press on it takes it, the camera holds still, and the first 8 px choose the way — a
 * purlin up its panel, a join along the row, a rod along the row or across it; then it follows the
 * finger on that way. One release keeps it, one Undo step, through the same edit its arrows make; Esc,
 * or a call that takes the page away, puts it back.
 */

/** The first this many pixels choose the way the drag goes. */
const CHOOSE_PX = 8;

type PartStudio = Pick<StudioScreen, 'steel' | 'measure' | 'steelDrawn'>;

interface Press {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  /** The floor under the finger as the drag began, at the part's height. */
  readonly from: GroundPoint;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How far a finger on a part's screen point lies from it, by the part's kind; past a finger: off it. */
function pxFromPart(
  studio: PartStudio,
  screen: ScreenProjector,
  at: { readonly x: number; readonly y: number },
): number {
  const pull = studio.steel.hand.pull;
  const made = studio.steelDrawn.made;
  if (pull === null) return Number.POSITIVE_INFINITY;
  const seen = (p: readonly [number, number, number]) => screen(p[0], p[2], -p[1]);
  if (pull.kind === 'purlin') {
    const near =
      made === null ? [] : steelBarsNear(made, (e, n, u) => screen(e, u, -n), at, STEEL_FINGER_PX);
    return near.some((bar) => pull.bars.includes(bar)) ? 0 : Number.POSITIVE_INFINITY;
  }
  const a = seen(pull.at);
  if (a === null) return Number.POSITIVE_INFINITY;
  if (pull.kind === 'join') return Math.hypot(at.x - a.x, at.y - a.y);
  const b = seen(pull.top);
  if (b === null) return Number.POSITIVE_INFINITY;
  // A rod: the nearest point of its line from foot to top.
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const long = dx * dx + dy * dy;
  const t = long === 0 ? 0 : clamp(((at.x - a.x) * dx + (at.y - a.y) * dy) / long, 0, 1);
  return Math.hypot(at.x - (a.x + dx * t), at.y - (a.y + dy * t));
}

/** How far the finger has gone along a way: a way up a slope reads the floor's share of it. */
function alongWay(way: readonly [number, number, number], over: readonly [number, number]): number {
  const flat = Math.hypot(way[0], way[1]) || 1;
  return (over[0] * way[0] + over[1] * way[1]) / (flat * flat);
}

/**
 * The drag as far as the finger is: the way chosen once it has gone `chosen` far, inside that way's
 * reach — a rod stops at a wall or its roof's edge while the finger goes on.
 */
function draggedTo(now: PartPullHeld, from: GroundPoint, at: GroundPoint, chosen: boolean) {
  const { facts } = now;
  const over = [at.east - from.east, at.north - from.north] as const;
  const bys = facts.ways.map(({ way }) => alongWay(way, over));
  const most = bys.reduce((best, by, i) => (Math.abs(by) > Math.abs(bys[best] ?? 0) ? i : best), 0);
  const way = now.way ?? (chosen ? most : null);
  const along = way === null ? undefined : facts.ways[way];
  if (way === null || along === undefined) return null;
  return { way, by: clamp(alongWay(along.way, over), along.back, along.on), facts };
}

export function useSteelPartPress(studio: PartStudio, drive: RefObject<StudioDrive | null>) {
  const press = useRef<Press | null>(null);
  const { steel } = studio;
  const putBack = () => {
    if (press.current !== null) drive.current?.hold(false);
    press.current = null;
    legHeld.set({ part: null });
  };
  const latest = useRef({ putBack });
  useInsertionEffect(() => {
    latest.current = { putBack };
  });
  // A part let go, or another picked, drops a drag under way.
  useEffect(() => {
    if (steel.hand.pull === null) latest.current.putBack();
  }, [steel.hand.pull]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || legHeld.now().part === null) return;
      event.preventDefault();
      event.stopPropagation();
      latest.current.putBack();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    const away = onPageAway(() => latest.current.putBack());
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      away();
    };
  }, []);

  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      const pull = steel.hand.pull;
      const screen = legHeld.projector();
      const first = event.nativeEvent.isTrusted && event.button === 0 && event.isPrimary;
      if (!steel.here || studio.measure.on || pull === null || screen === null || !first)
        return false;
      const box = event.currentTarget.getBoundingClientRect();
      const at = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (pxFromPart(studio, screen, at) > STEEL_FINGER_PX) return false;
      const from = drive.current?.groundAt(event.clientX, event.clientY, pull.at[2]) ?? null;
      if (from === null) return false;
      // A finger held still never picks the page's words; the camera holds still under it.
      event.preventDefault();
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      press.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, from };
      legHeld.set({ part: { way: null, by: 0, facts: pull } });
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = press.current;
      const now = legHeld.now().part;
      if (held === null || now === null || event.pointerId !== held.pointer) return false;
      const { clientX: x, clientY: y } = event;
      const at = drive.current?.groundAt(x, y, now.facts.at[2]) ?? null;
      const chosen = Math.hypot(x - held.x, y - held.y) > CHOOSE_PX;
      const next = at === null ? null : draggedTo(now, held.from, at, chosen);
      if (next !== null) legHeld.set({ part: next });
      return true;
    },
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = press.current;
      if (held === null) return false;
      if (event.pointerId !== held.pointer) return true;
      const now = legHeld.now().part;
      putBack();
      // A press that never chose a way is a tap: it goes on to the tap, which picks the part under it.
      if (now === null || now.way === null) return false;
      if (now.by !== 0) partDragged(steel, now);
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const held = press.current;
      if (held === null || (event !== undefined && event.pointerId !== held.pointer)) return;
      putBack();
    },
  };
}

/** A drag let go: the same edit the part's arrows make, this far, one Undo step. */
function partDragged(steel: PartStudio['steel'], { way, by, facts }: PartPullHeld) {
  const { moves } = steel.hand;
  if (facts.kind === 'purlin') moves.purlinBy(by);
  else if (facts.kind === 'join') moves.joinBy(by);
  else {
    const dir = facts.ways[way ?? 0]?.way ?? [1, 0, 0];
    moves.rodBy(dir[0] * by, dir[1] * by);
  }
}
