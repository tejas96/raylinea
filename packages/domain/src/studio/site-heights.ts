import type { Roof, StudioDocument } from './document';
import type { History } from './history';
import { lineUpAppliesTo } from './line-up-sheet';
import { roofOn } from './picture-places';
import { ROOF_HEIGHT_STEP_M } from './roof-height';
import { roofKindOf, standsOn } from './roof-kind';
import { type RoofFacts, roofSloped } from './roof-levels';
import type { RoofHeight } from './roof-parts';
import { sameCorners } from './roof-scene-motion';
import type { SiteDataStamp } from './site-data';

/**
 * A drawn roof stands at its real height: what the height map read inside
 * it — its top above its building's ground — set as the system's value, `derived`. A person's
 * value is never replaced; a reset hands the roof back to the data. A roof on a roof stands as far
 * over it as the map reads the one over the other, whatever height a person gave the roof under it.
 */

/** What the height map read inside one roof (the kernel's `RoofFit`, as the studio keeps it). */
export type RoofDataRead =
  | {
      readonly kind: 'roof';
      /** Its low edge as the map reads it — a flat deck's level, a slope's eave — above its building's ground, in metres. */
      readonly heightM: number;
      /** The middle of it above that ground: its level where it is drawn flat. */
      readonly deckM: number;
      readonly slopeDeg: number;
      readonly facingDeg: number | null;
      readonly clear: boolean;
      /** How much of the roof lies on the map's building outlines, 0 to 1, where it is read. */
      readonly onBuilding: number;
    }
  | { readonly kind: 'no_building' };

/**
 * A roof with less than this share on the map's buildings, inside its edge band, is read off its
 * building: the sky picture leans, or the map is not lined up. Its height is in doubt. On ten sites'
 * roofs, those on a map lined up to them stood at 97 % and more; those partly off at 65 to 83 %.
 */
const ON_BUILDING_MIN = 0.9;

/**
 * The roof stands partly off the map's buildings. One with none of it on a building does not: the map
 * holds no building there — a shed or a carport it missed — or reads it off any building.
 */
export const partlyOnBuilding = (share: number): boolean => share > 0 && share < ON_BUILDING_MIN;

/** The read stands partly off the map's buildings: its height is in doubt, whatever it says. */
export const readOffBuilding = (read: RoofDataRead | undefined): boolean =>
  read?.kind === 'roof' && partlyOnBuilding(read.onBuilding);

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
  const roofs = document.roofs.map((roof) => {
    const height = dataHeightOf(document, roof, reads, facts);
    return height === 'keep' ? roof : { ...roof, height };
  });
  const changed = roofs.some((roof, index) => roof !== document.roofs[index]);
  if (!changed && sameStamp(document.site?.dataStamp, reads.stamp)) return document;
  return { ...document, roofs, site: { ...document.site, dataStamp: reads.stamp } };
}

/** The roof, the roof it stands on, and so on down to the ground. */
function standingChain(document: StudioDocument, roof: Roof): readonly Roof[] {
  const chain = [roof];
  for (const at of chain) {
    const under = standsOn(document, at);
    const next = under === null ? undefined : document.roofs[under];
    // A design whose links run in a ring ends where it began.
    if (next !== undefined && !chain.includes(next)) chain.push(next);
  }
  return chain;
}

/** A person gave the roof its height: theirs stands, whatever the map reads. */
const heightGiven = (roof: Roof): boolean => roof.height?.setBy === 'person';

/** The roof, or one it stands on, is read partly off the map's buildings: how high it stands is in doubt. */
const heightInDoubt = (document: StudioDocument, roof: Roof, reads: SiteReads): boolean =>
  standingChain(document, roof).some((each) => readOffBuilding(readOf(document, each, reads)));

/**
 * The data's height for one roof — `null` where a height the data set before stands down: the map
 * reads no building under it, or it stands on a roof and it or any roof under it is off its building
 * (`offBuilding`), so how far it stands over that roof is not known — or `'keep'` where it keeps the
 * one it has.
 */
function dataHeightOf(
  document: StudioDocument,
  roof: Roof,
  reads: SiteReads,
  facts: RoofFacts,
): RoofHeight | null | 'keep' {
  if (heightGiven(roof)) return 'keep';
  const onRoof = standsOn(document, roof) !== null;
  const noBuilding = readOf(document, roof, reads)?.kind === 'no_building';
  if (noBuilding || (onRoof && offBuilding(document, roof, reads))) {
    const fromData = roof.height?.setBy === 'system' && roof.height.tier === 'derived';
    return fromData ? null : 'keep';
  }
  const own = readHeightOf(document, roof, reads, facts);
  if (own === null) return 'keep';
  if (roof.height?.metres === own && roof.height.tier === 'derived') return 'keep';
  return { metres: own, setBy: 'system', tier: 'derived' };
}

/**
 * The level the map reads a roof at, above the ground, as the roof is drawn: a slope's eave, or the
 * middle of a flat one, which a map that reads a tilt there never puts at its low corner. `null` with
 * no read of it.
 */
function readLevelOf(
  document: StudioDocument,
  roof: Roof,
  reads: SiteReads,
  facts: RoofFacts,
): number | null {
  const read = readOf(document, roof, reads);
  return read?.kind === 'roof' ? levelAsDrawn(read, roofSloped(roof, facts)) : null;
}

