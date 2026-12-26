'use client';
import {
  type GroundPoint,
  handFaceRings,
  type MeasurementSystem,
  NO_ROOF_LIST,
  NO_ROOF_SCENE,
  type NumberAt,
  type RoofFacts,
  type RoofHeight,
  type RoofHit,
  type RoofSheetView,
  type RoofsEdges,
  roofsHeadM2,
  type SceneDrawn,
  type SightAt,
  type StairsDrop,
  type StairsPlace,
  type StudioDocument,
  stairsAsk,
  stairsDropOf,
  stairsOf,
  stairsPlaced,
} from '@raylinea/domain';
import {
  handFaceRowsOf,
  roofHitOf,
  roofListOf,
  roofListWithUnclear,
  roofNumberSet,
  roofSceneOf,
  roofSheetRowsOf,
  roofsAreaM2,
  roofsWorked,
  roofTopMarksOf,
  sceneMotionOf,
  sideSheetRowsOf,
  type WorkedBefore,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useRef } from 'react';
import type { RoofModelShown } from './roof-model-shown';

/**
 * What the kernel worked out of the design last drawn: the next one reuses every roof's answers an
 * edit did not touch, so a corner dragged on a site of 200 roofs works out a handful of them.
 */
export interface RoofMemory {
  before?: WorkedBefore;
  /** The model last drawn, which the next one moves on from, and how many motions it has played. */
  drawn?: SceneDrawn;
  motions?: number;
}

/**
 * The model's move into the design now, numbered so the screen plays each once; `null` with none.
 * While a drag or a slider holds a value the model follows the hand and nothing moves: the drawn
 * model it moves on from stays the last one kept, so letting go compares kept with kept.
 */
export function motionOf(
  memory: RoofMemory,
  now: SceneDrawn,
  holding: boolean,
): RoofModelShown['motion'] {
  if (holding) return null;
  const before = memory.drawn;
  memory.drawn = now;
  if (before === undefined || before.document === now.document) return null;
  const motion = sceneMotionOf(before, now);
  if (motion === null) return null;
  memory.motions = (memory.motions ?? 0) + 1;
  return { ...motion, id: memory.motions };
}

const NOTHING: RoofModelShown = {
  scene: NO_ROOF_SCENE,
  topMarks: [],
  roofList: NO_ROOF_LIST,
  roofsAreaM2: 0,
  sheetRows: null,
  sideRows: null,
  faceRows: null,
  faceRings: [],
  stairs: null,
  stairsAsk: false,
  motion: null,
};

/** The stairs where a drag holds them, else where they stand; and whether the bar asks for them. */
function stairsSeen(
  document: StudioDocument,
  edges: RoofsEdges,
  clearPathM: number,
  inHand: StairsPlace | null,
): Pick<RoofModelShown, 'stairs' | 'stairsAsk'> {
  const stairs = stairsOf(
    inHand === null ? document : stairsPlaced(document, inHand),
    edges,
    clearPathM,
  );
  return { stairs, stairsAsk: stairsAsk(document, stairs) };
}

/** The model drawn, and what a tap on it lands on: the screen hook's, never shown. */
export interface RoofModelSeen extends RoofModelShown {
  /**
   * `beside`: the tap's line of sight a finger's half-width to the side. `open`: the roof whose
   * sheet is open — a second tap on its top picks the roof under it.
   */
  hitAt(at: SightAt, beside: SightAt, open: number | null): RoofHit | null;
  /** Where the stairs land, dropped or tapped at a point of the plan. */
  stairsDropAt(at: GroundPoint, reachM: number, magnet: boolean): StairsDrop | null;
}

/** The open sheet's roof, the side whose sheet shows over it, and the height slider's ends. */
export interface SheetOpen {
  readonly roof: number;
  readonly side: number | null;
  readonly face: number | null;
  readonly slide: { readonly min: number; readonly max: number };
}

/**
 * The design as it stands, or the preview of what is in hand, with the open sheet's height where
 * it is in hand. The kernel splits each side and builds each sloped roof
 * once, and the 3D model and the top view's marks both read that.
 */
const NO_UNCLEAR: ReadonlySet<string> = new Set();
const NO_GROUNDS: readonly number[] = [];

