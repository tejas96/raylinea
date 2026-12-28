import type { CSSProperties } from 'react';
import { useFormat } from '../MarketProvider/market-context';
import { riseOrder } from './ProposalBlocks.logic';
import { type LossRowView, lossesView } from './ProposalBlocks.losses';
import type { ProposalLossesBlockProps } from './ProposalBlocks.types';

/** A bar's two widths and its place in the stagger ride into the stylesheet as custom properties. */
type BarVars = CSSProperties & Record<`--${string}`, string | number>;

function LossRow({ row, order }: { row: LossRowView; order: number }) {
  const vars: BarVars = { '--kept': `${row.kept}%`, '--lost': `${row.lost}%`, '--i': order };
  return (
    <li data-tone={row.tone}>
      <span>{row.name}</span>
      <span className="hg-pb-loss-bar" style={vars} aria-hidden="true">
        <i />
        {row.lost > 0 ? <i /> : null}
      </span>
      <b>{row.kwh}</b>
      {row.percent === null ? null : <small>{row.percent}</small>}
    </li>
  );
}

/**
 * Where the sun's energy goes: from the sun on the panels, one loss after the other, to the year the customer
 * gets. The lines add up.
 */
export function ProposalLossesBlock({ mode, ...facts }: ProposalLossesBlockProps) {
  const { rows, note } = lossesView(facts, useFormat());
  return (
    <section className="hg-pb hg-pb-losses" data-mode={mode}>
      <h3>{facts.words.title}</h3>
      <ol>
        {rows.map((row, at) => (
          <LossRow key={row.key} row={row} order={riseOrder(at)} />
        ))}
      </ol>
      <p>{note}</p>
    </section>
  );
}
