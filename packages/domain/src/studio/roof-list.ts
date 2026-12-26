import { areaShownM2 } from '../format/measurement';
import type { MeasurementSystem } from '../format/pack';
import type { RoofMaterial } from './roof-material';
import type { RoofName } from './roof-names';
import type { RoofKind } from './roof-parts';

/**
 * Roofs, the one sheet that holds every roof: a row for each with what it is,
 * its name, where it sits, what it is made of and its area; what stands on a roof right under that
 * roof's row; and what still waits for a person to check. The kernel fills it
 * (`roof-list-build.ts`); a screen only draws it.
 */

/** Where a roof sits, said on its row. */
export type RoofSits =
  /** The first roof on the ground: the main roof. */
  | { readonly kind: 'main' }
  /** Another roof on the ground that meets none. */
  | { readonly kind: 'ground' }
  /** On the ground, against another roof. */
  | { readonly kind: 'beside'; readonly roof: RoofName }
  /** Standing on a roof, this high above it. */
  | { readonly kind: 'above'; readonly roof: RoofName; readonly metres: number }
  /** Cut in a roof, or cut into its faces. */
  | { readonly kind: 'in'; readonly roof: RoofName }
  /** Carved out of a roof, with its own roof type. */
  | { readonly kind: 'part_of'; readonly roof: RoofName };

/**
 * Why a roof waits for a person to check it — one rule for the Roofs list and the roof's sheet:
 * what it is (guessed, or sticking out of its roof), what it is made of, its slope, its parapet, a
 * crossing with another roof, and a height map that reads it unclearly.
 */
export const ROOF_CHECKS = ['kind', 'material', 'slope', 'parapet', 'crossing', 'unclear'] as const;
export type RoofCheck = (typeof ROOF_CHECKS)[number];

export interface RoofRow {
  /** The roof, by its place in the design. */
  readonly roof: number;
  readonly kind: RoofKind;
  readonly name: RoofName;
  readonly sits: RoofSits;
  /** What it is made of, and whether a person confirmed it; `null` for a hole, made of nothing. */
  readonly material: {
    readonly type: RoofMaterial;
    /** The name a person typed for a type of their own. */
    readonly name: string | null;
    readonly confirmed: boolean;
  } | null;
  /** Its own area: from above where it is flat, along its slope where it slopes. */
  readonly areaM2: number;
  /** It sits under the row of the roof it stands on or is part of. */
  readonly child: boolean;
  /** Why it waits for a person to check it, in `ROOF_CHECKS` order; empty when nothing does. */
  readonly checks: readonly RoofCheck[];
  /** Something about it waits for a person to check: `checks` is not empty. */
  readonly waits: boolean;
}

export interface RoofList {
  /** The rows in the order shown: each roof on the ground, then what stands on it. */
  readonly rows: readonly RoofRow[];
  /** How many roofs the design holds: a hole is no roof. */
  readonly count: number;
  /** The area of every roof together, every spot once as seen from above. */
  readonly areaM2: number;
  /**
   * Every roof's row is flat and no two lie over each other from above: the rows' areas, holes
   * aside, add up to `areaM2`, so the head says the sum of the rows as they are shown. Else the head's
   * area is from above, and says so.
   */
  readonly rowsAddUp: boolean;
  /** How many rows wait for a person to check: the pencil's badge is amber while any does. */
  readonly waiting: number;
}

export const NO_ROOF_LIST: RoofList = {
  rows: [],
  count: 0,
  areaM2: 0,
  rowsAddUp: false,
  waiting: 0,
};

/**
 * The head's area, in square metres: where the rows add up, the sum of each row's area as it is
 * shown, so the head never reads a square metre more than its rows; else every roof together.
 */
export function roofsHeadM2(list: RoofList, system: MeasurementSystem): number {
  if (!list.rowsAddUp) return list.areaM2;
  return list.rows
    .filter((row) => row.kind !== 'hole')
    .reduce((sum, row) => sum + areaShownM2(row.areaM2, system), 0);
}
