'use client';
import { type BoughtThing, NOTHING_STANDS, type StandingTerms } from '@raylinea/domain';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { BomRepository } from '../studio/bom-repository';
import { BomRateQueue } from './bom-rate-queue';
import type { RatesHeld } from './bom-rates-held';
import { useRepositories } from './context';

/** The rates typed in the BOM of a design, and where each stands. `opening`: one opening of a card, whatever its line is called meanwhile. */
export function useBomRateQueue(
  designId: string,
  opening: string | null,
  online: boolean,
): { readonly queue: BomRateQueue; readonly held: RatesHeld } {
  const repositories = useRepositories();
  const queue = useMemo(
    () =>
      new BomRateQueue(
        (body) => repositories.bom.setRate(designId, body),
        (thing) => standingOf(repositories.bom, designId, thing),
      ),
    [repositories, designId],
  );
  useEffect(() => {
    if (opening === null) return;
    // A field that goes with its card says its last word in the same turn: it is waited for.
    return () => queueMicrotask(() => queue.closed());
  }, [opening, queue]);
  useEffect(() => {
    if (online) queue.againAll(['offline']);
  }, [online, queue]);
  return { queue, held: useSyncExternalStore(queue.subscribe, queue.held, queue.held) };
}

/** What stands of one thing: a line that is not bought, so the answer holds no money. */
async function standingOf(
  bom: BomRepository,
  designId: string,
  thing: BoughtThing,
): Promise<StandingTerms> {
  const line = { group: 'consumables', thing, tax: 'other', amount: 0, counts: false } as const;
  const { lines } = await bom.cost(designId, { lines: [line], design: null });
  const [stands = NOTHING_STANDS] = lines;
  return { design: stands.design, saved: stands.saved };
}
