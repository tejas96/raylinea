import { z } from 'zod';
import type {
  BatteryPort,
  BatterySpec,
  Clearance,
  InverterSpec,
  MicroInverterSpec,
  MpptWindow,
  OptimiserSpec,
  SmallInputs,
} from '../studio/device-sheets';
import {
  BACKUP_SWITCHES,
  BATTERY_CHEMISTRIES,
  BATTERY_SIDES,
  INVERTER_SORTS,
  OPTIMISER_JOBS,
  SURGE_TYPES,
  YES_NO,
} from '../studio/device-sheets';
import { PANEL_FALL_MAX_PCT } from '../studio/panels';
import { brokenOrders } from './spec-orders';
import type { CatalogSpec, PanelSpec, SpecPath } from './spec-shapes';
import { type ComponentKind, PANEL_TECHNOLOGIES } from './vocabulary';

/**
 * The gates that refuse a physically impossible spec at the write, so it never reaches a picker.
 * Ported from the POC's `panels.ts`, `inverters.ts`, `batteries.ts` and
 * `catalog.test.ts`. The shapes themselves are `spec-shapes.ts`'s.
 */

const positive = z.number().finite().positive();
const negative = z.number().finite().negative();
const count = z.number().int().positive();
const warrantyYears = positive.optional();
const some = positive.optional();
const someCount = count.optional();
const phases = z.union([z.literal(1), z.literal(3)]);
const yesNo = z.enum(YES_NO).optional();
/** As long as a brand or a model may be. */
const NAMES_MAX = 120;
const worksWith = z.string().trim().min(1).max(NAMES_MAX).optional();
const clearance = z
  .object({
    aboveMm: some,
    belowMm: some,
    sideMm: some,
    frontMm: some,
  } satisfies Gates<Clearance>)
  .optional();

/** Every fact of a shape has its gate: one the shape gained and nobody read would be dropped here. */
type Gates<Shape> = Readonly<Record<keyof Shape, z.ZodTypeAny>>;

// Unknown keys are dropped, never refused: a spec newer code wrote must still read on a machine
// the release has not reached yet.
const PANEL_ENVELOPE = z.object({
  kind: z.literal('panel'),
  watt: positive,
  technology: z.enum(PANEL_TECHNOLOGIES),
  lengthMm: positive,
  widthMm: positive,
  vocV: positive,
  vmpV: positive,
  iscA: positive,
  impA: positive,
  tempCoeffVocPct: negative,
  tempCoeffPmaxPct: negative.optional(),
  bifacialityPct: positive.max(100).optional(),
  warrantyYears,
  weightKg: positive.optional(),
  maxSystemV: some,
  maxFuseA: some,
  firstYearFallPct: positive.max(PANEL_FALL_MAX_PCT.firstYearFallPct).optional(),
  yearlyFallPct: positive.max(PANEL_FALL_MAX_PCT.yearlyFallPct).optional(),
} satisfies Gates<PanelSpec>);

const INVERTER_ENVELOPE = z.object({
  kind: z.literal('inverter'),
  acKw: positive,
  phases,
  mppt: z.object({
    count,
    minV: positive,
    maxV: positive,
    maxCurrentA: positive,
    stringsPerMppt: count,
    maxShortCircuitA: some,
  } satisfies Gates<MpptWindow>),
  maxDcV: positive,
  efficiencyPct: positive.lt(100),
  warrantyYears,
  sort: z.enum(INVERTER_SORTS).optional(),
  smallInputs: z
    .object({
      count,
      stringsPerMppt: count,
      maxCurrentA: positive,
      maxShortCircuitA: some,
    } satisfies Gates<SmallInputs>)
    .optional(),
  startV: some,
  fullPowerMinV: some,
  fullPowerMaxV: some,
  maxPanelKw: some,
  maxAcA: some,
  acV: some,
  dcSwitch: yesNo,
  surgeDc: z.enum(SURGE_TYPES).optional(),
  surgeAc: z.enum(SURGE_TYPES).optional(),
  battery: z
    .object({
      minV: positive,
      maxV: positive,
      maxA: some,
      maxKw: some,
    } satisfies Gates<BatteryPort>)
    .optional(),
  backupKw: some,
  sideBySideBackup: yesNo,
  clearance,
  widthMm: some,
  heightMm: some,
  depthMm: some,
  weightKg: some,
  ip: someCount,
  outdoor: yesNo,
} satisfies Gates<InverterSpec>);

const BATTERY_ENVELOPE = z.object({
  kind: z.literal('battery'),
  usableKwh: positive,
  nominalV: positive,
  chemistry: z.enum(BATTERY_CHEMISTRIES),
  powerKw: positive,
  cycleLife: count,
  warrantyYears,
  widthMm: positive,
  depthMm: positive,
  heightMm: positive,
  weightKg: positive,
  minV: some,
  maxV: some,
  maxModules: someCount,
  side: z.enum(BATTERY_SIDES).optional(),
  phases: phases.optional(),
  worksWith,
  backupSwitch: z.enum(BACKUP_SWITCHES).optional(),
  maxSolarKw: some,
  maxA: some,
  dcBreaker: yesNo,
  ip: someCount,
  outdoor: yesNo,
  clearance,
} satisfies Gates<BatterySpec>);

const MICRO_INVERTER_ENVELOPE = z.object({
  kind: z.literal('micro_inverter'),
  ratedAcW: positive,
  warrantyYears,
  phases: phases.optional(),
  panels: someCount,
  minPanelW: some,
  maxPanelW: some,
  minV: some,
  maxV: some,
  maxDcV: some,
  maxDcA: some,
  maxShortCircuitA: some,
  maxAcA: some,
  acV: some,
  maxOnLine: someCount,
} satisfies Gates<MicroInverterSpec>);

