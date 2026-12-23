import type { SteelMarketFacts } from '../format/steel-facts';
import type { RoofMaterial } from './roof-material';
import type { SteelFloor } from './steel-ground';
import { steelFrameIdOf } from './steel-ids';
import type { ReadyAsk } from './steel-ready-words';
import { roofFrameOf } from './steel-roof-frames';

/**
 * Where the card's questions and a tap on the roof start: the market's facts, the
 * rail-less bracket's own, and our start values where neither names one.
 */

/** A rib and a rib's crown a question starts at where the pack names none: S-5!'s brochure. */
const RIB_START_M = 0.25;
const RIB_WIDE_START_MM = 50;
/** Slab, tile and screed, coba, a garden's soil and the beams below, where nothing is said (ours, confirm). */
const SLAB_START_MM = 150;
const TILE_START_MM = 50;
const COBA_START_MM = 125;
export const SOIL_START_MM = 300;
/** A column stub's sides, where nothing is said (ours, confirm). */
export const STUB_START_MM = 300;
const SLAB_BEAMS_M = 3;
/** A stone slab's beams stand 30 to 80 cm apart (IS 2792). */
const STONE_BEAMS_M = 0.6;

/** The values a question starts at where nothing is said yet. */
export interface SteelAskStarts {
  readonly purlinsM: number;
  readonly raftersM: number;
  readonly ribM: number;
  readonly ribWideMm: number;
  readonly ribMostMm: number;
  readonly sheetMm: number;
  readonly sheetLeastMm: number;
  readonly slabMm: number;
  readonly tileMm: number;
  readonly cobaMm: number;
  /** A roof garden's soil over its slab: a raised block rises through it. */
  readonly soilMm: number;
  /** A column stub's sides: a cap is cast on it. */
  readonly stubMm: number;
  /** The beams below, apart: closer under a stone slab. */
  readonly beamsM: number;
}

/**
 * The values a roof's questions and taps start at, from the market's facts and the rail-less bracket's
 * own; `material` as `roofMaterialLike` reads it, `null` where no one roof is asked of.
 */
export function steelAskStartsOf(
  facts: SteelMarketFacts,
  material: RoofMaterial | null,
): SteelAskStarts {
  // A frame made only to read the bracket's own start values.
  const id = steelFrameIdOf(1);
  const railless = id === null ? undefined : roofFrameOf('railless', facts, id)?.railless;
  return {
    purlinsM: facts.sheetPurlinsM,
    raftersM: facts.rules.hookM,
    ribM: RIB_START_M,
    ribWideMm: RIB_WIDE_START_MM,
    ribMostMm: railless?.ribMostMm.value ?? RIB_WIDE_START_MM,
    sheetMm: facts.sheetRail.sheetLeastMm,
    sheetLeastMm: railless?.sheetLeastMm.value ?? facts.sheetRail.sheetLeastMm,
    slabMm: SLAB_START_MM,
    tileMm: TILE_START_MM,
    cobaMm: COBA_START_MM,
    soilMm: SOIL_START_MM,
    stubMm: STUB_START_MM,
    beamsM: material === 'stone_slab' ? STONE_BEAMS_M : SLAB_BEAMS_M,
  };
}

/** The questions a sheet's ribs answer: a sheet's ribs, their crown and its thickness, or a seam's spacing. */
const RIB_ASKS: ReadonlySet<ReadyAsk> = new Set(['ribs', 'rib_wide', 'sheet_mm', 'seams']);
const PERSON = { setBy: 'person' } as const;

/** What a ribs sheet says of the floor with *Done*. */
export type RibsShown = Partial<Pick<SteelFloor, 'ribM' | 'ribWideMm' | 'sheetMm'>>;

/**
 * What a ribs sheet shows that the roof has no answer for yet (`R15`, `R19`), at the value each slider
 * stands on: *Done* says them, so a value already right takes one tap and never a nudge. A seam asks its
 * spacing alone. `null` for any other question, or where every number is answered.
 */
export function ribsShownOf(
  ask: ReadyAsk,
  floor: SteelFloor | null,
  starts: SteelAskStarts,
): RibsShown | null {
  if (!RIB_ASKS.has(ask)) return null;
  const sheet = ask !== 'seams';
  const shown: RibsShown = {
    ...(floor?.ribM === undefined ? { ribM: { metres: starts.ribM, ...PERSON } } : {}),
    ...(sheet && floor?.ribWideMm === undefined
      ? { ribWideMm: { value: starts.ribWideMm, ...PERSON } }
      : {}),
    ...(sheet && floor?.sheetMm === undefined
      ? { sheetMm: { value: starts.sheetMm, ...PERSON } }
      : {}),
  };
  return Object.keys(shown).length === 0 ? null : shown;
}
