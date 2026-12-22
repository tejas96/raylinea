import {
  type BatteryFacts,
  type BatteryPort,
  type Clearance,
  type InverterFacts,
  type InverterModel,
  isModelId,
  type MpptWindow,
  type OptimiserFacts,
  type SmallInputs,
  WIRING_FACT_MAX,
  WIRING_FACT_MIN,
  WIRING_FILLED_IN_MAX,
  WIRING_INPUTS_MAX,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { storedName } from './roof';
import type { KeysNamed } from './steel-shared';

/**
 * The inverter, battery and optimiser models a design copied in from the catalog, on the wire
 * (`T-M05-006`). A fact may be `null` or missing: both read as "not known". A fact this release does not
 * know is kept and sent back (`.passthrough()`), and a choice is read open, so a catalog that grows never
 * stops a design's saves.
 */

const number = z.number().min(WIRING_FACT_MIN).max(WIRING_FACT_MAX);
const count = z.number().int().min(1).max(WIRING_INPUTS_MAX);
const fact = number.nullable().optional();
const choice = storedName.nullable().optional();
/** The inverter brands it works with, with a comma between them. */
const brands = z.string().max(400).nullable().optional();
const phases = z
  .union([z.literal(1), z.literal(3)])
  .nullable()
  .optional();
const group = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z.object(shape).passthrough().nullable().optional();

const mpptShape = {
  count,
  minV: number,
  maxV: number,
  maxCurrentA: number,
  stringsPerMppt: count,
  maxShortCircuitA: number.optional(),
};
const smallInputsShape = {
  count,
  stringsPerMppt: count,
  maxCurrentA: number,
  maxShortCircuitA: number.optional(),
};
const batteryPortShape = {
  minV: number,
  maxV: number,
  maxA: number.optional(),
  maxKw: number.optional(),
};
const clearanceShape = {
  aboveMm: number.optional(),
  belowMm: number.optional(),
  sideMm: number.optional(),
  frontMm: number.optional(),
};

const inverterFactsShape = {
  kind: z.literal('inverter'),
  acKw: fact,
  phases,
  mppt: group(mpptShape),
  maxDcV: fact,
  efficiencyPct: fact,
  sort: choice,
  smallInputs: group(smallInputsShape),
  startV: fact,
  fullPowerMinV: fact,
  fullPowerMaxV: fact,
  maxPanelKw: fact,
  maxAcA: fact,
  acV: fact,
  dcSwitch: choice,
  surgeDc: choice,
  surgeAc: choice,
  battery: group(batteryPortShape),
  backupKw: fact,
  sideBySideBackup: choice,
  clearance: group(clearanceShape),
  widthMm: fact,
  heightMm: fact,
  depthMm: fact,
  weightKg: fact,
  ip: fact,
  outdoor: choice,
};

const microFactsShape = {
  kind: z.literal('micro_inverter'),
  ratedAcW: fact,
  phases,
  panels: fact,
  minPanelW: fact,
  maxPanelW: fact,
  minV: fact,
  maxV: fact,
  maxDcV: fact,
  maxDcA: fact,
  maxShortCircuitA: fact,
  maxAcA: fact,
  acV: fact,
  maxOnLine: fact,
};

const batteryFactsShape = {
  kind: z.literal('battery'),
  usableKwh: fact,
  nominalV: fact,
  chemistry: choice,
  powerKw: fact,
  cycleLife: fact,
  widthMm: fact,
  depthMm: fact,
  heightMm: fact,
  weightKg: fact,
  minV: fact,
  maxV: fact,
  maxModules: fact,
  side: choice,
  phases,
  worksWith: brands,
  backupSwitch: choice,
  maxSolarKw: fact,
  maxA: fact,
  dcBreaker: choice,
  ip: fact,
  outdoor: choice,
  clearance: group(clearanceShape),
};

const optimiserFactsShape = {
  kind: z.literal('optimiser'),
  ratedInputW: fact,
  does: choice,
  panels: fact,
  minV: fact,
  maxV: fact,
  maxA: fact,
  worksWith: brands,
  everyPanel: choice,
  fixedV: fact,
  minInString: fact,
  maxInString: fact,
  maxStringKw: fact,
};

/** Which item of the catalog a copy came from, and what a person reads it as. */
export const copiedShape = {
  item: uuidSchema.nullable(),
  brand: z.string().min(1).max(120),
  model: z.string().min(1).max(120),
};
export const batteryFactsSchema = z.object(batteryFactsShape).passthrough();
export const optimiserFactsSchema = z.object(optimiserFactsShape).passthrough();

/** A model's id, checked by its owner (`wiring-ids.ts`). */
export const modelId = z.string().refine(isModelId, 'A model id is m1 and up.');

const modelShape = {
  id: modelId,
  ...copiedShape,
  spec: z.discriminatedUnion('kind', [
    z.object(inverterFactsShape).passthrough(),
    z.object(microFactsShape).passthrough(),
  ]),
  // Dotted names of facts, read open: a fact a later studio adds may be filled in too.
  filledIn: z
    .array(z.string().regex(/^[a-z][A-Za-z0-9]{0,39}(?:\.[a-z][A-Za-z0-9]{0,39})?$/))
    .max(WIRING_FILLED_IN_MAX),
};
export const inverterModelSchema = z.object(modelShape).passthrough();

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_FACT_NAMED: [
  KeysNamed<Extract<InverterFacts, { readonly kind: 'inverter' }>, typeof inverterFactsShape>,
  KeysNamed<Extract<InverterFacts, { readonly kind: 'micro_inverter' }>, typeof microFactsShape>,
  KeysNamed<BatteryFacts, typeof batteryFactsShape>,
  KeysNamed<OptimiserFacts, typeof optimiserFactsShape>,
  KeysNamed<MpptWindow, typeof mpptShape>,
  KeysNamed<SmallInputs, typeof smallInputsShape>,
  KeysNamed<BatteryPort, typeof batteryPortShape>,
  KeysNamed<Clearance, typeof clearanceShape>,
  KeysNamed<InverterModel, typeof modelShape>,
] = [true, true, true, true, true, true, true, true, true];
void EVERY_FACT_NAMED;
