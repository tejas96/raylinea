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
