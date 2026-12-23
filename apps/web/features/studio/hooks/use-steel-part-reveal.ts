'use client';
import type { SteelLit, SteelPartsDrawn, StudioScreen } from '@raylinea/data/react';
import { type RefObject, useMemo, useState } from 'react';
import type { GroundBox } from '../components/camera-poses';
import type { Reveal, RevealRoom } from '../components/camera-reveal';

const NO_ROOM: RevealRoom = { left: 0, right: 0, under: 0, over: 0 };

/** A part this short still keeps this much ground round it in view, in metres. */
const LEAST_HALF_M = 0.3;
/** A bar's ends in the maker's lists: east, north and up, one after the other. */
const XYZ = 3;
const [EAST, NORTH, UP] = [0, 1, 2] as const;

/**
 * The room a picked part keeps clear of, read off the page as the camera moves: the tool columns at each
 * side, and a laptop's sheet at the right, beside which the view slides (`--hg-room: end`).
 */
function partRoomOf(frame: HTMLElement | null): RevealRoom {
  if (frame === null) return NO_ROOM;
  const box = frame.getBoundingClientRect();
  const reach = (selector: string, from: 'left' | 'right') => {
    const part = frame.querySelector(selector)?.getBoundingClientRect();
    if (part === undefined || part.width === 0) return 0;
    return Math.max(0, from === 'left' ? part.right - box.left : box.right - part.left);
  };
  const sheet = frame.querySelector<HTMLElement>(':scope > .hg-steel-sheet');
  const beside =
    sheet !== null && getComputedStyle(sheet).getPropertyValue('--hg-room').trim() === 'end';
  return {
    left: reach('.hg-studio-tools[data-side="left"]', 'left'),
    right: Math.max(
      reach('.hg-studio-tools[data-side="right"]', 'right'),
      beside ? reach(':scope > .hg-steel-sheet', 'right') : 0,
    ),
    under: 0,
    over: 0,
  };
}

export interface Reach {
  readonly box: GroundBox;
  readonly upM: number;
}

/** The ground a part's bars and small parts cover, with a little room round a short one, and their middle height. */
export function reachOf(part: SteelLit, made: SteelPartsDrawn): Reach | null {
  let [west, east, south, north, up, count] = [
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    0,
    0,
  ];
  const take = (list: ArrayLike<number>, i: number) => {
    const at = i * XYZ;
    const [e, n, u] = [list[at + EAST] ?? 0, list[at + NORTH] ?? 0, list[at + UP] ?? 0];
    west = Math.min(west, e);
    east = Math.max(east, e);
    south = Math.min(south, n);
    north = Math.max(north, n);
    up += u;
    count += 1;
  };
  const { from, to, count: bars } = made.bars;
  for (const bar of part.bars) {
    if (bar >= bars) continue;
    take(from, bar);
    take(to, bar);
  }
  for (const spot of part.spots) if (spot < made.spots.count) take(made.spots.at, spot);
  if (count === 0) return null;
  const [middleE, middleN] = [(west + east) / 2, (south + north) / 2];
  const halfE = Math.max(LEAST_HALF_M, (east - west) / 2);
  const halfN = Math.max(LEAST_HALF_M, (north - south) / 2);
  return {
    box: {
      west: middleE - halfE,
      east: middleE + halfE,
      south: middleN - halfN,
      north: middleN + halfN,
    },
    upM: up / count,
  };
}

/** The table a row's sheet opened from All steel is open on: its numbers, or its rails' supports. */
export function steelRowListed({ step, steel }: StudioScreen): number | null {
  const foot = step === 'structure' ? steel.foot : null;
  if (foot?.kind === 'row') return foot.from?.kind === 'rows' ? foot.row : null;
  if (foot?.kind === 'rails') return foot.from?.kind === 'rows' ? foot.pick.row : null;
  return null;
}

/**
 * What is in hand on the steel — a picked part, or the part or row a sheet changes — comes whole into the
 * free room by the smallest move: *Show* on the legs moved off a
 * thing picks a leg the person may not see, and a sheet opening at a laptop's right or a phone's foot may
 * stand over the part it changes. A part already in view moves nothing; the zoom and the angle stay. Each
 * new thing in hand, and each new room at the foot or the side while it is held (never the keyboard's),
 * asks once; the same thing made again asks nothing. The last ask stands after it is let go: an older
 * frame never takes over and flies the view back.
 */
export function useSteelPartReveal(
  studio: StudioScreen,
  frame: RefObject<HTMLElement | null>,
  room: { readonly bottom: number; readonly end: number },
): Reveal | null {
  // A row opened from All steel is flown to by its own frame (`useSteelRowFrame`).
  const listed = steelRowListed(studio) !== null;
  const inHand = studio.step === 'structure' && !listed ? studio.steel.hand.inHand : null;
  const part = inHand?.near ?? null;
  const made = studio.steelDrawn.made;
  const reach = useMemo(
    () => (part === null || made === null ? null : reachOf(part, made)),
    [part, made],
  );
  // Keyed by the pick itself: a number typed makes the steel again, which may shift the part's bars in
  // the maker's lists; its new reach then stands in without a new ask, so the camera stays.
  const key = reach === null ? null : (inHand?.nearKey ?? null);
  const [held, setHeld] = useState<{
    readonly key: string;
    readonly reach: Reach;
    readonly room: string;
  } | null>(null);
  // The room is read only while something is in hand: letting go changes nothing the ask is keyed by.
  // The phone's keyboard is a passing room (`use-keyboard-room.ts`): while it is up the room asked in
  // stands, and its going gives that room back, so typing a number never moves the camera.
  const keyboardUp = frame.current?.dataset.keyboard === 'true';
  const roomKey = keyboardUp && held !== null ? held.room : `${room.bottom}|${room.end}`;
  if (
    key !== null &&
    reach !== null &&
    (held?.key !== key || held.reach !== reach || held.room !== roomKey)
  ) {
    setHeld({ key, reach, room: roomKey });
  }
  const asked = held?.key ?? null;
  const askedRoom = held?.room ?? null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new pick, or a new room while one is picked, asks again
  const ask = useMemo(() => (asked === null ? null : {}), [asked, askedRoom]);
  const shown = studio.view !== 'top';
  return useMemo(
    () =>
      ask === null || held === null || !shown
        ? null
        : { on: ask, ...held.reach, room: () => partRoomOf(frame.current) },
    [ask, held, shown, frame],
  );
}
