'use client';
import type { SteelWalk, WalkOffers, WalkSite, WalksReach } from '@raylinea/domain';
import { walkFloorsOf, walksReachOf } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';

/**
 * The panels the walkways laid and ticked bring in reach (`T-M05-005`, `K01`), counted again at each tick
 * and at nothing else: a big site's floors are worked out once. `null` where the list says no reach — it
 * is not open, or its rows stand low.
 */
export function useWalksReach(
  offers: WalkOffers | null,
  {
    site,
    walks,
    reachM,
  }: {
    readonly site: WalkSite | null;
    readonly walks: readonly SteelWalk[];
    readonly reachM: number;
  },
  unticked: ReadonlySet<string>,
): WalksReach | null {
  const tall = offers?.look === 'tall' ? site : null;
  const floors = useMemo(() => (tall === null ? null : walkFloorsOf(tall)), [tall]);
  return useMemo(() => {
    if (tall === null || floors === null || offers === null) return null;
    const ticked = offers.offers.filter((offer) => !unticked.has(offer.key));
    return walksReachOf(tall, [...walks, ...ticked.map((offer) => offer.draft)], reachM, floors);
  }, [tall, floors, offers, walks, unticked, reachM]);
}
