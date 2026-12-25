import type { LegEnd } from './steel';
import { STEEL_BAR_KINDS, type SteelBarKind } from './steel-parts';

/**
 * The kinds of the steel maker's parts: each bar's and each small part's code, and the
 * sets the makers, the checker and the list read them by. Read from `steel-maker.ts`. The bars' list
 * is on the index (`steel-parts.ts`), and read from there alone: every device names a picked bar by it.
 */

/**
 * The small parts, coded as the bars are. The kinds after `cap` are the sloped roofs', and a new kind
 * goes at the end: `flashing` is a flashed foot on shingle or shake; `lip_plate` a plate over a C leg's
 * lips, which no brace needs since a leg stands web to web with its rafter (its code kept); `hanger` a hanger bolt, `line_anchor` a cable frame's
 * anchor, `no_rib` a rail-less clamp point with no rib in its range (a mark, never a part), `gutter` and
 * `downpipe` a pergola's rain, and `edge_flashing` an in-roof kit's strip along its block's edge — those
 * three as long as `long`, counted in metres. A `screw` is a self-drilling screw into a sheet's crest;
 * `purlin_screw`, `j_hook` and `coach_screw` fix a rail's foot into a purlin or the wood below
 * (`STEEL_FIXINGS`). A `leg_cleat` is the flat plate a leg's top is bolted to, itself bolted to the
 * rafter's web (`legCleatOf`). A `sleeve` is an inner sleeve that joins two pieces of a closed tube
 * (`innerSleeveOf`). A `brace_bolt` stands at each end of a brace or a knee: its bolts there, as long
 * as what they go through.
 */
export const STEEL_SPOT_KINDS = [
  'plate',
  'block',
  'anchor',
  'bolt',
  'cleat',
  'splice',
  'mid',
  'end',
  'panel_bolt',
  'mat',
  'earth',
  'cap',
  'hook',
  'bracket',
  'seam_clamp',
  'screw',
  'roof_foot',
  'flashing',
  'tray',
  'lip_plate',
  'hanger',
  'line_anchor',
  'no_rib',
  'gutter',
  'downpipe',
  'edge_flashing',
  'purlin_screw',
  'j_hook',
  'coach_screw',
  'leg_cleat',
  'sleeve',
  'brace_bolt',
] as const;
export type SteelSpotKind = (typeof STEEL_SPOT_KINDS)[number];

/** Small parts that only mark a place: drawn, never bought. */
export const SPOT_MARKS: ReadonlySet<SteelSpotKind> = new Set(['no_rib']);
/** Small parts bought by the metre, as long as their `long`. */
export const SPOT_LENGTHS: ReadonlySet<SteelSpotKind> = new Set([
  'gutter',
  'downpipe',
  'edge_flashing',
]);

/** The small parts whose `key` names a foot: a plate, a block, a cap, a mat. */
export const FOOT_SPOT_KINDS = [
  'plate',
  'block',
  'cap',
  'mat',
] as const satisfies readonly SteelSpotKind[];
/**
 * The small parts whose `key` names a section: a joint plate (the section it joins), a cleat (its
 * angle), an inner sleeve (the tube it is cut from).
 */
export const SIZE_SPOT_KINDS = [
  'splice',
  'cleat',
  'sleeve',
] as const satisfies readonly SteelSpotKind[];
/** The small parts whose `key` names a flat plate's sides: a leg's cleat. */
export const PLATE_SPOT_KINDS = ['leg_cleat'] as const satisfies readonly SteelSpotKind[];
export type FootSpot = (typeof FOOT_SPOT_KINDS)[number];
export type SizeSpot = (typeof SIZE_SPOT_KINDS)[number];
export type PlateSpot = (typeof PLATE_SPOT_KINDS)[number];
/** The small parts a bolt fastens: each carries its own in `bolt`, a person's where they set one. */
export type BoltSpot =
  | 'cleat'
  | 'mid'
  | 'end'
  | 'splice'
  | 'sleeve'
  | 'panel_bolt'
  | 'bolt'
  | 'brace_bolt'
  | 'anchor';