export function roofModelShown(
  document: StudioDocument | null,
  facts: RoofFacts,
  /** The open sheet's roof and the height it stands at now, the one in hand included. */
  inHand: { readonly roof: number; readonly height: RoofHeight } | null,
  /** The site's pin: its latitude says which way a one-way slope first faces. */
  pin: { readonly latitude: number } | null,
  memory: RoofMemory,
  /** The sheet open over the model, and a number moving on its slider, not kept yet. */
  open: SheetOpen | null = null,
  numberInHand: { readonly at: NumberAt; readonly value: number } | null = null,
  /** The stairs held by a drag, not kept yet: they show there. */
  stairsInHand: StairsPlace | null = null,
  /** A height in hand on the open sheet: the sheet's height alone is no hand. */
  heightHeld = false,
  /** The roofs the height map reads unclearly, by id: each is marked to check. */
  unclear: ReadonlySet<string> = NO_UNCLEAR,
  /** The ground each roof stands on, in order: LiDAR's scan's (G1); none on the flat picture. */
  grounds: readonly number[] = NO_GROUNDS,
): RoofModelSeen {
  if (document === null) return { ...NOTHING, hitAt: () => null, stairsDropAt: () => null };
  const roofs =
    inHand === null
      ? document.roofs
      : document.roofs.map((roof, index) =>
          index === inHand.roof ? { ...roof, height: inHand.height } : roof,
        );
  const held = { ...document, roofs };
  const shown =
    numberInHand === null ? held : roofNumberSet(held, numberInHand.at, numberInHand.value, facts);
  const latitude = pin?.latitude ?? 0;
  const worked = roofsWorked(shown, facts, latitude, memory.before);
  memory.before = { document: shown, worked };
  const roofList = roofListWithUnclear(roofListOf(shown, facts, worked, latitude), shown, unclear);
  const scene = roofSceneOf(shown, facts, worked, grounds);
  const row = open === null ? undefined : roofList.rows.find((each) => each.roof === open.roof);
  return {
    scene,
    hitAt: (at, beside, open) => roofHitOf(shown, scene, worked, facts, at, beside, open),
    topMarks: roofTopMarksOf(shown, facts, worked, latitude),
    roofList,
    roofsAreaM2: roofsAreaM2(shown),
    sheetRows:
      open === null || row === undefined
        ? null
        : roofSheetRowsOf(shown, open.roof, facts, worked, row, latitude, open.slide),
    sideRows:
      open === null || open.side === null
        ? null
        : sideSheetRowsOf(shown, open.roof, open.side, facts, worked, latitude),
    faceRows:
      open === null || open.face === null
        ? null
        : handFaceRowsOf(shown, open.roof, open.face, facts),
    faceRings:
      open === null || open.face === null ? [] : handFaceRings(shown, open.roof, open.face, scene),
    ...stairsSeen(shown, worked.edges, facts.clearPathM, stairsInHand),
    motion: motionOf(
      memory,
      { document: shown, scene },
      heightHeld || numberInHand !== null || stairsInHand !== null,
    ),
    stairsDropAt: (at, reachM, magnet) => stairsDropOf(shown, worked.edges, at, reachM, magnet),
  };
}

/** The Roofs list as the reader's units show it: its head is the sum of its rows as shown, where they add up. */
export function roofListIn(
  list: RoofModelSeen['roofList'],
  units: MeasurementSystem,
): RoofModelSeen['roofList'] {
  return { ...list, areaM2: roofsHeadM2(list, units) };
}

/**
 * The model of the design drawn, built again only when the design drawn, the open sheet's roof or
 * its height changes. The sheet is a new object on each render: the model reads the roof and the
 * height it holds, never the object.
 */
export function useRoofModel(
  shown: StudioDocument | null,
  facts: RoofFacts,
  sheet: RoofSheetView | null,
  pin: { readonly latitude: number } | null,
  /** The side whose sheet shows over the roof's, and the number in hand. */
  side: number | null = null,
  numberInHand: { readonly at: NumberAt; readonly value: number } | null = null,
  stairsInHand: StairsPlace | null = null,
  heightHeld = false,
  /** The face drawn by hand whose sheet shows over the roof's. */
  face: number | null = null,
  /** The roofs the height map reads unclearly, by id. */
  unclear: ReadonlySet<string> = NO_UNCLEAR,
  /** The ground each roof stands on: LiDAR's scan's (G1). */
  grounds: readonly number[] = NO_GROUNDS,
): RoofModelSeen {
  const memory = useRef<RoofMemory>({});
  const open = sheet?.roof ?? null;
  // A hole's sheet, and a sloped dormer's, has no height to set: nothing is in hand on the model.
  const own = sheet?.hasHeight === true;
  const held = own ? sheet.height.metres : undefined;
  const setBy = own ? sheet.height.setBy : undefined;
  const min = sheet?.slide.min;
  const max = sheet?.slide.max;
  return useMemo(() => {
    const inHand =
      open === null || held === undefined || setBy === undefined
        ? null
        : { roof: open, height: { metres: held, setBy } };
    const sheetOpen =
      open === null || min === undefined || max === undefined
        ? null
        : { roof: open, side, face, slide: { min, max } };
    return roofModelShown(
      shown,
      facts,
      inHand,
      pin,
      memory.current,
      sheetOpen,
      numberInHand,
      stairsInHand,
      heightHeld,
      unclear,
      grounds,
    );
  }, [
    unclear,
    grounds,
    shown,
    facts,
    open,
    held,
    setBy,
    pin,
    side,
    face,
    numberInHand,
    min,
    max,
    stairsInHand,
    heightHeld,
  ]);
}
