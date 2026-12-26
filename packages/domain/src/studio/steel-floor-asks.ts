import type { RoofMaterial } from './roof-material';
import type { FOOT_KINDS, FootKind, SteelFoot } from './steel-frame';
import type { SteelFloor } from './steel-ground';

/**
 * What *The floor* asks of a roof, by what it is made of, as the roof table gives
 * each: a slab's own facts — its fall and drains, its joints, where the house below ends, its
 * thickness and what is in it, its coat — only where a slab carries the steel (a concrete roof, a
 * cover or a garden laid on one); a sheet roof's purlins and ribs, a seam roof's seams, a tiled
 * roof's rafters. A roof asked nothing here (asbestos, a hand-made tile) answers on its card.
 */
export type FloorAsk = 'slab' | 'purlins' | 'ribs' | 'seams' | 'rafters';

const RAFTERS: readonly FloorAsk[] = ['rafters'];
const SHEET: readonly FloorAsk[] = ['purlins', 'ribs'];
const SLAB: readonly FloorAsk[] = ['slab'];
const NONE: readonly FloorAsk[] = [];

const FLOOR_ASKS: Readonly<Record<RoofMaterial, readonly FloorAsk[]>> = {
  rcc: SLAB,
  tiles_on_rcc: SLAB,
  brick_terrace: SLAB,
  stone_slab: SLAB,
  trapezoidal_sheet: SHEET,
  corrugated_gi: SHEET,
  standing_seam: ['seams'],
  puf_panel: ['purlins'],
  stone_coated_metal_tile: RAFTERS,
  clay_tile: RAFTERS,
  country_tile: NONE,
  concrete_tile: RAFTERS,
  slate: RAFTERS,
  wood_shake: RAFTERS,
  ac_sheet: NONE,
  fibre_cement: ['purlins'],
  asphalt_shingle: RAFTERS,
  membrane: SLAB,
  gravel_built_up: SLAB,
  roof_garden: SLAB,
  glass: NONE,
  skylight_polycarbonate: NONE,
  thatch: NONE,
  // Asked first what it is like; until then it is read as a cover laid on a slab.
  other: SLAB,
};

export const floorAsksOf = (material: RoofMaterial): readonly FloorAsk[] => FLOOR_ASKS[material];

/** Whether the roof's floor is a slab: drains, joints, thickness and coat are asked of it. */
export const floorIsSlab = (material: RoofMaterial): boolean =>
  FLOOR_ASKS[material].includes('slab');

/** Whether a person said the roof's slab has cables or hollows in it: nothing may be drilled into it. */
export const slabCabled = (
  material: RoofMaterial,
  floor: Pick<SteelFloor, 'slabHas'> | undefined,
): boolean => floorIsSlab(material) && floor?.slabHas !== undefined;

/** Why nothing is drilled into a roof's slab: cables or hollows in it, or it is of stone; `null`: it may be. */
export type SlabUndrilled = 'cabled' | 'stone';
export const slabUndrilled = (
  material: RoofMaterial,
  floor: Pick<SteelFloor, 'slabHas'> | undefined,
): SlabUndrilled | null => {
  if (slabCabled(material, floor)) return 'cabled';
  return material === 'stone_slab' ? 'stone' : null;
};

/** The feet that are drilled into the slab they stand on: a plate's anchors, a tied block's bars. */
const DRILLED: ReadonlySet<FootKind> = new Set<(typeof FOOT_KINDS)[number]>(['bolt', 'tied']);
export const footDrills = (kind: FootKind | undefined): kind is FootKind =>
  kind !== undefined && DRILLED.has(kind);

/** What a foot puts into its slab: a plate's anchors, or a tied block's bars. */
export const FOOT_REACHES = ['anchors', 'bars'] as const;
export type FootReach = (typeof FOOT_REACHES)[number];

/** What a foot of its kind puts into its slab, and how deep it goes, mm; `null`: it does not go in. */
export function footReachOf(
  foot: Pick<SteelFoot, 'kind' | 'anchorMm' | 'bars'>,
): { readonly of: FootReach; readonly mm: number } | null {
  if (foot.kind === 'tied')
    return foot.bars === undefined ? null : { of: 'bars', mm: foot.bars.deepMm };
  return foot.kind === 'bolt' ? { of: 'anchors', mm: foot.anchorMm } : null;
}

/** The most a bolt may reach into a slab this thick: the pack's share of it, mm. */
export const slabReachMostMm = (slabMm: number, share: number): number =>
  Math.round(slabMm * share);

/** The slabs whose slope holds its rails on hanger bolts: its thickness is asked first, and a bolt reaches at most its share. */
const HANGS: ReadonlySet<RoofMaterial> = new Set(['rcc', 'tiles_on_rcc']);
export const slabHangs = (material: RoofMaterial): boolean => HANGS.has(material);
