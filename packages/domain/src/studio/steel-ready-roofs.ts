import type { Roof } from './document';
import { holdsFor, roofMaterialLike } from './panel-holds';
import type { KnownHold } from './panel-layout';
import type { PanelRow } from './panels';
import { roofShapeNow } from './roof-levels';
import {
  isRoofFixedLike,
  materialMounting,
  materialSlopeDeg,
  type RoofMaterial,
} from './roof-material';
import { LEG_FRAMES } from './steel-ready';
import { lyingOffers } from './steel-ready-lying';
import {
  firstAsk,
  noClampRange,
  offer,
  type ReadyNone,
  type ReadyOffer,
  type ReadyRoof,
  type ReadyRoofFacts,
  type Seen,
} from './steel-ready-words';

export * from './steel-ready-words';
export { frameLowM, roofFrameOf } from './steel-roof-frames';

/**
 * What each roof offers its rows before their steel: for each way its rows are held, the
 * ready frames its material and shape take, each with its honest words, the one question a person
 * answers before its yes, or the reason it stands grey; and the roof's own word where it takes none.
 */

/** The least low edge a subsidy job's cable frame keeps (the pack's `lowEdgeM`, India 0.60 m). */
const SUBSIDY_LOW_M = 0.6;

type More = Parameters<typeof offer>[2];
const legs = (hold: KnownHold, more: More) => LEG_FRAMES.map((ready) => offer(ready, hold, more));

/** Frames on legs bolted down: each slab's thickness first; never into cables or hollows. */
function bolted(seen: Seen): ReadyOffer[] {
  const { material, floor } = seen;
  if (floor?.slabHas !== undefined)
    return legs('bolted', { off: 'slab_has', says: ['slab_has_bolts_off'] });
  if (material === 'tiles_on_rcc')
    return legs('bolted', {
      ask: firstAsk([
        ['tile_mm', floor?.tileMm === undefined],
        ['slab_mm', floor?.slabMm === undefined],
      ]),
    });
  if (material === 'brick_terrace')
    return legs('bolted', {
      ask: floor?.cobaMm === undefined ? 'coba_mm' : null,
      says: ['bolt_in_brick'],
    });
  return legs('bolted', { ask: floor?.slabMm === undefined ? 'slab_mm' : null });
}

/** Frames on blocks: on a stone slab only over its beams, on tiles once they come off. */
function onBlocks(seen: Seen): ReadyOffer[] {
  if (seen.material === 'stone_slab')
    return legs('blocks', { ask: seen.floor?.beams === undefined ? 'beams' : null });
  if (seen.material === 'tiles_on_rcc') return legs('blocks', { ask: 'tiles_hold' });
  return legs('blocks', {});
}

/** The words a frame people walk under says on each material that is not a plain slab. */
const WALK_SAYS: Partial<Record<RoofMaterial, ReadyOffer['says']>> = {
  roof_garden: ['soil_weight'],
  membrane: ['sealed_by_roofer'],
  gravel_built_up: ['sealed_by_roofer'],
  tiles_on_rcc: ['engineer_draws'],
  stone_slab: ['engineer_draws'],
};

/** A frame people walk under stands over the slab's beams; on a concrete slab a pergola too. */
function walkUnder(seen: Seen): ReadyOffer[] {
  const { material, floor } = seen;
  const says = WALK_SAYS[material];
  if (says !== undefined) return legs('walk_under', { says });
  const beams = floor?.beams === undefined ? 'beams' : null;
  const coba = material === 'brick_terrace' && floor?.cobaMm === undefined ? 'coba_mm' : null;
  const frames = legs('walk_under', { ask: coba ?? beams });
  if (material !== 'rcc') return frames;
  return [...frames, offer('pergola', 'walk_under', { ask: beams, says: ['engineer_beams'] })];
}

