import { z } from 'zod';
import {
  oneOf,
  packAmount,
  packCount,
  packLabel,
  packMarketCode,
  packRate,
  packWhole,
} from '../market/stored-values';
import { FORECAST_STAGES } from '../proposals/forecast-stage';
import { CHECKLIST_ROW_MAKERS } from './checklist';
import { DRAWING_FACTS_SCHEMA } from './drawing-facts';
import { ENERGY_FACTS_SCHEMA } from './energy-facts-schema';
import { isCalendarDate } from './holidays';
import { type FormatPack, MEASUREMENT_SYSTEMS } from './pack';
import { PANEL_FACTS_DEFAULT } from './panel-facts';
import { ROOF_FACTS_DEFAULT, SETBACK_MEASURES } from './roof-facts';
import { STEEL_FACTS_SCHEMA } from './steel-facts-schema';
import { WIRING_FACTS_SCHEMA } from './wiring-facts-schema';

const stageLabel = z.object({ stage: z.string(), label: packLabel });
const partyLabel = z.object({ party: z.string(), label: packLabel });
const modeLabel = z.object({ mode: z.string(), label: packLabel });
const reasonLabel = z.object({ reason: z.string(), label: packLabel });
const coordinate = z.object({ latitude: z.number().finite(), longitude: z.number().finite() });
const area = z.object({
  code: z.string(),
  name: packLabel,
  coordinate,
  districts: z.array(z.object({ name: z.string(), coordinate })),
});
const proposalFacts = z.object({
  panelCapacityTolerance: packRate,
  inverterBandPercent: z.object({ from: packCount, to: packCount }),
  emiExample: z.object({ tenureYears: packCount, rate: packRate }),
  exportRatePerKwh: packAmount,
  tariffRise: packRate,
  lifetimeYears: packWhole,
  typicalTariffPerKwh: packAmount.nullable().default(null),
  forecastLikelihood: z.array(z.object({ stage: z.enum(FORECAST_STAGES), likelihood: packRate })),
});

const utilityPapers = z.object({
  operator: z.string(),
  drawings: z.array(z.string()).min(1),
  bom: z.boolean(),
  mostKw: z.number().positive().nullable(),
  source: z.object({ name: z.string(), year: packCount }),
});

const homeTariff = z.object({
  operator: z.string(),
  from: z.string().refine(isCalendarDate),
  steps: z.array(z.object({ upToKwh: z.number().positive().nullable(), perKwh: packAmount })),
  fixedPerMonth: z.object({ singlePhase: packAmount, threePhase: packAmount }),
  duty: packRate,
});

const D = ROOF_FACTS_DEFAULT;
const setbackOrNone = z.number().min(0).max(20).nullable().default(null);
/** Each roof fact a row may leave out reads the code's value (`roof-facts.ts`). */
const roofFacts = z.object({
  plinthHeightM: z.number().min(0).max(5).default(D.plinthHeightM),
  stairRoomHeightM: z.number().positive().max(20).default(D.stairRoomHeightM),
  parapetHeightM: z.number().min(0.1).max(3).default(D.parapetHeightM),
  wallThicknessM: z.number().min(0.02).max(1).default(D.wallThicknessM),
  overhangM: z.number().min(0).max(5).default(D.overhangM),
  setbackM: z.number().min(0).max(20).default(D.setbackM),
  setbackByEdge: z
    .object({
      eave: setbackOrNone,
      ridge: setbackOrNone,
      hipOrValley: setbackOrNone,
      gableEnd: setbackOrNone,
    })
    .nullable()
    .default(D.setbackByEdge),
  setbackMeasure: z.enum(SETBACK_MEASURES).default(D.setbackMeasure),
  clearPathM: z.number().min(0).max(5).default(D.clearPathM),
  materialOrder: z.array(z.string()).default([...D.materialOrder]),
  firstSlopeDeg: z.record(z.number().min(0).max(89)).default({ ...D.firstSlopeDeg }),
  openShedSlopeDeg: z.number().min(0).max(89).default(D.openShedSlopeDeg),
});

