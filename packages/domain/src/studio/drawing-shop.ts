import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { StudioDocument } from './document';
import type { SteelAsked } from './drawing-loads-seen';
import type { DrawingInk } from './drawing-marks';
import type { PlanAsk } from './drawing-plan';
import type { SteelFrame } from './steel';
import type { SteelCutPlan } from './steel-cuts';
import { steelHolesOf } from './steel-holes';
import { type SizeKey, type SteelMade, sizeAt } from './steel-maker';
import { steelAsksOf } from './steel-maker-asks';
import type { SteelRowAsk } from './steel-maker-input';
import { STEEL_LEG_KINDS, type SteelBarKind } from './steel-parts';
import { type PieceMark, pieceMarksOf } from './steel-piece-marks';
import { steelSectionName } from './steel-section-name';

/** The steel as a workshop reads it: each kind of piece by its mark, how the bars are cut, and the holes. */
export interface ShopSeen {
  readonly made: SteelMade;
  readonly frames: readonly SteelFrame[];
  /** The tables as the maker read them. */
  readonly asks: readonly SteelRowAsk[];
  readonly joints: SteelJointFacts;
  readonly cuts: readonly SteelCutPlan[];
  readonly marks: readonly PieceMark[];
}

export interface ShopAsk extends Pick<PlanAsk, 'scene'> {
  readonly document: StudioDocument;
  readonly steel: SteelAsked;
}

export function shopSeen({ document, scene, steel }: ShopAsk): ShopSeen {
  const { made, cuts, joints } = steel;
  const own = document.steel;
  const frames = own?.frames ?? [];
  const asks = own === undefined ? [] : steelAsksOf(document, scene, own);
  const { bars: holes } = steelHolesOf(made, frames, asks, joints);
  return { made, frames, asks, joints, cuts, marks: pieceMarksOf(made, holes) };
}

const INK: Readonly<Partial<Record<SteelBarKind, DrawingInk>>> = {
  ...{ leg: 'soft', post: 'soft', rafter: 'guard', rail: 'guard' },
  ...{ purlin: 'act', long: 'act', base: 'act' },
  ...{ roof_rail: 'act', short_rail: 'act', under_rail: 'act' },
  ...{ brace: 'panel', cross: 'panel', knee: 'panel' },
};

/** The colour of a bar, the same on each sheet. */
export const inkOfBar = (kind: SteelBarKind | undefined): DrawingInk =>
  (kind === undefined ? undefined : INK[kind]) ?? 'ink';

/** The colour of a piece. */
export const inkOfPiece = ({ kinds: [kind] }: Pick<PieceMark, 'kinds'>): DrawingInk =>
  inkOfBar(kind);

export const isLegPiece = ({ kinds }: Pick<PieceMark, 'kinds'>): boolean =>
  kinds.some((kind) => STEEL_LEG_KINDS.includes(kind));

/** A section as the trade names it. */
export function sectionOf({ made }: Pick<ShopSeen, 'made'>, key: SizeKey): string {
  const size = sizeAt(made, key);
  return size === undefined ? '' : steelSectionName(size);
}

/** Each value once: frames may have their own. */
export const eachOnce = <T>(values: readonly T[]): readonly T[] => [...new Set(values)];
