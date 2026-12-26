import type { MeasurementSystem } from '../format/pack';
import { ROOF_HEIGHT_MAX_M } from './roof-height';
import {
  OVERHANG_MAX_M,
  PARAPET_HEIGHT_MAX_M,
  PARAPET_HEIGHT_MIN_M,
  ROOF_TEETH_MAX,
  SETBACK_MAX_M,
  SLOPE_MAX_DEG,
  WALL_THICKNESS_MAX_M,
  WALL_THICKNESS_MIN_M,
} from './roof-parts';

/**
 * The numbers a roof's sheet sets beyond its height: for each, its slider's
 * track, how far typing takes it, the studio's own value, and how a person's value is kept. A roof
 * stores only what a person set: an absent value is the studio's, so a reset takes it away and a
 * later change of material or market still reaches it. A side's own parapet height, setback,
 * overhang, slope and eave follow its roof's until a person sets them.
 */
export const ROOF_NUMBERS = [
  'slope',
  'upper_slope',
  'break_in',
  'teeth',
  'raised_height',
  'raised_width',
  'valley',
  'overhang',
  'eave',
  'parapet_height',
  'setback',
  'thickness',
] as const;
export type RoofNumber = (typeof ROOF_NUMBERS)[number];

/** The numbers a side holds of its own. */
export const SIDE_NUMBERS = [
  'parapet_height',
  'setback',
  'overhang',
  'slope',
  'eave',
] as const satisfies readonly RoofNumber[];
export type SideNumber = (typeof SIDE_NUMBERS)[number];

/** How a number is shown: a length, an angle, a count, or a share of the roof's width. */
export type RoofNumberUnit = 'metres' | 'degrees' | 'count' | 'share';

interface Track {
  readonly min: number;
  readonly max: number;
}

export interface RoofNumberSpec {
  readonly unit: RoofNumberUnit;
  /** The slider's ends and step. */
  readonly slide: Track & { readonly step: number };
  /** How far typing takes it: a low band, a steep roof. No value between its ends is refused. */
  readonly typed: Track;
}

/** A mansard's or a gambrel's lower slope is steep: its slider's track. */
export const LOWER_SLOPE_SLIDE = { min: 30, max: 80, step: 1 } as const;

/** A guessed parapet above this keeps its amber dot until a person says its height. */
export const PARAPET_CHECK_ABOVE_M = 1.5;

export const ROOF_NUMBER_SPECS: Record<RoofNumber, RoofNumberSpec> = {
  slope: {
    unit: 'degrees',
    slide: { min: 0, max: 60, step: 1 },
    typed: { min: 0, max: SLOPE_MAX_DEG },
  },
  upper_slope: {
    unit: 'degrees',
    slide: { min: 0, max: 45, step: 1 },
    typed: { min: 0, max: SLOPE_MAX_DEG },
  },
  break_in: {
    unit: 'metres',
    slide: { min: 0.2, max: 1.6, step: 0.05 },
    typed: { min: 0.05, max: SETBACK_MAX_M },
  },
  teeth: {
    unit: 'count',
    slide: { min: 1, max: 12, step: 1 },
    typed: { min: 1, max: ROOF_TEETH_MAX },
  },
  raised_height: {
    unit: 'metres',
    slide: { min: 0.2, max: 3, step: 0.05 },
    typed: { min: 0.1, max: 10 },
  },
  raised_width: {
    unit: 'metres',
    slide: { min: 0.5, max: 10, step: 0.1 },
    typed: { min: 0.2, max: 100 },
  },
  valley: {
    unit: 'share',
    slide: { min: 0.1, max: 0.9, step: 0.05 },
    typed: { min: 0.1, max: 0.9 },
  },
  overhang: {
    unit: 'metres',
    slide: { min: 0, max: 1.5, step: 0.05 },
    typed: { min: 0, max: OVERHANG_MAX_M },
  },
  // A side's eave raised above the roof's low edge: an off-centre ridge, a split-level roof.
  eave: {
    unit: 'metres',
    slide: { min: 0, max: 3, step: 0.05 },
    typed: { min: 0, max: ROOF_HEIGHT_MAX_M },
  },
  parapet_height: {
    unit: 'metres',
    slide: { min: 0.3, max: 2, step: 0.05 },
    typed: { min: PARAPET_HEIGHT_MIN_M, max: PARAPET_HEIGHT_MAX_M },
  },
  setback: {
    unit: 'metres',
    slide: { min: 0, max: 3, step: 0.05 },
    typed: { min: 0, max: SETBACK_MAX_M },
  },
  thickness: {
    unit: 'metres',
    slide: { min: 0.1, max: 0.5, step: 0.01 },
    typed: { min: WALL_THICKNESS_MIN_M, max: WALL_THICKNESS_MAX_M },
  },
};

