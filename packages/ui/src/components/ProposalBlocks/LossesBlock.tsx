import { useFormat } from '../MarketProvider/market-context';
import { LossRows } from './LossRows';
import { lossesView } from './ProposalBlocks.losses';
import type { ProposalLossesBlockProps } from './ProposalBlocks.types';

/**
 * Where the sun's energy goes: from the sun on the panels, one loss after the other, to the year the customer
 * gets. The lines add up.
 */
export function ProposalLossesBlock({ mode, ...facts }: ProposalLossesBlockProps) {
  const { rows, note } = lossesView(facts, useFormat());
  return (
    <section className="hg-pb hg-pb-losses" data-mode={mode}>
      <h3>{facts.words.title}</h3>
      <LossRows rows={rows} />
      <p>{note}</p>
    </section>
  );
}
