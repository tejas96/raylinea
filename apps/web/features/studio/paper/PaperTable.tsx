import type { DocumentSection } from '@raylinea/ui/print';
import type { ReactNode } from 'react';

/** One column of a paper's table. */
export interface PaperColumn<Row> {
  readonly head: ReactNode;
  /** In dots of the sheet; `null`: it takes what the others leave. */
  readonly width: number | null;
  /** A figure stands at its end, under the figures above it. */
  readonly figure?: boolean;
  readonly of: (row: Row) => ReactNode;
}

/**
 * A table of the paper as a part the pager cuts between two rows: its head stands again on each sheet it
 * goes on to, and its foot with the last rows. Every width is fixed, so a row is as high on its sheet as it
 * was measured.
 */
export function paperTable<Row>({
  id,
  rows,
  columns,
  foot,
}: {
  id: string;
  rows: readonly Row[];
  columns: readonly PaperColumn<Row>[];
  foot?: ReactNode;
}): DocumentSection<number> {
  return {
    id,
    rows: rows.map((_, at) => at),
    renderRows: (some, { last }) => (
      <table className="hg-paper-table">
        <colgroup>
          {columns.map(({ width }, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a paper's columns never move
            <col key={at} style={width === null ? undefined : { width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map(({ head, figure }, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a paper's columns never move
              <th key={at} scope="col" data-figure={figure}>
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {some.map((at) => {
            const row = rows[at];
            return row === undefined ? null : (
              <tr key={at}>
                {columns.map((column, place) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a paper's columns never move
                  <td key={place} data-figure={column.figure}>
                    {column.of(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        {last && foot ? <tfoot>{foot}</tfoot> : null}
      </table>
    ),
  };
}
