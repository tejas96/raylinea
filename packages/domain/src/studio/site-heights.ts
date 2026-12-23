import type { Roof, StudioDocument } from './document';
import type { History } from './history';
import { lineUpAppliesTo } from './line-up-sheet';
import { roofOn } from './picture-places';
import { ROOF_HEIGHT_STEP_M } from './roof-height';
import { roofKindOf, standsOn } from './roof-kind';
import { type RoofFacts, roofFloorM } from './roof-levels';
import type { RoofHeight } from './roof-parts';
import { sameCorners } from './roof-scene-motion';
import type { SiteDataStamp } from './site-data';

/**
 * A drawn roof stands at its real height: what the height map read inside
 * it — its top above its building's ground — set as the system's value, `derived`. A person's
 * value is never replaced; a reset hands the roof back to the data. A roof on a roof stands its
 * top less the roof under it. The data's heights stand aside where a person said the building
 * changed since that data.
 */

/** What the height map read inside one roof (the kernel's `RoofFit`, as the studio keeps it). */
export type RoofDataRead =
  | {
      readonly kind: 'roof';
      /** Its top — a sloped roof's eave — above its building's ground, in metres. */
      readonly heightM: number;
      readonly slopeDeg: number;
      readonly facingDeg: number | null;
      readonly clear: boolean;
      /** How much of the roof lies on the map's building outlines, 0 to 1, where it is read. */
      readonly onBuilding: number;
    }
  | { readonly kind: 'no_building' };

/**
 * A roof with less than this share on the map's buildings, inside its edge band, is read off its
 * building: the sky picture leans, or the map is not lined up. Its height is in doubt — the cells
 * off the building pull the read down, and a slope is read across the building's edge (a roof
 * 73 % on its building read 0 m). On ten sites' roofs, those on a map lined up to them stood at
 * 97 % and more; those partly off at 65 to 83 %.
 */
export const ON_BUILDING_MIN = 0.9;

/**
 * The read stands partly off the map's buildings: its height is in doubt, whatever it says. One
 * with none of it on a building is not: the map holds no building there — a shed or a carport it
 * missed — or reads it off any building, which the unclear and no-building lines already say.
 */
export const readOffBuilding = (read: RoofDataRead | undefined): boolean =>
  read?.kind === 'roof' && read.onBuilding > 0 && read.onBuilding < ON_BUILDING_MIN;

/**
 * The height map's reads of a design's roofs, by roof id, the corners each was read at, and the
 * data they came from. A read stands only for a roof at those corners: a roof since moved, or one
 * an Undo put back, is not where it was read.
 */
export interface SiteReads {
  readonly stamp: SiteDataStamp;
  readonly roofs: Readonly<Record<string, RoofDataRead>>;
  /** The roofs as they stood when read. */
  readonly shape: readonly Pick<Roof, 'id' | 'corners'>[];
}

/**
 * The read of a roof as it stands; `undefined` with none, or one made at other corners. The map is
 * read at each roof's straight-down place, the true one, whichever picture shows.
 */
function readOf(document: StudioDocument, roof: Roof, reads: SiteReads): RoofDataRead | undefined {
  const at = reads.shape.find((one) => one.id === roof.id);
  const placed = roofOn(document, roof, 'straight_down');
  return at !== undefined && sameCorners(at, placed) ? reads.roofs[roof.id] : undefined;
}

/** A roof's own height under this is a stair room the map read at its deck: it keeps its own. */
const OWN_HEIGHT_MIN_M = 0.3;
const CM = 100;
const toCm = (metres: number) => Math.round(metres * CM) / CM;
/**
 * A height read from the map is kept to the height slider's step: the map is good to about half
 * a metre, and a value off the step could never be stepped back to.
 */
const toStep = (metres: number) =>
  toCm(Math.round(metres / ROOF_HEIGHT_STEP_M) * ROOF_HEIGHT_STEP_M);

const sameStamp = (a: SiteDataStamp | undefined, b: SiteDataStamp) =>
  a !== undefined && a.source === b.source && a.quality === b.quality && a.dataOn === b.dataOn;

/** The design with the data's heights set on every roof whose height is the system's. */
export function withSiteHeights(
  document: StudioDocument,
  reads: SiteReads | null,
  facts: RoofFacts,
): StudioDocument {
  if (reads === null) return document;
  let working = document;
  let changed = false;
  // Roofs a roof stands on first, so a stair room counts from its roof's new height.
  const order = [...document.roofs.keys()].sort(
    (a, b) => depthOf(document, a) - depthOf(document, b),
  );
  for (const index of order) {
    const height = dataHeightOf(working, index, reads, facts);
    if (height === 'keep') continue;
    const roofs = [...working.roofs];
    roofs[index] = { ...(working.roofs[index] as Roof), height };
    working = { ...working, roofs };
    changed = true;
  }
  if (!changed && sameStamp(document.site?.dataStamp, reads.stamp)) return document;
  return { ...working, site: { ...working.site, dataStamp: reads.stamp } };
}

