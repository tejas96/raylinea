'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { type RefObject, useMemo } from 'react';
import type { Reveal, RevealRoom } from '../components/camera-reveal';
import { objectSheetOpen } from '../components/canvas-foot';

const NO_ROOM: RevealRoom = { left: 0, right: 0, under: 0, over: 0 };

/** A box's room from the frame's edge it stands against, or 0 when it is not drawn. */
const fromLeft = (box: DOMRect | undefined, frame: DOMRect) =>
  box === undefined || box.width === 0 ? 0 : Math.max(0, box.right - frame.left);

/**
 * The room the picked thing keeps clear of, read off the page as the camera moves: the tool
 * columns at each side, the Objects list — a sheet at a phone's foot, a panel at a desktop's side —
 * and its own bar, which stands over it (the reveal's own margin is its gap).
 */
function thingRoomOf(frame: HTMLElement | null): RevealRoom {
  if (frame === null) return NO_ROOM;
  const box = frame.getBoundingClientRect();
  const column = (side: string) =>
    frame.querySelector(`.hg-studio-tools[data-side="${side}"]`)?.getBoundingClientRect();
  const right = column('right');
  const list = frame.querySelector('.hg-objects-list')?.getBoundingClientRect();
  // A list wider than half the map is a sheet at the foot; a narrower one stands at the side.
  const sheet = list !== undefined && list.width > box.width / 2;
  const bar = frame.querySelector<HTMLElement>('.hg-studio-object-float');
  return {
    left: Math.max(fromLeft(column('left'), box), sheet ? 0 : fromLeft(list, box)),
    right: right === undefined || right.width === 0 ? 0 : Math.max(0, box.right - right.left),
    under: sheet && list !== undefined ? Math.max(0, box.bottom - list.top) : 0,
    over: bar === null ? 0 : bar.offsetHeight,
  };
}

/**
 * A thing picked from the Objects list, or one whose sheet opens, is brought into the free room by
 * the smallest move: clear of the tool columns, its bar and the sheet, as a roof's
 * sheet keeps its roof above it. Each pick and each sheet asks once; the zoom and angle stay.
 */
export function useThingReveal(
  studio: StudioScreen,
  frame: RefObject<HTMLElement | null>,
  roomBottom: number,
): Reveal | null {
  const { picked, state, here } = studio.objects;
  const sheet = objectSheetOpen(studio);
  const listed = here && state.panel === 'list';
  const id = picked !== null && !picked.found && (sheet || listed) ? picked.id : null;
  const thing = id === null ? undefined : studio.objectsDrawn.shown.find((each) => each.id === id);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new pick, the sheet, or the foot's new room asks again
  const ask = useMemo(() => (id === null ? null : {}), [id, sheet, roomBottom]);
  const east = thing?.at.east ?? 0;
  const north = thing?.at.north ?? 0;
  // Its reach any way it is turned: half its diagonal.
  const half = Math.hypot(thing?.width ?? 0, thing?.depth ?? 0) / 2;
  const upM = studio.view === 'top' ? 0 : (thing?.footM ?? 0);
  const found = thing !== undefined;
  return useMemo(
    () =>
      ask === null || !found
        ? null
        : {
            on: ask,
            box: { west: east - half, east: east + half, south: north - half, north: north + half },
            upM,
            room: () => thingRoomOf(frame.current),
          },
    [ask, found, east, north, half, upM, frame],
  );
}
