import {
  PANEL_AREA_CORNERS_MAX,
  PANEL_AREA_CORNERS_TOTAL_MAX,
  PANEL_AREAS_READ_MAX,
  PANEL_FACT_MAX,
  PANEL_FACT_MIN,
  PANEL_FALL_MAX_PCT,
  PANEL_GAP_MAX_M,
  PANEL_KINDS_READ_MAX,
  PANEL_LINE_MAX_M,
  PANEL_LINES_MAX,
  PANEL_LOW_MAX_M,
  PANEL_MARKS_READ_MAX,
  PANEL_ROD_MAX_M,
  PANEL_RODS_MAX,
  PANEL_ROWS_READ_MAX,
  PANEL_SIDE_MAX_MM,
  PANEL_SIDE_MIN_MM,
  PANEL_SIDES_OFF_MAX,
  PANEL_TILT_MAX_DEG,
  PANEL_WATT_MAX,
  PANEL_WAY_MAX_M,
  PANEL_WAYS_UP_MAX,
  PANELS_ACROSS_MAX,
  PANELS_ASKED_KWP_MAX,
  PANELS_OUT_READ_MAX,
  PANELS_UP_MAX,
  PANELS_WANTED_MAX,
  PROGRAM_NUMBER_MAX,
  PROGRAM_NUMBER_MIN,
  PROGRAM_NUMBERS_MAX,
  ROOF_CORNERS_MIN,
  ROOFS_READ_MAX,
  STEEL_CLAMP_MM,
  STEEL_HOLE_SPACING_MM,
  STEEL_PANEL_FRAME_MM,
  type StudioPanels,
  VALUE_SETTERS,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { groundPointSchema, setDegreesTo, setMetres, storedName } from './roof';

/**
 * The panels of a design on the wire (domain's `StudioPanels`). Every reader takes them
 * one release before any studio writes them (`CLAUDE.md` §8, expand then contract).
 *
 * A key this release does not know is KEPT and sent back, in the panels and in each thing they hold
 * (`.passthrough()`), so a field a later studio adds needs no reader's release before it — unless it
 * holds a place or names a roof, which an older page would keep and leave behind when the roof moves
 * (`panel-places.ts`). It is never made strict: the api reads stored designs, and refusing what it
 * once took is a break. The shared values and points inside stay strict, as everywhere in the document.
 *
 * A row, an area or a safety item that names a roof or a panel model that is gone is no fault: a
 * refusal would stop the studio's saves for good. It is kept, not drawn, and dropped by the next
 * change (`panelsTidied`).
 */

const setBy = z.enum(VALUE_SETTERS);
const roofRef = uuidSchema;

/** A list whose things each have their own id. */
export const listed = <Item extends z.ZodTypeAny>(item: Item, max: number) =>
  z
    .array(item)
    .max(max)
    .refine((items) => new Set(items.map(({ id }) => id)).size === items.length, {
      message: 'Each one on the design has its own id.',
    });

const panelSide = z.number().min(PANEL_SIDE_MIN_MM).max(PANEL_SIDE_MAX_MM).nullable();
const panelFact = z.number().min(PANEL_FACT_MIN).max(PANEL_FACT_MAX).nullable();
const panelClamp = z.number().min(STEEL_CLAMP_MM.min).max(STEEL_CLAMP_MM.max).nullable().optional();

const panelFactsSchema = z
  .object({
    watt: z.number().min(1).max(PANEL_WATT_MAX).nullable(),
    lengthMm: panelSide,
    widthMm: panelSide,
    technology: z.string().max(40).nullable(),
    weightKg: panelFact,
    vocV: panelFact,
    vmpV: panelFact,
    iscA: panelFact,
    impA: panelFact,
    tempCoeffVocPct: panelFact,
    tempCoeffPmaxPct: panelFact,
    bifacialityPct: panelFact,
    warrantyYears: panelFact,
    // The panel's clamp range and hole spacing: read from this release, written from
    // the next (`CLAUDE.md` §8). Absent on a design from before them: not known.
    clampFromMm: panelClamp,
    clampToMm: panelClamp,
    clampShortSide: z.boolean().nullable().optional(),
    holeSpacingMm: z
      .number()
      .min(STEEL_HOLE_SPACING_MM.min)
      .max(STEEL_HOLE_SPACING_MM.max)
      .nullable()
      .optional(),
    // The panel's frame height: absent on a design from before it, not known; an older
    // reader keeps it (`passthrough`).
    frameMm: z
      .number()
      .min(STEEL_PANEL_FRAME_MM.min)
      .max(STEEL_PANEL_FRAME_MM.max)
      .nullable()
      .optional(),
    // The most volts it stands in a string and its largest fuse: absent, as an older
    // design has them, is not known, as `null` is; an older reader keeps them (`passthrough`).
    maxSystemV: panelFact.optional(),
    maxFuseA: panelFact.optional(),
    // What its power falls in the first year, and in each year after it, %: as the two above. Bounded as in
    // the catalog, or a year counted with it is no number.
    firstYearFallPct: z
      .number()
      .min(0)
      .max(PANEL_FALL_MAX_PCT.firstYearFallPct)
      .nullable()
      .optional(),
    yearlyFallPct: z.number().min(0).max(PANEL_FALL_MAX_PCT.yearlyFallPct).nullable().optional(),
  })
  .passthrough()
  .refine(
    ({ clampFromMm, clampToMm }) =>
      typeof clampFromMm !== 'number' || typeof clampToMm !== 'number' || clampFromMm <= clampToMm,
    { message: 'A clamp range starts before it ends.', path: ['clampToMm'] },
  );

/** The name of a fact, read open: a later build may know one that this one does not. */
const factNameSchema = z.string().regex(/^[a-z][A-Za-z0-9]{0,39}$/);
/** The brand or the model of a thing, as its datasheet has it. */
const sheetNameSchema = z.string().min(1).max(120);

const panelKindSchema = z
  .object({
    id: uuidSchema,
    item: uuidSchema.nullable(),
    ...{ brand: sheetNameSchema, model: sheetNameSchema },
    marks: z.array(z.string().min(1).max(40)).max(PANEL_MARKS_READ_MAX),
    spec: panelFactsSchema,
    filledIn: z.array(factNameSchema).max(40),
  })
  .passthrough();

/** Every place a row can have: its panels along, its tiers, and a tent's two sides. */
export const PLACES_IN_ROW_MAX = PANELS_ACROSS_MAX * PANELS_UP_MAX * 2;

const panelRowSchema = z
  .object({
    id: uuidSchema,
    on: roofRef,
    kind: uuidSchema,
    form: storedName,
    at: groundPointSchema,
    turnDeg: z.number().min(0).max(360),
    way: storedName,
    across: z.number().int().min(1).max(PANELS_ACROSS_MAX),
    up: z.number().int().min(1).max(PANELS_UP_MAX),
    out: z
      .array(
        z
          .number()
          .int()
          .min(0)
          .max(PLACES_IN_ROW_MAX - 1),
      )
      .max(PLACES_IN_ROW_MAX),
    tilt: setDegreesTo(PANEL_TILT_MAX_DEG),
    low: setMetres(0, PANEL_LOW_MAX_M),
    gap: setMetres(0, PANEL_GAP_MAX_M),
    hold: storedName,
    locked: z.boolean().optional(),
    setBy,
  })
  .passthrough();

const panelSetupSchema = z
  .object({
    on: roofRef,
    kind: uuidSchema,
    hold: storedName,
    lie: storedName.optional(),
    way: storedName.optional(),
    want: z.object({ count: z.number().int().min(0).max(PANELS_WANTED_MAX), setBy }).passthrough(),
    shady: z.boolean().optional(),
    closer: z.boolean().optional(),
    over: z.boolean().optional(),
    levelWith: roofRef.optional(),
    none: z.boolean().optional(),
    sidesOff: z.array(groundPointSchema).max(PANEL_SIDES_OFF_MAX).optional(),
  })
  .passthrough();

const panelAreaSchema = z
  .object({
    id: uuidSchema,
    on: roofRef,
    corners: z.array(groundPointSchema).min(ROOF_CORNERS_MIN).max(PANEL_AREA_CORNERS_MAX),
  })
  .passthrough();

const panelSafetySchema = z
  .object({
    wayM: setMetres(0, PANEL_WAY_MAX_M).optional(),
    waysUp: listed(
      z.object({ id: uuidSchema, on: roofRef, at: groundPointSchema }).passthrough(),
      PANEL_WAYS_UP_MAX,
    ),
    lines: listed(
      z
        .object({
          id: uuidSchema,
          on: roofRef,
          kind: storedName,
          from: groundPointSchema,
          to: groundPointSchema,
          height: setMetres(0, PANEL_LINE_MAX_M).optional(),
        })
        .passthrough(),
      PANEL_LINES_MAX,
    ),
    rods: listed(
      z
        .object({
          id: uuidSchema,
          on: roofRef,
          at: groundPointSchema,
          height: setMetres(0, PANEL_ROD_MAX_M),
        })
        .passthrough(),
      PANEL_RODS_MAX,
    ),
  })
  .passthrough();

/** What PVsyst wants to know of a panel or an inverter, and no datasheet of the design has. */
const programNumberSchema = z
  .object({
    ...{ brand: sheetNameSchema, model: sheetNameSchema },
    fact: factNameSchema,
    value: z.number().min(PROGRAM_NUMBER_MIN).max(PROGRAM_NUMBER_MAX),
  })
  .passthrough();

/** Typed as domain's own shape, so every place the document travels names it, never spells it out. */
export const studioPanelsSchema: z.ZodType<StudioPanels, z.ZodTypeDef, StudioPanels> = z
  .object({
    kinds: listed(panelKindSchema, PANEL_KINDS_READ_MAX),
    setups: z
      .array(panelSetupSchema)
      .max(ROOFS_READ_MAX)
      .refine((setups) => new Set(setups.map(({ on }) => on)).size === setups.length, {
        message: 'A roof has one card’s choices.',
      }),
    rows: listed(panelRowSchema, PANEL_ROWS_READ_MAX).refine(
      (rows) => rows.reduce((sum, { out }) => sum + out.length, 0) <= PANELS_OUT_READ_MAX,
      { message: 'The rows hold more empty places than a design keeps.' },
    ),
    keepFree: listed(panelAreaSchema, PANEL_AREAS_READ_MAX).refine(
      (areas) =>
        areas.reduce((sum, { corners }) => sum + corners.length, 0) <= PANEL_AREA_CORNERS_TOTAL_MAX,
      { message: 'The areas hold more corners than a design keeps.' },
    ),
    safety: panelSafetySchema,
    askedKwp: z.number().min(0).max(PANELS_ASKED_KWP_MAX).optional(),
    programNumbers: z
      .array(programNumberSchema)
      .max(PROGRAM_NUMBERS_MAX)
      .refine(
        (typed) =>
          new Set(typed.map(({ brand, model, fact }) => JSON.stringify([brand, model, fact])))
            .size === typed.length,
        { message: 'A model has one value for a fact.' },
      )
      .optional(),
  })
  .passthrough();