/** One number as a sheet shows it. */
export interface RoofNumberShown extends RoofNumberSpec {
  readonly key: RoofNumber;
  /** The side whose own value it is; `null` for the roof's. */
  readonly side: number | null;
  readonly value: number;
  /** A person set it; else it is the studio's, or on a side the roof's. */
  readonly byPerson: boolean;
  /** What a reset brings back: the studio's value, or on a side the roof's. */
  readonly system: number;
  /** Past the slider's ends: only the box shows it. */
  readonly outside: boolean;
  /** More than the roof has room for, kept as it was set: what the roof is built with. */
  readonly builtAs?: number;
}

/** Which roof, and which of its sides for a side's own value. */
export interface NumberAt {
  readonly roof: number;
  readonly key: RoofNumber;
  readonly side?: number | null;
  /** On an Any-shape roof, the face drawn by hand whose own slope this is (`slope` alone). */
  readonly face?: number | null;
}

/** Where a side keeps each of its own numbers. */
export const SIDE_FIELD = {
  parapet_height: 'parapetM',
  setback: 'setbackM',
  overhang: 'overhangM',
  slope: 'slopeDeg',
  eave: 'eaveM',
} as const;

export const isSideNumber = (key: RoofNumber): key is SideNumber =>
  (SIDE_NUMBERS as readonly RoofNumber[]).includes(key);

/**
 * A value kept to its step's grain between the ends typing allows. A slide is held there; a number
 * typed past them never comes here: its box refuses it, with the ends.
 */
export function roofNumberHeld(
  key: RoofNumber,
  value: number,
  typed: RoofNumberSpec['typed'] = ROOF_NUMBER_SPECS[key].typed,
): number {
  const { slide, unit } = ROOF_NUMBER_SPECS[key];
  const grain = unit === 'metres' ? 0.01 : slide.step;
  const clamped = Math.min(typed.max, Math.max(typed.min, Number.isFinite(value) ? value : 0));
  return Math.round(Math.round(clamped / grain) * grain * 100) / 100;
}

/** A length as its box takes it: held in metres, written and read in the reader's units. */
export interface LengthTyped {
  readonly of: 'length';
  readonly metres: number;
  readonly min: number;
  readonly max: number;
  readonly units: MeasurementSystem;
}

/** Any other number as its box takes it: with its ends and its unit, and back to what is stored. */
export interface FigureTyped {
  readonly of: 'figure';
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The unit beside the box: never a word, so never translated. */
  readonly unit: string;
  /** A typed number, back in the unit it is stored in. */
  back(typed: number): number;
}

/** A number of the studio as its box takes it. */
export type NumberTyped = LengthTyped | FigureTyped;

const PERCENT = 100;
const keep = (value: number) => Math.round(value * PERCENT) / PERCENT;

/** A length as its box takes it, with its ends in metres. */
export const lengthTyped = (
  metres: number,
  { min, max }: { readonly min: number; readonly max: number },
  units: MeasurementSystem,
): LengthTyped => ({ of: 'length', metres, min, max, units });

/**
 * The box a number is typed in: a length in the reader's units; a slope in degrees; a valley's place
 * as a share in per cent; a count as it is.
 */
export function roofNumberTyped(shown: RoofNumberShown, system: MeasurementSystem): NumberTyped {
  const { unit, typed, slide } = shown;
  if (unit === 'metres') return lengthTyped(shown.value, typed, system);
  if (unit === 'share') {
    return {
      of: 'figure',
      value: keep(shown.value * PERCENT),
      min: typed.min * PERCENT,
      max: typed.max * PERCENT,
      step: 1,
      unit: '%',
      back: (value) => value / PERCENT,
    };
  }
  return {
    of: 'figure',
    value: shown.value,
    min: typed.min,
    max: typed.max,
    step: slide.step,
    unit: unit === 'degrees' ? '°' : '',
    back: (value) => value,
  };
}
