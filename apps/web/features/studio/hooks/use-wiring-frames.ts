'use client';
import { type StudioScreen, type WiringFootShown, wiringPointsOf } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import { MathUtils } from 'three';
import type { Facing, GroundBox, SceneFit } from '../components/camera-poses';
import type { FrameKept } from '../components/camera-reveal';
import { useCardKept } from './use-card-kept';
import { type OwnView, useMovedSince } from './use-own-view';

/** What the Wiring step asks the camera to look at (`T-M05-006`, boards `A1` to `A6`). */
export interface WiringFrame {
  readonly ask: object;
  /** `null`: the whole house. */
  readonly box: GroundBox | null;
  readonly upM: number | null;
  /** How far down from `upM` it reaches: a person's height at a wall; `null` for the house's own. */
  readonly dropM: number | null;
  /** `null`: from where the person looks now. */
  readonly facing: Facing | null;
}
type Frame = Omit<WiringFrame, 'ask'>;

const RADIANS = MathUtils.DEG2RAD;
/** From before a wall, and from the side of the house an inverter stands at: how far to its side, how far down. */
const LOOK = {
  near: { asideDeg: 14, tiltDeg: 76 },
  house: { asideDeg: 42, tiltDeg: 48 },
  move: { asideDeg: 24, tiltDeg: 58 },
  roof: { asideDeg: 0, tiltDeg: 42 },
} as const;
/** Panels lean more to one side than to another from this on: about 5 degrees of tilt. */
const LEANS = 0.1;
/** The wall shown each side of an inverter, over its middle for its tag, and under it for its cables. */
const WALL_ROOM_M = 1.3;
const WALL_OVER_M = 0.6;
const WALL_UNDER_M = 0.9;
/** Inverters farther than this from the first are not in one look with it. */
const TOGETHER_M = 8;
/** The house is seen from the same side up to a quarter turn. */
const SAME_SIDE = 0.1;
/** An inverter that the app puts this much farther stands at another place. */
const STEPPED_M = 0.5;
/** The ground shown round a string's panels, and round the earth pits. */
const PANELS_ROOM_M = 2.5;
const PITS_ROOM_M = 2.5;

type Kind = WiringFootShown['kind'];
/** What each card looks at; a card that is not here leaves the house as it is framed for the step. */
const LOOKS: {
  readonly [K in Kind]?: 'near' | 'move' | 'cable' | 'string' | 'free' | 'pits' | 'roof';
} = {
  ...{ box: 'near', boxes: 'near', remove: 'near', move: 'move', cable: 'cable' },
  ...{ string: 'string', free: 'free', place: 'roof', earth: 'pits' },
};

const boxRound = (at: readonly Pick<ModelPoint, 'east' | 'north'>[], room: number): GroundBox => {
  const [easts, norths] = [at.map(({ east }) => east), at.map(({ north }) => north)];
  return {
    ...{ west: Math.min(...easts) - room, east: Math.max(...easts) + room },
    ...{ south: Math.min(...norths) - room, north: Math.max(...norths) + room },
  };
};

/** From before a face that looks `faceDeg`, a little to its side; `side` -1 is its other side. */
const before = (faceDeg: number, look: keyof typeof LOOK, side: 1 | -1 = 1): Facing => ({
  turn: Math.PI - (faceDeg - side * LOOK[look].asideDeg) * RADIANS,
  tilt: LOOK[look].tiltDeg * RADIANS,
});

/** The roofs seen from above, from the side the person looks from. */
const OVER_ROOFS: Facing = { turn: null, tilt: LOOK.roof.tiltDeg * RADIANS };

/** The inverters of a card, close, from before the first of them. */
function nearFrame({ wiringDrawn }: StudioScreen, one: string | null): Frame | null {
  const shown = wiringDrawn.boxes.filter(({ id }) => one === null || id === one);
  const [first] = shown;
  if (first === undefined) return null;
  const { middle, faceDeg } = first.pose;
  const together = shown
    .map(({ pose }) => pose.middle)
    .filter((at) => Math.hypot(at.east - middle.east, at.north - middle.north) < TOGETHER_M);
  return {
    ...{ box: boxRound(together, WALL_ROOM_M), upM: middle.up + WALL_OVER_M },
    dropM: WALL_OVER_M + WALL_UNDER_M,
    facing: before(faceDeg, 'near'),
  };
}

/** The bearing the thing in hand looks to, or the first inverter; `null` with none. */
function faceOf({ wiringDrawn: { boxes, things } }: StudioScreen): number | null {
  const at = [...boxes, ...things].find(({ picked }) => picked) ?? boxes[0] ?? things[0];
  return at === undefined || at.pose.inside ? null : at.pose.faceDeg;
}