/** The cable frame, where blocks cannot go, by the company's typed maker and where its cables pull. */
function cableOffer(seen: Seen): ReadyOffer {
  const { floor } = seen;
  const kit = seen.facts.makers.cable;
  if (floor?.cableAnchor === 'brick') return offer('cable', 'weights', { off: 'brick' });
  if (kit !== null && seen.slopeDeg > kit.mostDeg.value)
    return offer('cable', 'weights', { off: 'too_steep' });
  const low = seen.rows.some((row) => row.low.metres < SUBSIDY_LOW_M - 1e-9);
  return offer('cable', 'weights', {
    ask: firstAsk([
      ['maker', kit === null],
      ['cable_anchor', floor?.cableAnchor === undefined],
      ['clamp_range', noClampRange(seen)],
    ]),
    says: [
      ...(floor?.cableAnchor === 'unknown' ? (['pull_unknown'] as const) : []),
      ...(seen.facts.subsidy && low ? (['subsidy_no'] as const) : []),
    ],
  });
}

/** A frame held by weight, by the engineer's answer; the cable frame beside it where blocks cannot go. */
function byWeight(seen: Seen): ReadyOffer[] {
  const takes = seen.floor?.takesWeights;
  const weights =
    takes === 'no'
      ? offer('weights', 'weights', { off: 'no_weights' })
      : offer('weights', 'weights', {
          ask: takes === 'yes' ? null : 'takes_weights',
          says: seen.material === 'gravel_built_up' ? ['gravel_cleared'] : [],
        });
  const cover = seen.material === 'membrane' || seen.material === 'gravel_built_up';
  const fragile = (seen.floor?.fragile?.length ?? 0) > 0;
  return cover || fragile || takes === 'no' ? [weights, cableOffer(seen)] : [weights];
}

/** The roof's own word where no row may stand on it. */
const NONE: Partial<Record<RoofMaterial, ReadyNone>> = {
  glass: 'no_panels',
  skylight_polycarbonate: 'people_fall',
  thatch: 'thatch_burns',
  ac_sheet: 'asbestos',
};

/** The frames of one way of holding rows. */
function offersFor(seen: Seen, hold: KnownHold, curved: boolean): readonly ReadyOffer[] {
  if (hold === 'flat_on') return lyingOffers(seen, curved);
  if (hold === 'weights') return byWeight(seen);
  if (hold === 'bolted') return bolted(seen);
  return hold === 'blocks' ? onBlocks(seen) : walkUnder(seen);
}

/** What a roof offers its rows: the frames of each way they are held (all its ways with none yet). */
export function readyFramesFor(
  roof: Roof,
  rows: readonly PanelRow[],
  facts: ReadyRoofFacts,
): ReadyRoof {
  // `other` reads as the material a person said it is like, as the panels read it.
  const material = roofMaterialLike(roof, facts.floor === undefined ? undefined : [facts.floor]);
  if (material === 'other') return { offers: [], none: null, ask: 'like', strays: [] };
  const shape = roofShapeNow(roof, facts.roofFacts);
  const word = shape === 'dome' ? 'no_panels' : (NONE[material] ?? null);
  if (word !== null) return { offers: [], none: word, ask: null, strays: [] };
  const sloped = shape !== 'flat';
  const like = roof.material?.fixedLike;
  const mounting = materialMounting(
    material,
    like !== undefined && isRoofFixedLike(like) ? like : null,
  );
  const allowed = holdsFor(mounting, sloped, material);
  const own = rows.filter((row) => row.on === roof.id);
  const held = allowed.filter((hold) => own.some((row) => row.hold === hold));
  const seen: Seen = {
    material,
    floor: facts.floor,
    rows: own,
    facts,
    slopeDeg: sloped ? (roof.slope?.degrees ?? materialSlopeDeg(material, facts.roofFacts)) : 0,
  };
  const offers = (held.length > 0 ? held : allowed).flatMap((hold) =>
    offersFor(seen, hold, shape === 'curved'),
  );
  // A sloped slab, stone or garden holds no rail lying on it: an engineer draws its frame.
  if (offers.length === 0) return { offers, none: 'engineer_draws', ask: null, strays: [] };
  const strays = own.flatMap((row) => (allowed.some((hold) => hold === row.hold) ? [] : [row.id]));
  return { offers, none: null, ask: null, strays };
}
