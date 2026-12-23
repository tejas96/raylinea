import type { RoofMaterial } from './roof-material';
import type { SteelFloor } from './steel-ground';

/**
 * What a slab, its beams and a panel's frame usually measure (`T-M05-005`, ours, confirm): a value a
 * person sets outside it is taken as it is, and one line asks them to check it on site.
 */

/** Beams under a concrete slab stand at least this far apart; a stone slab's stand closer. */
const BEAMS_LEAST_M = 1.5;
const SLAB_MM = { min: 100, max: 250 } as const;
const PANEL_FRAME_MM = { min: 28, max: 50 } as const;

/** Which of the values said lie outside what is usual. */
export interface SteelUnusual {
  readonly beams: boolean;
  readonly slab: boolean;
  /** The panel's frame height, whoever said it: a person or its datasheet. */
  readonly frame: boolean;
}

const outside = (value: number, { min, max }: { readonly min: number; readonly max: number }) =>
  value < min || value > max;

/** What of a roof's floor and its panel's frame is unusual; a value nobody said never is. */
export function steelUnusualOf(
  floor: Pick<SteelFloor, 'beams' | 'slabMm'> | null,
  material: RoofMaterial,
  frameMm: number | null,
): SteelUnusual {
  const every = floor?.beams?.every;
  const slab = floor?.slabMm;
  return {
    beams: every?.setBy === 'person' && material !== 'stone_slab' && every.metres < BEAMS_LEAST_M,
    slab: slab?.setBy === 'person' && outside(slab.value, SLAB_MM),
    frame: frameMm !== null && outside(frameMm, PANEL_FRAME_MM),
  };
}
