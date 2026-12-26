import type { SiteFarLine } from './site-say';
import type { CalendarDay } from './site-sun';
import type { SunClock } from './site-sun-bar';
import type { SunPosition } from './sun';

/**
 * What the sun chart and sunlight show, as the screens
 * read them; the kernel works them out.
 */

/** A skyline as the chart draws it: the angle above the horizon each `stepDeg` from north. */
export interface SkylineAngles {
  readonly stepDeg: number;
  readonly elevationsDeg: readonly number[];
}

/** The chart's three days: the solstices and the March equinox. */
export const SUN_CHART_DAYS = ['june', 'march', 'december'] as const;
export type SunChartDay = (typeof SUN_CHART_DAYS)[number];

export interface SunChartCurvePoint extends SunPosition {
  /** A whole hour of the site's clock: the chart marks it with a dot. */
  readonly onHour: boolean;
}

export interface SunChartDayLine {
  readonly key: SunChartDay;
  readonly on: CalendarDay;
  /** The sun over the horizon that day, a point each 5 minutes. */
  readonly curve: readonly SunChartCurvePoint[];
}

/**
 * A stretch of a day the roof is in shade: its clock times, and where it lies on the day line as
 * shares of it, sunrise 0 to sunset 1.
 */
export interface SunShade {
  readonly from: SunClock;
  readonly to: SunClock;
  readonly fromShare: number;
  readonly toShare: number;
}

/**
 * A roof's shade on one day, read over the whole roof: the stretches some part of it is in shade,
 * and those all of it is.
 */
export interface RoofDayShade {
  readonly part: readonly SunShade[];
  readonly whole: readonly SunShade[];
}

/** A roof's shade on a day as the day line draws it: with the stretches only part of it is in shade. */
export interface RoofShadeDrawn extends RoofDayShade {
  readonly partOnly: readonly SunShade[];
}

/**
 * The stretches only part of the roof is in shade: the part's, with those all of it is cut out —
 * what the day line draws in its lighter tone, so the two tones never lie one on the other.
 */
export function partOnlyOf(shade: RoofDayShade): SunShade[] {
  const only: SunShade[] = [];
  for (const part of shade.part) {
    let from = { clock: part.from, share: part.fromShare };
    for (const whole of shade.whole) {
      if (whole.fromShare < part.fromShare || whole.toShare > part.toShare) continue;
      if (whole.fromShare > from.share) {
        only.push({
          from: from.clock,
          to: whole.from,
          fromShare: from.share,
          toShare: whole.fromShare,
        });
      }
      from = { clock: whole.to, share: whole.toShare };
    }
    if (from.share < part.toShare) {
      only.push({ from: from.clock, to: part.to, fromShare: from.share, toShare: part.toShare });
    }
  }
  return only;
}

/**
 * What the time strip's shade line shows (board frames 3, 8 and 9): the roof's shade on the day
 * picked, read over the whole roof — in doubt where the height map stands far above or below the
 * roof, `heightFar`; the site data on its way, or not come; or — no height data for this roof — no
 * line.
 */
export type SunShadeShown =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'none' }
  | ({ readonly kind: 'known'; readonly heightFar: SiteFarLine | null } & RoofShadeDrawn);

/**
 * The height map far above or below the roof the shade is read for (D3): which way, the map's
 * height for the roof — what "Use it" sets — and how far it stands off.
 */
export interface SunShadeFar {
  readonly roof: number;
  readonly line: SiteFarLine;
  readonly mapM: number;
  readonly byM: number;
}

/** The shade line for a roof's shade as worked (`null`: not worked), by how the site data's read stands. */
export function sunShadeShownOf(
  read: 'loading' | 'failed' | 'ready',
  shade: RoofDayShade | null,
  heightFar: SiteFarLine | null = null,
): SunShadeShown {
  if (shade !== null) {
    const { part, whole } = shade;
    return { kind: 'known', part, whole, partOnly: partOnlyOf(shade), heightFar };
  }
  if (read === 'loading') return { kind: 'loading' };
  return read === 'failed' ? { kind: 'failed' } : { kind: 'none' };
}

export interface SunChart {
  /** The near skyline and the far one joined: what the roof sees. */
  readonly skyline: SkylineAngles;
  /** The far hills alone, dashed on the chart; `null` where PVGIS had none. */
  readonly far: SkylineAngles | null;
  readonly days: readonly SunChartDayLine[];
}