/** How wide the roofs stand on the screen, looked at with this turn. */
function acrossOf(studio: StudioScreen, turn: number): number {
  const corners = studio.shown?.roofs.flatMap((roof) => roof.corners) ?? [];
  const across = corners.map(({ east, north }) => east * Math.cos(turn) + north * Math.sin(turn));
  return across.length === 0 ? 0 : Math.max(...across) - Math.min(...across);
}

/** How far the panels lean to a person who looks with this turn: 0 for flat ones, and for tents. */
function leanOf({ panelsDrawn }: StudioScreen, turn: number): number {
  let [lean, count] = [0, 0];
  for (const { model } of panelsDrawn.rows) {
    for (const { side } of model.panels) {
      const out = model.sides[side]?.normal;
      if (out === undefined) continue;
      // The person stands opposite to the way they look.
      lean += out.east * Math.sin(turn) - out.north * Math.cos(turn);
      count += 1;
    }
  }
  return count === 0 ? 0 : lean / count;
}

/**
 * The whole house from the corner beside the inverter, so its wall and the panels show in one look: of
 * the wall's two corners, the one the panels lean to, for from the other they are thin lines. Where they
 * lean to none, the one that lays the roofs' long side across a wide window, and up a phone's.
 */
function houseFrame(studio: StudioScreen): Frame {
  const face = faceOf(studio);
  if (face === null) return { box: null, upM: null, dropM: null, facing: null };
  const [one, other] = [before(face, 'house', 1), before(face, 'house', -1)];
  const leans = leanOf(studio, one.turn ?? 0) - leanOf(studio, other.turn ?? 0);
  if (Math.abs(leans) > LEANS) {
    return { box: null, upM: null, dropM: null, facing: leans > 0 ? one : other };
  }
  const wider = acrossOf(studio, one.turn ?? 0) - acrossOf(studio, other.turn ?? 0);
  const wide = window.innerWidth > window.innerHeight;
  return { box: null, upM: null, dropM: null, facing: wider >= 0 === wide ? one : other };
}

/** The points a card is about, in the room over it. */
function pointsFrame(points: readonly ModelPoint[], room: number, facing: Facing | null) {
  if (points.length === 0) return null;
  const ups = points.map(({ up }) => up);
  const upM = Math.max(...ups);
  return { box: boxRound(points, room), upM, dropM: upM - Math.min(...ups), facing };
}

function frameOf(studio: StudioScreen, foot: WiringFootShown, fromNear: boolean): Frame | null {
  const { wiringDrawn, panelsDrawn } = studio;
  const look = LOOKS[foot.kind];
  const face = faceOf(studio);
  const points = (what: 'string' | 'free' | 'cable') =>
    wiringPointsOf(wiringDrawn, panelsDrawn.rows, what);
  // Seen from before a wall nothing of a roof shows: the camera goes up over it first.
  const over = fromNear ? OVER_ROOFS : null;
  switch (look) {
    case 'near':
      return nearFrame(studio, foot.kind === 'box' ? foot.box.box : null);
    case 'move':
      return {
        box: null,
        upM: null,
        dropM: null,
        facing: face === null ? null : before(face, 'move'),
      };
    case 'cable':
      return pointsFrame(points(look), PANELS_ROOM_M, face === null ? over : before(face, 'house'));
    case 'string':
    case 'free':
      return pointsFrame(points(look), PANELS_ROOM_M, over);
    case 'pits':
      return pointsFrame(
        wiringDrawn.pits.map(({ at }) => ({ ...at, up: 0 })),
        PITS_ROOM_M,
        OVER_ROOFS,
      );
    case 'roof':
      return { box: null, upM: null, dropM: null, facing: OVER_ROOFS };
    default:
      return null;
  }
}

/** What names a card's own place: a string with more panels is the same one, a cable the next one. */
function keyOf(foot: WiringFootShown | null): string | null {
  if (foot === null || LOOKS[foot.kind] === undefined) return null;
  if (foot.kind === 'string') return `string:${foot.string.id}`;
  if (foot.kind === 'box') return `box:${foot.box.box}`;
  return foot.kind;
}

/** The step keeps one thing in view itself: the house is not framed for the card then. */
export const wiringKeepsOne = (studio: StudioScreen): boolean =>
  studio.step === 'wiring' && keyOf(studio.wiring.foot) !== null;

interface Held {
  /** The card's place, or the house's; `null` once the card closed. */
  readonly key: string | null;
  readonly frame: WiringFrame | null;
  /** The house from the inverter's side: as the step came in hand, and as it went to another wall. */
  readonly house: WiringFrame | null;
  /** The last card stood close to a wall. */
  readonly near: boolean;
  /** The thing in hand stands at the studio's own place for it. */
  readonly home: boolean;
}

const NOTHING: Held = { key: null, frame: null, house: null, near: false, home: false };

