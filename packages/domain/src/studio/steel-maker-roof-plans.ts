import { type CableRow, cableRowsOf } from './steel-maker-cable';
import type { SteelMakerSite, SteelRowAsk } from './steel-maker-input';
import { kitBlocksOf } from './steel-maker-inroof';
import { type PergolaPlan, pergolasOf } from './steel-maker-pergola';

/**
 * What spans rows, planned once before each table is made: the pergolas the rows of
 * pergola frames make together, each roof's cable frame of each maker — its lines spread apart and its
 * anchors shared out — and the blocks in-roof tables make on each side. Planned over every table of
 * the roofs, so a table asked alone (the rows in sight) is laid as it is among all of them. Each plan
 * is kept by its table's lead row.
 */
export interface RoofPlans {
  readonly pergolas: ReadonlyMap<string, PergolaPlan>;
  readonly cables: ReadonlyMap<string, CableRow>;
  readonly inRoof: ReturnType<typeof kitBlocksOf>;
}

/** The plans of the tables given. */
export function roofPlansOf(site: SteelMakerSite, asks: readonly SteelRowAsk[]): RoofPlans {
  const cables = new Map<string, CableRow>();
  const byMaker = new Map<string, SteelRowAsk[]>();
  for (const ask of asks) {
    if (ask.frame.ready !== 'cable') continue;
    const key = `${ask.roof}|${ask.frame.id}`;
    byMaker.set(key, [...(byMaker.get(key) ?? []), ask]);
  }
  for (const group of byMaker.values())
    for (const [lead, row] of cableRowsOf(site, group)) cables.set(lead, row);
  return {
    pergolas: pergolasOf(asks),
    cables,
    inRoof: kitBlocksOf(asks.filter((ask) => ask.frame.ready === 'in_roof')),
  };
}
