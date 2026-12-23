import {
  CABLE_ANCHORS,
  FLOOR_COATS,
  FLOOR_PURLINS,
  FLOOR_SLAB_HAS,
  ROOF_CORNERS_MIN,
  STEEL_BARS_AT_MAX,
  STEEL_FALL_IN,
  STEEL_FLOOR_MARKS_MAX,
  STEEL_GRADE_MAX,
  STEEL_GROUND_M,
  STEEL_KG_M2,
  STEEL_LAP_EVERY_M,
  STEEL_LAYER_MM,
  STEEL_MARK_POINTS_MAX,
  STEEL_NAME_MAX,
  STEEL_PERGOLA_POSTS_MAX,
  STEEL_PERGOLA_ROWS_READ_MAX,
  STEEL_RIB_M,
  STEEL_RIB_WIDE_MM,
  STEEL_SCOPES,
  STEEL_SHEET_MM,
  STEEL_SLAB_MM,
  STEEL_SPAN_M,
  STEEL_STUB_MM,
  STEEL_THICK_MM,
  STEEL_USE_DAYS,
  STEEL_USE_HOURS,
  STEEL_WALK_HEIGHT_M,
  STEEL_WALK_JOINS_MAX,
  STEEL_WALK_POINTS_MAX,
  STEEL_WALK_POINTS_MIN,
  STEEL_WALK_WIDTH_M,
  STEEL_WAY_DEG,
  type SteelBarsAt,
  type SteelFloor,
  type SteelLand,
  type SteelPergola,
  type SteelUse,
  type SteelWalk,
  TAKES_WEIGHTS,
  WALK_EDGES,
  WALK_GUARDS,
  WALK_PIECES,
  WALK_UPS,
  YES_NO,
  YES_NO_UNKNOWN,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { listed } from './panels';
import { groundPointSchema, storedName } from './roof';
import {
  type KeysNamed,
  partId,
  pergolaId,
  setNumber,
  setRange,
  steelName,
  walkId,
  within,
} from './steel-frame';

/**
 * What a design's steel keeps of the ground on the wire (domain's `SteelFloor`, `SteelLand`,
 * `SteelUse`, `SteelWalk` and `SteelPergola`). A floor, a walkway or a pergola that names
 * a roof or a row that is gone is no fault: it is kept, not drawn, and the next change drops it
 * (`steelTidied`). A key this release does not know is kept and sent back.
 */

const marks = z.array(groundPointSchema).max(STEEL_FLOOR_MARKS_MAX);
/** Marked lines of a floor: slab joints, where the house below ends. */
const markLines = z
  .array(z.array(groundPointSchema).min(2).max(STEEL_MARK_POINTS_MAX))
  .max(STEEL_FLOOR_MARKS_MAX);
const barsAtShape = {
  every: setRange(STEEL_SPAN_M),
  from: within(STEEL_GROUND_M),
  at: z.array(within(STEEL_GROUND_M)).max(STEEL_BARS_AT_MAX).optional(),
};
const barsAt = z.object(barsAtShape).passthrough();
const layer = setNumber(STEEL_LAYER_MM).optional();

const floorShape = {
  on: uuidSchema,
  side: groundPointSchema.optional(),
  slabMm: setNumber(STEEL_SLAB_MM).optional(),
  slabHas: z.enum(FLOOR_SLAB_HAS).optional(),
  coat: z.enum(FLOOR_COATS).optional(),
  coatScope: z.enum(STEEL_SCOPES).optional(),
  cobaMm: layer,
  tileMm: layer,
  soilMm: layer,
  stubLongMm: setNumber(STEEL_STUB_MM).optional(),
  stubWideMm: setNumber(STEEL_STUB_MM).optional(),
  fallIn: setNumber(STEEL_FALL_IN).optional(),
  fallTo: z
    .union([z.literal('drains'), z.object({ deg: within(STEEL_WAY_DEG) }).passthrough()])
    .optional(),
  drains: marks.optional(),
  joints: markLines.optional(),
  ends: markLines.optional(),
  start: z
    .array(z.object({ at: groundPointSchema, toward: groundPointSchema }).passthrough())
    .max(STEEL_FLOOR_MARKS_MAX)
    .optional(),
  lowBars: barsAt.optional(),
  purlin: z
    .object({ kind: z.enum(FLOOR_PURLINS), mm: setNumber(STEEL_THICK_MM).optional() })
    .passthrough()
    .optional(),
  rafters: barsAt.optional(),
  ribM: setRange(STEEL_RIB_M).optional(),
  ribAt: groundPointSchema.optional(),
  ribWideMm: setNumber(STEEL_RIB_WIDE_MM).optional(),
  lapAt: groundPointSchema.optional(),
  lapEveryM: setRange(STEEL_LAP_EVERY_M).optional(),
  coverScope: z.enum(STEEL_SCOPES).optional(),
  cableAnchor: z.enum(CABLE_ANCHORS).optional(),
  takesWeights: z.enum(TAKES_WEIGHTS).optional(),
  solidBoard: z.enum(YES_NO_UNKNOWN).optional(),
  sheetMm: setNumber(STEEL_SHEET_MM).optional(),
  asbestos: z.enum(YES_NO).optional(),
  labNumber: z.string().min(1).max(STEEL_NAME_MAX).optional(),
  beams: z
    .object({
      every: setRange(STEEL_SPAN_M),
      from: groundPointSchema,
      deg: within(STEEL_WAY_DEG),
    })
    .passthrough()
    .optional(),
  fragile: z
    .array(z.array(groundPointSchema).min(ROOF_CORNERS_MIN).max(STEEL_MARK_POINTS_MAX))
    .max(STEEL_FLOOR_MARKS_MAX)
    .optional(),
  like: storedName.optional(),
};
export const steelFloorSchema = z.object(floorShape).passthrough();

const landShape = {
  terrain: z.string().min(1).max(STEEL_GRADE_MAX).optional(),
  hill: z.boolean().optional(),
  factory: z.boolean().optional(),
};
export const steelLandSchema = z.object(landShape).passthrough();

const useShape = { days: within(STEEL_USE_DAYS), hours: within(STEEL_USE_HOURS) };
export const steelUseSchema = z.object(useShape).passthrough();

const edge = z.enum(WALK_EDGES);
const walkWidth = setRange(STEEL_WALK_WIDTH_M);

const walkShape = {
  id: walkId,
  on: uuidSchema,
  line: z.array(groundPointSchema).min(STEEL_WALK_POINTS_MIN).max(STEEL_WALK_POINTS_MAX),
  kind: storedName,
  made: z.union([
    storedName,
    z.object({ own: steelName, kgM2: within(STEEL_KG_M2) }).passthrough(),
  ]),
  widthM: walkWidth,
  heightM: setRange(STEEL_WALK_HEIGHT_M).optional(),
  fix: storedName,
  edges: z
    .object({
      left: edge,
      right: edge,
      start: edge,
      end: edge,
      toe: z.object({ left: z.boolean(), right: z.boolean() }).passthrough(),
    })
    .passthrough(),
  // The lifeline along it, one wire a stretch; never empty, absent with no lifeline.
  wires: z
    .array(uuidSchema)
    .nonempty()
    .max(STEEL_WALK_POINTS_MAX - 1)
    .optional(),
  joins: z
    .array(
      z
        .object({ walk: walkId, at: within(STEEL_GROUND_M), piece: z.enum(WALK_PIECES).optional() })
        .passthrough(),
    )
    .max(STEEL_WALK_JOINS_MAX)
    .optional(),
  up: z
    .object({
      kind: z.enum(WALK_UPS),
      at: groundPointSchema,
      guard: z.enum(WALK_GUARDS),
      gate: z.boolean(),
      stairWidthM: walkWidth.optional(),
    })
    .passthrough()
    .optional(),
};
export const steelWalkSchema = z.object(walkShape).passthrough();

const pergolaShape = {
  id: pergolaId,
  // A split past what a studio writes keeps every piece: a reader takes more.
  rows: z.array(uuidSchema).max(STEEL_PERGOLA_ROWS_READ_MAX),
  posts: listed(
    z.object({ id: partId, at: groundPointSchema, hand: z.literal(true).optional() }).passthrough(),
    STEEL_PERGOLA_POSTS_MAX,
  ).optional(),
};
export const steelPergolaSchema = z.object(pergolaShape).passthrough();

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_GROUND_KEY_NAMED: [
  KeysNamed<SteelFloor, typeof floorShape>,
  KeysNamed<SteelBarsAt, typeof barsAtShape>,
  KeysNamed<SteelLand, typeof landShape>,
  KeysNamed<SteelUse, typeof useShape>,
  KeysNamed<SteelWalk, typeof walkShape>,
  KeysNamed<SteelPergola, typeof pergolaShape>,
] = [true, true, true, true, true, true];
void EVERY_GROUND_KEY_NAMED;
