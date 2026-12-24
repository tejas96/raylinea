import { MM_PER_M } from '../format/measurement';
import type { SteelBolt, SteelFoot } from './steel';
import {
  type BoltKey,
  boltAt,
  type FootKey,
  footAt,
  placeKeyOf,
  type SteelMade,
  spotBoltKey,
  spotCodeOf,
  spotFootKey,
} from './steel-maker';

/**
 * The feet of the parts list: base plates, the J-bolts cast in a block and the anchors
 * in a slab, and the civil quantities — concrete, bonding agent,
 * grout under a bolted plate, shuttering, a tied block's bars.
 */

/** Grout under a bolted plate stands this thick: ours, confirm. */
const GROUT_M = 0.025;
/** A tied block's bar stays this far inside the block's top. */
const BAR_COVER_M = 0.05;
/** Feet cast on a block or a cap on a column stub, their J-bolts in its concrete. */
export const CAST_FEET: readonly string[] = ['block', 'tied', 'raised', 'cap'];

/** One bar that ties a block to the slab, both in mm. */
export interface SteelTieBar {
  readonly dMm: number;
  readonly longMm: number;
}

export interface SteelCivil {
  readonly blocks: number;
  readonly concreteM3: number;
  readonly bondingM2: number;
  readonly groutL: number;
  readonly shutteringM2: number;
  /** The bars glued into the slab under the tied blocks, by the length each one is cut to. */
  readonly tieBars: readonly (SteelTieBar & { readonly n: number })[];
}

type Civil = { -readonly [K in Exclude<keyof SteelCivil, 'tieBars'>]: SteelCivil[K] };

/** A tally of things by a key, each with how many. */
export interface Tally<Thing> {
  add(key: number | string, thing: Thing, n?: number): void;
  list(): (Thing & { readonly n: number })[];
}

/** A tally of things by a key — a number or a text — each with how many. */
export function tally<Thing>(): Tally<Thing> {
  const out = new Map<number | string, { thing: Thing; n: number }>();
  return {
    add(key: number | string, thing: Thing, n = 1) {
      const had = out.get(key);
      if (had === undefined) out.set(key, { thing, n });
      else had.n += n;
    },
    list: () => [...out.values()].map(({ thing, n }) => ({ ...thing, n })),
  };
}

/** A bolt as it is bought: by its joint, size, length and finish. */
export const boltKey = (bolt: SteelBolt, joint: string) =>
  `${joint}|${bolt.d}|${bolt.long}|${bolt.finish}`;

/**
 * One block's or one cap's concrete, bonding, shuttering and tie bars, added to the job's; a block is
 * counted among the blocks that stand on the floor. A garden's raised block stands on the garden's
 * waterproofing, never bonded to it.
 */
function blockCivil(civil: Civil, ties: Tally<SteelTieBar>, foot: SteelFoot, long: number) {
  const [wide, high] = [foot.sizeMm[1] / MM_PER_M, foot.sizeMm[2] / MM_PER_M];
  if (foot.kind !== 'cap') civil.blocks += 1;
  civil.concreteM3 += long * wide * high;
  if (foot.kind !== 'raised') civil.bondingM2 += long * wide;
  civil.shutteringM2 += 2 * (long + wide) * high;
  if (foot.kind !== 'tied' || foot.bars === undefined) return;
  const n = foot.bars.n * Math.max(1, Math.round(long / (foot.sizeMm[0] / MM_PER_M)));
  const { dMm, deepMm } = foot.bars;
  const longMm = Math.round(deepMm + (high - BAR_COVER_M) * MM_PER_M);
  ties.add(`${dMm}|${longMm}`, { dMm, longMm }, n);
}

const [PLATE, BLOCK, CAP, ANCHOR] = (['plate', 'block', 'cap', 'anchor'] as const).map(spotCodeOf);

/** Plates and blocks: each plate by its sides, the grout under a bolted one, a block's civil work. */
function platesOf(made: SteelMade, civil: Civil, ties: Tally<SteelTieBar>) {
  const byFoot = new Map<FootKey, number>();
  for (let i = 0; i < made.spots.count; i++) {
    const kind = made.spots.kind[i] as number;
    const key = spotFootKey(made.spots, i);
    const foot = footAt(made, key);
    if (key === null || foot === undefined) continue;
    if (kind === BLOCK || kind === CAP) blockCivil(civil, ties, foot, made.spots.long[i] as number);
    if (kind === PLATE) byFoot.set(key, (byFoot.get(key) ?? 0) + 1);
  }
  // Two feet of one plate are one line: the plate is what is bought, and what holds it down.
  const plates = tally<{ mm: readonly [number, number, number]; cast: boolean }>();
  for (const [key, n] of byFoot) {
    const foot = footAt(made, key) as SteelFoot;
    const cast = CAST_FEET.includes(foot.kind);
    plates.add(`${foot.plateMm.join('x')}|${cast}`, { mm: foot.plateMm, cast }, n);
    if (foot.kind === 'bolt')
      civil.groutL +=
        n * (foot.plateMm[0] / MM_PER_M) * (foot.plateMm[1] / MM_PER_M) * GROUT_M * MM_PER_M;
  }
  return plates.list();
}

/**
 * The anchors that are J-bolts cast in a block, by their place in `made.spots`: those under a plate
 * whose foot is cast. Every other anchor is set in the slab under its plate.
 */
export function castAnchorsOf(made: SteelMade): ReadonlySet<number> {
  const castAt = new Set<string>();
  for (let i = 0; i < made.spots.count; i++) {
    if (made.spots.kind[i] !== PLATE) continue;
    const foot = footAt(made, spotFootKey(made.spots, i));
    if (foot !== undefined && CAST_FEET.includes(foot.kind)) castAt.add(placeKeyOf(made.spots, i));
  }
  const cast = new Set<number>();
  for (let i = 0; i < made.spots.count; i++)
    if (made.spots.kind[i] === ANCHOR && castAt.has(placeKeyOf(made.spots, i))) cast.add(i);
  return cast;
}

/** The anchors of the feet: J-bolts cast in a block, or anchors set in the slab under a plate. */
function anchorsOf(made: SteelMade) {
  const castOnes = castAnchorsOf(made);
  const byBolt = new Map<number, number>();
  for (let i = 0; i < made.spots.count; i++) {
    const key = spotBoltKey(made.spots, i);
    if (made.spots.kind[i] !== ANCHOR || boltAt(made, key) === undefined) continue;
    const cast = Number(castOnes.has(i));
    byBolt.set(key * 2 + cast, (byBolt.get(key * 2 + cast) ?? 0) + 1);
  }
  // Two keys of one anchor are one line: the anchor is what is bought.
  const anchors = tally<{ bolt: SteelBolt; cast: boolean }>();
  for (const [key, n] of byBolt) {
    const bolt = boltAt(made, Math.floor(key / 2) as BoltKey) as SteelBolt;
    const cast = key % 2 === 1;
    anchors.add(`${boltKey(bolt, 'anchor')}|${cast}`, { bolt, cast }, n);
  }
  return anchors.list();
}

/** The feet: plates, J-bolts and anchors, and the civil quantities. */
export function feetOf(made: SteelMade) {
  const civil: Civil = {
    blocks: 0,
    concreteM3: 0,
    bondingM2: 0,
    groutL: 0,
    shutteringM2: 0,
  };
  const ties = tally<SteelTieBar>();
  const plates = platesOf(made, civil, ties);
  return { plates, anchors: anchorsOf(made), civil: { ...civil, tieBars: ties.list() } };
}
