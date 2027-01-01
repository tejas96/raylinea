import { useEffect } from 'react';
import { Pagination } from '../Pagination/Pagination';
import { pageBack } from '../Pagination/Pagination.logic';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { DataTableProps } from './DataTable.types';
import { DataTableGrid } from './DataTableGrid';

/** shadcn's table under this package's contract: the name and the acts stay as the rest slides. */
export function DataTable<Row, Key extends string>({
  rows: read,
  pager,
  empty,
  words,
  ...grid
}: DataTableProps<Row, Key>) {
  const back = pageBack(pager);
  const onPage = pager?.onPage;
  useEffect(() => {
    if (back !== null) onPage?.(back);
  }, [back, onPage]);
  return (
    <ReadFrame
      // No rows on a page past the last is no empty list: it waits for the page there is.
      read={back === null || read.kind === 'failed' ? read : { kind: 'loading' }}
      isNone={isNone}
      empty={empty}
      words={words}
      className="rl-data-table flex flex-col overflow-hidden rounded-xl"
    >
      {(rows, waiting) => (
        <>
          <DataTableGrid {...grid} words={words} rows={rows} waiting={waiting} page={pager?.page} />
          {pager === undefined ? null : (
            <Pagination
              pager={pager}
              words={words}
              className="shrink-0 border-0 border-t border-solid border-border ps-5 pe-3"
            />
          )}
        </>
      )}
    </ReadFrame>
  );
}

const isNone = (rows: readonly unknown[]) => rows.length === 0;
