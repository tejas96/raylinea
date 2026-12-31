'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { steelBarsNear } from '@raylinea/data/react/studio';
import type { GroundPoint } from '@raylinea/domain';
import { type PointerEvent, type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import { keyForScene } from './key-field';
import { sightThrough } from './map-sights';
import { type LegPullHeld, legHeld, onPageAway } from './steel-leg-held';

/**
 * A finger on the picked leg: a press on it takes its line, the
 * camera holds still, and the first 8 px choose the way — along the row the line goes with both legs
 * and the rafter, front or back only that foot slides along its rafter. One release keeps it, one Undo
 * step. While legs are placed, a tap puts them where the ghost stands; the camera still turns. Delete
 * takes the picked leg out, Enter lets it go or drops the ghost, Esc puts a pull back; so does a call
 * or a notice that takes the page away mid-pull.
 */

/** The first this many pixels choose the way the pull goes. */
const CHOOSE_PX = 8;
/** A press that moves less than this is a tap. */
const TAP_PX = 6;

type LegStudio = Pick<StudioScreen, 'steel' | 'measure' | 'steelDrawn'>;

interface Press {
  readonly kind: 'pull' | 'place';
  readonly x: number;
  readonly y: number;
  readonly pointer: number;
  /** The floor under the finger as the pull began, at the foot's height. */
  readonly from: GroundPoint | null;
  moved: boolean;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A press of the first finger or the main button, as a person made it. */
const firstPress = (event: PointerEvent<HTMLDivElement>): boolean =>
  event.nativeEvent.isTrusted && event.button === 0 && event.isPrimary;

/** A press that takes a leg: the camera holds still, the page keeps the pointer, the arrows move it. */
function takeHold(event: PointerEvent<HTMLDivElement>, drive: RefObject<StudioDrive | null>) {
  // A finger held still never picks the page's words.
  event.preventDefault();
  const scene = event.currentTarget.closest('.hg-studio');
  scene?.querySelector<HTMLElement>('.hg-studio-scene')?.focus({ preventScroll: true });
  drive.current?.hold(true);
  event.currentTarget.setPointerCapture(event.pointerId);
}

/** Delete takes the picked leg out, Enter drops the ghost or lets the leg go; `false` for any other key. */
function keyActed(key: string, studio: LegStudio): boolean {
  const { steel } = studio;
  const { legs } = steel;
  if (!steel.here) return false;
  const ghost = legHeld.now().ghost;
  if (key === 'Enter' && legs.placing !== null && ghost !== null) legs.moves.placeAt(ghost);
  else if (key === 'Enter' && legs.acts !== null) steel.moves.pickPart(null);
  else if ((key === 'Delete' || key === 'Backspace') && legs.acts?.out === true)
    legs.moves.takeOut();
  else return false;
  return true;
}

/**
 * A pull with the finger moved from one place of the floor to another: along the row, or the foot along
 * its rafter, chosen once the finger has gone `chosen` far, inside where the leg may go.
 */
function pulledTo(
  now: LegPullHeld,
  from: GroundPoint,
  at: GroundPoint,
  chosen: boolean,
): LegPullHeld | null {
  const { facts } = now;
  const over = [at.east - from.east, at.north - from.north] as const;
  const along = over[0] * facts.along[0] + over[1] * facts.along[1];
  const upFlat = Math.hypot(facts.up[0], facts.up[1]) || 1;
  const across = (over[0] * facts.up[0] + over[1] * facts.up[1]) / upFlat;
  const along1st = facts.end === 'top' || Math.abs(along) >= Math.abs(across);
  const way = now.way ?? (chosen ? (along1st ? 'along' : 'slide') : null);
  if (way === null) return null;
  const by =
    way === 'along'
      ? clamp(along, facts.alongMin, facts.alongMax)
      : clamp(across / facts.flat, facts.slideMin, facts.slideMax);
  return { way, by, facts };
}

export function useSteelLegPress(studio: LegStudio, drive: RefObject<StudioDrive | null>) {
  const press = useRef<Press | null>(null);
  const { steel } = studio;
  const { legs } = steel;
  const placing = steel.here && legs.placing !== null;
  const letGo = () => {
    press.current = null;
    drive.current?.hold(false);
  };
  /** A pull put back: nothing is saved. */
  const putBack = () => {
    if (press.current?.kind === 'pull') letGo();
    legHeld.set({ pull: null });
  };
  const ghostAt = (x: number, y: number) =>
    legHeld.set({ ghost: legs.moves.placeFind(sightThrough(drive, x, y)) });
  const latest = useRef({ studio, putBack });
  useInsertionEffect(() => {
    latest.current = { studio, putBack };
  });

  // The ghost goes with the placing; a pull goes when its leg is let go.
  useEffect(() => {
    if (!placing) legHeld.set({ ghost: null });
  }, [placing]);
  useEffect(() => {
    if (legs.pull === null) latest.current.putBack();
  }, [legs.pull]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && legHeld.now().pull !== null) {
        event.preventDefault();
        event.stopPropagation();
        latest.current.putBack();
        return;
      }
      // Enter on a focused *Undo* is Undo's, Delete on a slider's − is the slider's: only a key the
      // 3D may take acts on the leg.
      if (!keyForScene(event)) return;
      if (keyActed(event.key, latest.current.studio)) event.preventDefault();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    // A call, a notice or another app takes the page away: what was pulled goes back.
    const away = onPageAway(() => latest.current.putBack());
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      away();
    };
  }, []);

  /** Whether a press lies on the picked leg: the bar within a finger of it, by the maths on the screen. */
  const onPickedLeg = (event: PointerEvent<HTMLDivElement>): boolean => {
    const { pull } = legs;
    const made = studio.steelDrawn.made;
    const screen = legHeld.projector();
    if (pull === null || made === null || screen === null) return false;
    const box = event.currentTarget.getBoundingClientRect();
    const at = { x: event.clientX - box.left, y: event.clientY - box.top };
    return steelBarsNear(made, (east, north, up) => screen(east, up, -north), at).includes(
      pull.legBar,
    );
  };
  /** The pull as far as the finger is, inside where the leg may go. */
  const pullTo = (held: Press, x: number, y: number) => {
    const now = legHeld.now().pull;
    const at = drive.current?.groundAt(x, y, now?.facts.base[2] ?? 0) ?? null;
    if (now === null || held.from === null || at === null) return;
    const chosen = Math.hypot(x - held.x, y - held.y) > CHOOSE_PX;
    const next = pulledTo(now, held.from, at, chosen);
    if (next !== null) legHeld.set({ pull: next });
  };

  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (!steel.here || studio.measure.on || !steel.editable || !firstPress(event)) return false;
      const { clientX: x, clientY: y, pointerId: pointer } = event;
      if (placing) {
        // The camera still turns under a placing finger: only a tap drops the legs.
        press.current = { kind: 'place', x, y, pointer, from: null, moved: false };
        if (event.pointerType !== 'mouse') ghostAt(x, y);
        return true;
      }
      const { pull } = legs;
      if (pull === null || !onPickedLeg(event)) return false;
      const from = drive.current?.groundAt(x, y, pull.base[2]) ?? null;
      if (from === null) return false;
      takeHold(event, drive);
      press.current = { kind: 'pull', x, y, pointer, from, moved: false };
      legHeld.set({ pull: { way: null, by: 0, facts: pull } });
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = press.current;
      const { clientX: x, clientY: y } = event;
      const mouse = event.pointerType === 'mouse';
      // A mouse over the roof shows where the legs would go; a finger, as it moves.
      const ghosts = placing && (held === null ? mouse && event.buttons === 0 : !mouse);
      if (ghosts) ghostAt(x, y);
      if (held === null || event.pointerId !== held.pointer) return false;
      if (Math.hypot(x - held.x, y - held.y) > TAP_PX) held.moved = true;
      if (held.kind === 'place') return false;
      pullTo(held, x, y);
      return true;
    },
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = press.current;
      if (held === null) return false;
      if (event.pointerId !== held.pointer) return true;
      if (held.kind === 'place') {
        press.current = null;
        const placed = held.moved
          ? null
          : legs.moves.placeFind(sightThrough(drive, event.clientX, event.clientY));
        if (placed !== null) legs.moves.placeAt(placed);
        legHeld.set({ ghost: null });
        return !held.moved;
      }
      const now = legHeld.now().pull;
      letGo();
      legHeld.set({ pull: null });
      if (now !== null && now.way !== null && now.by !== 0) legs.moves.pulled(now.way, now.by);
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const held = press.current;
      if (held === null || (event !== undefined && event.pointerId !== held.pointer)) return;
      if (held.kind === 'place') press.current = null;
      else putBack();
    },
  };
}