/** What the map read for one roof, as its own height — whoever set the height it stands at. */
function readHeightOf(
  document: StudioDocument,
  roof: Roof,
  reads: SiteReads,
  facts: RoofFacts,
): number | null {
  const kind = roofKindOf(roof);
  if (kind === 'hole' || kind === 'dormer') return null;
  const at = standsOn(document, roof);
  const under = at === null ? undefined : document.roofs[at];
  const top = readLevelOf(document, roof, reads, facts);
  // Both from the one map: the height a person gave the roof under it is no part of its own.
  const floor = under === undefined ? 0 : readLevelOf(document, under, reads, facts);
  if (top === null || floor === null) return null;
  if (under !== undefined && offBuilding(document, roof, reads)) return null;
  const own = toStep(top - floor);
  return own < OWN_HEIGHT_MIN_M ? null : own;
}

/**
 * The data's own height for roof `index`, which Reset brings back: `null` with no read of it, for
 * a hole or a dormer, and for a roof on a roof where it or any roof under it is off its building.
 */
export function siteHeightOf(
  document: StudioDocument,
  index: number,
  reads: SiteReads | null,
  facts: RoofFacts,
): number | null {
  const roof = document.roofs[index];
  return reads === null || roof === undefined ? null : readHeightOf(document, roof, reads, facts);
}

/** How the height map sits against a roof's height, and whether its read was clear. */
export type SiteFit =
  /**
   * The roof, or one it stands on, lies partly off the map's buildings where a line-up moves the map
   * under it: lining up the picture is the way to its height, and the map's is no height to compare.
   */
  { readonly off: true } | ({ readonly off: false } & SiteHeightFit);

/** The map's height for a roof where no line-up is asked for first, against the height it stands at. */
interface SiteHeightFit {
  /** The map's height for the roof, as its own height. */
  readonly mapM: number;
  /** The map above the roof, in metres; below it when negative. */
  readonly byM: number;
  /** The map's read fit the roof well; else the sheet says it is unclear there. */
  readonly clear: boolean;
  /** The read is a flat deck's level: its height stands even where the fit was unclear. */
  readonly level: boolean;
}

/**
 * The fit of the map against roof `index` standing at `metres`; `null` with no read of it, and off the
 * map's building at a height a person gave, which that says nothing against.
 */
export function siteFitOf(
  document: StudioDocument,
  index: number,
  metres: number,
  reads: SiteReads | null,
  facts: RoofFacts,
): SiteFit | null {
  const roof = document.roofs[index];
  if (roof === undefined || reads === null) return null;
  if (offBuilding(document, roof, reads)) return heightGiven(roof) ? null : { off: true };
  const mapM = readHeightOf(document, roof, reads, facts);
  const read = readOf(document, roof, reads);
  return mapM === null || read?.kind !== 'roof' ? null : fitOf(read, mapM, metres);
}

const fitOf = (
  read: Extract<RoofDataRead, { kind: 'roof' }>,
  mapM: number,
  metres: number,
): SiteFit => ({
  off: false,
  mapM,
  byM: toCm(mapM - metres),
  clear: read.clear,
  level: read.slopeDeg === 0,
});

/** The level a read puts a roof at, by how the roof is drawn: a slope's eave, or a flat one's middle. */
export const levelAsDrawn = (
  read: Extract<RoofDataRead, { kind: 'roof' }>,
  sloped: boolean,
): number => (sloped ? read.heightM : read.deckM);

/**
 * The fit of one read against a roof on the ground, drawn `sloped` or flat, standing at `metres` —
 * LiDAR's own read of a roof where the scan sees it, judged as the map's read is: by the height
 * slider's step. `null` where it reads no roof. Where the scan stands against the roof is LiDAR's own
 * to say.
 */
export function readFitOf(
  read: RoofDataRead | undefined,
  metres: number,
  sloped: boolean,
): SiteFit | null {
  return read?.kind === 'roof' ? fitOf(read, toStep(levelAsDrawn(read, sloped)), metres) : null;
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
 * A roof the map reads off its building where a line-up moves the map under it, as it stands, or one
 * that stands on such a roof. A hole or a dormer never takes the map's height, so its read says
 * nothing here.
 */
function offBuilding(document: StudioDocument, roof: Roof, reads: SiteReads): boolean {
  const kind = roofKindOf(roof);
  if (kind === 'hole' || kind === 'dormer' || !lineUpAppliesTo(document)) return false;
  return heightInDoubt(document, roof, reads);
}

/** The roofs the map reads off its building so (`offBuilding`), by id, whoever gave their heights. */
export function roofsOffBuildingOf(
  document: StudioDocument,
  reads: SiteReads | null,
): readonly string[] {
  if (reads === null) return [];
  return document.roofs.flatMap((roof) => (offBuilding(document, roof, reads) ? [roof.id] : []));
}

/**
 * The roofs whose level above the ground is in doubt, each with the roof to put right: itself, or the
 * first one under it, off its building at a height no person gave — the one whose sheet says so
 * (`siteFitOf`).
 */
export function heightsInDoubtOf(
  document: StudioDocument,
  off: readonly string[],
): ReadonlyMap<string, string> {
  return new Map(
    document.roofs.flatMap((roof) => {
      const chain = standingChain(document, roof);
      const check = chain.find((each) => off.includes(each.id) && !heightGiven(each));
      return check === undefined ? [] : [[roof.id, check.id] as const];
    }),
  );
}

/** A scan building's height from its ground, as LiDAR's card says it: one, or its low and high. */
export type ScanHeightRead =
  | { readonly kind: 'height'; readonly heightM: number }
  | { readonly kind: 'range'; readonly lowM: number; readonly highM: number };