/** The inverters of an open card got another place: other ones, or their cable came later. */
function stepped({ near, frame }: Held, studio: StudioScreen, foot: WiringFootShown): boolean {
  const [was, now] = [frame?.box, near ? frameOf(studio, foot, true)?.box : null];
  if (!was || !now) return false;
  const sides = ['west', 'east', 'south', 'north'] as const;
  return sides.some((side) => Math.abs(now[side] - was[side]) > STEPPED_M);
}

/** The frame of the card at the foot: a new one as it opens, and as its thing stands at another place. */
function heldOfCard(held: Held, studio: StudioScreen, foot: WiringFootShown, key: string): Held {
  // Put back, it may stand on a wall that is out of sight: the camera goes to it once more.
  const home = foot.kind === 'move' && !foot.move.back;
  if (held.key === key && (held.home || !home) && !stepped(held, studio, foot)) {
    return held.home === home ? held : { ...held, home };
  }
  const found = frameOf(studio, foot, held.near);
  if (found === null) return held;
  const near = LOOKS[foot.kind] === 'near';
  return { ...held, key, frame: { ask: {}, ...found }, near, home };
}

/** The house once its card closed: seen from the inverter's new side where it went to another wall. */
function heldClosed(held: Held, studio: StudioScreen): Held {
  const closed = { ...held, key: null, near: false, home: false };
  const [was, now] = [held.house?.facing?.turn ?? null, houseFrame(studio)];
  const turn = now.facing?.turn ?? null;
  if (was === null || turn === null || Math.cos(turn - was) > SAME_SIDE) return closed;
  const house = { ask: {}, ...now };
  return { ...closed, frame: house, house };
}

/** What is held next, `held` itself where nothing changes. */
function heldNext(held: Held, studio: StudioScreen): Held {
  const { step, view, wiring, wiringDrawn } = studio;
  if (step !== 'wiring') return held.frame === null ? held : NOTHING;
  if (view === 'top') return held;
  const { foot } = wiring;
  const key = keyOf(foot);
  if (key !== null && foot !== null) return heldOfCard(held, studio, foot, key);
  // The house itself, once: as the first offer or the saved wiring comes to be seen.
  if (held.house === null && wiringDrawn.boxes.length > 0) {
    const house = { ask: {}, ...houseFrame(studio) };
    return { ...NOTHING, frame: house, house };
  }
  return held.key === null ? held : heldClosed(held, studio);
}

/** The step's frames as the canvas takes them. */
interface WiringFrames {
  /** The camera goes to it. */
  readonly goes: WiringFrame | null;
  /** A string seen already: a view that is the person's own only slides to it, at its own zoom. */
  readonly room: WiringFrame | null;
  /** The whole house from its own side, for every other frame of the step. */
  readonly house: Frame;
}

const NO_FRAME: Frame = { box: null, upM: null, dropM: null, facing: null };

/** The step's own frame while it is the newest ask, else the house from its side; the same one while it stays. */
export const wiredFrameOf = ({ goes, room, house }: WiringFrames, on: object | null): Frame =>
  [goes, room].find((each) => each !== null && each.ask === on) ?? house;

/** What the camera frames, looked at from the frame's side and down to its foot. */
export function wiredFitOf(fit: SceneFit | null, { box, dropM, facing }: Frame): SceneFit | null {
  if (fit === null) return null;
  return { ...fit, ...(facing && { facing }), ...(box !== null && dropM !== null && { dropM }) };
}

/**
 * The frame a card at the foot asks for as it opens, and the house from the inverter's side as the step
 * comes in hand. A frame stays after its card closes, so an older one never flies the view back; it goes
 * with the step. The flat view turns nowhere.
 */
export function useWiringFrames(studio: StudioScreen): WiringFrames {
  const [held, setHeld] = useState<Held>(NOTHING);
  const next = heldNext(held, studio);
  if (next !== held) setHeld(next);
  const { frame, house } = held;
  const turns = frame === null || frame.box === null || frame.facing !== null;
  return {
    goes: turns ? frame : null,
    room: turns ? null : frame,
    house: house ?? NO_FRAME,
  };
}

/**
 * The view from before a card went close to its own place comes back as the last such card closes; a
 * person who moved the view meanwhile keeps their own.
 */
export function useWiringViewKept(
  studio: StudioScreen,
  { goes, house }: WiringFrames,
  ownView: OwnView,
): FrameKept {
  const which = wiringKeepsOne(studio) ? 'one' : null;
  const part = useMemo(() => (which === null ? null : { which }), [which]);
  const moved = useMovedSince(ownView, which);
  // The inverter went to another wall: the house from there is what comes next.
  return useCardKept(part, studio.step !== 'wiring' || goes === house || moved());
}
