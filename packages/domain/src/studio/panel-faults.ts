import type { PanelMarketFacts } from '../format/panel-facts';
import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import {
  liesIn,
  meetsShape,
  NearIndex,
  type Quad,
  ringsMeet,
  ringUnder,
  roundMeets,
} from './panel-quads';
import { rodKeeps } from './panel-rods';
import {
  filledCells,
  LEVEL_GROUND,
  onSurface,
  type PanelSize,
  panelCorners,
  panelSizeOf,
  type RowGround,
  rowLayOf,
} from './panel-rows';
import { thingBox } from './panel-thing-box';
import type { PanelRow } from './panels';
import { keepsItsSky, type PanelFault, type PanelFaultWhy } from './panels-cut';
import { planeOf } from './roof-cuts';
import { type RoofFacts, roofMaterialNow, roofShapeNow } from './roof-levels';
import { materialTakesPanels } from './roof-material';
import type { RoofScene } from './roof-scene';
import { setbackLines } from './roof-setback';
import { objectKeepClearOf, objectShapeOf, objectSwitchOf, type SiteObject } from './site-objects';
import { type BoxThing, boxThingsOn } from './wiring-things';

/**
 * The checker (`T-M05-004`): which placed panels no longer fit, and why. It is written apart from
 * the fill and shares only where a row's panels stand, so a fault of one is not a fault of both. It
 * reads the roof's edge gap itself, never the spare a photo's side keeps: that is the fill's care,
 * and a person may use it.
 */
export interface FaultInput {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly scene: Pick<RoofScene, 'faces'>;
}

/** A placed row with its panels where they stand. */
interface Placed {
  readonly row: PanelRow;
  readonly cells: readonly { readonly cell: number; readonly standing: Standing }[];
}

/** One panel where it stands, for the rows near it to ask: seen from above, and as it lies on its surface. */
interface Standing {
  readonly row: PanelRow;
  readonly ground: RowGround;
  readonly quad: Quad;
  readonly lying: Quad;
}

/** Panels are looked up by cells this wide, in metres. */
const CELL_M = 3;
/** Two panels on different surfaces overlap when they share more than this from above. */
const OVERLAP_M = 0.012;
/**
 * Two rows on one surface stand too near when this much of the gap between their panels is gone: two
 * places saved to the centimetre take up to 14 mm of it, so rows laid a whole gap apart are never marked.
 */
const NEARER_M = 0.015;
const RADIANS = Math.PI / 180;

/** What one roof gives its panels to stand on, worked out once for all its rows. */
interface RoofRead {
  readonly holds: boolean;
  readonly outline: readonly GroundPoint[];
  readonly inside: readonly (readonly GroundPoint[])[];
  /** Each side of a sloped roof with its slope; none on a flat one. */
  readonly sides: readonly {
    readonly rings: readonly (readonly GroundPoint[])[];
    readonly ground: RowGround;
  }[];
  readonly things: readonly Kept[];
  readonly boxes: readonly BoxThing[];
  readonly free: readonly { readonly id: string; readonly corners: readonly GroundPoint[] }[];
  readonly rods: readonly { readonly id: string; readonly ring: Quad }[];
}

/** A thing with the ground it keeps clear: a box on its own turn, or the round inside that box. */
interface Kept {
  readonly object: SiteObject;
  readonly ring: Quad;
  readonly round: boolean;
}

/** A thing's ground with its gap round it: a box on the thing's own turn. */
export const gapBox = (object: SiteObject): Quad => thingBox(object, objectKeepClearOf(object));

