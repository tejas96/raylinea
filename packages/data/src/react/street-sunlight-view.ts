import type { SunFigure, SunlightKey } from '@raylinea/domain';

/**
 * Sunlight on the whole street (S2.6, H8, H11): each metre of the scan from the one
 * shade model the roofs and the chart read, as it fills in, band by band; `null` while Sunlight is
 * off or the street has no scan.
 */
export interface StreetSunlight {
  /** The street's grid: its south-west corner, its cell, and how many cells across and up. */
  readonly box: {
    readonly west: number;
    readonly south: number;
    readonly cellM: number;
    readonly cols: number;
    readonly rows: number;
  };
  /** Row after row from the box's south row; `NaN` where the model has no ground, or not yet worked. */
  readonly shares: Float32Array;
  /** How many rows from the south are worked: the page draws them as they come. */
  readonly rowsDone: number;
  /** A small device worked the roofs alone: the page says so. */
  readonly roofsOnly: boolean;
}

/** Sunlight's key: its two ends, or that its cells are still on their way. */
export interface SunlightKeyShown {
  /** Its ends as shares, for the colours; `null` until every roof cell and drawn roof is in. */
  readonly sunlightKey: SunlightKey | null;
  /** The same ends in Sunlight's one unit (kWh/kWp, else the share), for the key's words. */
  readonly sunlightEnds: { readonly low: SunFigure; readonly high: SunFigure } | null;
  /** Sunlight is asked and its roof cells are still on their way. */
  readonly sunlightComing: boolean;
}
