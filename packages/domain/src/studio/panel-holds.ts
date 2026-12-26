import type { PanelMarketFacts } from '../format/panel-facts';
import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { KnownHold, RowDraft } from './panel-layout';
import { panelSizeOf, panelsInRows, panelsLongOf } from './panel-rows';
import type { PanelHold, PanelKind } from './panels';
import { roofMaterialNow } from './roof-levels';
import { isRoofMaterial, type RoofMaterial, type RoofMounting } from './roof-material';
import { floorIsSlab } from './steel-floor-asks';
import type { SteelReady } from './steel-frame';
import type { SteelFloor } from './steel-ground';

/**
 * How a roof holds its panels: the ways its material allows, the first one the start.
 * Panels lie flat on every sloped roof, and on a flat roof of sheets or tiles, with no choice.
 */

const ON_SLAB: readonly KnownHold[] = ['blocks', 'bolted', 'walk_under'];
const FLAT_HOLDS: Readonly<Record<RoofMounting, readonly KnownHold[]>> = {
  // Blocks stick to the floor, so nobody drills.
  concrete: ON_SLAB,
  // A bolt makes a hole in a rain cover.
  cover: ['weights', 'walk_under'],
  // The plants need the floor.
  raised_frame: ['walk_under'],
  metal: ['flat_on'],
  tile: ['flat_on'],
  cement: ['flat_on'],
  none: [],
};

/**
 * What a roof holds its panels as: its own material, and a roof of `other` the material a person said
 * it is like (`SteelFloor.like`, on the roof's own floor, else on one of its sides'), once said. The
 * Panels step and the Structure step both read this one, so a hold one offers the other allows.
 */
export function roofMaterialLike(
  roof: Roof,
  floors: readonly Pick<SteelFloor, 'on' | 'side' | 'like'>[] | undefined,
): RoofMaterial {
  const own = roofMaterialNow(roof);
  if (own !== 'other') return own;
  const mine = (floors ?? []).filter((floor) => floor.on === roof.id);
  const like = (mine.find((floor) => floor.side === undefined) ?? mine[0])?.like;
  return like !== undefined && isRoofMaterial(like) ? like : own;
}

/**
 * Whether a roof's floor is a slab, as `roofMaterialLike` reads it. What a person said of a slab — its
 * fall, drains, joints and where the house below ends — stays kept when the roof becomes one of sheets
 * or tiles, and counts there for nothing.
 */
export const roofOnSlab = (
  roof: Roof,
  floors: readonly Pick<SteelFloor, 'on' | 'side' | 'like'>[] | undefined,
): boolean => floorIsSlab(roofMaterialLike(roof, floors));

/**
 * The ways a roof may hold its panels, the first one its start, by its mounting family and its
 * material as `roofMaterialLike` reads it: a stone slab is never drilled (it takes little bending), and
 * a roof garden's plants need its floor, so on a slope nothing lies on it — an engineer draws its frame.
 */
export function holdsFor(
  mounting: RoofMounting,
  sloped: boolean,
  material: RoofMaterial,
): readonly KnownHold[] {
  if (material === 'roof_garden' && sloped) return [];
  const holds = sloped && mounting !== 'none' ? (['flat_on'] as const) : FLAT_HOLDS[mounting];
  return material === 'stone_slab' ? holds.filter((hold) => hold !== 'bolted') : holds;
}

/** A roof that slopes less than this is as good as level. */
const LEVEL_DEG = 1;

/** Whether a row lies flat on a sloped side: it has no turn and no tilt of its own, and touches the next. */
export const liesOnSlope = (hold: PanelHold, slopeDeg: number): boolean =>
  hold === 'flat_on' && slopeDeg > LEVEL_DEG;

/** The hold a roof takes when `asked` is wanted: that one where its material allows it. */
export function holdOn(
  mounting: RoofMounting,
  sloped: boolean,
  material: RoofMaterial,
  asked: PanelHold | null,
): KnownHold | null {
  const holds = holdsFor(mounting, sloped, material);
  return holds.find((hold) => hold === asked) ?? holds[0] ?? null;
}

/** The low edge a hold starts at, over the surface. */
export function lowOf(hold: KnownHold, facts: PanelMarketFacts): number {
  if (hold === 'flat_on') return facts.lowSlopedM;
  if (hold === 'weights') return facts.lowWeightsM;
  return hold === 'walk_under' ? facts.walkUnderM : facts.lowFlatM;
}

