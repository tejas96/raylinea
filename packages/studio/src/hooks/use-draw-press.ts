'use client';
import { deletesPickedRoof, type StudioScreen, typesText } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
} from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import type { WiringMarksHandle } from '../components/wiring-marks-handle';
import { livesIn3d } from '../constants';
import { pointerScaleAt, pressMoved } from '../snap-reach';
import { type Finger, replayDown } from './finger-replay';
import { keyFieldOf, keyOverPage, keysOwnedAt } from './key-field';
import { sightsNear, sightThrough } from './map-sights';
import { measureKey, useMeasurePress } from './measure-press';
import { objectsTookTap, useObjectsMiddleAim, withObjectsHover } from './objects-hover';
import { useModelDrags } from './rows-press';
import { wiringKey } from './wiring-keys';

/** The desktop's own Undo and Redo: ⌘Z or Ctrl+Z, ⇧⌘Z or Ctrl+Y; as the buttons, idle when they rest. */
function historyKey(
  event: KeyboardEvent,
  can: { readonly undo: boolean; readonly redo: boolean },
  moves: StudioScreen['moves'],
): void {
  const key = event.key.toLowerCase();
  if (!(event.metaKey || event.ctrlKey) || (key !== 'z' && key !== 'y')) return;
  event.preventDefault();
  const redo = key === 'y' || event.shiftKey;
  if (redo && can.redo) moves.redo();
  if (!redo && can.undo) moves.undo();
}

/**
 * The desktop's roof keys, in the Roof step with nothing in hand: R opens or closes Roofs for anyone once a roof
 * stands; for an editor D draws another roof in one press, and Delete takes away what is picked in the
 * top view: the stairs, a line or a corner, else the roof with what stands on it. While the picture is lined up or a corner matched, none.
 */
function roofKey(event: KeyboardEvent, studio: StudioScreen): void {
  if (studio.step !== 'roof' || studio.lineUp.sheet.open) return;
  if (studio.roofStep.kind !== 'idle' || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'r' && studio.roofList.rows.length > 0) {
    event.preventDefault();
    studio.moves.tapRoofs();
  }
  if (studio.editing.kind !== 'editor') return;
  // D is the pencil's press: whatever panel is open (Roofs) closes, and drawing starts at once.
  if (key === 'd') {
    event.preventDefault();
    studio.moves.tapPencil();
  }
  if (deletesPickedRoof(event.key) && studio.view === 'top') {
    event.preventDefault();
    studio.moves.deletePicked();
  }
}

/** A key pressed over the studio: Backspace and Enter while drawing, Undo and Redo, and Esc. */
function drawKey(
  event: KeyboardEvent,
  studio: StudioScreen,
  can: { readonly close: boolean; readonly undo: boolean; readonly redo: boolean },
): void {
  const { roofStep, moves } = studio;
  // Backspace and Undo typed into a text field, or in what opens over the page, are its own; on a
  // slider or a switch of the studio they are the studio's.
  const target = event.target;
  const typing = typesText(keyFieldOf(target)) || keyOverPage(target);
  if (studio.measure.on) {
    measureKey(event, studio, typing);
    return;
  }
  if (event.key === 'Backspace' && roofStep.kind === 'drawing' && !typing) {
    event.preventDefault();
    moves.undo();
  }
  // Enter is Close shape while drawing, as it is the main act; on a control it is the control's.
  const control = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  if (event.key === 'Enter' && can.close && !control && !(target instanceof HTMLButtonElement)) {
    event.preventDefault();
    moves.close();
  }
  if (!typing) historyKey(event, can, moves);
  // A key typed in a field, a menu or a sheet is that part's own.
  if (!typing && !keysOwnedAt(target)) {
    roofKey(event, studio);
    wiringKey(event, studio);
  }
  // Esc is the phone's system back: the top thing open closes.
  // A part that took the Esc itself (a card, a field, a dialog) has had it; one Esc goes back once.
  if (event.key === 'Escape' && !event.defaultPrevented && moves.back()) event.preventDefault();
}

/**
 * The web's press on the map (a platform adapter): a tap places a corner while
 * drawing, or lets a picked corner go; a drag is the camera's. On a phone, while drawing, a finger
 * aims from the moment it lands, with the loupe — held still or slid at once — and places on lift;
 * two fingers move the map, and place nothing. A mouse shows the spot as it moves. Esc puts back
 * what is in hand; R opens Roofs, D draws another roof and Delete takes away what is picked.
 */
