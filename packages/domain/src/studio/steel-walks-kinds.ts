import type { WalkwayBuild } from '../format/steel-facts';
import { materialFragile, materialGroup, type RoofMaterial } from './roof-material';
import { type SteelUse, type WALK_FIXES, WALK_KINDS, type WALK_MADE } from './steel-ground';
import type { WalkRoof, WalkRow } from './steel-walks-site';

/**
 * Which walkway fits which roof: each kind is offered only where it fits;
 * one that does not is shown grey with its reason. What holds it and what it is made of follow its
 * kind, and how often people come sets where its width and its way up start.
 */

export type WalkKindName = (typeof WALK_KINDS)[number];
export type WalkMadeName = (typeof WALK_MADE)[number];
export type WalkFix = (typeof WALK_FIXES)[number];

/** Kinds that stand up off the roof on brackets, posts or hangers. */
export const RAISED_WALKS: ReadonlySet<WalkKindName> = new Set(['raised', 'under']);
/** Kinds made of grating on a support layer: rails, clips and stringers belong to them. */
export const GRATING_WALKS: ReadonlySet<WalkKindName> = new Set([
  'sheet',
  'seam',
  'hook',
  'staging',
  'raised',
  'under',
]);
const GRATINGS: readonly WalkMadeName[] = ['frp', 'aluminium', 'gi'];
/** What a walkway is made of, read open: a grating (its depth the pack's, its mesh the maker's), of metal (bonded to earth or not, asked). */
export const WALK_GRATINGS: ReadonlySet<string> = new Set(GRATINGS);
export const WALK_METALS: ReadonlySet<string> = new Set<WalkMadeName>(['aluminium', 'gi']);

/** A stored kind, read open: one a later build wrote is neither raised nor grating here. */
export const walkRaised = (kind: string): boolean => RAISED_WALKS.has(kind as WalkKindName);

/** What each kind may be held by, the first its start; and what it may be made of, a person's own beside. */
export const WALK_KIND_PARTS: Readonly<
  Record<
    WalkKindName,
    { readonly fixes: readonly WalkFix[]; readonly made: readonly WalkMadeName[] }
  >
> = {
  path: { fixes: ['none'], made: ['concrete'] },
  pavers: { fixes: ['loose'], made: ['concrete'] },
  sheet: { fixes: ['crest'], made: GRATINGS },
  seam: { fixes: ['clamp'], made: GRATINGS },
  hook: { fixes: ['hookbolt'], made: GRATINGS },
  staging: { fixes: ['hookbolt', 'crest'], made: GRATINGS },
  steps: { fixes: ['battens', 'rafters'], made: ['aluminium', 'gi'] },
  pads: { fixes: ['welded', 'loose'], made: ['rubber'] },
  raised: { fixes: ['legs', 'posts'], made: GRATINGS },
  under: { fixes: ['hangers'], made: GRATINGS },
};

/** Why a kind does not fit a roof, as the grey line says it. */
export type WalkMisfit =
  | 'floor'
  | 'trapezoidal'
  | 'seam'
  | 'corrugated'
  | 'fragile'
  | 'no_fragile'
  | 'tiles'
  | 'cover'
  | 'tall'
  | 'very_tall';

export interface WalkKindFit {
  readonly kind: WalkKindName;
  readonly fits: boolean;
  readonly why: WalkMisfit | null;
  /** For `very_tall`: the low edge the panels need. */
  readonly needM?: number;
}

const TRAPEZOIDAL = new Set<RoofMaterial>(['trapezoidal_sheet', 'puf_panel']);
const CORRUGATED = new Set<RoofMaterial>(['corrugated_gi', 'fibre_cement']);
const SHINGLES = new Set<RoofMaterial>([
  'asphalt_shingle',
  'stone_coated_metal_tile',
  'tiles_on_rcc',
]);
const COVERS = new Set<RoofMaterial>(['membrane', 'gravel_built_up']);
/** Under this slope a floor is walked as level. */
const LEVEL_DEG = 5;
/** An inspection walkway hangs this far under the rafters at least, with its head room over it. */
const HANGER_LEAST_M = 0.5;

/** A person may stand on the roof's own floor: concrete or a terrace, level, never fragile. */
export function walkFloorStands(roof: Pick<WalkRoof, 'material' | 'slopeDeg'>): boolean {
  const group = materialGroup(roof.material);
  const floor = group === 'concrete' || roof.material === 'roof_garden';
  return floor && roof.material !== 'tiles_on_rcc' && roof.slopeDeg < LEVEL_DEG;
}