const BAR_CODE = new Map<SteelBarKind, number>(STEEL_BAR_KINDS.map((kind, code) => [kind, code]));
const SPOT_CODE = new Map<SteelSpotKind, number>(
  STEEL_SPOT_KINDS.map((kind, code) => [kind, code]),
);
export const barKindOf = (code: number): SteelBarKind | null => STEEL_BAR_KINDS[code] ?? null;
export const spotKindOf = (code: number): SteelSpotKind | null => STEEL_SPOT_KINDS[code] ?? null;
export const barCodeOf = (kind: SteelBarKind): number => BAR_CODE.get(kind) ?? 0;
export const spotCodeOf = (kind: SteelSpotKind): number => SPOT_CODE.get(kind) ?? 0;
export const FOOT_SPOTS: ReadonlySet<number> = new Set(FOOT_SPOT_KINDS.map(spotCodeOf));
export const SIZE_SPOTS: ReadonlySet<number> = new Set(SIZE_SPOT_KINDS.map(spotCodeOf));
export const PLATE_SPOTS: ReadonlySet<number> = new Set(PLATE_SPOT_KINDS.map(spotCodeOf));

const OVERHEAD_KINDS = [
  'rafter',
  'purlin',
  'long',
  'rail',
  'brace',
  'cross',
  'knee',
  'beam',
  'rod',
] as const satisfies readonly SteelBarKind[];
/** The bars a person could stand under: not the legs, the posts or what lies on the floor. */
export const OVERHEAD_BARS: ReadonlySet<number> = new Set(OVERHEAD_KINDS.map(barCodeOf));
/**
 * The rails that lie on a sloped roof, each on its supports — its feet on the roof, or its cleats on the
 * rails under it — laid by their frame's rail table (`R14`). A short rail across two crests has none.
 */
export const ROOF_RAIL_BARS: ReadonlySet<number> = new Set(
  (['roof_rail', 'under_rail'] as const satisfies readonly SteelBarKind[]).map(barCodeOf),
);
/** Every rail that lies on a roof: those, and the short ones across two ribs. */
export const LYING_RAILS: ReadonlySet<number> = new Set([
  ...ROOF_RAIL_BARS,
  barCodeOf('short_rail'),
]);
/**
 * The bars that may not pass over a hatch, a skylight or a vent: every bar over the floor, the rails
 * and short rails that lie on a sloped roof, a cable frame's lines and a weights frame's base rail.
 */
export const OPENING_BARS: ReadonlySet<number> = new Set(
  (
    [
      ...OVERHEAD_KINDS,
      'shield',
      'roof_rail',
      'short_rail',
      'under_rail',
      'cable',
      'base',
    ] as const satisfies readonly SteelBarKind[]
  ).map(barCodeOf),
);

/**
 * The half-width a small part on a roof keeps for itself — a hook's, a hanger's or a bracket's foot, a
 * cable frame's anchor plate — beside the frame's clear gap (ours, confirm).
 */
export const SPOT_HALF_M = 0.05;

/** A part's lists as its place is read off them: the answer's own, or as a screen holds them. */
interface PlaceLists {
  readonly row: ArrayLike<number>;
  readonly line: ArrayLike<number>;
  readonly end: ArrayLike<number>;
  readonly tentSide: ArrayLike<number>;
}

/**
 * A part's place as one key: its table, its line, its end and its side of a tent. A tent's two sides
 * share their lines' numbers and ends, so two parts are at one place only on one side.
 */
export const placeKeyOf = (list: PlaceLists, i: number): string =>
  `${list.row[i]}|${list.line[i]}|${list.end[i]}|${list.tentSide[i]}`;

const END_CODES: Readonly<Record<Exclude<LegEnd, 'middle'>, number>> = {
  front: 1,
  back: 2,
  top: 3,
};
const FIRST_MIDDLE = 4;
/** A leg's end as one small number: none, front, back, top, then each middle from the front. */
export const legEndCode = (end: LegEnd | null, mid = 0): number =>
  end === null ? 0 : end === 'middle' ? FIRST_MIDDLE + mid : END_CODES[end];
/** The end a code names; `null` for none. */
export function legEndOf(code: number): { readonly end: LegEnd; readonly mid: number } | null {
  if (code >= FIRST_MIDDLE) return { end: 'middle', mid: code - FIRST_MIDDLE };
  const end = (['front', 'back', 'top'] as const)[code - 1];
  return end === undefined ? null : { end, mid: 0 };
}
