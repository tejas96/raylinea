import { objectSizeHandles, type StudioScreen } from '@raylinea/data/react';
import type { GroundPoint, HandleCorner, ThingFrame } from '@raylinea/domain';
import { type PointerEvent, type RefObject, useEffect, useRef } from 'react';
import type { StudioDrive } from '../components/camera-drive';
import { onThing, onTurnHandle, turnHandleOf } from '../components/objects-turn-handle';
import { pointerScaleAt } from '../snap-reach';

/**
 * The picked thing's handles in the top view, as a press finds them (`useObjectsDrag`): the turn
 * knob, and the size handles at its corners (`objectSizeHandles`).
 */

/**
 * A press on the picked thing's turn handle, in the top view, by a person who may change the
 * design: the thing's middle it turns round; `null` for any other press.
 */
export function turnPressed(
  studio: Pick<StudioScreen, 'objectsDrawn' | 'editing'>,
  drive: StudioDrive | null,
  event: PointerEvent<HTMLDivElement>,
): { readonly middle: GroundPoint } | null {
  if (drive === null || !drive.flat || studio.editing.kind !== 'editor') return null;
  const { clientX: x, clientY: y } = event;
  const touch = event.pointerType !== 'mouse';
  const at = drive.groundAt(x, y, 0);
  const scale = pointerScaleAt(drive, x, y, touch);
  if (at === null || scale === undefined) return null;
  const turn = turnHandleOf(studio.objectsDrawn.shown, scale.metresPerPixel);
  if (turn === null) return null;
  // A press on the thing itself moves it, however far out the handle's reach goes when zoomed out.
  if (onThing(turn, at)) return null;
  return onTurnHandle(turn.handle, at, scale.metresPerPixel, touch) ? turn : null;
}

/** Inside the thing, a press within its smaller side over this many from a corner takes the handle. */
const CORNER_PARTS = 3;

/** A size handle held: the thing as it stood when pressed, and which corner (`null`: the rim). */
export interface SizePress {
  readonly frame: ThingFrame;
  readonly corner: HandleCorner | null;
}

/**
 * A press on one of the picked thing's size handles, in the top view, by a person who may change
 * the design (`sizeHandlesOf`): the thing as it stood, and the handle's corner; `null` for any
 * other press. A press reaches a handle as far as it reaches the turn knob.
 */
export function sizePressed(
  studio: Pick<StudioScreen, 'objects' | 'objectsDrawn' | 'editing'>,
  drive: StudioDrive | null,
  event: PointerEvent<HTMLDivElement>,
): SizePress | null {
  if (drive === null || !drive.flat || studio.editing.kind !== 'editor') return null;
  if (studio.objects.picked?.found !== false) return null;
  const { clientX: x, clientY: y } = event;
  const touch = event.pointerType !== 'mouse';
  const at = drive.groundAt(x, y, 0);
  const scale = pointerScaleAt(drive, x, y, touch);
  const sizes = objectSizeHandles(studio.objectsDrawn.shown);
  if (at === null || scale === undefined || sizes === null) return null;
  const { frame } = sizes;
  // On the thing itself a press is the thing's (a drag), save right at a corner: a small thing a
  // handle's reach would cover whole stays a thing to drag.
  const inside = onThing(
    {
      handle: frame.at,
      middle: frame.at,
      half: { width: frame.width / 2, depth: frame.depth / 2 },
      turnDeg: frame.turnDeg,
    },
    at,
  );
  const corner = Math.min(frame.width, frame.depth) / CORNER_PARTS;
  const handle = sizes.handles.find(
    (each) =>
      onTurnHandle(each.at, at, scale.metresPerPixel, touch) &&
      (!inside || Math.hypot(at.east - each.at.east, at.north - each.at.north) <= corner),
  );
  return handle === undefined ? null : { frame, corner: handle.corner };
}

/**
 * What the mouse pointer says over the picked thing, in the top view: a size handle resizes along
 * its line from the thing's middle (as the screen shows it), the turn knob turns (`turning` while
 * held), the thing itself moves. `null` off them, and for a person who may not change the design.
 */
const THING_CURSORS = ['move', 'turn', 'turning', 'ew', 'ns', 'nesw', 'nwse'] as const;
export type ThingCursor = (typeof THING_CURSORS)[number];

const HALF_TURN = 180;
const EIGHTH_DEG = 45;