/** One roof's sunlight: a share for each metre of it, at the metre's middle. */
export interface RoofSunlight {
  readonly cellM: number;
  readonly cells: readonly {
    readonly east: number;
    readonly north: number;
    readonly share: number;
  }[];
}

/** The Sunlight key's two ends, as shares of the place's full sun. */
export interface SunlightKey {
  readonly low: number;
  readonly high: number;
}

const PER_CENT = 100;
/** A share is read to a millionth of a per cent before it is rounded: 0.07 is 7 %, not 8 %. */
const READ_TO = 1e6;
const perCent = (share: number) => Math.round(share * PER_CENT * READ_TO) / READ_TO;
/** The key's low end leaves out the lowest twentieth of the roof cells, as the Heights key does. */
const KEY_LOW_SHARE = 0.05;
/** The key's high end: the place's full sun. */
const FULL_SUN = 1;

/**
 * The Sunlight key (the LiDAR board, L5, L21): from the roof cells' low — the lowest twentieth left
 * out, or the lowest drawn roof's own share where that is less, so its figure stands on the key;
 * rounded down to the whole per cent — to the place's full sun. `null` until every roof cell
 * is in (`complete`), so the key and the colours never move while the cells come, and with none.
 */
export function sunlightKeyOf(
  roofCells: ArrayLike<number>,
  complete: boolean,
  /** Each drawn roof's share, the mean of its cells. */
  drawnRoofs: readonly number[] = [],
): SunlightKey | null {
  if (!complete) return null;
  const known: number[] = [];
  for (let i = 0; i < roofCells.length; i += 1) {
    const share = roofCells[i] ?? Number.NaN;
    if (Number.isFinite(share)) known.push(share);
  }
  if (known.length === 0) return null;
  known.sort((a, b) => a - b);
  const cell = known[Math.round(KEY_LOW_SHARE * (known.length - 1))] as number;
  const low = Math.min(cell, ...drawnRoofs);
  // A whole per cent under full sun at the most: a key with no span would colour every roof at its
  // shade end.
  const lowest = (FULL_SUN * PER_CENT - 1) / PER_CENT;
  return { low: Math.min(lowest, Math.floor(perCent(low)) / PER_CENT), high: FULL_SUN };
}

/** Where a metre's share sits on the key, 0 (its shade end) to 1 (its sun end). */
export function sunlightKeyAt(key: SunlightKey, share: number): number {
  const span = key.high - key.low;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (share - key.low) / span));
}

/**
 * The roof the shade line and the sun chart are read for (P1): the roof whose sheet was opened
 * last — in LiDAR too, where a tap opens the studio's own sheet — while it still stands, else the
 * first roof. By its id, so a delete or an Undo of that roof drops back to the first.
 */
export function sunChartRoofOf(
  roofs: readonly { readonly id: string }[],
  openedLast: string | null,
): number {
  return Math.max(0, openedLast === null ? 0 : roofs.findIndex((roof) => roof.id === openedLast));
}

/**
 * A share of the year's sun in kWh per kWp, before system losses (S2.6, R20): the place's yield of
 * 1 kWp at the optimal tilt — the proposal's own figure — times the share, to the whole kWh;
 * `null` where the place has no yield.
 */
export function sunYieldOf(share: number, yieldPerKwp: number | null): number | null {
  return yieldPerKwp === null ? null : Math.round(share * yieldPerKwp);
}

/**
 * A share of the year's sun as one figure: kWh per kWp where the place has a yield, else the share.
 * The kWh figure keeps the share it came from, which a roof's sheet says beside it.
 */
export type SunFigure =
  | { readonly kind: 'kwh'; readonly kwh: number; readonly share: number }
  | { readonly kind: 'share'; readonly share: number };

/**
 * Sunlight's one unit (L5, R19): kWh per kWp where the place has a yield (`sunYieldOf`), else its
 * share — written once, for the key, the pins and a roof's sheet alike.
 */
export function sunFigureOf(share: number, yieldPerKwp: number | null): SunFigure {
  const kwh = sunYieldOf(share, yieldPerKwp);
  return kwh === null ? { kind: 'share', share } : { kind: 'kwh', kwh, share };
}