const OPTIMISER_ENVELOPE = z.object({
  kind: z.literal('optimiser'),
  ratedInputW: positive,
  warrantyYears,
  does: z.enum(OPTIMISER_JOBS).optional(),
  panels: someCount,
  minV: some,
  maxV: some,
  maxA: some,
  worksWith,
  everyPanel: yesNo,
  fixedV: some,
  minInString: someCount,
  maxInString: someCount,
  maxStringKw: some,
} satisfies Gates<OptimiserSpec>);

/**
 * Every kind's envelope as one schema, discriminated by `kind`, so a form, a route and a stored read
 * refuse the same spec. A failed field-order gate carries no message: it carries the field it is
 * compared with, and `i18n` words it. Exported for the create body's contract; it
 * parses specs and computes no figure, which `tests/money/device-entry.test.ts` records.
 */
export const catalogSpecSchema: z.ZodType<CatalogSpec, z.ZodTypeDef, unknown> = z
  .discriminatedUnion('kind', [
    PANEL_ENVELOPE,
    INVERTER_ENVELOPE,
    BATTERY_ENVELOPE,
    MICRO_INVERTER_ENVELOPE,
    OPTIMISER_ENVELOPE,
  ])
  .superRefine((spec, ctx) => {
    for (const { field, rule, than } of brokenOrders(spec)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: field.split('.'),
        params: { [rule]: than },
      });
    }
  });

/**
 * One field of a kind's envelope as a reader of loose text sees it: its dotted
 * path, whether the envelope requires it, and the values it takes when it is a closed set. DERIVED
 * from the envelopes above, so a field added to one is importable the day it lands.
 */
export interface SpecField {
  readonly path: SpecPath;
  readonly required: boolean;
  readonly values: readonly (string | number)[] | null;
  /** One line of words, as printed; every other open field is a number. */
  readonly text: boolean;
  /** A count: no part of one. */
  readonly whole: boolean;
  /** A loss: always below zero. */
  readonly belowZero: boolean;
}

function fieldsOf(shape: z.ZodRawShape, prefix: string, required: boolean): SpecField[] {
  return Object.entries(shape).flatMap(([key, schema]): SpecField[] => {
    if (key === 'kind') return [];
    const optional = schema instanceof z.ZodOptional;
    const inner: z.ZodTypeAny = optional ? schema.unwrap() : schema;
    if (inner instanceof z.ZodObject) return fieldsOf(inner.shape, `${key}.`, !optional);
    // The envelopes are held to the shapes (`Gates`), so their keys are the shapes' own.
    const path = `${prefix}${key}` as SpecPath;
    const values =
      inner instanceof z.ZodEnum
        ? (inner.options as readonly string[])
        : inner instanceof z.ZodUnion
          ? (inner.options as readonly z.ZodLiteral<number>[]).map((option) => option.value)
          : null;
    const text = inner instanceof z.ZodString;
    const whole = inner instanceof z.ZodNumber && inner.isInt;
    const belowZero = inner === negative;
    return [{ path, required: required && !optional, values, text, whole, belowZero }];
  });
}

export const SPEC_FIELDS: Readonly<Record<ComponentKind, readonly SpecField[]>> = {
  panel: fieldsOf(PANEL_ENVELOPE.shape, '', true),
  inverter: fieldsOf(INVERTER_ENVELOPE.shape, '', true),
  battery: fieldsOf(BATTERY_ENVELOPE.shape, '', true),
  micro_inverter: fieldsOf(MICRO_INVERTER_ENVELOPE.shape, '', true),
  optimiser: fieldsOf(OPTIMISER_ENVELOPE.shape, '', true),
};

/** The field a path from outside names — a failure's, a file's — or `null` where no fact has it. */
export function specFieldNamed(path: string): SpecField | null {
  const fields = Object.values(SPEC_FIELDS).flat();
  return fields.find((field) => field.path === path) ?? null;
}

export type SpecParse =
  | { readonly ok: true; readonly spec: CatalogSpec }
  /** Each field that failed once, as a dotted path (`mppt.maxV`); empty for the envelope itself. */
  | { readonly ok: false; readonly failedFields: readonly string[] };

/** A spec read whole — from a form, a request body or a stored row. */
export function parseCatalogSpec(raw: unknown): SpecParse {
  const parsed = catalogSpecSchema.safeParse(raw);
  if (parsed.success) return { ok: true, spec: parsed.data };
  const fields = parsed.error.issues.map((issue) => issue.path.join('.'));
  return { ok: false, failedFields: [...new Set(fields)] };
}

const isGroup = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

/**
 * A spec sent again over the stored one: a fact it does not name keeps its stored value, inside a
 * group too. An app drops each fact it does not know as it reads, so an older one that sends an item
 * back would otherwise wipe the newer facts. Refused where the two together break a gate.
 */
export function specKeeping(stored: CatalogSpec, sent: CatalogSpec): SpecParse {
  const both: Record<string, unknown> = { ...stored, ...sent };
  for (const [key, was] of Object.entries(stored)) {
    const now = both[key];
    if (isGroup(was) && isGroup(now)) both[key] = { ...was, ...now };
  }
  const parsed = parseCatalogSpec(both);
  // As merged, never as parsed: a fact newer than this machine stays too.
  return parsed.ok ? { ok: true, spec: both as unknown as CatalogSpec } : parsed;
}
