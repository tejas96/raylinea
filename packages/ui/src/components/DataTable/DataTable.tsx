import { useT } from '@raylinea/i18n/react';
import { cn } from '../../shadcn/cn';
import { PagerFoot } from '../Pagination/PagerFoot';
import { pageBack } from '../Pagination/Pagination.logic';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { DataTableProps } from './DataTable.types';
import { DataTableGrid } from './DataTableGrid';

/** shadcn's table under this package's contract: the name and the acts stay as the rest slides. */
export function DataTable<Row, Key extends string>({
  rows: read,
  pager,
  bare = false,
  empty,
  ...grid
}: DataTableProps<Row, Key>) {
  const t = useT();
  const back = pageBack(pager);
  return (
    <ReadFrame
      // No rows on a page past the last is no empty list: it waits for the page there is.
      read={back === null || read.kind === 'failed' ? read : { kind: 'loading' }}
      isNone={isNone}
      empty={empty}
      failed={t('list.failed')}
      className={cn('flex flex-col', !bare && 'rl-data-table overflow-hidden rounded-xl')}
    >
      {(rows, waiting) => (
        <>
          <DataTableGrid {...grid} rows={rows} waiting={waiting} page={pager?.page} />
          <PagerFoot
            pager={pager}
            className="shrink-0 border-0 border-t border-solid border-border ps-5 pe-3"
          />
        </>
      )}
    </ReadFrame>
  );
}

const isNone = (rows: readonly unknown[]) => rows.length === 0;