export function useDrawPress(
  studio: StudioScreen,
  drive: RefObject<StudioDrive | null>,
  /** A tap on the map, at its point on the page, whatever else it does. */
  onTapAt: (x: number, y: number) => void,
  wiringMarks: RefObject<WiringMarksHandle | null>,
) {
  const { moves, roofStep } = studio;
  const drawing = roofStep.kind === 'drawing';
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // The fingers down on the map while drawing; a second one makes the press the map's.
  const fingers = useRef(new Map<number, Finger>());
  const pinched = useRef(false);
  const [aim, setAim] = useState<{ x: number; y: number } | null>(null);
  const drags = useModelDrags(studio, drive, wiringMarks, setAim);
  // Measure, in every step and view, takes the presses first while it runs (owner 2026-12-11).
  const measure = useMeasurePress(studio, drive);
  useObjectsMiddleAim(studio, drive);
  // While drawing, a spot near the plan lies on its corner or its line.
  const magnet = studio.bar?.kind === 'drawing' && studio.bar.magnet;
  const groundAt = (x: number, y: number): GroundPoint | null => {
    const at = drive.current?.groundAt(x, y, 0) ?? null;
    return drawing ? studio.ownMoves.snapSpot(at, magnet) : at;
  };
  const stopAiming = () => {
    drive.current?.hold(false);
    setAim(null);
  };
  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    fingers.current.delete(event.pointerId);
    if (fingers.current.size === 0) pinched.current = false;
  };
  // Before the camera hears it: the first finger while drawing holds the map still under it; a
  // second gives the map back, with both fingers, to pinch and pan.
  const onPointerDownCapture = (event: PointerEvent<HTMLDivElement>) => {
    if (measure.down(event) || drags.down(event)) return;
    if (!event.nativeEvent.isTrusted || !drawing || event.pointerType === 'mouse') return;
    // The first finger of a new touch: a finger that lifted off the map was never heard going.
    if (event.isPrimary) {
      fingers.current.clear();
      pinched.current = false;
    }
    const [first] = fingers.current.values();
    fingers.current.set(event.pointerId, {
      id: event.pointerId,
      target: event.target,
      x: event.clientX,
      y: event.clientY,
    });
    if (first === undefined) {
      drive.current?.hold(true);
      return;
    }
    if (pinched.current) return;
    pinched.current = true;
    stopAiming();
    replayDown(first);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // The first finger given again to the camera is the camera's alone.
    if (!event.nativeEvent.isTrusted) return;
    if (pinched.current) return;
    // Only the main button taps: right and middle clicks place no corner and open no sheet.
    if (event.pointerType === 'mouse' && event.button !== 0) {
      press.current = null;
      return;
    }
    press.current = { x: event.clientX, y: event.clientY, moved: false };
    if (!drawing || event.pointerType === 'mouse') return;
    // A finger aims from the moment it lands: a slide started at once still places on lift.
    const { clientX: x, clientY: y } = event;
    setAim({ x, y });
    moves.hover(groundAt(x, y), pointerScaleAt(drive.current, x, y, true));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (measure.move(event) || drags.move(event) || pinched.current) return;
    const held = press.current;
    if (held !== null && pressMoved(held, event)) {
      held.moved = true;
    }
    if (!drawing) return;
    if (aim !== null) setAim({ x: event.clientX, y: event.clientY });
    const hovering = aim !== null || (event.pointerType === 'mouse' && event.buttons === 0);
    if (hovering) {
      const { clientX: x, clientY: y } = event;
      moves.hover(
        groundAt(x, y),
        pointerScaleAt(drive.current, x, y, event.pointerType !== 'mouse'),
      );
    }
  };
  /** Measure takes every tap while it runs, and the Wiring step every tap on the house. */
  const tapTaken = (event: PointerEvent<HTMLDivElement>) =>
    measure.tap(event) || drags.wiringTap(event);
  /** A tap that was no drag: Measure's first, then a thing's, then the map's. */
  const onTap = (event: PointerEvent<HTMLDivElement>) => {
    const { clientX: x, clientY: y } = event;
    const touch = event.pointerType !== 'mouse';
    if (tapTaken(event)) return;
    if (!drawing && objectsTookTap(studio, drive, x, y, touch)) return;
    // The Panels step takes every tap on the model too: a roof's sheet is the Roof step's.
    const near = () => sightsNear(drive, x, y, touch);
    const scale = pointerScaleAt(drive.current, x, y, touch);
    if (!drawing && studio.panels.moves.tapAt(sightThrough(drive, x, y), near(), scale)) return;
    if (!drawing) onTapAt(x, y);
    // In 3D a tap is the roofs' own (their sheet): the ground under it is not what was tapped. A step
    // that lives in 3D picks no roof in either view (`useMapTap`).
    const at = studio.view === 'top' && !livesIn3d(studio.step) ? groundAt(x, y) : null;
    if (at !== null) moves.tap(at, scale);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (measure.up(event) || drags.up(event)) {
      press.current = null;
      return;
    }
    const wasPinched = pinched.current;
    letGo(event);
    const held = press.current;
    press.current = null;
    const aimed = aim !== null;
    stopAiming();
    // Two fingers moved the map: nothing is placed when they lift.
    if (!wasPinched && held !== null && (!held.moved || aimed)) onTap(event);
  };
  // Esc puts back what is in hand: the draft (one Undo takes it up again), the length in the box, a
  // drag, a picked corner. Backspace takes the
  // last corner off while drawing. Alt held draws free for a moment: the magnet rests until it is
  // let go, or the window loses it.
  const canClose = studio.bar?.kind === 'drawing' && studio.bar.canClose;
  const { canUndo, canRedo } = studio;
  // The keys read the studio as last drawn, so the window's listeners are added once, never on
  // every render a move makes.
  const keyed = useRef({ studio, can: { close: canClose, undo: canUndo, redo: canRedo } });
  useInsertionEffect(() => {
    keyed.current = { studio, can: { close: canClose, undo: canUndo, redo: canRedo } };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const now = keyed.current;
      if (event.key === 'Alt') now.studio.moves.drawFree(event.type === 'keydown');
      if (event.type === 'keydown') drawKey(event, now.studio, now.can);
    };
    const onBlur = () => keyed.current.studio.moves.drawFree(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    measure.leave(event);
    if (drawing && event.pointerType === 'mouse') moves.hover(null);
  };
  // While a kind waits to be placed, the pointer carries its glass copy.
  const handlers = withObjectsHover(studio, drive, {
    onPointerDownCapture,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: (event?: PointerEvent<HTMLDivElement>) => {
      measure.cancel();
      drags.cancel(event);
      fingers.current.clear();
      pinched.current = false;
      press.current = null;
      stopAiming();
    },
    onPointerLeave,
  });
  return {
    aim,
    /** A drag on a roof mark aims too: its finger shows the loupe. */
    aimAt: setAim,
    handlers,
  };
}