function roofRead(input: FaultInput, index: number, roof: Roof): RoofRead {
  const { document, facts, scene } = input;
  const shape = roofShapeNow(roof, facts);
  return {
    holds: materialTakesPanels(roofMaterialNow(roof)) && shape !== 'dome',
    outline: roof.corners,
    inside: setbackLines(document, index, facts),
    sides: scene.faces
      .filter((face) => face.roof === index)
      .map((face) => {
        const plane = planeOf(face.corners);
        return {
          rings: [face.corners, ...face.holes],
          ground: {
            slopeDeg: Math.atan(Math.hypot(plane.b, plane.c)) / RADIANS,
            downDeg: (Math.atan2(-plane.b, -plane.c) / RADIANS + 360) % 360,
          },
        };
      }),
    things: objectsOf(document)
      .filter((object) => object.on === roof.id && objectSwitchOf(object, 'blocksPanels'))
      .map((object) => ({
        object,
        ring: gapBox(object),
        round: objectShapeOf(object) === 'round',
      })),
    boxes: boxThingsOn(document, roof.id),
    free: (document.panels?.keepFree ?? []).filter((area) => area.on === roof.id),
    rods: (document.panels?.safety.rods ?? [])
      .filter((rod) => rod.on === roof.id)
      .map(({ id, at }) => ({ id, ring: rodKeeps(at) })),
  };
}

/** The surface under a row: the side its middle stands on, or is nearest to; else the flat roof. */
export function groundUnder(
  sides: readonly {
    readonly rings: readonly (readonly GroundPoint[])[];
    readonly ground: RowGround;
  }[],
  at: GroundPoint,
): RowGround {
  const on = ringUnder(
    sides.map(({ rings }) => rings),
    at,
  );
  return sides[on]?.ground ?? LEVEL_GROUND;
}

/** Why one panel does not fit its roof; `null` where it does. */
function roofFault(read: RoofRead, quad: Quad): PanelFaultWhy | null {
  if (!read.holds) return 'no_panels';
  if (!liesIn(quad, [read.outline])) return 'off';
  if (read.sides.length > 0 && !read.sides.some((side) => liesIn(quad, side.rings))) return 'off';
  return liesIn(quad, read.inside) ? null : 'edge';
}

/** The thing a panel stands on, or too near; a raised row may stand over what people reach below. */
function thingUnder(input: FaultInput, read: RoofRead, placed: Placed, quad: Quad): string | null {
  const lowM = placed.row.low.metres;
  const met = read.things.find(({ object, ring, round }) => {
    const clearM = object.height.metres + input.panel.overLidM;
    if (!keepsItsSky(object) && lowM >= clearM - OVERLAP_M) return false;
    return ringsMeet(quad, ring) && (!round || roundMeets(quad, ring));
  });
  return met?.object.id ?? null;
}

/** How the checker reads the rows: `nearerM` than its panels' gap, one row stands too near another. */
interface Reading {
  readonly input: FaultInput;
  readonly nearerM: number;
  readonly reads: ReadonlyMap<string, RoofRead>;
}

/** Whether two panels of two rows meet, or stand too near each other on one surface. */
function tooNear({ input, nearerM }: Reading, one: Standing, other: Standing): boolean {
  if (other.row.id === one.row.id) return false;
  if (other.row.on !== one.row.on || other.ground !== one.ground) {
    return ringsMeet(one.quad, other.quad, OVERLAP_M);
  }
  const gapM = Math.min(input.panel.gapM, one.row.gap.metres, other.row.gap.metres);
  return ringsMeet(one.lying, other.lying, nearerM - gapM);
}

/** One panel's fault, the first that holds: its roof, a thing, an area kept free, another row. */
function faultOf(
  reading: Reading,
  read: RoofRead,
  placed: Placed,
  standing: Standing,
  nears: readonly NearIndex<Standing>[],
): Omit<PanelFault, 'row' | 'cell'> | null {
  const { input } = reading;
  const { quad } = standing;
  const why = roofFault(read, quad);
  if (why !== null) return { why };
  const thing = thingUnder(input, read, placed, quad);
  if (thing !== null) return { why: 'thing', with: thing };
  const lowM = placed.row.low.metres + OVERLAP_M;
  const box = read.boxes.find(({ kept, overM }) => lowM < overM && ringsMeet(quad, kept));
  if (box !== undefined) return { why: box.thing.of, with: box.id };
  const rod = read.rods.find(({ ring }) => ringsMeet(quad, ring));
  if (rod !== undefined) return { why: 'rod', with: rod.id };
  const area = read.free.find((each) => meetsShape(quad, each.corners));
  if (area !== undefined) return { why: 'free', with: area.id };
  for (const near of nears) {
    for (const other of near.near(quad, input.panel.gapM)) {
      if (tooNear(reading, standing, other)) return { why: 'row', with: other.row.id };
    }
  }
  return null;
}

