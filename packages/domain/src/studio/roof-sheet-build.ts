import { MM_PER_M } from '../format/measurement';
import { compassOf } from './compass';
import type { Roof, StudioDocument } from './document';
import { PANEL_SIDE_MIN_MM } from './panels';
import { checksOf } from './roof-checks';
import { roofCrossingsOf } from './roof-crossings';
import { handFacesDrawn, handFacesKept } from './roof-hand-faces';
import { belongsTo, roofKindOf, roofSidesOf, standsOn } from './roof-kind';
import { type RoofFacts, roofHasWalls, roofOwnHeightM, roofShapeNow } from './roof-levels';
import type { RoofCheck, RoofRow } from './roof-list';
import { type RoofShape, shapePickOf } from './roof-material';
import { roofNameOf } from './roof-names';
import type { NumberAt, RoofNumber } from './roof-numbers';
import { type EdgeStretch, parapetNow } from './roof-open-edges';
import type { RoofKind } from './roof-parts';
import {
  floorAt,
  floorTicks,
  type ParapetApart,
  type RoofSheetRows,
  type SlopeWay,
  type WayAt,
} from './roof-sheet-rows';
import { glassSideOf, lowSideOf, sideBearing } from './roof-slope-way';
import { stairsRowOf } from './roof-stairs-row';
import { STICKS_OUT_MIN_M, sticksOutM } from './roof-sticks-out';
import { roofNumberOf } from './roof-values';
import { wallWaitsOn } from './roof-wall-check';
import type { RoofsWorked } from './roof-worked';
import { roofSidesOf as groundSidesOf } from './roof-zones';

/**
 * A roof's sheet and a side's sheet from the design and what the kernel worked out of it.
 * Each row holds what the sheet shows; a row the roof has
 * no use for is `null`, so the sheet never shows a value that means nothing here.
 */

/** The kinds a roof standing on another, or part of one, can be made into from its sheet. */
const INSIDE_KINDS: readonly RoofKind[] = [
  'stair_room',
  'upper_floor',
  'hole',
  'open_shed',
  'separate_part',
];

/** The shapes whose slope runs one way, from their low side. */
export const ONE_WAY: readonly RoofShape[] = ['shed', 'monitor', 'curved', 'butterfly'];

/** The numbers each shape adds below its slope. */
const EXTRAS: Partial<Record<RoofShape, readonly RoofNumber[]>> = {
  sawtooth: ['teeth'],
  monitor: ['raised_width', 'raised_height'],
  mansard: ['upper_slope', 'break_in'],
  gambrel: ['upper_slope', 'break_in'],
  butterfly: ['valley'],
};

/** The height slider's ends, which the floors' ticks keep within. */
export interface HeightSlide {
  readonly min: number;
  readonly max: number;
}

export const nameOf = (document: StudioDocument, index: number) =>
  roofNameOf(document, index) ?? { kind: 'roof' as const, number: index + 1 };

/** The narrowest ground any panel lies on, in metres. */
const LEAST_GROUND_M = PANEL_SIDE_MIN_MM / MM_PER_M;

/** Inside roof `index`'s edge gaps no ground is left that the smallest panel lies on. */
export const gapLeavesNone = ({ setbacks }: RoofsWorked, index: number): boolean =>
  (setbacks[index] ?? []).every(
    (ring) =>
      groundSidesOf(ring.map(({ east, north }) => [east, north] as const)).shortM < LEAST_GROUND_M,
  );

/** The ways a sloped roof's faces look, the biggest face first, each way once. */
function wayOf(built: NonNullable<RoofsWorked['built'][number]>): SlopeWay {
  const faces = built.faces
    .filter((face) => !face.upper)
    .slice()
    .sort((a, b) => b.areaM2 - a.areaM2);
  // Each way once, at the way its biggest face runs down.
  const ways: WayAt[] = [];
  for (const face of faces) {
    const way = compassOf(face.downDeg);
    const bearing = Math.round(((face.downDeg % 360) + 360) % 360) % 360;
    if (!ways.some((each) => each.way === way)) ways.push({ way, bearing });
  }
  const [only] = ways;
  if (ways.length === 1 && only !== undefined) return { kind: 'down', ...only };
  return { kind: 'faces', ways };
}

function heightOf(
  document: StudioDocument,
  roof: Roof,
  sloped: boolean,
  facts: RoofFacts,
  slide: HeightSlide,
): RoofSheetRows['height'] {
  const holder = standsOn(document, roof);
  if (holder !== null) {
    return { from: { kind: 'above', roof: nameOf(document, holder) }, ticks: [], floor: null };
  }
  const ticks = floorTicks(facts.plinthHeightM, facts.storeyHeightM, slide);
  const floor = floorAt(ticks, roofOwnHeightM(document, roof, facts), facts.storeyHeightM);
  return { from: { kind: sloped ? 'low_edge' : 'ground' }, ticks, floor };
}

/** What one roof's rows read: the roof, its place, its shape, and the kernel's work on it. */
interface RowFacts {
  readonly document: StudioDocument;
  readonly index: number;
  readonly roof: Roof;
  readonly facts: RoofFacts;
  readonly shape: RoofShape;
  readonly latitude: number;
}

const numberOf = ({ document, index, facts }: RowFacts, key: RoofNumber) =>
  roofNumberOf(document, { roof: index, key } satisfies NumberAt, facts);

/** What it is, for a roof standing on another or part of one; `null` for a roof of its own. */
function kindRowOf({ document, index, roof }: RowFacts): RoofSheetRows['kind'] {
  if (belongsTo(document, roof) === null) return null;
  const kind = roofKindOf(roof);
  const guessed = kind !== 'building' && roof.kind?.setBy !== 'person';
  const sticksOut = sticksOutM(document, index) >= STICKS_OUT_MIN_M;
  const choices = INSIDE_KINDS.includes(kind) ? INSIDE_KINDS : [kind, ...INSIDE_KINDS];
  return { is: kind, choices, waits: guessed || sticksOut };
}

