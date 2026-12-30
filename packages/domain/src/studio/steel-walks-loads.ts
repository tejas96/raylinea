import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import type { SteelWalk, WalkId } from './steel';
import { legsOf } from './steel-legs';
import type { SteelMade } from './steel-maker';
import { type WalkCount, walkCarriersOf, walkCountOf } from './steel-walks-count';
import type { WalkGuard, WalkLeg } from './steel-walks-site';

/** The walkways of a design counted, and the kilos the raised ones put on the legs that carry them. */

/** The Panels step's rails and lifelines, as a walkway beside one reads them. */
export const walkGuardsOf = (document: StudioDocument): readonly WalkGuard[] =>
  (document.panels?.safety.lines ?? []).map((line) => ({
    id: line.id,
    on: line.on,
    kind: line.kind === 'lifeline' ? 'lifeline' : 'rail',
    from: line.from,
    to: line.to,
  }));

/**
 * Each leg of the design's steel, on the roof its row stands on, with its bar in the maker's answer: a
 * walkway's count reads the legs, and the weight on a foot the bar, in the one order.
 */
export function steelLegsOn(
  document: StudioDocument,
  made: SteelMade | null,
): readonly { readonly leg: WalkLeg; readonly bar: number }[] {
  if (made === null) return [];
  const onOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  return made.rows.flatMap((row) => {
    const on = row.rows.map((id) => onOf.get(id)).find((one) => one !== undefined);
    if (on === undefined) return [];
    return legsOf(made, row).map((leg) => ({
      leg: { on, at: { east: leg.base[0], north: leg.base[1] }, topM: leg.top[2] - leg.floor[2] },
      bar: leg.bar,
    }));
  });
}

/** Each walkway's count, by its id. */
export function walkCountsOf(
  walks: readonly SteelWalk[],
  site: { readonly legs: readonly WalkLeg[]; readonly guards: readonly WalkGuard[] },
  facts: Pick<SteelMarketFacts, 'walkway' | 'sections' | 'bar' | 'sheetRail'>,
): ReadonlyMap<WalkId, WalkCount> {
  const each = {
    ...{ legs: site.legs, guards: site.guards },
    ...{ build: facts.walkway.build, sections: facts.sections },
    ...{ barM: facts.bar.m, screwsEach: facts.sheetRail.screws },
  };
  return new Map(walks.map((walk) => [walk.id, walkCountOf(walk, each)]));
}

/** The kilos of the raised walkways on a foot's leg, or on a foot with no leg. */
export const walkKgAt = (loads: ReadonlyMap<number, number>, bar: number | null): number =>
  bar === null ? 0 : (loads.get(bar) ?? 0);

/**
 * The kilos each raised walkway puts on the legs that carry it, by the leg's bar: its own weight shared
 * by its carriers, as its count says, added on those legs' feet.
 */
export function walkLoadsOf(
  walks: readonly SteelWalk[],
  counts: ReadonlyMap<WalkId, WalkCount>,
  document: StudioDocument,
  made: SteelMade | null,
): ReadonlyMap<number, number> {
  const loads = new Map<number, number>();
  const legs = steelLegsOn(document, made);
  const all = legs.map((one) => one.leg);
  for (const walk of walks) {
    const kg = counts.get(walk.id)?.legKg ?? null;
    if (kg === null) continue;
    for (const i of walkCarriersOf(walk, all)) {
      const bar = legs[i]?.bar;
      if (bar !== undefined) loads.set(bar, (loads.get(bar) ?? 0) + kg);
    }
  }
  return loads;
}