/** Blocks and weights carry a frame up to this low edge. */
const BY_MASS_TO_M = 1.5;
/** A panel that lies on its roof stands this high over it at most. */
const LIES_TO_M = 0.5;

/** The highest low edge a row may stand at on a hold; a frame on blocks is bolted down on its way up. */
export function highestLowOf(hold: PanelHold, { walkUnderMaxM }: PanelMarketFacts): number {
  if (hold === 'flat_on') return LIES_TO_M;
  return hold === 'weights' ? BY_MASS_TO_M : walkUnderMaxM;
}

/** Whether a row may be raised over a thing: a roof that takes no bolt raises none. */
export const risesOver = (hold: PanelHold): boolean => hold !== 'flat_on' && hold !== 'weights';

/** The hold a row stands on at a height: a frame too tall for its blocks is bolted down. */
export const holdAt = (hold: PanelHold, lowM: number): PanelHold =>
  hold === 'blocks' && lowM > BY_MASS_TO_M + 1e-9 ? 'bolted' : hold;

/** What says how high a row stands: the market's heights, the panels, and the rows it may stand behind. */
export interface TallFacts {
  readonly facts: PanelMarketFacts;
  readonly kinds: readonly PanelKind[];
  readonly among: readonly RowDraft[];
  /** The kind of frame a row stands on (`readyOfRow`); `null` with none. */
  readonly readyOf: (row: RowDraft) => SteelReady | null;
}

/** A height this much over where a row starts is a step of a saved number, not a raise. */
const STEP_M = 0.02;
const RADIANS = Math.PI / 180;

/**
 * How far off two rows that meet may stand: places are saved to the centimetre, and a gap set by hand
 * leaves each row's middle where it was.
 */
const MEET_M = 0.05;

/** A row's panels from its middle: how far they reach along it, and up their tilt; `null` for a panel gone. */
export function rowReachOf({ kind, way, across, up, gap }: RowDraft, kinds: readonly PanelKind[]) {
  const spec = kinds.find(({ id }) => id === kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, way);
  if (size === null) return null;
  return {
    alongM: panelsLongOf(across, size.alongM, gap.metres) / 2,
    upM: panelsLongOf(up, size.upM, gap.metres) / 2,
  };
}

/** A row as the one behind: its reach, and the way it looks and tilts, worked out once for every front. */
function backOf(row: RowDraft, kinds: readonly PanelKind[]) {
  const reach = rowReachOf(row, kinds);
  if (reach === null) return null;
  const turn = row.turnDeg * RADIANS;
  return {
    ...reach,
    row,
    sin: Math.sin(turn),
    cos: Math.cos(turn),
    tilt: row.tilt.degrees * RADIANS,
  };
}

/**
 * How far a row runs beside the one it stands behind, both on one plane with a panel gap between them;
 * 0 where it does not stand behind it so.
 */
function besideOf(
  { row, alongM, upM, sin, cos, tilt }: NonNullable<ReturnType<typeof backOf>>,
  each: RowDraft,
  kinds: readonly PanelKind[],
): number {
  if (each.on !== row.on || each.way === row.way) return 0;
  if (Math.abs(each.turnDeg - row.turnDeg) > 0.1 || each.tilt.degrees !== row.tilt.degrees)
    return 0;
  const front = rowReachOf(each, kinds);
  if (front === null) return 0;
  const east = each.at.east - row.at.east;
  const north = each.at.north - row.at.north;
  const besideM = alongM + front.alongM - Math.abs(east * cos - north * sin);
  if (besideM <= 0) return 0;
  // Seen from above, the space from the front row's high edge to this one's low edge.
  const clearM = east * sin + north * cos - (upM + front.upM) * Math.cos(tilt);
  if (clearM < -MEET_M || clearM > each.gap.metres + MEET_M) return 0;
  const planeM = each.low.metres + 2 * front.upM * Math.sin(tilt) + clearM * Math.tan(tilt);
  return Math.abs(row.low.metres - planeM) < STEP_M ? besideM : 0;
}

/** A row in front of another in one table, and how far the two run beside each other. */
export interface TableFront<Row> {
  readonly row: Row;
  readonly besideM: number;
}

/**
 * The rows a row stands behind in one table: a table of two ways is saved as rows on one plane, and the
 * one behind starts where the first ends, a panel gap on. Behind two, as where a table's front was split
 * in two, the one it runs beside the most comes first. None for a row that leads its table, stands
 * alone, or lies on its roof: such rows are laid at one height, each on rails of its own.
 */
