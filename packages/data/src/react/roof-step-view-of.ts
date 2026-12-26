import {
  cornerNearest,
  cornersShownOf,
  draftViewOf,
  dragBeforeOf,
  dragTagAt,
  focusJobOf,
  ghostOf,
  guideSpansOf,
  handlesClearOfLines,
  handlesRoofOf,
  heldCircleOf,
  heldCornerOf,
  kindLineOf,
  labelLayoutOf,
  levelClearOf,
  penCrossSpansOf,
  pickedAngleOf,
  type RoofFacts,
  type RoofStepState,
  roofBarOf,
  roofHandles,
  roofHeightOf,
  roofLinesOf,
  roofMarksOf,
  roofSaidNow,
  roofStartHeightM,
  roundOfferOf,
  type StepInHand,
  type StudioDocument,
  screenProjector,
  snapMarkOf,
  stepRefused,
  tagPlaceOf,
} from '@raylinea/domain';
import type { RoofStepView } from './roof-step-view';
import { lengthBoxIn, sizeCardIn } from './size-card';

/** What the roof step's view is built from: its state, the design and the reader's choices. */
interface RoofStepViewFacts {
  readonly roofStep: RoofStepState;
  readonly shown: StudioDocument | null;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  /** How many changes the design holds: what Undo said goes with the next one. */
  readonly changes: number;
  readonly startHeightM: number;
  readonly picked: boolean;
  readonly helpersRefused: boolean;
  readonly noPicture: boolean;
  readonly units: Parameters<typeof lengthBoxIn>[1];
  readonly sizing: Extract<RoofStepState, { kind: 'sizing' }> | null;
  readonly numberEntry: RoofStepView['numberEntry'];
}

/** The parts of the roof step's view the roofs as shown alone decide: no move of the step's. */
type ShownParts = Pick<
  RoofStepView,
  'heights' | 'roofMarks' | 'cornerNearest' | 'handlesOf' | 'linesOf'
>;

/** What the roofs as shown decide, built again only when they change — never on a hover. */
export function roofShownPartsOf(shown: StudioDocument | null, facts: RoofFacts): ShownParts {
  return {
    heights:
      shown?.roofs.map((roof) => roofHeightOf(roof, roofStartHeightM(shown, roof, facts))) ?? [],
    roofMarks: shown === null ? [] : roofMarksOf(shown),
    cornerNearest: (roof, near) => {
      const held = shown?.roofs[roof];
      return held === undefined ? 0 : cornerNearest(held.corners, near, cornersShownOf(held));
    },
    handlesOf: (roof, gap) => {
      const held = shown?.roofs[roof];
      return held === undefined
        ? null
        : handlesClearOfLines(roofHandles(held.corners, gap), held, gap);
    },
    linesOf: (roof) => {
      const held = shown?.roofs[roof];
      return held === undefined ? [] : roofLinesOf(held);
    },
  };
}

/** Round is offered on the line after a roof closes, while its taps lie on one circle. */
function roundOfferIn(step: RoofStepState, document: StudioDocument | null): number | null {
  if (step.kind !== 'idle' || step.said?.kind !== 'closed' || step.roof === null) return null;
  const roof = document?.roofs[step.roof];
  return roof === undefined || roundOfferOf(roof) === null ? null : step.roof;
}

/** The step with what it said last read against the design as it stands now. */
function stepSaidNow(
  step: RoofStepState,
  { document, facts, changes }: Pick<RoofStepViewFacts, 'document' | 'facts' | 'changes'>,
): RoofStepState {
  if (step.kind !== 'idle' || document === null) return step;
  const { said: last } = step;
  const past = last !== null && 'changes' in last && last.changes !== changes;
  const said = past ? null : roofSaidNow(last, document, facts);
  return said === step.said ? step : { ...step, said };
}

/** The roof step's view, built from what it is built from alone: the same facts, the same view. */
export function roofStepViewOf(at: RoofStepViewFacts): Omit<RoofStepView, keyof ShownParts> {
  const { shown, document, startHeightM, picked, helpersRefused } = at;
  const roofStep = stepSaidNow(at.roofStep, at);
  const { noPicture, units, sizing, numberEntry } = at;
  return {
    roofStep,
    startHeightM,
    job: focusJobOf(roofStep),
    magnet: picked,
    magnetRefused: helpersRefused,
    shown,
    draft:
      roofStep.kind === 'drawing' && document !== null ? draftViewOf(roofStep, document) : null,
    bar: document === null ? null : roofBarOf(roofStep, document, noPicture, units),
    kindLine: kindLineOf(roofStep, document),
    roundOffer: roundOfferIn(roofStep, document),
    stepOff: {
      less: sizing === null || stepRefused(sizing, -1, units),
      more: sizing === null || stepRefused(sizing, 1, units),
    },
    sizeCard: sizeCardIn(roofStep, document, units, numberEntry),
    lengthBox: lengthBoxIn(roofStep, units),
    numberEntry,
    layoutLabels: labelLayoutOf,
    placeTag: tagPlaceOf,
    clearLevel: levelClearOf,
    screenProjector,
    pickedAngle: shown === null ? null : pickedAngleOf(roofStep, shown),
    guideSpans: guideSpansOf(roofStep),
    penCross: penCrossSpansOf(roofStep),
    dragTagAt: dragTagAt(roofStep),
    snapMark: snapMarkOf(roofStep),
    ghost: ghostOf(roofStep),
    dragBefore: dragBeforeOf(roofStep),
    heldCircle: heldCircleOf(roofStep),
    heldCorner: heldCornerOf(roofStep),
    handlesRoof: document === null ? null : handlesRoofOf(roofStep, document),
  };
}

/** What the Roof step alone shows: a picked roof's handles, and a roof as it is drawn or typed. */
const ROOF_STEP_ALONE = { handlesRoof: null, draft: null, sizeCard: null } as const;

/**
 * The roof step's view as the step in hand shows it: a later step shows no roof's handles, dots or
 * turn, and the roof picked, or one half drawn, waits for the Roof step.
 */
export const roofViewIn = <V extends Pick<RoofStepView, keyof typeof ROOF_STEP_ALONE>>(
  view: V,
  step: StepInHand,
): V => (step === 'roof' ? view : { ...view, ...ROOF_STEP_ALONE });