/** The design's roofs, each read once for all its rows. */
const readsOf = (input: FaultInput): ReadonlyMap<string, RoofRead> =>
  new Map(input.document.roofs.map((roof, index) => [roof.id, roofRead(input, index, roof)]));

/** A row with its panels where they stand; `null` with no roof or no size. */
function placedRow({ input, reads }: Reading, row: PanelRow): Placed | null {
  const read = reads.get(row.on);
  const spec = input.document.panels?.kinds.find((kind) => kind.id === row.kind)?.spec;
  const size: PanelSize | null = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (read === undefined || size === null) return null;
  const ground = groundUnder(read.sides, row.at);
  const lay = rowLayOf(row, size, ground);
  const cells = filledCells(row).map((cell) => {
    const quad = panelCorners(row, lay, cell);
    return { cell, standing: { row, ground, quad, lying: onSurface(ground, quad) } };
  });
  return { row, cells };
}

/** The panels of some rows, for the rows near them to ask. */
function nearOf(placed: readonly Placed[]): NearIndex<Standing> {
  const near = new NearIndex<Standing>(CELL_M);
  for (const { cells } of placed)
    for (const { standing } of cells) near.add(standing.quad, standing);
  return near;
}

function faultsIn(
  reading: Reading,
  placed: Placed,
  nears: readonly NearIndex<Standing>[],
): PanelFault[] {
  const read = reading.reads.get(placed.row.on) as RoofRead;
  return placed.cells.flatMap(({ cell, standing }): PanelFault[] => {
    const fault = faultOf(reading, read, placed, standing, nears);
    return fault === null ? [] : [{ row: placed.row.id, cell, ...fault }];
  });
}

/**
 * Every placed panel that does not fit, in the order of the rows. `only`: the rows to check, by id;
 * the others still stand where they are.
 */
export function panelFaultsOf(input: FaultInput, only?: ReadonlySet<string>): PanelFault[] {
  const reading = { input, nearerM: NEARER_M, reads: readsOf(input) };
  const placed = (input.document.panels?.rows ?? []).flatMap(
    (row) => placedRow(reading, row) ?? [],
  );
  const near = nearOf(placed);
  return placed.flatMap((each) =>
    only !== undefined && !only.has(each.row.id) ? [] : faultsIn(reading, each, [near]),
  );
}

/** The panels of some rows that do not fit, as they are asked about; past `enough` it looks no further. */
export type RowsCheck = (rows: readonly PanelRow[], enough?: number) => PanelFault[];

/**
 * The check of the rows in hand, ready for every move of a drag: the roofs and the rows that stay are
 * read once, then each place they are asked about costs those rows alone. `nearerM`: how much nearer than
 * its panels' gap one may stand to another; a row the studio puts down comes less near than a hand's.
 */
export function rowsCheckOf(
  input: FaultInput,
  hand: ReadonlySet<string>,
  nearerM = NEARER_M,
): RowsCheck {
  const reading = { input, nearerM, reads: readsOf(input) };
  const others = (input.document.panels?.rows ?? []).flatMap((row) =>
    hand.has(row.id) ? [] : (placedRow(reading, row) ?? []),
  );
  const near = nearOf(others);
  return (rows, enough = Number.POSITIVE_INFINITY) => {
    const placed = rows.flatMap((row) => placedRow(reading, row) ?? []);
    // One row never meets itself: only several are read against one another.
    const nears = placed.length > 1 ? [near, nearOf(placed)] : [near];
    const faults: PanelFault[] = [];
    for (const each of placed) {
      faults.push(...faultsIn(reading, each, nears));
      if (faults.length > enough) break;
    }
    return faults;
  };
}