/** The resize pointer nearest the line from the thing's middle to its corner (or the pointer), on the screen. */
function resizeCursor(
  drive: StudioDrive,
  x: number,
  y: number,
  middle: GroundPoint,
  corner: GroundPoint | undefined,
): ThingCursor {
  const pointer = drive.groundAt(x, y, 0);
  const at = corner ?? pointer;
  const right = drive.groundAt(x + 1, y, 0);
  const down = drive.groundAt(x, y + 1, 0);
  if (at === null || pointer === null || right === null || down === null) return 'nwse';
  const e = at.east - middle.east;
  const n = at.north - middle.north;
  // The screen's right and down, as steps on the ground.
  const along = (to: GroundPoint) => {
    const ae = to.east - pointer.east;
    const an = to.north - pointer.north;
    return (e * ae + n * an) / (ae * ae + an * an);
  };
  const deg = (Math.atan2(along(down), along(right)) * HALF_TURN) / Math.PI;
  const half = (((deg + EIGHTH_DEG / 2) % HALF_TURN) + HALF_TURN) % HALF_TURN;
  const steps: readonly ThingCursor[] = ['ew', 'nwse', 'ns', 'nesw'];
  return steps[Math.floor(half / EIGHTH_DEG)] ?? 'nwse';
}

export function thingCursorAt(
  studio: Pick<StudioScreen, 'objects' | 'objectsDrawn' | 'editing'>,
  drive: StudioDrive | null,
  event: PointerEvent<HTMLDivElement>,
): ThingCursor | null {
  if (drive === null || !drive.flat || studio.editing.kind !== 'editor') return null;
  // A found thing still glass takes no drag, nor any handle: a press there picks or keeps it.
  const picked = studio.objects.picked;
  if (picked === null || picked.found) return null;
  const { clientX: x, clientY: y } = event;
  const size = sizePressed(studio, drive, event);
  if (size !== null) {
    // A corner's arrow runs from the middle through that corner; a round's rim, through the pointer.
    const handle = objectSizeHandles(studio.objectsDrawn.shown)?.handles.find(
      (each) => size.corner !== null && each.corner === size.corner,
    );
    return resizeCursor(drive, x, y, size.frame.at, handle?.at);
  }
  if (turnPressed(studio, drive, event) !== null) return 'turn';
  const at = drive.groundAt(x, y, 0);
  // A drag takes the thing where `grab` does: never a neighbour's outline or a locked thing; a
  // pole at its base.
  const thing = studio.objectsDrawn.shown.find((each) => each.ring === 'picked');
  if (at === null || thing === undefined || thing.outline !== null || thing.locked) return null;
  const body = {
    handle: thing.at,
    middle: thing.at,
    half: { width: thing.plan.width / 2, depth: thing.plan.depth / 2 },
    turnDeg: thing.turnDeg,
  };
  return onThing(body, at) ? 'move' : null;
}

/**
 * The map's cursor over the picked thing (`thingCursorAt`), set on the map itself as the mouse
 * moves, so no frame is drawn again for it: `hover` with no button down, `held` as a press takes
 * the thing or a handle, `clear` as it lets go.
 */
export function useThingCursor(
  studio: Pick<StudioScreen, 'objects' | 'objectsDrawn' | 'editing' | 'view'>,
  drive: RefObject<StudioDrive | null>,
) {
  const map = useRef<HTMLElement | null>(null);
  const set = (on: HTMLElement | null, says: ThingCursor | null) => {
    if (on === null) return;
    map.current = on;
    if (on.dataset.thing !== (says ?? '')) on.dataset.thing = says ?? '';
  };
  // A key, Undo or another view changes what is under the pointer: the cursor waits for the next
  // move to say it again.
  const pickedId = studio.objects.picked?.id ?? null;
  const { here } = studio.objects;
  // biome-ignore lint/correctness/useExhaustiveDependencies: clears as these change; `set` reads a ref.
  useEffect(() => {
    set(map.current, null);
  }, [pickedId, here, studio.view]);
  return {
    hover: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      const here = studio.objects.here;
      set(event.currentTarget, here ? thingCursorAt(studio, drive.current, event) : null);
    },
    held: (event: PointerEvent<HTMLDivElement>, turning: boolean) =>
      set(event.currentTarget, turning ? 'turning' : thingCursorAt(studio, drive.current, event)),
    clear: () => set(map.current, null),
  };
}