const P = PANEL_FACTS_DEFAULT;
const panelMetres = z.number().min(0).max(20);
const percent = z.number().min(0).max(100);
const hour = z.number().min(0).max(24);
/** Each panel fact a row may leave out reads the code's value (`panel-facts.ts`). */
const panelFacts = z.object({
  lowFlatM: panelMetres.default(P.lowFlatM),
  lowWeightsM: panelMetres.default(P.lowWeightsM),
  lowSlopedM: panelMetres.default(P.lowSlopedM),
  walkUnderM: panelMetres.default(P.walkUnderM),
  walkUnderMaxM: panelMetres.default(P.walkUnderMaxM),
  gapM: z.number().min(0).max(1).default(P.gapM),
  tiltDeg: z
    .object({
      rows: z.number().min(0).max(60),
      tents: z.number().min(0).max(60),
      block: z.number().min(0).max(60),
    })
    .default({ ...P.tiltDeg }),
  loadRaise: z.object({ upToKw: packCount, checkDays: packWhole }).nullable().default(P.loadRaise),
  netMetering: z
    .object({
      marks: z.array(z.string()),
      cellsFrom: z.string().refine(isCalendarDate).nullable(),
    })
    .default({ marks: [...P.netMetering.marks], cellsFrom: P.netMetering.cellsFrom }),
  winterHours: z.object({ from: hour, to: hour }).default({ ...P.winterHours }),
  winterGapRises: packCount.default(P.winterGapRises),
  shadeLimitPercent: percent.default(P.shadeLimitPercent),
  sideLimitPercent: percent.default(P.sideLimitPercent),
  photoSpareM: panelMetres.default(P.photoSpareM),
  wallGapM: panelMetres.default(P.wallGapM),
  wayM: z.number().min(0).max(5).default(P.wayM),
  crossWayM: z
    .object({ along: z.number().positive(), up: z.number().positive() })
    .default({ ...P.crossWayM }),
  personM: z.number().min(0.2).max(2).default(P.personM),
  fallWallM: z.number().min(0).max(3).default(P.fallWallM),
  overLidM: panelMetres.default(P.overLidM),
  ridgeM: panelMetres.default(P.ridgeM),
  valleyM: panelMetres.default(P.valleyM),
  mixGainPercent: percent.default(P.mixGainPercent),
});

/** `pack.formats` as a row stores it, validated whole and re-minted. */
export const FORMAT_PACK_SCHEMA: z.ZodType<FormatPack, z.ZodTypeDef, unknown> = z.object({
  id: packMarketCode,
  name: packLabel,
  locale: z.string(),
  currency: z.string(),
  currencySymbol: z.string().nullable(),
  symbolPosition: z.enum(['before', 'after']),
  currencyFractionDigits: packWhole,
  minorUnitDigits: packWhole,
  compactSteps: z.array(z.object({ from: packWhole, divisor: packWhole, suffix: z.string() })),
  clock: z.enum(['24h', '12h']),
  timeZone: z.string(),
  firstDayOfWeek: oneOf([1, 2, 3, 4, 5, 6, 7]),
  taxIdLabel: z.string(),
  bankRoutingLabel: z.string(),
  phone: z.object({ dialCode: z.string(), nsnGroups: z.array(packWhole), nsnLength: packWhole }),
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS),
  holidayCalendar: z.array(z.string()),
  otpDestinationDialCodes: z.array(z.string()),
  vocabulary: z.object({
    stages: z.array(stageLabel),
    skippableStages: z.array(z.string()),
    blockerParties: z.array(partyLabel),
    /** A pack stored before the projects module declares no reasons: it reads as none until the next revision. */
    blockerReasons: z.array(reasonLabel).default([]),
    paymentModes: z.array(modeLabel),
  }),
  documentChecklist: z.array(
    z.object({
      row: z.string(),
      label: packLabel,
      incentiveOnly: z.boolean().optional(),
      movesTo: z.string().optional(),
      madeBy: z.enum(CHECKLIST_ROW_MAKERS).optional(),
    }),
  ),
  /** A pack stored before the projects module declares no steps: it reads as none until the next revision. */
  installSteps: z.array(z.object({ step: z.string(), label: packLabel })).default([]),
  utilities: z.object({
    regions: z.array(
      z.object({
        region: z.string(),
        /** A pack stored before the studio declares no area code: the region then serves no area. */
        area: z.string().nullable().default(null),
        operators: z.array(z.string()),
      }),
    ),
    waits: z.array(
      z.object({
        procedure: z.string(),
        typicalWeeks: z.object({ from: packWhole, to: packWhole }),
      }),
    ),
    /** A pack stored before the Panels step holds no home prices: the usual tariff is read. */
    homeTariffs: z.array(homeTariff).default([]),
    /** A pack stored before the sets of papers holds none: each power company gets the usual set. */
    papers: z.array(utilityPapers).default([]),
  }),
  /** A pack stored before proposals declares no areas and no proposal facts, until the next revision. */
  areas: z.array(area).default([]),
  proposal: proposalFacts.nullable().default(null),
  /** A pack stored before the studio's roofs reads the common storey, 3 m, until its next revision. */
  storeyHeightM: z.number().positive().max(20).default(3),
  /** A pack stored before the typed roof reads a usual house roof, 10 × 8 m, until its next revision. */
  typedRoofLengthM: z.number().min(1).max(40).default(10),
  typedRoofWidthM: z.number().min(1).max(40).default(8),
  /** A pack stored before part e's roofs reads the code's own values, each field by itself. */
  roof: roofFacts.default({}),
  /** A pack stored before the studio's panels reads the code's own values, each field by itself. */
  panels: panelFacts.default({}),
  /** A pack stored before the studio's steel reads the code's own values, each field by itself. */
  steel: STEEL_FACTS_SCHEMA.default({}),
  /** A pack stored before the studio's wiring reads the code's own values, each fact by itself. */
  wiring: WIRING_FACTS_SCHEMA.default({}),
  /** A pack stored before the energy facts reads the code's own values, each fact by itself. */
  energy: ENERGY_FACTS_SCHEMA.default({}),
  /** A pack stored before the drawings names no standard: another market's would be wrong there. */
  drawings: DRAWING_FACTS_SCHEMA.default({}),
});
