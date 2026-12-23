import {
  type CableHand,
  type CablePoint,
  type EarthPit,
  isBoxId,
  isCableName,
  isStringId,
  type PanelRun,
  PICTURE_PLACES,
  type StringOnBox,
  type StringOnLine,
  type StudioWiring,
  VALUE_SETTERS,
  WIRING_AIR_LEAST_C,
  WIRING_AIR_MOST_C,
  WIRING_BATTERY_UNITS_MAX,
  WIRING_BENDS_MAX,
  WIRING_BOARDS_MAX,
  WIRING_BOXES_MAX,
  WIRING_CABLE_MAX_MM2,
  WIRING_CABLE_POINTS_MAX,
  WIRING_EXPORT_MAX_KW,
  WIRING_IDS_MAX,
  WIRING_INPUTS_MAX,
  WIRING_INSIDE_MAX_M,
  WIRING_MODELS_MAX,
  WIRING_PITS_MAX,
  WIRING_RUNS_MAX,
  WIRING_SETTLED_MAX,
  WIRING_STRING_RUNS_MAX,
  WIRING_STRINGS_MAX,
  WIRING_UP_MAX_M,
  type WiredBattery,
  type WiredBoard,
  type WiredBox,
  type WiredOptimisers,
  type WiredString,
  type WirePlace,
  type WiringAir,
  type WiringStation,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { listed, PLACES_IN_ROW_MAX } from './panels';
import { groundPointSchema, storedName } from './roof';
import type { KeysNamed } from './steel-shared';
import { wiringChecked } from './wiring-checks';
import {
  batteryFactsSchema,
  copiedShape,
  inverterModelSchema,
  modelId,
  optimiserFactsSchema,
} from './wiring-models';

/**
 * The wiring of a design on the wire (domain's `StudioWiring`, `T-M05-006`). Every reader takes it one
 * release before any studio writes it (`CLAUDE.md` §8, expand then contract).
 *
 * A key this release does not know is KEPT and sent back, in the wiring and in each thing it holds
 * (`.passthrough()`), so an old machine never drops what a new page wrote. What names a thing of the
 * wiring itself (a model, an inverter, a string, the battery of a bent cable) must name one that is there
 * (`wiring-checks.ts`). A string on a row, or a place on a roof, that is gone is no fault: a refusal would
 * stop the studio's saves for good. It is dropped, or asked about, by the next change (`wiringTidied`).
 */

const setBy = z.enum(VALUE_SETTERS);
const roofRef = uuidSchema;
/** The ids the design gives its wiring, each checked by its owner (`wiring-ids.ts`). */
const boxId = z.string().refine(isBoxId, 'An inverter id is b1 and up.');
const stringId = z.string().refine(isStringId, 'A string id is s1 and up.');
const cableName = z.string().max(80).refine(isCableName, 'A cable is named by what it serves.');
const phase = z.union([z.literal(1), z.literal(2), z.literal(3)]).optional();
const upM = z.number().min(0).max(WIRING_UP_MAX_M);

const anyPlace = { at: groundPointSchema, faceDeg: z.number().min(0).max(360), setBy };
const onWall = {
  ...anyPlace,
  roof: roofRef,
  upM,
  insideM: z.number().min(0).max(WIRING_INSIDE_MAX_M).optional(),
};
/** Its place on each other picture opened, from the one on screen, as `objectShiftBy` keeps a thing's. */
const shiftBy = z.record(z.enum(PICTURE_PLACES), groundPointSchema).optional();
const onRoof = { ...anyPlace, roof: roofRef };
const onGround = { ...anyPlace, shiftBy, room: z.literal(true).optional() };
const placeSchema = z.discriminatedUnion('on', [
  z.object({ on: z.literal('wall'), ...onWall }).passthrough(),
  z.object({ on: z.literal('inside'), ...onWall }).passthrough(),
  z.object({ on: z.literal('roof'), ...onRoof }).passthrough(),
  z.object({ on: z.literal('ground'), ...onGround }).passthrough(),
]);

const boxShape = { id: boxId, model: modelId, phase, place: placeSchema, setBy };

const cell = z
  .number()
  .int()
  .min(0)
  .max(PLACES_IN_ROW_MAX - 1);
const runShape = { row: uuidSchema, from: cell, to: cell };
const runSchema = z.object(runShape).passthrough();
const runs = z.array(runSchema).max(WIRING_RUNS_MAX);

const onBoxShape = {
  box: boxId,
  input: z
    .number()
    .int()
    .min(0)
    .max(WIRING_INPUTS_MAX - 1),
};
const onLineShape = { line: modelId, phase };
const stringShape = {
  id: stringId,
  to: z.union([z.object(onBoxShape).passthrough(), z.object(onLineShape).passthrough()]),
  runs: z.array(runSchema).min(1).max(WIRING_STRING_RUNS_MAX),
  flip: z.literal(true).optional(),
  setBy,
};

const batteryShape = {
  ...copiedShape,
  spec: batteryFactsSchema,
  count: z.number().int().min(1).max(WIRING_BATTERY_UNITS_MAX),
  joins: z.union([z.literal('ac'), z.object({ box: boxId }).passthrough()]),
  phase,
  place: placeSchema,
  setBy,
};

const optimisersShape = { ...copiedShape, spec: optimiserFactsSchema, under: runs };

const boardShape = {
  kind: storedName,
  boxes: z.array(boxId).max(WIRING_BOXES_MAX),
  nth: z
    .number()
    .int()
    .min(0)
    .max(WIRING_INPUTS_MAX - 1)
    .optional(),
  place: placeSchema,
};

const pointShape = { roof: roofRef.nullable(), at: groundPointSchema, upM };
const bendShape = {
  cable: cableName,
  points: z.array(z.object(pointShape).passthrough()).max(WIRING_CABLE_POINTS_MAX),
  shiftBy,
  mm2: z.number().positive().max(WIRING_CABLE_MAX_MM2).optional(),
};
const pitShape = { of: storedName, box: boxId.optional(), at: groundPointSchema, shiftBy };

const airC = z.number().min(WIRING_AIR_LEAST_C).max(WIRING_AIR_MOST_C);
const stationShape = {
  name: z.string().min(1).max(120),
  km: z.number().min(0).max(20_000),
  lowC: airC,
  highC: airC,
  higherM: z.number().min(-10_000).max(10_000).nullable(),
  source: z.string().min(1).max(400),
};
const airShape = {
  coldC: airC,
  hotC: airC,
  from: storedName,
  station: z.object(stationShape).passthrough().nullable(),
};

const lastId = z.number().int().min(0).max(WIRING_IDS_MAX);
const wiringShape = {
  maker: z.number().int().min(1).max(999),
  grid: storedName,
  models: listed(inverterModelSchema, WIRING_MODELS_MAX),
  boxes: listed(z.object(boxShape).passthrough(), WIRING_BOXES_MAX),
  strings: listed(z.object(stringShape).passthrough(), WIRING_STRINGS_MAX),
  lastString: lastId,
  lastBox: lastId,
  meter: placeSchema.optional(),
  joins: placeSchema.optional(),
  exportKw: z.number().min(0).max(WIRING_EXPORT_MAX_KW).optional(),
  diesel: z.boolean().optional(),
  // One for each inverter, and one on the AC side.
  batteries: z
    .array(z.object(batteryShape).passthrough())
    .max(WIRING_BOXES_MAX + 1)
    .optional(),
  optimisers: z.object(optimisersShape).passthrough().optional(),
  boards: z.array(z.object(boardShape).passthrough()).max(WIRING_BOARDS_MAX).optional(),
  bends: z.array(z.object(bendShape).passthrough()).max(WIRING_BENDS_MAX).optional(),
  pits: z.array(z.object(pitShape).passthrough()).max(WIRING_PITS_MAX).optional(),
  leftOut: runs.optional(),
  air: z.object(airShape).passthrough(),
  settled: z.array(storedName).max(WIRING_SETTLED_MAX).optional(),
};

/** Typed as domain's own shape, so every place the document travels names it, never spells it out. */
export const studioWiringSchema: z.ZodType<StudioWiring, z.ZodTypeDef, unknown> = z
  .object(wiringShape)
  .passthrough()
  .superRefine(wiringChecked);

type PlaceOn<On extends WirePlace['on']> = Extract<WirePlace, { readonly on: On }>;
/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_WIRING_KEY_NAMED: [
  KeysNamed<Omit<PlaceOn<'wall' | 'inside'>, 'on'>, typeof onWall>,
  KeysNamed<Omit<PlaceOn<'roof'>, 'on'>, typeof onRoof>,
  KeysNamed<Omit<PlaceOn<'ground'>, 'on'>, typeof onGround>,
  KeysNamed<StringOnBox, typeof onBoxShape>,
  KeysNamed<StringOnLine, typeof onLineShape>,
  KeysNamed<StudioWiring, typeof wiringShape>,
  KeysNamed<WiredBox, typeof boxShape>,
  KeysNamed<WiredString, typeof stringShape>,
  KeysNamed<PanelRun, typeof runShape>,
  KeysNamed<WiredBattery, typeof batteryShape>,
  KeysNamed<WiredOptimisers, typeof optimisersShape>,
  KeysNamed<WiredBoard, typeof boardShape>,
  KeysNamed<CableHand, typeof bendShape>,
  KeysNamed<CablePoint, typeof pointShape>,
  KeysNamed<EarthPit, typeof pitShape>,
  KeysNamed<WiringAir, typeof airShape>,
  KeysNamed<WiringStation, typeof stationShape>,
] = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];
void EVERY_WIRING_KEY_NAMED;
