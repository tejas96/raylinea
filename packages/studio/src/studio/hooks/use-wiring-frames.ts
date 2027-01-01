'use client';
import type { StudioScreen, WiringFootShown } from '@raylinea/data/react';
import { useMemo, useState } from 'react';
import type { GroundBox, SceneFit } from '../components/camera-poses';
import type { FrameKept, Reveal } from '../components/camera-reveal';
import { hidesIts } from '../components/wiring-facing';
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
/** What stands this much farther out than the house was framed is out of the picture. */
const OUT_M = 2;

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
  /** The card whose wall the view still stands close to; `null` once the house was framed. */
  readonly near: string | null;
  /** The thing in hand stands at the studio's own place for it. */
  readonly home: boolean;
  /** The wiring as the house was last looked at. */
  readonly drawn: StudioScreen['wiringDrawn'] | null;
}

const NOTHING: Held = {
  ...{ key: null, frame: null, house: null, near: null, home: false },
  drawn: null,
};

/** The inverters of an open card got another place: other ones, or their cable came later. */
function stepped({ near, frame }: Held, studio: StudioScreen, foot: WiringFootShown): boolean {
  const [was, now] = [frame?.box, near === null ? null : frameOf(studio, foot, true)?.box];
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
  const found = frameOf(studio, foot, held.near !== null);
  if (found === null) return held;
  const near = looksNear(foot) ? key : null;
  return { ...held, key, frame: { ask: {}, ...found }, near, home };
}

/** The cards of inverters: of one by its id, or of all of them. */
const OF_INVERTERS: ReadonlySet<string> = new Set(['box', 'boxes', 'board', 'remove']);

/** The inverters a card was about are gone: its wall has nothing more to show. */
function wentAway(card: string | null, { wiringDrawn: { boxes } }: StudioScreen): boolean {
  const [kind = '', box] = card?.split(':') ?? [];
  if (!OF_INVERTERS.has(kind)) return false;
  return box === undefined ? boxes.length === 0 : !boxes.some(({ id }) => id === box);
}

/**
 * The house is seen from another side than it was framed from: from another wall's, or from the other corner
 * of the same wall, where the inverter went out of sight behind the house.
 */
function isTurned({ house }: Held, { facing: now }: Frame, studio: StudioScreen): boolean {
  const was = house?.facing;
  if (!was || !now || was.turn === null || now.turn === null || was.turn === now.turn) return false;
  if (Math.cos(now.turn - was.turn) <= SAME_SIDE) return true;
  return hidesIts(studio, was) && !hidesIts(studio, now);
}

/** Something of the wiring stands out of the house as it was framed. */
function isOut({ house }: Held, { box: now }: Frame): boolean {
  const was = house?.box ?? null;
  if (was === null || now === null) return false;
  const wide = now.west < was.west - OUT_M || now.east > was.east + OUT_M;
  return wide || now.south < was.south - OUT_M || now.north > was.north + OUT_M;
}

const heldAnew = (held: Held, { wiringDrawn: drawn }: StudioScreen, now: Frame): Held => {
  const house = { ask: {}, ...now };
  return { ...held, key: null, home: false, near: null, frame: house, house, drawn };
};

/** The house once its card closed: from the inverter's new side where it went to another wall, or went away. */
function heldClosed(held: Held, studio: StudioScreen): Held {
  const now = houseFrame(studio);
  if (isTurned(held, now, studio) || held.key === 'offer' || wentAway(held.near, studio)) {
    return heldAnew(held, studio, now);
  }
  // The view still stands close to that wall until the house or another card is framed. What a person put
  // farther out by hand is where they look already.
  const house = held.house === null ? null : { ...held.house, box: now.box };
  return { ...held, key: null, home: false, house, drawn: studio.wiringDrawn };
}

/**
 * With no card over the house another offer or *Undo* moves what stands: it is framed anew where that went to
 * another wall, or out of the picture.
 */
function heldBare(held: Held, studio: StudioScreen): Held {
  if (held.drawn === studio.wiringDrawn || !isSeen(studio)) return held;
  const now = houseFrame(studio);
  if (isTurned(held, now, studio) || isOut(held, now)) return heldAnew(held, studio, now);
  return { ...held, drawn: studio.wiringDrawn };
}

/**
 * The wiring is drawn: its inverters are; where small ones stand alone, its lines, and of an offer the meter
 * too, which says from which side the house is seen.
 */
function isSeen({ wiringDrawn: { boxes, strings, things }, wiring, document }: StudioScreen) {
  if (boxes.length > 0) return true;
  if (wiring.foot?.kind === 'offer') {
    return wiring.foot.offer.figures?.strings === 0 && things.length > 0;
  }
  return strings.length > 0 && document?.wiring?.boxes.length === 0;
}

/** What is held next, `held` itself where nothing changes. */
function heldNext(held: Held, studio: StudioScreen): Held {
  const { step, view, wiring } = studio;
  if (step !== 'wiring') return held.frame === null ? held : NOTHING;
  if (view === 'top') return held;
  const { foot } = wiring;
  const key = keyOf(studio);
  if (key !== null && foot !== null) return heldOfCard(held, studio, foot, key);
  // The house itself, once: as the first offer or the saved wiring comes to be seen.
  if (held.house === null && isSeen(studio)) {
    return heldAnew(NOTHING, studio, houseFrame(studio));
  }
  // Another card may have come between: the inverter went away in that one.
  const stays = held.key === null && (foot !== null || !wentAway(held.near, studio));
  if (!stays) return heldClosed(held, studio);
  return foot === null || foot.kind === 'offer' ? heldBare(held, studio) : held;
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

/**
 * The step's own frame while it is the newest ask, or `place`, a line of the signs; else the house from its side.
 * The same one while it stays.
 */
export const wiredFrameOf = (
  { goes, room, house }: WiringFrames,
  place: WiringFrame | null,
  on: object | null,
): Frame => [goes, room, place].find((each) => each !== null && each.ask === on) ?? house;

/** What the camera frames, looked at from the frame's side and down to its foot. */
export function wiredFitOf(
  fit: SceneFit | null,
  { box, dropM, facing, whole, round }: Frame,
): SceneFit | null {
  if (fit === null) return null;
  const side = { ...fit, ...(facing && { facing }) };
  if (box === null || dropM === null) return side;
  const tops =
    round?.map(({ up: upM, ...at }) => ({ ...at, upM })) ??
    (whole ? cornersOf(box, fit.upM ?? 0, dropM) : null);
  return { ...side, dropM, ...(tops && { tops }) };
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

/** The cards over the wiring, and the step's frame as the first of them opened. */
interface Opened {
  readonly which: 'one' | null;
  readonly goes: WiringFrame | null;
}
const NONE_OPENED: Opened = { which: null, goes: null };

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
  const [opened, setOpened] = useState<Opened>(NONE_OPENED);
  if (which !== opened.which) setOpened({ which, goes: which === null ? opened.goes : goes });
  // The inverter went to another wall meanwhile: the house from there is what comes next.
  const turned = goes === house && goes !== opened.goes;
  return useCardKept(part, studio.step !== 'wiring' || turned || moved());
}
