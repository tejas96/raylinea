import type { SteelFixing } from '../format/steel-facts';
import { BAR_PAST_M } from './frame-ends';
import type { FaceEdgeKind } from './roof-scene';
import type { SteelSize } from './steel';
import {
  type AtEnds,
  type BoltKey,
  placeOn,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
} from './steel-maker';
import { jointClamp } from './steel-maker-clamps';
import type { ClampHold } from './steel-maker-fasten';
import {
  type BothWays,
  type P2,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';
import type { RoofSide, SideGrid } from './steel-maker-roof-site';

/**
 * One stretch of a table lying on a sloped roof, as its rails and short rails read it:
 * the roof's foot, the side's grids, the spacing, and where its clamps hold the panels — two a tier
 * along the row for upright panels, at the frame's clamp share of each panel up the tilt for sideways
 * ones.
 */

/** The parts that hold a rail to a roof. */
export type RoofFootSpot = 'hanger' | 'roof_foot' | 'seam_clamp' | 'hook' | 'flashing';

/** What holds a rail to the roof: the part, the lines it stands on, the fixings each one takes. */
export interface RoofFoot {
  readonly spot: RoofFootSpot;
  /** Rafters or seams the supports stand on, along the eave; purlins up the slope; or anywhere. */
  readonly grid: 'rafters' | 'seams' | 'purlins' | null;
  /** How many fixings each one takes, and of what kind. */
  readonly screws: number;
  readonly fixing: SteelFixing;
}

/** One stretch of a table with its panels, and everything its rails read. */
export interface RoofRun {
  readonly pieces: SteelPieces;
  readonly ask: SteelRowAsk;
  readonly table: SteelTable;
  readonly side: RoofSide;
  readonly band: SteelBand;
  readonly x0: number;
  readonly x1: number;
  /** The most a rail may run past its panels; `pastOf` it where no support draws the rail on. */
  readonly room: BothWays;
  readonly rail: SteelSize;
  readonly spacing: { readonly every: number; readonly edge: number | null };
  readonly footM: number;
  /** The longest piece a bar gives (`barMostOf`), and the shortest any bar is cut to. */
  readonly barM: number;
  readonly least: number;
  /** The clamps (by the band's frame height), and the bolts of a rail's joint plates and of its cleat on the rail under it. */
  readonly bolts: { readonly clamp: ClampHold; readonly join: BoltKey; readonly cleat: BoltKey };
  readonly foot: RoofFoot;
  /** The side's grid of the foot, where a person gave it: rafters or seams along, purlins up. */
  readonly grid: SideGrid | null;
  /** Ribs to snap a rail's foot to the crest, where a person gave their spacing and tapped one. */
  readonly ribs: SideGrid | null;
  /** How far a clamp may stand off the frame's clamp share where a panel names no clamp range, m. */
  readonly clampSlackM: number;
  /** A clamp's bolt reaches this far past the panel's frame height, mm. */
  readonly clampPastMm: number;
  /** The market's short rail across a sheet's ribs: its length and its screws. */
  readonly sheetRail: SteelMakerSite['sheetRail'];
  /** The side's outline seen from above, and what each of its edges is: no bar crosses a ridge, valley or hip. */
  readonly face: { readonly ring: readonly P2[]; readonly edges: readonly FaceEdgeKind[] } | null;
  readonly notes: SteelNote[];
}

/** The places of a band's clamp lines up the table: two a tier, the frame's clamp share of the panel in. */
export function clampLines(run: RoofRun): number[] {
  const { band } = run;
  const share = run.ask.frame.clampShare.share;
  return Array.from({ length: band.tiers }, (_, k) => {
    const low = tierLowOf(band, k);
    return [low + band.size.upM * share, low + band.size.upM * (1 - share)];
  }).flat();
}

/** Where a sideways band's rail up the tilt may stand: the place it wants and its clamp range. */
export interface ClampPlace {
  readonly want: number;
  readonly lo: number;
  readonly hi: number;
}

/**
 * A sideways band's rails up the tilt: at the frame's clamp share of each panel in from both its ends,
 * each with the range its panel lets a clamp hold it in — the panel's own clamp range, else the share
 * and the market's slack.
 */
export function clampPlaces(run: RoofRun): ClampPlace[] {
  const { band } = run;
  const L = band.size.alongM;
  const share = run.ask.frame.clampShare.share;
  const { clamp } = band;
  // Each end of the panel, from its left corner: the place wanted and the range a clamp may take.
  const ends = [
    { want: L * share, lo: clamp?.fromM, hi: clamp?.toM },
    { want: L * (1 - share), lo: clamp && L - clamp.toM, hi: clamp && L - clamp.fromM },
  ].map(({ want, lo, hi }) => ({
    want,
    lo: lo ?? want - run.clampSlackM,
    hi: hi ?? want + run.clampSlackM,
  }));
  const out: ClampPlace[] = [];
  for (let p = 0; p < band.across; p++) {
    const left = band.x + p * pitchOf(band);
    if (left + L < run.x0 - 1e-6 || left > run.x1 + 1e-6 || !columnFilled(band, p)) continue;
    for (const end of ends)
      out.push({ want: left + end.want, lo: left + end.lo, hi: left + end.hi });
  }
  return out;
}

/** Whether any tier of a band's column holds a panel. */
function columnFilled(band: SteelBand, p: number): boolean {
  for (let k = 0; k < band.tiers; k++) if (band.filled.has(k * band.across + p)) return true;
  return false;
}

/** A sideways band's rails up the tilt, each where it wants to stand. */
export const sharePoints = (run: RoofRun): number[] => clampPlaces(run).map((one) => one.want);

/** The clamps along a rail at `s`, at each joint between panels of the tier it holds. */
export function clampsAlong(run: RoofRun, s: number) {
  const { band, table, pieces } = run;
  const tier = tierOf(band, s);
  const filled = (p: number) =>
    p >= 0 && p < band.across && band.filled.has(tier * band.across + p);
  for (let j = 0; j <= band.across; j++) {
    const x = band.x + j * pitchOf(band);
    if (x < run.x0 - pitchOf(band) || x > run.x1 + pitchOf(band)) continue;
    const at = (offset: number) => placeOn(table, x + offset, s, 0);
    const places = { l: filled(j - 1), r: filled(j), gap: band.gapM };
    jointClamp(pieces, places, at, table.n, table.a, run.bolts.clamp);
  }
}

/** The tier of a band a place up its table stands in. */
export const tierOf = (band: SteelBand, s: number): number =>
  Math.max(0, Math.min(band.tiers - 1, Math.floor((s - band.s) / (band.size.upM + band.gapM))));

/** The column of a band a place along its table stands in. */
export const columnOf = (band: SteelBand, x: number): number =>
  Math.floor((x - band.x) / pitchOf(band));

/** The clamps up a rail at `x`, at each joint between the tiers of the panel `p`. */
export function clampsUp(run: RoofRun, x: number, p = columnOf(run.band, x)) {
  const { band, table, pieces } = run;
  const filled = (k: number) => k >= 0 && k < band.tiers && band.filled.has(k * band.across + p);
  for (let k = 0; k <= band.tiers; k++) {
    const at = (offset: number) => placeOn(table, x, tierLowOf(band, k) + offset, 0);
    const places = { l: filled(k - 1), r: filled(k), gap: band.gapM };
    jointClamp(pieces, places, at, table.n, table.u, run.bolts.clamp);
  }
}

/** Where a clamp stands from the joint's far side: in the gap between two panels, else at the one's edge. */
export const clampIn = (l: boolean, r: boolean, gap: number): number =>
  l && r ? gap / 2 : l ? gap : 0;

/**
 * A rail along the row over rafters or seams may run on to the next one past its last load, so nothing
 * it carries hangs past a support: where its supports are sought, one spacing past its loads on a grid,
 * else its own ends (`near`). It never runs into the next frame's.
 */
export function reachAlong(
  run: RoofRun,
  loads: readonly [number, number],
  near: readonly [number, number],
) {
  const every = run.spacing.every;
  const gridded = run.grid !== null && run.foot.grid !== 'purlins';
  const [lo, hi] = mostAlong(run);
  return gridded
    ? ([Math.max(lo, loads[0] - every), Math.min(hi, loads[1] + every)] as const)
    : near;
}

/** The farthest a rail along the row may reach, each way. */
const mostAlong = ({ x0, x1, room }: RoofRun): AtEnds => [x0 - room.along[0], x1 + room.along[1]];

/** A rail's ends: its own (`near`), or a bar's allowance past its outermost supports where they stand farther out. */
export function endsPast(run: RoofRun, near: AtEnds, at: readonly number[]): AtEnds {
  const [lo, hi] = mostAlong(run);
  return [
    Math.max(lo, Math.min(near[0], (at[0] ?? near[0]) - BAR_PAST_M)),
    Math.min(hi, Math.max(near[1], (at.at(-1) ?? near[1]) + BAR_PAST_M)),
  ];
}
