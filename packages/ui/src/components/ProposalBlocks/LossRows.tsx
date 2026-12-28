import type { CSSProperties } from 'react';
import { riseOrder } from './ProposalBlocks.logic';
import type { LossRowView } from './ProposalBlocks.losses';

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

/** From what a year starts at, one loss after the other, to what the design gives. */
export function LossRows({ rows }: { rows: readonly LossRowView[] }) {
  return (
    <ol>
      {rows.map((row, at) => (
        <LossRow key={row.key} row={row} order={riseOrder(at)} />
      ))}
    </ol>
  );
}
