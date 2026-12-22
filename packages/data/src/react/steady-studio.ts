'use client';
import type { RoofName } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { StudioScreen } from './studio-screen-view';

/**
 * What each kind of move changes, named once beside the model: a value held in the hand (a height
 * on its slider, a number on its row) moves its roof, the marks and rows that show it, and the
 * camera that frames its top; the pencil over the map moves the draft and its guides; a dragged
 * corner moves its roof and what is drawn of it, a dragged inverter the wiring; the sun's time moves the sun; the roof's edge
 * dragged on the street photo moves the road view. Every other field
 * keeps its very object through the move (`tests/react/studio-each-move`, `studio-held-values`).
 */
export const STUDIO_MOVE_FIELDS = {
  held: [
    'heights',
    'roofSheet',
    'heightEntry',
    'heightHeld',
    'scene',
    'topMarks',
    'roofList',
    'sheetRows',
    'fit',
    'fitUpM',
    'objectsDrawn',
    'panelsDrawn',
  ],
  hover: ['roofStep', 'draft', 'guideSpans', 'penCross', 'snapMark', 'ghost', 'heldCircle'],
  drag: [
    'roofStep',
    'shown',
    'scene',
    'topMarks',
    'roofMarks',
    'roofList',
    'roofsAreaM2',
    'guideSpans',
    'penCross',
    'snapMark',
    'ghost',
    'dragTagAt',
    'dragBefore',
    'heldCircle',
    'heldCorner',
    'cornerNearest',
    'handlesOf',
    'linesOf',
    'objectsDrawn',
    'panelsDrawn',
    'wiringDrawn',
  ],
  sun: ['light', 'sunBar'],
  roadLine: ['road'],
  measure: ['measureDrawn'],
} as const satisfies Record<string, readonly (keyof StudioScreen)[]>;

/** What a held value moves (`STUDIO_MOVE_FIELDS.held`). */
export const STUDIO_HELD_FIELDS = STUDIO_MOVE_FIELDS.held;

type MoveField = (typeof STUDIO_MOVE_FIELDS)[keyof typeof STUDIO_MOVE_FIELDS][number];

/** The studio without what any move moves: a part that takes only this cannot show it. */
export type SteadyStudio = Omit<StudioScreen, MoveField>;

/** The studio without the sun's moves: the roofs' marks and pins, which a sun slide leaves be. */
export type SunlessStudio = Omit<StudioScreen, (typeof STUDIO_MOVE_FIELDS.sun)[number]>;

const ALL_MOVES: readonly MoveField[] = Object.values(STUDIO_MOVE_FIELDS).flat();

/**
 * The steady studio: the same object while every field in it stays, a new one the render any of
 * them changes — so a part given it and kept from rendering by its props renders only when what it
 * can read moved, and never shows an old value.
 */
export const useSteadyStudio = (studio: StudioScreen): SteadyStudio =>
  useStudioWithout(studio, ALL_MOVES);

/** The studio for parts a sun slide leaves be: the same object through every frame of a play. */
export const useSunlessStudio = (studio: StudioScreen): SunlessStudio =>
  useStudioWithout(studio, STUDIO_MOVE_FIELDS.sun);

/**
 * The studio without the given fields, the same object while every other field stays. Kept as
 * derived state: a changed field sets it while rendering, and React renders again at once with it,
 * before any child. `without` is a constant list.
 */
function useStudioWithout<Field extends keyof StudioScreen>(
  studio: StudioScreen,
  without: readonly Field[],
): Omit<StudioScreen, Field> {
  const left = useMemo<ReadonlySet<string>>(() => new Set(without), [without]);
  const [kept, setKept] = useState(() => partOf(studio, left));
  if (!movedFrom(kept, studio, left)) return kept as Omit<StudioScreen, Field>;
  const next = partOf(studio, left);
  setKept(next);
  return next as Omit<StudioScreen, Field>;
}

function partOf(studio: StudioScreen, left: ReadonlySet<string>): Record<string, unknown> {
  const part: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(studio)) if (!left.has(name)) part[name] = value;
  return part;
}

function movedFrom(
  kept: Record<string, unknown>,
  studio: StudioScreen,
  left: ReadonlySet<string>,
): boolean {
  const now = studio as unknown as Record<string, unknown>;
  for (const name of Object.keys(now)) if (!left.has(name) && kept[name] !== now[name]) return true;
  return false;
}

/**
 * Each roof's name as the Roofs list gives it, by the roof's place in the design: the same list
 * while every name stays, so a part that names roofs is not moved by a height that slides.
 */
export function useRoofNames(marks: readonly { readonly name: RoofName }[]): readonly RoofName[] {
  const [kept, setKept] = useState<readonly RoofName[]>(() => marks.map((mark) => mark.name));
  const same =
    kept.length === marks.length && kept.every((name, i) => sameName(name, marks[i]?.name));
  if (same) return kept;
  const next = marks.map((mark) => mark.name);
  setKept(next);
  return next;
}

function sameName(a: RoofName, b: RoofName | undefined): boolean {
  if (b === undefined || a.kind !== b.kind) return false;
  return a.kind === 'roof'
    ? b.kind === 'roof' && a.number === b.number
    : b.kind !== 'roof' && a.with === b.with;
}
