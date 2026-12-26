import type { ModelPoint, PanelsSunState } from '@raylinea/domain';

/** The sun on each panel and on the whole roof, as the card and the scene show it. */

export interface PanelsSunView extends Pick<PanelsSunState, 'show' | 'below'> {
  /** The slider's ends, in whole percent; the colours' dark end is the first. */
  readonly least: number;
  readonly most: number;
  /** How many panels get less, and how many the design has; `under` is `null` until it is worked out. */
  readonly under: number | null;
  readonly count: number;
  /** How many *Remove* takes, and how many of them go only for their other side: a tent goes whole. */
  readonly takes: number;
  readonly mates: number;
  /** How many of those under the limit stay: a person locked their row. */
  readonly locked: number;
  /** It is being worked out, or could not be. */
  readonly waits: 'coming' | 'failed' | null;
}

/** A roof's own sun, laid on it. */
export interface RoofSunDrawn {
  /** The ground it covers, its outer rings and their holes, at the roof's height. */
  readonly rings: readonly (readonly ModelPoint[])[];
  /** Its grid, at the picture's own places. */
  readonly west: number;
  readonly south: number;
  readonly stepM: number;
  readonly cols: number;
  readonly rows: number;
  readonly shares: Float32Array;
}

export interface PanelsSunDrawn {
  readonly show: PanelsSunState['show'];
  /** Each panel's share, by its row and its place in it. */
  readonly shares: ReadonlyMap<string, Float32Array> | null;
  /** The same as places on the sun's colours, 0 to 1, whose dark end stands for `from`. */
  readonly tones: ReadonlyMap<string, Float32Array> | null;
  readonly from: number;
  /** A panel with less than this share is marked: it goes with *Remove*, unless its row is locked. `null` for a reader. */
  readonly below: number | null;
  /** The panels that go beside those, by their row and their place in it. */
  readonly mates: ReadonlyMap<string, ReadonlySet<number>>;
  readonly roofs: readonly RoofSunDrawn[];
  /** The place tapped, with its share in whole percent. */
  readonly spot: { readonly at: ModelPoint; readonly percent: number } | null;
}

export interface SunMoves {
  readonly openSun: () => void;
  readonly showSun: (show: PanelsSunState['show']) => void;
  readonly sunBelow: (percent: number) => void;
  /** The panels under the limit go, one Undo step. */
  readonly removeShady: () => void;
}