/** A sloped roof's slope, the way it runs, its ridge, and a low side against a taller wall. */
function slopeRowOf(
  row: RowFacts,
  built: NonNullable<RoofsWorked['built'][number]>,
): RoofSheetRows['slope'] {
  const { document, index, roof, facts, shape, latitude } = row;
  const number = numberOf(row, 'slope');
  if (number === null) return null;
  const low = ONE_WAY.includes(shape) ? lowSideOf(document, index, facts, latitude) : null;
  const glassSet = roofSidesOf(roof).some((side) => side.glass !== undefined);
  const glass = shape === 'sawtooth' && !glassSet ? glassSideOf(roof.corners, latitude) : null;
  const wall = low?.againstWall ?? null;
  const lowAgainst = wall === null ? null : nameOf(document, wall);
  return {
    number,
    way: shape === 'any' && built.built !== 'any' ? null : wayOf(built),
    ridgeAboveM: built.topM,
    lowAgainst,
    waits: lowAgainst !== null || glass?.toCheck === true,
  };
}

/** The parapet's row and everything about its wall; `null` for a roof with no walls of its own. */
function parapetRowOf(row: RowFacts, worked: RoofsWorked): RoofSheetRows['parapet'] {
  const { document, index, roof, facts } = row;
  if (!roofHasWalls(roof)) return null;
  const parapet = parapetNow(document, roof, facts);
  const height = numberOf(row, 'parapet_height');
  const thickness = numberOf(row, 'thickness');
  if (height === null || thickness === null) return null;
  const edges = worked.edges[index] ?? [];
  const walls = edges.some((side) => side.some((stretch) => stretch.wall));
  return {
    allRound: parapet.allRound,
    byPerson: parapet.byPerson,
    walls,
    apart: apartOf(roof, edges, parapet.allRound),
    build: parapet.build,
    height,
    thickness: parapet.build === 'railing' ? null : thickness,
    measured: parapet.lengthsMeasured,
    waits: wallWaitsOn({ document, facts, worked }, index),
  };
}

/** The sides a person set apart from the switch, and how many sides then have a wall. */
function apartOf(
  roof: Roof,
  edges: readonly (readonly EdgeStretch[])[],
  allRound: boolean,
): ParapetApart | null {
  const sides = roofSidesOf(roof);
  const apart = roof.corners.flatMap((_, side) => {
    const own = sides[side]?.parapet;
    return own !== undefined && own !== allRound ? [side] : [];
  });
  const [only] = apart;
  if (only === undefined) return null;
  return {
    walled: edges.filter((side) => side.some((stretch) => stretch.wall)).length,
    of: roof.corners.length,
    only: apart.length === 1 ? compassOf(sideBearing(roof.corners, only)) : null,
  };
}

/** Why roof `index` waits for a person to check it; empty when nothing does. */
export function roofChecksOf(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
  worked: RoofsWorked,
  latitude: number,
): RoofCheck[] {
  const roof = document.roofs[index];
  if (roof === undefined) return [];
  const at: RowFacts = { document, index, roof, facts, shape: roofShapeNow(roof, facts), latitude };
  const built = worked.built[index] ?? null;
  const hole = roofKindOf(roof) === 'hole';
  return checksOf({
    roof,
    kind: kindRowOf(at),
    material: !hole && roof.material?.confirmed !== true,
    slope: built === null ? null : slopeRowOf(at, built),
    parapet: parapetRowOf(at, worked),
    crossings: roofCrossingsOf(document, index, facts).length,
  });
}

/** The roof's sheet, row by row. */
export function roofSheetRowsOf(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
  worked: RoofsWorked,
  row: RoofRow,
  latitude: number,
  slide: HeightSlide,
): RoofSheetRows | null {
  const roof = document.roofs[index];
  if (roof === undefined) return null;
  const shape = roofShapeNow(roof, facts);
  const at: RowFacts = { document, index, roof, facts, shape, latitude };
  const built = worked.built[index] ?? null;
  const hole = roofKindOf(roof) === 'hole';
  const kind = kindRowOf(at);
  const slope = built === null ? null : slopeRowOf(at, built);
  const parapet = parapetRowOf(at, worked);
  const extras = built === null ? [] : (EXTRAS[shape] ?? []).map((key) => numberOf(at, key));
  const materialWaits = row.material !== null && !row.material.confirmed;
  const crossings = roofCrossingsOf(document, index, facts);
  return {
    roof: index,
    name: row.name,
    sits: row.sits,
    areaM2: row.areaM2,
    kind,
    material: row.material,
    shape: hole
      ? null
      : { is: shape, byPerson: roof.shape?.setBy === 'person', ...shapePickOf(shape) },
    height: heightOf(document, roof, built !== null, facts, slide),
    slope,
    extras: extras.filter((each) => each !== null),
    overhang: built === null ? null : numberOf(at, 'overhang'),
    setback: hole ? null : numberOf(at, 'setback'),
    gapLeavesNone: !hole && gapLeavesNone(worked, index),
    parapet,
    crossings,
    stairs: roofKindOf(roof) === 'stair_room' ? stairsRowOf(document, index, facts, worked) : null,
    faces:
      shape === 'any' && !hole
        ? { drawn: handFacesDrawn(roof), count: handFacesKept(roof).length }
        : null,
    // The list's rule, and what only the list knows: a height map that reads the roof unclearly.
    waits:
      checksOf({ roof, kind, material: materialWaits, slope, parapet, crossings: crossings.length })
        .length > 0 || row.checks.includes('unclear'),
  };
}