/**
 * The data's height for one roof — `null` where the map reads no building under it, so a height
 * the data set there before stands down — or `'keep'` where it keeps the one it has.
 */
function dataHeightOf(
  document: StudioDocument,
  index: number,
  reads: SiteReads,
  facts: RoofFacts,
): RoofHeight | null | 'keep' {
  const roof = document.roofs[index];
  if (roof === undefined || roof.height?.setBy === 'person') return 'keep';
  if (readOf(document, roof, reads)?.kind === 'no_building') {
    const fromData = roof.height?.setBy === 'system' && roof.height.tier === 'derived';
    return fromData ? null : 'keep';
  }
  const own = readHeightOf(document, index, reads, facts);
  if (own === null) return 'keep';
  if (roof.height?.metres === own && roof.height.tier === 'derived') return 'keep';
  return { metres: own, setBy: 'system', tier: 'derived' };
}

/** What the map read for one roof, as its own height — whoever set the height it stands at. */
function readHeightOf(
  document: StudioDocument,
  index: number,
  reads: SiteReads,
  facts: RoofFacts,
): number | null {
  const roof = document.roofs[index];
  const read = roof === undefined ? undefined : readOf(document, roof, reads);
  if (roof === undefined || read === undefined || read.kind !== 'roof') return null;
  const kind = roofKindOf(roof);
  if (kind === 'hole' || kind === 'dormer') return null;
  const under = standsOn(document, roof);
  const floor = under === null ? 0 : roofFloorM(document, under, facts);
  const own = toStep(read.heightM - floor);
  return own < OWN_HEIGHT_MIN_M ? null : own;
}

/**
 * The data's own height for roof `index`, which Reset brings back: `null` with no read of it, for
 * a hole or a dormer, or where a person said the building changed since the data.
 */
export function siteHeightOf(
  document: StudioDocument,
  index: number,
  reads: SiteReads | null,
  facts: RoofFacts,
): number | null {
  if (reads === null) return null;
  return readHeightOf(document, index, reads, facts);
}

/** How the height map sits against a roof's height (board G22), and whether its read was clear. */
export interface SiteFit {
  /** The map's height for the roof, as its own height. */
  readonly mapM: number;
  /** The map above the roof, in metres; below it when negative. */
  readonly byM: number;
  /** The map's read fit the roof well; else the sheet says it is unclear there. */
  readonly clear: boolean;
  /** The read is a flat deck's level: its height stands even where the fit was unclear. */
  readonly level: boolean;
  /**
   * The roof lies mostly off the map's buildings where a line-up moves the map under it: the map
   * reads it off its building, and lining up the picture is the way to its height.
   */
  readonly off: boolean;
}

/** The fit of the map against roof `index` standing at `metres`; `null` with no read of it. */
export function siteFitOf(
  document: StudioDocument,
  index: number,
  metres: number,
  reads: SiteReads | null,
  facts: RoofFacts,
): SiteFit | null {
  const mapM = siteHeightOf(document, index, reads, facts);
  const roof = document.roofs[index];
  const read = roof === undefined || reads === null ? undefined : readOf(document, roof, reads);
  if (mapM === null || read?.kind !== 'roof') return null;
  return fitOf(read, mapM, metres, readOffBuilding(read) && lineUpAppliesTo(document));
}

const fitOf = (
  read: Extract<RoofDataRead, { kind: 'roof' }>,
  mapM: number,
  metres: number,
  off: boolean,
): SiteFit => ({
  mapM,
  byM: toCm(mapM - metres),
  clear: read.clear,
  level: read.slopeDeg === 0,
  off,
});

/**
 * The fit of one read against a roof on the ground standing at `metres` — LiDAR's own read of a
 * roof where the scan sees it, judged as the map's read is: by the height slider's step. `null`
 * where it reads no roof. Where the scan stands against the roof is LiDAR's own to say.
 */
export function readFitOf(read: RoofDataRead | undefined, metres: number): SiteFit | null {
  return read?.kind === 'roof' ? fitOf(read, toStep(read.heightM), metres, false) : null;
}

/** How many roofs a roof stands on, down to the ground. */
function depthOf(document: StudioDocument, index: number): number {
  let depth = 0;
  let roof = document.roofs[index];
  const seen = new Set<number>([index]);
  while (roof !== undefined) {
    const under = standsOn(document, roof);
    if (under === null || seen.has(under)) break;
    seen.add(under);
    depth += 1;
    roof = document.roofs[under];
  }
  return depth;
}

