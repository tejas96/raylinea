'use client';
import type { OfferView } from '@raylinea/data/react';
import type { WiringFacts } from './StudioWiringCard';
import { WiringNote } from './StudioWiringParts';
import { batteriesSaid } from './wiring-name';

/** What an offer for fewer panels takes off, with what goes of a person's own work. */
export function OfferOff({ facts, offer: { off, own } }: { facts: WiringFacts; offer: OfferView }) {
  const said = facts.words.wiring.offer;
  const goes =
    own === null ? null : said.own({ ...own, batteries: batteriesSaid(own.batteries, facts) });
  if (off === 0) return goes === null ? null : <WiringNote tone="amber" title={goes} line={null} />;
  return <WiringNote tone={goes === null ? 'info' : 'amber'} title={said.fewer(off)} line={goes} />;
}
