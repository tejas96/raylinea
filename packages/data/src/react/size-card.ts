import {
  edgeLengths,
  entryRead,
  type GroundBox,
  type GroundPoint,
  handMetres,
  LENGTH_STEP,
  lengthAlsoM,
  lengthHeld,
  lengthIsAcross,
  lengthSizesPicture,
  lengthSizesPlan,
  lengthSlide,
  type MeasurementSystem,
  type NumberEntry,
  type ObjectsStepState,
  pairOf,
  type RoofSheetView,
  type RoofStepEvent,
  type RoofStepState,
  roofArea,
  roofMiddle,
  roofsBox,
  type SizeCardArrival,
  type StudioDocument,
  type StudioView,
  sizeCardOnArrival,
  TYPED_SLIDE_MAX_M,
  TYPED_SLIDE_MIN_M,
  type TypedSize,
  tracedLength,
  typedCorners,
  typedResult,
  typedRoof,
} from '@raylinea/domain';
import { type RefObject, useEffect, useRef, useState } from 'react';
import type { SheetPart } from './roof-sheet-rows-view';
import type { RoofStepView, SizeCardView } from './roof-step-view';
import type { StudioEditing } from './studio-document-state';
import type { StudioPicture } from './studio-picture';

/**
 * Type the size's card, as the roof step's hook hands it to the screen: its
 * numbers, the dashed rectangle and why it cannot stand; and the numbers following the reader's
 * metres or feet while it is open.
 */

/** Metres or feet changed while the size card is open (from another device): its numbers follow. */
export function useUnitsFollow(
  units: MeasurementSystem,
  step: RefObject<RoofStepState>,
  act: (event: RoofStepEvent) => void,
) {
  const before = useRef(units);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `act` reads the latest state by ref
  useEffect(() => {
    const from = before.current;
    before.current = units;
    if (from !== units && step.current.kind === 'typing')
      act({ kind: 'type_units', from, to: units });
  }, [units]);
}

export function sizeCardIn(
  state: RoofStepState,
  document: StudioDocument | null,
  units: MeasurementSystem,
  numberEntry: NumberEntry,
): SizeCardView | null {
  return state.kind === 'typing' && document !== null
    ? sizeCardOf(state, document, units, numberEntry)
    : null;
}

/** The length box while one length is in hand: the picture's length, the typed one, and the slider's ends. */
export function lengthBoxIn(
  state: RoofStepState,
  units: MeasurementSystem,
): RoofStepView['lengthBox'] {
  if (state.kind !== 'sizing') return null;
  const traced = tracedLength(state.base, state.roof, state.edge);
  return {
    traced,
    typed: handMetres(state, units),
    first: lengthSizesPicture(state.base, state.roof) || lengthSizesPlan(state),
    alsoM: lengthAlsoM(state, units),
    across: lengthIsAcross(state),
    slide: lengthSlide(traced, units),
  };
}

function previewOf(
  corners: readonly GroundPoint[],
  set: TypedSize['set'],
): NonNullable<SizeCardView['preview']> {
  // The roof as Place roof would stand it, with its lengths' trust.
  const roof = typedRoof(corners, 'preview', set);
  return {
    corners,
    lengths: edgeLengths(corners),
    middle: roofMiddle(corners),
    area: roofArea(corners),
    about: roof.edges.map((trust) => !lengthHeld(trust)),
  };
}

/** The size card as drawn: the numbers, the dashed rectangle, and why it cannot stand. */
function sizeCardOf(
  size: TypedSize,
  document: StudioDocument,
  units: MeasurementSystem,
  numberEntry: NumberEntry,
): SizeCardView {
  const length = entryRead(size.length, units);
  const width = entryRead(size.width, units);
  const lengthM = length.kind === 'metres' ? length.metres : null;
  const widthM = width.kind === 'metres' ? width.metres : null;
  // A pair half typed, or a box that is not a number, has nothing a slider could show.
  const halfPair = size.pair !== null && pairOf(size.pair) === null;
  const outside =
    halfPair ||
    length.kind === 'bad' ||
    width.kind === 'bad' ||
    [lengthM, widthM].some((m) => m !== null && (m < TYPED_SLIDE_MIN_M || m > TYPED_SLIDE_MAX_M));
  const result = typedResult(size, document, units);
  const refusal = result.kind === 'refused' ? result.refusal : null;
  // A rectangle that cannot stand still shows where it would, in the error colour — unless its
  // numbers are unreadable or out of bounds, when there is nothing true to draw.
  const drawable =
    !halfPair &&
    lengthM !== null &&
    widthM !== null &&
    (refusal === null || refusal.kind === 'overlaps' || refusal.kind === 'too_far');
  return {
    length: size.length,
    width: size.width,
    lengthM,
    widthM,
    pair: size.pair,
    placeable: result.kind === 'ready',
    half: halfPair && result.kind === 'empty' && size.pair?.trim() !== '',
    refusal,
    preview: drawable
      ? previewOf(typedCorners(size.place, document.roofs, lengthM, widthM), size.set)
      : null,
    previewBad: refusal !== null,
    slide: {
      min: TYPED_SLIDE_MIN_M,
      max: TYPED_SLIDE_MAX_M,
      step: LENGTH_STEP[units],
      mark: size.start,
    },
    boxes: numberEntry === 'box' || outside,
    outside,
  };
}

