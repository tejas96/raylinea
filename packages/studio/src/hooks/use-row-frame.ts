'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import type { GroundBox } from '../components/camera-poses';
import { type FrameKept, type Reveal, revealRoomPx } from '../components/camera-reveal';
import type { StudioDrive } from '../components/StudioCameraRig';
import { pointerScaleAt } from '../snap-reach';
import { useCardKept } from './use-card-kept';
import type { ChromeRoom } from './use-chrome-room';
import { type OwnView, useMovedSince } from './use-own-view';
import { useViewStands } from './use-view-stands';

/** The ground past the row's ends the camera frames, in metres. */
const ROOM_M = 1;
/** A panel is at least a finger wide on the screen: of a longer row the camera frames its middle. */
const FINGER_PX = 44;
/** A row a finger drags comes as close as this deep on the screen. */
const ROW_PX = 60;
/** A frame that brings it less near than this changes nothing. */
const NEARER = 0.85;
/**
 * What stands round a row in hand, in CSS pixels: an arrow past each end, the knob off its side, and from
 * the knob's middle the way the row looks, in degrees.
 */
const ARROW_PX = 46;
const KNOB_PX = 60;
const DEGREES_PX = 88;

const middleOf = (places: readonly number[]): number =>
  (Math.min(...places) + Math.max(...places)) / 2;

export interface RowFrame {
  readonly ask: object;
  /** `null` once the row is let go and the map stays. */
  readonly box: GroundBox | null;
  /** `null`: at the roofs' top. */
  readonly upM: number | null;
  /** The map moves as little as brings the row into view; `null` where it comes close to it. */
  readonly reveal: Reveal | null;
  /** The camera came close to this row, or to the one in hand before it. */
  readonly close: boolean;
}

interface RowInView {
  readonly middle: { readonly east: number; readonly north: number; readonly up: number };
  readonly box: GroundBox;
  /** From its middle to its farthest corner, how deep it is and how wide one panel, in metres. */
  readonly halfM: number;
  readonly deepM: number;
  readonly panelM: number;
}

function rowInView({ panelsDrawn }: StudioScreen): RowInView | null {
  const { hand } = panelsDrawn;
  const corners = hand?.outline.flat() ?? [];
  const [a, , c] = corners;
  if (hand === null || a === undefined || c === undefined) return null;
  const [easts, norths] = [corners.map(({ east }) => east), corners.map(({ north }) => north)];
  const middle = {
    ...{ east: middleOf(easts), north: middleOf(norths) },
    up: Math.max(...corners.map((corner) => corner.up)),
  };
  const away = corners.map((at) => Math.hypot(at.east - middle.east, at.north - middle.north));
  return {
    middle,
    box: {
      ...{ west: Math.min(...easts), east: Math.max(...easts) },
      ...{ south: Math.min(...norths), north: Math.max(...norths) },
    },
    halfM: Math.max(...away),
    deepM: hand.row.size.upM,
    panelM: hand.row.size.alongM,
  };
}

/** Half of the ground to show so that − and + stand on panels a finger can tell apart. */
const closeToPanels = ({ halfM, panelM }: RowInView): number =>
  Math.min(halfM + ROOM_M, ((window.innerWidth / FINGER_PX) * panelM) / 2);

/** Half of the ground to show for the whole row between its two arrows. */
const wholeRow = ({ halfM }: RowInView, wide: number): number =>
  (halfM * wide) / Math.max(wide - 2 * ARROW_PX, wide / 2);

/**
 * Half of the ground to show where a finger is to drag a row thinner than itself; `null` where it is
 * thick enough, or a mouse has it.
 */
function closeToRow(at: RowInView, metresPerPixel: number): number | null {
  if (!window.matchMedia('(pointer: coarse)').matches) return null;
  if (at.deepM / metresPerPixel >= FINGER_PX) return null;
  const wide = window.innerWidth;
  const half = Math.max(((wide / ROW_PX) * at.deepM) / 2, wholeRow(at, wide));
  return half < ((wide * metresPerPixel) / 2) * NEARER ? half : null;
}

const boxRound = ({ middle: { east, north } }: RowInView, half: number): GroundBox => ({
  ...{ west: east - half, east: east + half },
  ...{ south: north - half, north: north + half },
});

/** The row with all that stands round it, brought into the room no bar covers. */
function broughtIn(
  at: RowInView,
  { start }: ChromeRoom,
  metresPerPixel: number,
  flat: boolean,
): RowFrame {
  const ask = {};
  const past = (px: number) => Math.max(0, px - revealRoomPx());
  // The degrees stand past the middle of the row: a long row reaches as far itself.
  const word = DEGREES_PX - at.halfM / metresPerPixel;
  return {
    ...{ ask, close: false, upM: null, box: boxRound(at, wholeRow(at, window.innerWidth - start)) },
    reveal: {
      on: ask,
      box: at.box,
      upM: flat ? 0 : at.middle.up,
      room: () => ({
        ...{ left: start + past(ARROW_PX), right: past(Math.max(ARROW_PX, word)) },
        ...{ under: 0, over: past(KNOB_PX) },
      }),
    },
  };
}

