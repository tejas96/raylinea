import type { ReactNode } from 'react';
import { HueTile } from '../HueTile/HueTile';
import { cellLeadOf } from './DataTableCell.logic';
import type { DataTableColumn } from './DataTableColumn.types';

/**
 * **The record's kind tile before the value, and its quiet line under it**. Both belong
 * to the cell, so they reach every form the cell is drawn in — the row's primary cell and the
 * card's title alike. A cell asking for neither is its value alone: no box is drawn around
 * content that is absent.
 */
export function CellLead<Row>({
  row,
  column,
  children,
}: {
  row: Row;
  column: DataTableColumn<Row>;
  children: ReactNode;
}) {
  const lead = cellLeadOf(row, column);
  if (lead === null) return children;
  const { leading, sub } = lead;

  return (
    <span className="hg-dt-lead">
      {leading === null ? null : (
        /* The kind is said in the words beside it; the tile is its second channel. */
        <HueTile glyph={leading.glyph} hue={leading.hue} size={34} />
      )}
      <span className="hg-dt-lead-text">
        <span className="hg-dt-lead-value">{children}</span>
        {sub === null ? null : <span className="hg-dt-sub">{sub}</span>}
      </span>
    </span>
  );
}