/**
 * The size card opens by itself as the design opens, once, when `sizeCardOnArrival` says so; it
 * is decided the first time nothing is still on its way, and never again in the visit.
 */
export function useSizeCardOpens(arrival: SizeCardArrival, open: () => void) {
  // Decided after a render is shown, never while rendering: a render run twice (React's checks)
  // or thrown away decides nothing. The ref is read and written only here.
  const decided = useRef(false);
  useEffect(() => {
    if (decided.current) return;
    const decision = sizeCardOnArrival(arrival);
    if (decision === 'wait') return;
    decided.current = true;
    if (decision === 'open') open();
  });
}

/** What the studio knows as a design opens, for the size card's one decision. */
export function arrivalOf(
  document: StudioDocument | null,
  picture: StudioPicture,
  editing: StudioEditing,
  editable: boolean,
  view: StudioView,
): SizeCardArrival {
  return {
    loaded: document !== null,
    roofs: document?.roofs.length ?? 0,
    pictureAnswered: picture.kind !== 'waiting',
    noPicture: picture.kind === 'none',
    editingSettled: editing.kind !== 'opening',
    editable,
    top: view === 'top',
  };
}

/**
 * The ground the camera frames: the roofs, and — while the size card is open — its rectangle too,
 * so a typed roof placed beside the others is on the screen when the card opens.
 */
export function framedWithCard(
  fit: GroundBox | null,
  document: StudioDocument | null,
  card: SizeCardView | null,
): GroundBox | null {
  const preview = card?.preview;
  if (preview == null) return fit;
  return roofsBox([...(document?.roofs ?? []), { corners: preview.corners }]);
}

/** What holds a number in the roof step: the size card, or a length's box on its edge. */
function stepHolderOf(state: RoofStepState): string | null {
  if (state.kind === 'typing') return 'size';
  if (state.kind === 'sizing') return `length:${state.roof}:${state.edge}`;
  return null;
}

/** What holds a number on a roof's sheet: the sheet's roof and the part it shows. */
function sheetHolderOf(sheet: RoofSheetView, part: SheetPart): string {
  const at = part.kind === 'side' ? part.side : part.kind === 'face' ? part.face : '';
  return `sheet:${sheet.roof}:${part.kind}:${at}`;
}

/**
 * What holds a number in the Objects step: the picked thing's Size or Settings sheet, its Rows, or
 * the box that types its gap to a side — each its own, so a pick made on one thing is not another's.
 */
export function objectsHolderOf(objects: ObjectsStepState | null): string | null {
  if (objects === null || objects.panel === null) return null;
  const { picked, panel, length } = objects;
  const thing = picked === null ? '' : picked.kind === 'placed' ? picked.id : picked.key;
  return `objects:${thing}:${panel}:${length?.side ?? ''}`;
}

/**
 * Slider or box, for the one thing open that holds a number: every number opens on
 * its slider; the box is picked on demand and holds only while what holds the number stays open —
 * a roof's sheet, a side's or a face's, a length's box, the size card, a thing's sheet or its gap's
 * box in the Objects step, a row's distance or numbers, the safety cards or the sun's limit in the
 * Panels step, a number card in the Wiring step, a loss in the Result step. Once something else holds the number, or nothing
 * does, the pick is gone. It is never kept on the account.
 */
export function useNumberEntry(roofStep: RoofStepState) {
  const [held, setHeld] = useState<{ readonly holder: string; readonly entry: NumberEntry } | null>(
    null,
  );
  const entryFor = (holder: string | null): NumberEntry =>
    holder !== null && held?.holder === holder ? held.entry : 'slider';
  const choose = (holder: string | null) => (entry: NumberEntry) => {
    if (holder !== null) setHeld({ holder, entry });
  };
  const step = stepHolderOf(roofStep);
  return {
    /** The roof step's own numbers: the size card's and a length's box. */
    step: entryFor(step),
    chooseStep: choose(step),
    /**
     * Once the sheet and the later steps are known: what holds a number now, its slider or box, and
     * its pick. `later`: what holds one in a step after the roof's; `null` with none.
     */
    numbersNow: (sheet: RoofSheetView | null, part: SheetPart, later: string | null) => {
      const holder = sheet !== null ? sheetHolderOf(sheet, part) : (later ?? step);
      // A pick made for anything else is dropped before the paint.
      if (held !== null && held.holder !== holder) setHeld(null);
      return { numberEntry: entryFor(holder), chooseNumberEntry: choose(holder) };
    },
  };
}
