import { ROOFS_ON_PHONE } from './focus-foot';
import type { FocusFacts, FocusParts } from './focus-parts';
import type { StepInHand } from './steps';

/** What the step in hand keeps of the studio's parts (`focus.ts`). */

/**
 * The Objects step keeps only its own tools: +, the Objects list, Undo, Redo, Sun,
 * LiDAR and zoom. The roof's tools — the pencil, Roofs, the magnet and Road view — and the roof's
 * own handles and lengths are the Roof step's; the picture is too. LiDAR looks at the things on the
 * scan, and only the Objects step's own acts work inside it (owner ruling 2026-12-11).
 */
const OBJECTS_STEP: Partial<FocusParts> = {
  pictureChip: 'hidden',
  pencil: 'hidden',
  roofs: 'hidden',
  magnet: 'hidden',
  wipe: 'hidden',
  otherHandles: 'hidden',
  lengthLabels: 'hidden',
  road: 'hidden',
  roadSun: 'hidden',
  roadDesign: 'hidden',
};

/**
 * The Panels step keeps the roof's own tools aside as the Objects step does. Its own
 * stand in their place, and the ways to look at the design — Sun, LiDAR, 3D and Road view — stay.
 */
const PANELS_STEP: Partial<FocusParts> = {
  pictureChip: 'hidden',
  pencil: 'hidden',
  roofs: 'hidden',
  magnet: 'hidden',
  wipe: 'hidden',
  otherHandles: 'hidden',
  lengthLabels: 'hidden',
};

/**
 * Something of the step's own stands open at the foot — its card, its picker: it is the job, so every
 * tool steps aside until it closes. Zoom stays beside it on a desktop; a phone's foot is its alone.
 */
const PANELS_FOOT: Partial<FocusParts> = {
  ...ROOFS_ON_PHONE,
  sun: 'hidden',
  road: 'hidden',
  measure: 'hidden',
};

/**
 * The Structure step lives in 3D: the step names stay at the top there, as the step
 * has no other view, and the ways to another view — the 2D switch, LiDAR, Road view — step aside. Its own
 * tools stand in a left bar with words on a wide screen; a phone holds Undo in the step's bar and the
 * rest under More, and zooms with a pinch.
 */
const STRUCTURE_STEP: Partial<FocusParts> = {
  ...PANELS_STEP,
  road: 'hidden',
  roadSun: 'hidden',
  roadDesign: 'hidden',
  lidar: 'hidden',
  layers: 'hidden',
  closeThreeD: 'hidden',
  sun: 'hidden',
};

const STRUCTURE_ON_PHONE: Partial<FocusParts> = {
  undo: 'hidden',
  redo: 'hidden',
  measure: 'hidden',
  zoom: 'hidden',
};

/** The Objects step's parts: its own tools; the roofs' lengths only on a person's ask (Dims), to read. */
function objectsStepParts(shown: FocusParts, facts: FocusFacts): FocusParts {
  const lengthLabels = facts.objectsLengths === true ? 'read' : 'hidden';
  return { ...shown, ...OBJECTS_STEP, lengthLabels };
}

/** The Panels step's parts, and what steps aside while something of it is open at the foot. */
function panelsStepParts(shown: FocusParts, facts: FocusFacts): FocusParts {
  const parts = { ...shown, ...PANELS_STEP };
  if (facts.panelsFoot !== true) return parts;
  return { ...parts, ...PANELS_FOOT, zoom: facts.phone ? 'hidden' : shown.zoom };
}

/** The Structure step's parts; while its card, More or its notes stand at the foot, Measure waits. */
function structureStepParts(shown: FocusParts, facts: FocusFacts): FocusParts {
  const stepSwitcher: FocusParts['stepSwitcher'] =
    shown.stepSwitcher === 'hidden' ? 'hidden' : 'shown';
  const parts: FocusParts = {
    ...shown,
    ...STRUCTURE_STEP,
    stepSwitcher,
    ...(facts.phone && STRUCTURE_ON_PHONE),
  };
  return facts.panelsFoot === true ? { ...parts, measure: 'hidden' } : parts;
}

/**
 * The Wiring step's parts: the Structure step's, whose 3D view it keeps. On a phone Redo and
 * Measure stay, as the step has no More to hold them; they step aside while a card stands at the foot.
 */
function wiringStepParts(shown: FocusParts, facts: FocusFacts): FocusParts {
  const parts = structureStepParts(shown, facts);
  if (!facts.phone || facts.panelsFoot === true) return parts;
  return { ...parts, redo: shown.redo, measure: shown.measure };
}

/** What each step in hand keeps of the parts. */
const STEP_PARTS: Readonly<
  Record<StepInHand, (shown: FocusParts, facts: FocusFacts) => FocusParts>
> = {
  roof: (shown) => shown,
  objects: objectsStepParts,
  panels: panelsStepParts,
  structure: structureStepParts,
  wiring: wiringStepParts,
  // The same 3D view; a phone's tools stand over the step's own card.
  result: structureStepParts,
};

/** The parts of the step in hand; the roof's where none is said. */
export const stepParts = (shown: FocusParts, facts: FocusFacts): FocusParts =>
  STEP_PARTS[facts.step ?? 'roof'](shown, facts);
