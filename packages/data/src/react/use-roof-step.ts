'use client';
import {
  entryOf,
  type History,
  historyAfter,
  KEY_MOVE_M,
  KEY_TURN_DEGREES,
  type LengthEntry,
  type MeasurementSystem,
  magnetOf,
  type PictureStamp,
  ROOF_STEP_START,
  type RoofFacts,
  type RoofStepEvent,
  type RoofStepState,
  roofMiddle,
  roofStepAfter,
  roofStepShown,
  roofsOnPlan,
  STUDIO_HELPERS,
  type StudioDocument,
  type StudioHelper,
} from '@raylinea/domain';
import { parapetInsidesOf } from '@raylinea/domain/studio-kernel';
import { type RefObject, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { aKey } from '../client/creation-key';
import { lengthKeeper, pointerMoves } from './roof-step-pointer';
import type { ClosingWith, LineActs, RoofMoves } from './roof-step-view';
import { roofShownPartsOf, roofStepViewOf } from './roof-step-view-of';
import { useSameData } from './same-data';
import { useNumberEntry, useUnitsFollow } from './size-card';
import { type StudioPicture, tracedOnOf } from './studio-document-state';

export type { RoofMoves, RoofStepView, SizeCardView } from './roof-step-view';

/**
 * The roof step's state and moves: the reducer's state, each event
 * run over the design as it stands, and an act that ends committed as one change. The studio's
 * own hook holds the history and the save; this one only asks it to change.
 */
export function useRoofStep({
  document,
  latest,
  change,
  editable,
  units,
  picture,
  stamp,
  helpersOff,
  setHelpersOff,
  helpersRefused,
  startHeightM,
  facts,
  typedStart,
  planOutlines,
  closingOf,
  lineActsOf,
}: {
  /** The design as it stands, as the screen last drew it. */
  document: StudioDocument | null;
  latest: RefObject<History<StudioDocument> | null>;
  change: (next: History<StudioDocument>) => void;
  editable: boolean;
  units: MeasurementSystem;
  picture: StudioPicture;
  /** The picture the first roof keeps (`drawnStampOf`). */
  stamp: PictureStamp | null;
  /**
   * The helpers the person turned off, as their account holds them: any one off is the magnet off
   * (`magnetOf`), and turning it off writes them all.
   */
  helpersOff: readonly string[];
  setHelpersOff: (off: readonly StudioHelper[]) => void;
  helpersRefused: boolean;
  /** The height a roof on the ground starts at: the market's plinth and one storey. */
  startHeightM: number;
  /** The market's roof facts: the height a roof of each kind starts at. */
  facts: RoofFacts;
  /** The market's start size for a typed roof. */
  typedStart: { readonly length: number; readonly width: number };
  /** The laid plan's closed outlines, in its own units: a roof made from one is sized with it. */
  planOutlines: readonly (readonly number[])[];
  /** What a close carries, asked of the kernel: a roof's place, or a face closed onto roof `faces`. */
  closingOf: (document: StudioDocument, faces: number | undefined) => ClosingWith;
  /** What lines on a roof carry, asked of the kernel on the design as it stands. */
  lineActsOf: (document: StudioDocument) => LineActs;
}) {
  const [roofStep, setRoofStep] = useState<RoofStepState>(ROOF_STEP_START);
  const [free, setFree] = useState(false);
  /** The magnet last asked for, so a second tap before the redraw flips from it. */
  const askedOn = useRef<boolean | null>(null);
  // The account answered — kept or refused: the pick it holds is the one to flip from again.
  // Compared by what it holds: an account with none is a new empty list on each render.
  const held = helpersOff.join(',');
  const answered = useRef(held);
  useLayoutEffect(() => {
    if (answered.current === held) return;
    answered.current = held;
    askedOn.current = null;
  }, [held]);
  // The step a move reads when it runs; only `act` below moves it, with the step shown.
  const step = useRef(roofStep);

  useUnitsFollow(units, step, (event) => act(event));

  /** One event of the roof step: its state moves, and an act that ends commits one change. */
  const act = (event: RoofStepEvent) => {
    const at = latest.current;
    if (!editable || at === null) return;
    const outcome = roofStepAfter(step.current, event, at.present);
    step.current = outcome.state;
    setRoofStep(outcome.state);
    if (outcome.commit !== null) change(historyAfter(at, outcome.commit));
  };

  const picked = magnetOf(helpersOff, false);
  // The pick last asked for wins until the account answers: the switch already shows it.
  const magnet = (next: boolean = askedOn.current ?? picked) => next && !free;
  // The same design drawn is the same object from one render to the next: what is built from it
  // — the 3D model, the marks — is built once.
  const shown = useMemo(
    () => (document === null ? null : roofStepShown(roofStep, document, units)),
    [roofStep, document, units],
  );
  const sizing = roofStep.kind === 'sizing' ? roofStep : null;
  const numbers = useNumberEntry(roofStep);
  const numberEntry = numbers.step;
  // Built again only when what it is built from changes: a value held elsewhere (a height on its
  // slider) leaves the roof step's view — and every part that shows only it — as it was.
  const stepView = useMemo(
    () =>
      roofStepViewOf({
        ...{ roofStep, shown, document, facts, startHeightM, picked, helpersRefused },
        ...{ noPicture: picture.kind === 'none', units, sizing, numberEntry },
      }),
    [
      roofStep,
      shown,
      document,
      facts,
      startHeightM,
      picked,
      helpersRefused,
      picture.kind,
      units,
      sizing,
      numberEntry,
    ],
  );
  // What the roofs as shown decide stays through a hover; small values made anew with each move
  // keep their object while their data stays.
  const shownParts = useMemo(() => roofShownPartsOf(shown, facts), [shown, facts]);
  const heights = useSameData(shownParts.heights);
  const bar = useSameData(stepView.bar);
  const stepOff = useSameData(stepView.stepOff);
  const view = useMemo(
    () => ({ ...stepView, ...shownParts, heights, bar, stepOff }),
    [stepView, shownParts, heights, bar, stepOff],
  );

  // Close shape takes the ghost corner; a tap on the first corner closes the shape as drawn.
  const closeWith = (ghost: boolean) => {
    const design = latest.current?.present;
    if (design === undefined) return;
    act({
      kind: 'close',
      id: aKey(),
      tracedOn: tracedOnOf(picture),
      stamp,
      ghost,
      ...closingOf(design, step.current.kind === 'drawing' ? step.current.faces : undefined),
    });
  };
  const close = () => closeWith(true);

  const grid = picture.kind === 'none';
  const sizeEntry = (which: 'length' | 'width', entry: LengthEntry) =>
    act(
      which === 'length'
        ? { kind: 'type_entry', length: entry }
        : { kind: 'type_entry', width: entry },
    );

  const moves: RoofMoves = {
    // On the bare grid each corner lands on a whole metre.
    // While the sky picture is on its way, a roof would be stored as traced on none: it waits.
    draw: () => {
      if (picture.kind === 'waiting') return;
      act({
        kind: 'draw',
        magnet: magnet(),
        grid,
      });
    },
    drawFrom: (corners, thing) => {
      if (picture.kind === 'waiting') return false;
      act({ kind: 'draw', magnet: magnet(), grid, corners, thing });
      return true;
    },
    // A second tap before the redraw flips from the pick last asked for, never from a stale one.
    toggleMagnet: () => {
      const on = !(askedOn.current ?? picked);
      askedOn.current = on;
      setHelpersOff(on ? [] : STUDIO_HELPERS);
      act({ kind: 'magnet', magnet: on && !free });
    },
    retryMagnet: () => setHelpersOff(picked ? [] : STUDIO_HELPERS),
    drawFree: (next) => {
      if (next === free) return;
      setFree(next);
      act({ kind: 'magnet', magnet: !next && (askedOn.current ?? picked) });
    },
    wipe: () => act({ kind: 'wipe' }),
    deleteRoof: () => act({ kind: 'delete_roof', facts }),
    ...pointerMoves(act, step, () => closeWith(false), units),
    close,
    closeAsDrawn: () => closeWith(false),
    cancel: () => act({ kind: 'cancel' }),
    pickLength: (roof, edge) => {
      const planRoofs = document === null ? [] : roofsOnPlan(document, planOutlines);
      act({ kind: 'pick_length', roof, edge, system: units, planRoofs });
    },
    typeLength: (entry) => act({ kind: 'type', entry }),
    slideLength: (metres) => {
      const now = step.current;
      if (now.kind === 'sizing')
        act({ kind: 'type', entry: entryOf(metres, units, now.entry.measured) });
    },
    chooseNumberEntry: numbers.chooseStep,
    stepLength: (by) => act({ kind: 'step', by, system: units }),
    setLength: () => act({ kind: 'set', system: units }),
    confirmLength: (use) => act({ kind: 'confirm', use, system: units }),
    grab: (grip, at) => {
      const design = latest.current?.present;
      // A roof moved onto another pulls to the inside of its parapet, which the kernel knows.
      const insides =
        grip.kind === 'move' && design !== undefined ? parapetInsidesOf(design, facts) : undefined;
      // A line's end slides along what it sits on, which the kernel works out.
      const lineEnd =
        grip.kind === 'line_end' && design !== undefined
          ? lineActsOf(design).endMover(grip)
          : undefined;
      act({
        kind: 'grab',
        grip,
        at,
        system: units,
        magnet: magnet(),
        ...(insides === undefined ? {} : { insides }),
        ...(lineEnd === undefined ? {} : { lineEnd }),
      });
    },
    release: () => act({ kind: 'release' }),
    pickCorner: (corner) => act({ kind: 'pick_corner', corner }),
    nudgeRoof: (roof, kind, x, y) => {
      const corners = latest.current?.present.roofs[roof]?.corners;
      if (corners === undefined || (kind === 'turn' && x === 0)) return;
      const middle = roofMiddle(corners);
      const { east, north } = middle;
      if (kind === 'move') {
        act({ kind: 'grab', grip: { kind, roof }, at: middle, system: units, magnet: false });
        act({ kind: 'drag', at: { east: east + x * KEY_MOVE_M, north: north + y * KEY_MOVE_M } });
      } else {
        // Right turns clockwise, left anticlockwise, one degree a press.
        const turn = (-x * KEY_TURN_DEGREES * Math.PI) / 180;
        const at = { east: east + 1, north };
        act({ kind: 'grab', grip: { kind, roof }, at, system: units, magnet: false });
        act({ kind: 'drag', at: { east: east + Math.cos(turn), north: north + Math.sin(turn) } });
      }
      act({ kind: 'release' });
    },
    removeCorner: () => act({ kind: 'remove_corner' }),
    finishLine: () => {
      const design = latest.current?.present;
      if (design !== undefined) act({ kind: 'finish_line', finish: lineActsOf(design).finish });
    },
    pickLine: (line) => act({ kind: 'pick_line', line }),
    makeRound: (roof) => act({ kind: 'make_round', roof }),
    removeLine: () => {
      const design = latest.current?.present;
      if (design !== undefined) act({ kind: 'remove_line', removed: lineActsOf(design).removed });
    },
    // A face turned by its arrow is one change, as a pick in its sheet is.
    turnFace: (roof, face) => {
      const at = latest.current;
      if (!editable || at === null) return;
      const turned = lineActsOf(at.present).turned(roof, face);
      if (turned !== at.present) change(historyAfter(at, turned));
    },
    typeSize: () => {
      if (picture.kind !== 'waiting') act({ kind: 'type_size', start: typedStart, system: units });
    },
    typeSizeEntry: sizeEntry,
    slideSize: (which, metres) => sizeEntry(which, entryOf(metres, units, false)),
    typeSizePair: (text) => act({ kind: 'type_pair', text }),
    placeRoof: () => act({ kind: 'place', id: aKey(), stamp, system: units }),
  };
  const startFaces = (roof: number) => act({ kind: 'draw_faces', roof, magnet: magnet() });
  // The magnet as it works now (resting while Alt is held); startFaces: draw roof `roof`'s faces.
  const { numbersNow } = numbers;
  const keepLength = lengthKeeper(act, step, units, editable);
  return { view, moves, step, act, magnetNow: () => magnet(), startFaces, numbersNow, keepLength };
}