/** The roof breaks under a foot: asbestos, old fibre cement, glass. */
export const walkRoofFragile = (roof: Pick<WalkRoof, 'material'>): boolean =>
  materialFragile(roof.material);

function fitOf(
  kind: WalkKindName,
  roof: WalkRoof,
  rows: readonly WalkRow[],
  headRoomM: number,
): WalkKindFit {
  const fitted = (fits: boolean, why: WalkMisfit) => ({ kind, fits, why: fits ? null : why });
  const fragile = walkRoofFragile(roof);
  const tall = rows.filter((row) => row.tall);
  // A fragile roof takes a staging over its purlins, or hook bolts round them, and nothing else.
  if (fragile && kind !== 'staging' && !(kind === 'hook' && CORRUGATED.has(roof.material)))
    return fitted(false, 'fragile');
  switch (kind) {
    case 'path':
    case 'pavers':
      return fitted(walkFloorStands(roof), 'floor');
    case 'sheet':
      return fitted(TRAPEZOIDAL.has(roof.material), 'trapezoidal');
    case 'seam':
      return fitted(roof.material === 'standing_seam', 'seam');
    case 'hook':
      return fitted(CORRUGATED.has(roof.material), 'corrugated');
    case 'staging':
      return fitted(fragile || roof.fragile.length > 0, 'no_fragile');
    case 'steps':
      return fitted(
        materialGroup(roof.material) === 'tiles' || SHINGLES.has(roof.material),
        'tiles',
      );
    case 'pads':
      return fitted(COVERS.has(roof.material), 'cover');
    case 'raised':
      return fitted(tall.length > 0, 'tall');
    case 'under': {
      const needM = headRoomM + HANGER_LEAST_M;
      const fits = tall.some((row) => row.lowM >= needM);
      return { ...fitted(fits, tall.length > 0 ? 'very_tall' : 'tall'), needM };
    }
  }
}

/** Every kind, in the table's order, each with whether it fits this roof and why not. */
export function walkKindsOf(
  roof: WalkRoof,
  rows: readonly WalkRow[],
  headRoomM: number,
): readonly WalkKindFit[] {
  const on = rows.filter((row) => row.on === roof.id);
  return WALK_KINDS.map((kind) => fitOf(kind, roof, on, headRoomM));
}

/** The kind a roof's walkway starts as: a raised one under tall frames, else the first that fits. */
const FIRST: readonly WalkKindName[] = [
  'staging',
  'sheet',
  'seam',
  'hook',
  'steps',
  'pads',
  'path',
];
export function walkKindFirst(fits: readonly WalkKindFit[], tall: boolean): WalkKindName {
  const fitting = new Set(fits.filter((one) => one.fits).map((one) => one.kind));
  if (tall && fitting.has('raised')) return 'raised';
  return FIRST.find((kind) => fitting.has(kind)) ?? 'path';
}

/** What a walkway of a kind is made of to start: the kind's first. */
export const walkMadeFirst = (kind: WalkKindName): WalkMadeName =>
  WALK_KIND_PARTS[kind].made[0] ?? 'frp';

/** What holds a walkway of a kind to start: brackets on the legs, where legs stand near; else its kind's first. */
export function walkFixFirst(kind: WalkKindName, legsNear: boolean): WalkFix {
  if (kind === 'raised') return legsNear ? 'legs' : 'posts';
  return WALK_KIND_PARTS[kind].fixes[0] ?? 'none';
}

export interface WalkStart {
  readonly widthM: number;
  readonly up: 'stairs' | 'ladder';
  /** People come past either number of the market's busy use. */
  readonly busy: boolean;
}

/**
 * Where a walkway's width and its way up start, from how often people come (ISO 14122-1, -2): under the
 * market's days and hours, the narrow width; monthly or more, stairs. Never asked: a ladder, narrow.
 */
export function walkStartOf(
  use: SteelUse | undefined,
  walkway: {
    readonly widthM: number;
    readonly busyWidthM: number;
    readonly busy: { readonly days: number; readonly hours: number };
    readonly build: Pick<WalkwayBuild, 'stairsFromDays'>;
  },
): WalkStart {
  if (use === undefined) return { widthM: walkway.widthM, up: 'ladder', busy: false };
  const busy = use.days >= walkway.busy.days || use.hours >= walkway.busy.hours;
  return {
    widthM: busy ? walkway.busyWidthM : walkway.widthM,
    up: use.days >= walkway.build.stairsFromDays ? 'stairs' : 'ladder',
    busy,
  };
}