/**
 * Every state of the history with the data's heights: Undo and Redo move between a person's
 * changes, never back to before the data arrived. Each roof takes only a read made at its own
 * corners, so a state with the roof elsewhere keeps the height it had there. The history is handed
 * back as it was when no state changes, so nothing is saved for a read alone.
 */
export function historyWithSiteHeights(
  history: History<StudioDocument>,
  reads: SiteReads | null,
  facts: RoofFacts,
): History<StudioDocument> {
  const present = withSiteHeights(history.present, reads, facts);
  const past = history.past.map((state) => withSiteHeights(state, reads, facts));
  const future = history.future.map((state) => withSiteHeights(state, reads, facts));
  const same =
    present === history.present &&
    past.every((state, i) => state === history.past[i]) &&
    future.every((state, i) => state === history.future[i]);
  return same ? history : { ...history, past, present, future };
}

/**
 * Whether `after` is `before` with only the data's own work written in (`withSiteHeights`): a
 * height the data set or stood down, and the data's stamp. A change a person made never is, so
 * what is said of the last change stays while the map reads the roofs where they now stand.
 */
export function onlySiteHeightsBetween(before: StudioDocument, after: StudioDocument): boolean {
  if (before === after) return true;
  if (before.roofs.length !== after.roofs.length) return false;
  if (!sameBut(before, after, ['roofs', 'site'])) return false;
  if (!sameBut(before.site ?? {}, after.site ?? {}, ['dataStamp'])) return false;
  return before.roofs.every((roof, i) => {
    const now = after.roofs[i];
    if (now === undefined) return false;
    if (roof === now) return true;
    const byData = roof.height?.setBy !== 'person' && now.height?.setBy !== 'person';
    return byData && sameBut(roof, now, ['height']);
  });
}

/** Every field the same object in both, but those named. */
function sameBut(a: object, b: object, but: readonly string[]): boolean {
  const fields = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...fields].every(
    (field) =>
      but.includes(field) ||
      (a as Record<string, unknown>)[field] === (b as Record<string, unknown>)[field],
  );
}

/**
 * A roof this far from the map's height stands at a wrong height, or its building changed: the
 * shade worked for it is in doubt. Under it the shade at a roof's middle does not move; at twice
 * it, a winter morning's shade is 40 minutes off.
 */
export const FAR_FROM_MAP_M = 1.5;

/**
 * The one line the roof's sheet says of the map (board G21): the roof off the map's building, its
 * read unclear, or the map far above or below the roof.
 */
export type SiteFitLine = 'off' | 'unclear' | 'above' | 'below';

/**
 * A roof off the map's building is said first, with the way to line the picture up: the map's
 * height there is not the roof's, so it is never offered. Then the map far above or below the roof,
 * with the map's height to use — where that height is one to trust: a clear read, or a flat deck's
 * level. Else an unclear read is said. How far the scan sits from a roof near it is LiDAR's to
 * show, where the two stand together.
 */
export function siteFitLineOf(fit: SiteFit | null): SiteFitLine | null {
  if (fit === null) return null;
  if (fit.off) return 'off';
  if ((fit.clear || fit.level) && Math.abs(fit.byM) >= FAR_FROM_MAP_M) {
    return fit.byM > 0 ? 'above' : 'below';
  }
  return fit.clear ? null : 'unclear';
}

/** The lines that say the map stands far from the roof: the roof's shade is in doubt. */
export type SiteFarLine = Exclude<SiteFitLine, 'off' | 'unclear'>;
export const siteFarLineOf = (fit: SiteFit | null): SiteFarLine | null => {
  const line = siteFitLineOf(fit);
  return line === 'above' || line === 'below' ? line : null;
};

/**
 * The roofs the map reads off their buildings where a line-up moves the map under them, by id: each
 * as it stands, its read made at its own corners. A hole or a dormer never takes the map's height,
 * so its read says nothing here.
 */
export function roofsOffBuildingOf(
  document: StudioDocument,
  reads: SiteReads | null,
): readonly string[] {
  if (reads === null || !lineUpAppliesTo(document)) return [];
  return document.roofs.flatMap((roof) => {
    const kind = roofKindOf(roof);
    if (kind === 'hole' || kind === 'dormer') return [];
    return readOffBuilding(readOf(document, roof, reads)) ? [roof.id] : [];
  });
}

/** A scan building's height from its ground, as LiDAR's card says it: one, or its low and high. */
export type ScanHeightRead =
  | { readonly kind: 'height'; readonly heightM: number }
  | { readonly kind: 'range'; readonly lowM: number; readonly highM: number };