/** The ground a pixel covers in the middle of the map no bar covers; `null` before the map is there. */
function scaleIn({ top, bottom, start }: ChromeRoom, drive: StudioDrive | null): number | null {
  const [x, y] = [(start + window.innerWidth) / 2, (top + window.innerHeight - bottom) / 2];
  return pointerScaleAt(drive, x, y, true)?.metresPerPixel ?? null;
}

/** The frame a row asks for as it stands: close to it, or brought into view; `null` before the map is there. */
function frameOf(
  at: RowInView,
  studio: StudioScreen,
  room: ChromeRoom,
  drive: StudioDrive | null,
): RowFrame | null {
  const flat = studio.view === 'top';
  const scale = scaleIn(room, drive);
  const panels = studio.panels.row?.mode === 'panels';
  const half = panels ? closeToPanels(at) : scale === null ? null : closeToRow(at, scale);
  // In the top view the row lies flat on the map.
  if (half !== null) {
    const upM = flat ? 0 : at.middle.up;
    return { ask: {}, box: boxRound(at, half), upM, reveal: null, close: true };
  }
  return scale === null ? null : broughtIn(at, room, scale, flat);
}

/** The row let go: the view from before a map that came close to it comes back (`useCloseRowKept`), any other stays. */
function letGo(was: RowFrame | null): RowFrame | null {
  if (was === null || was.box === null) return was;
  return was.close ? null : { ...was, box: null, reveal: null };
}

/** What was asked for the row in hand, for which room, and whether a hand has dragged it since. */
interface Asked {
  readonly key: string;
  readonly close: boolean;
  dragged: boolean;
  room: Pick<ChromeRoom, 'bottom' | 'start'>;
}

/** What the row asks for now: `new` works a frame out, `again` the same one in the room there is, `none` nothing. */
function askNow(
  asked: Asked | null,
  key: string,
  { bottom, start }: ChromeRoom,
  moved: () => boolean,
): 'new' | 'again' | 'none' {
  if (asked?.key !== key) return 'new';
  const same = asked.room.bottom === bottom && asked.room.start === start;
  asked.room = { bottom, start };
  if (same || asked.dragged || moved()) return 'none';
  return asked.close ? 'again' : 'new';
}

/**
 * The camera keeps the row in hand in view, whole, with its arrows and its degrees,
 * whatever stood open before: it comes close to a row thinner than a finger and to one whose panels are
 * taken out and put in, and moves as little as it must for any other. It asks as the row is picked, as its
 * numbers open and as the foot under it changes, never once a hand has dragged it or moved the map. Let
 * go, the view from before comes back where the camera had come close; else the map stays.
 */
export function useRowFrame(
  studio: StudioScreen,
  drive: RefObject<StudioDrive | null>,
  room: ChromeRoom,
  ownView: OwnView,
): RowFrame | null {
  const { row, picking } = studio.panels;
  // Several rows are picked on the whole roofs.
  const key = row === null || picking ? null : `${row.mode} ${row.id}`;
  const [frame, setFrame] = useState<RowFrame | null>(null);
  const asked = useRef<Asked | null>(null);
  const stands = useViewStands(drive, studio.view);
  const held = row !== null && row.holds !== null;
  useEffect(() => {
    if (held && asked.current !== null) asked.current.dragged = true;
  }, [held]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the row as it is when it is picked: a panel more or less, or a drag, never moves the map
  useEffect(() => {
    const at = key === null ? null : rowInView(studio);
    if (key === null || at === null) {
      asked.current = null;
      setFrame(letGo);
      return;
    }
    // A row picked as its step opens is brought in once the camera stands there: the view shows every roof.
    if (!stands) return;
    const ask = askNow(asked.current, key, room, moved);
    if (ask === 'none') return;
    if (ask === 'again') {
      // The foot has another height and the camera may still fly: the same frame, in the room there is.
      setFrame((was) => (was === null ? was : { ...was, ask: {} }));
      return;
    }
    const next = frameOf(at, studio, room, drive.current);
    asked.current = { key, close: next?.close === true, dragged: false, room };
    if (next === null) return;
    setFrame((was) => ({ ...next, close: next.close || was?.close === true }));
  }, [key, drive, room.bottom, room.start, stands]);
  // After the ask above: a row newly in hand, or its numbers opened, forgets the person's own move.
  const moved = useMovedSince(ownView, key);
  // Let go in the same render as the row: a step that changes with it frames its own view, never this row.
  return key === null ? letGo(frame) : frame;
}

/**
 * The view from before the camera came close to a row in hand, given back as the row is let go; a
 * person who moved the view meanwhile keeps the newer one (`FrameKept`).
 */
export function useCloseRowKept(row: RowFrame | null, ownView: OwnView): FrameKept {
  const close = row?.close === true;
  const part = useMemo(() => (close ? {} : null), [close]);
  const moved = useMovedSince(ownView, close);
  return useCardKept(part, moved());
}
