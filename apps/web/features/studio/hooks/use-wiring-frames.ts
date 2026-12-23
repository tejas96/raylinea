'use client';
import type { StudioScreen, WiringFootShown } from '@raylinea/data/react';
import { useMemo, useState } from 'react';
import type { GroundBox, SceneFit } from '../components/camera-poses';
import type { FrameKept, Reveal } from '../components/camera-reveal';
import {
  boxOf,
  type Frame,
  frameOf,
  houseFrame,
  looksAtOne,
  looksNear,
  noFrame,
  type WiringFrame,
} from '../components/wiring-framing';
import { useCardKept } from './use-card-kept';
import { type OwnView, useMovedSince } from './use-own-view';

/** The house is seen from the same side up to a quarter turn. */
const SAME_SIDE = 0.1;
/** An inverter that the app puts this much farther stands at another place. */
const STEPPED_M = 0.5;

/** What names a card's own place: a string with more panels is the same one, a cable the next one. */
function keyOf({ wiring: { foot }, wiringDrawn }: StudioScreen): string | null {
  if (foot === null || !looksAtOne(foot)) return null;
  if (foot.kind === 'string') return `string:${foot.string.id}`;
  const box = boxOf(foot);
  if (box !== null) return `${foot.kind}:${box}`;
  // The place in blue comes a moment after its bar.
  if (foot.kind === 'move' && wiringDrawn.homes.length > 0) return 'move:blue';
  return foot.kind;
}

/** The step keeps one thing in view itself: the house is not framed for the card then. */
export const wiringKeepsOne = (studio: StudioScreen): boolean =>
  studio.step === 'wiring' && keyOf(studio) !== null;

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
  const far = (one: number, other: number) => Math.abs(one - other) > STEPPED_M;
  const across = far(now.west, was.west) || far(now.east, was.east);
  return across || far(now.south, was.south) || far(now.north, was.north);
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
  const near = looksNear(foot);
  return { ...held, key, frame: { ask: {}, ...found }, near, home };
}

/** The inverter that the card was about went away with it: its wall has nothing to show. */
const wentAway = ({ key }: Held, { wiringDrawn: { boxes } }: StudioScreen): boolean =>
  key?.startsWith('remove:') === true && !boxes.some(({ id }) => key === `remove:${id}`);

/** The house once its card closed: from the inverter's new side where it went to another wall, or went away. */
function heldClosed(held: Held, studio: StudioScreen): Held {
  // The view still stands close to that wall until the house or another card is framed.
  const closed = { ...held, key: null, home: false };
  const [was, now] = [held.house?.facing?.turn ?? null, houseFrame(studio)];
  const turn = now.facing?.turn ?? null;
  const turned = was !== null && turn !== null && Math.cos(turn - was) <= SAME_SIDE;
  if (!turned && !wentAway(held, studio)) return closed;
  const house = { ask: {}, ...now };
  return { ...closed, near: false, frame: house, house };
}

/** What is held next, `held` itself where nothing changes. */
function heldNext(held: Held, studio: StudioScreen): Held {
  const { step, view, wiring, wiringDrawn } = studio;
  if (step !== 'wiring') return held.frame === null ? held : NOTHING;
  if (view === 'top') return held;
  const { foot } = wiring;
  const key = keyOf(studio);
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
  /** All panels and inverters from their own side, for every other frame of the step. */
  readonly house: Frame;
}

/** The step's own frame while it is the newest ask, else the house from its side; the same one while it stays. */
export const wiredFrameOf = ({ goes, room, house }: WiringFrames, on: object | null): Frame =>
  [goes, room].find((each) => each !== null && each.ask === on) ?? house;

/** What the camera frames, looked at from the frame's side and down to its foot. */
export function wiredFitOf(
  fit: SceneFit | null,
  { box, dropM, facing, whole }: Frame,
): SceneFit | null {
  if (fit === null) return null;
  const side = { ...fit, ...(facing && { facing }) };
  if (box === null || dropM === null) return side;
  return { ...side, dropM, ...(whole && { tops: cornersOf(box, fit.upM ?? 0, dropM) }) };
}

/** The box's corners, at its top and at its foot. */
const cornersOf = ({ west, east, south, north }: GroundBox, topM: number, dropM: number) =>
  [topM, topM - dropM].flatMap((upM) =>
    [west, east].flatMap((x) => [south, north].map((y) => ({ east: x, north: y, upM }))),
  );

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
  const turns = frame === null || frame.box === null || frame.facing !== null || frame.named;
  return {
    goes: turns ? frame : null,
    room: turns ? null : frame,
    house: house ?? noFrame,
  };
}

/** The room a thing keeps round it. */
const THING_ROOM_M = 0.6;

/**
 * A thing put at a new place comes into the room, by the smallest move: let go low on the screen, it would
 * stand behind its own bar. Nothing moves while a finger holds it, nor as *Move* opens.
 */
export function useWiringThingReveal({
  wiring: { foot },
  wiringDrawn,
}: StudioScreen): Reveal | null {
  const [held, setHeld] = useState<{ readonly key: string | null; readonly reveal: Reveal | null }>(
    REST,
  );
  if (foot?.kind !== 'move') {
    if (held !== REST) setHeld(REST);
    return null;
  }
  if (foot.move.dragged) return held.reveal;
  const at = [...wiringDrawn.boxes, ...wiringDrawn.things].find(({ picked }) => picked)?.pose
    .middle;
  if (at === undefined) return held.reveal;
  const { east, north, up } = at;
  const key = [east, north, up].map((one) => one.toFixed(1)).join();
  if (key === held.key) return held.reveal;
  const [west, south] = [east - THING_ROOM_M, north - THING_ROOM_M];
  const box = { west, south, east: east + THING_ROOM_M, north: north + THING_ROOM_M };
  const reveal = held.key === null ? null : { on: {}, box, upM: up };
  setHeld({ key, reveal });
  return reveal;
}
const REST = { key: null, reveal: null };

/** An offer takes the wiring's own place at the foot: the house is framed for it, and again after it. */
const isOffer = (foot: WiringFootShown): boolean =>
  'inOffer' in foot ? foot.inOffer : foot.kind === 'offer';

/**
 * The view from before the first card comes back as the last one closes, however many were opened from one
 * another: a list makes the house small, and what it opens goes close. A person who moved the view
 * meanwhile keeps their own.
 */
export function useWiringViewKept(
  studio: StudioScreen,
  { goes, house }: WiringFrames,
  ownView: OwnView,
): FrameKept {
  const { foot } = studio.wiring;
  const over = studio.step === 'wiring' && foot !== null && !isOffer(foot);
  const which = over ? 'one' : null;
  const part = useMemo(() => (which === null ? null : { which }), [which]);
  const moved = useMovedSince(ownView, which);
  // The inverter went to another wall: the house from there is what comes next.
  return useCardKept(part, studio.step !== 'wiring' || goes === house || moved());
}