export function tableFrontsOf<Row extends RowDraft>(
  row: RowDraft,
  { kinds, among }: Pick<TallFacts, 'kinds'> & { readonly among: readonly Row[] },
): TableFront<Row>[] {
  const back = row.hold === 'flat_on' ? null : backOf(row, kinds);
  if (back === null) return [];
  const fronts: TableFront<Row>[] = [];
  for (const each of among) {
    const besideM = besideOf(back, each, kinds);
    if (besideM > 0) fronts.push({ row: each, besideM });
  }
  return fronts.sort((p, q) => q.besideM - p.besideM);
}

/** The low edge of the table a row stands in: the front row's, for the row behind it. */
const tableLowM = (row: RowDraft, tall: TallFacts): number =>
  tableFrontsOf(row, tall)[0]?.row.low.metres ?? row.low.metres;

/** The holds that stand a row on legs of its own. */
const STANDING: readonly KnownHold[] = ['blocks', 'bolted', 'weights'];

/** Whether a hold stands a row on a low frame: not flat on a roof, nor high enough to walk under. */
export const onLowFrame = (hold: RowDraft['hold']): boolean =>
  STANDING.some((each) => each === hold);

/** The low edge from which people walk under a frame on legs; over it an engineer draws the frame. */
export const TALL_FRAME_M = 2;

/**
 * Whether people walk under a row. On a cover and a roof garden `walk_under` is the only frame on legs, at
 * any height, so the hold alone does not say it: its low edge does, and a pergola (`ready`) always is one.
 */
export const walkedUnder = (hold: PanelHold, lowM: number, ready: SteelReady | null): boolean =>
  hold === 'walk_under' && (ready === 'pergola' || lowM >= TALL_FRAME_M - 1e-6);

/** Whether a row stands on a tall frame: people walk under it, or it was raised over where it starts. */
export function standsTall(row: RowDraft, tall: TallFacts): boolean {
  if (row.hold === 'walk_under') return walkedUnder(row.hold, row.low.metres, tall.readyOf(row));
  const hold = STANDING.find((each) => each === row.hold);
  if (hold === undefined) return false;
  const most = lowOf(hold, tall.facts) + STEP_M;
  return row.low.metres > most && tableLowM(row, tall) > most;
}

/** The panels on tall frames, and the highest of their low edges; `null` with none. */
export function tallIn(
  rows: readonly RowDraft[],
  facts: TallFacts,
): { readonly count: number; readonly lowM: number } | null {
  const tall = rows.filter((row) => standsTall(row, facts));
  if (tall.length === 0) return null;
  return { count: panelsInRows(tall), lowM: Math.max(...tall.map((row) => row.low.metres)) };
}

const DEGREES = 180 / Math.PI;
const QUARTER = 90;
const FULL_TURN = 360;

/** Walls whose votes for a way come to less than this share of their length have none in common: a circle's. */
const NO_WAY_SHARE = 0.02;

/**
 * The way rows look when they run with the house: square to its walls, and of the four ways that are,
 * the one nearest the sun's side of the sky. A house with no way of its own, a round one, has them look
 * straight at the sun's side.
 */
export function houseTurnOf(corners: readonly GroundPoint[], equatorDeg: number): number {
  // Every wall votes with its length for its direction, a quarter turn being the same house.
  let east = 0;
  let north = 0;
  let round = 0;
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % corners.length] as GroundPoint;
    const e = to.east - from.east;
    const n = to.north - from.north;
    const length = Math.hypot(e, n);
    const four = 4 * Math.atan2(e, n);
    east += length * Math.sin(four);
    north += length * Math.cos(four);
    round += length;
  });
  if (Math.hypot(east, north) < round * NO_WAY_SHARE) return equatorDeg;
  const wall = (Math.atan2(east, north) * DEGREES) / 4;
  const turns = [0, 1, 2, 3].map((k) => (wall + k * QUARTER + 2 * FULL_TURN) % FULL_TURN);
  const off = (turn: number) => {
    const apart = Math.abs(turn - equatorDeg) % FULL_TURN;
    return Math.min(apart, FULL_TURN - apart);
  };
  const best = turns.reduce((near, turn) => (off(turn) < off(near) - 1e-9 ? turn : near));
  return Math.round(best * 10) / 10;
}
