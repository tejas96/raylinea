import { useEffect } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import { pageBack, pageRange } from './DataTable.logic';
import type { DataTablePager, DataTableProps, DataTableWords } from './DataTable.types';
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
      className="hg-data-table flex flex-col overflow-hidden rounded-xl"
    >
      {(rows, waiting) => (
        <>
          <DataTableGrid {...grid} words={words} rows={rows} waiting={waiting} page={pager?.page} />
          {pager === undefined ? null : <Pager pager={pager} words={words} />}
        </>
      )}
    </ReadFrame>
  );
}

const isNone = (rows: readonly unknown[]) => rows.length === 0;

function Pager({ pager, words }: { pager: DataTablePager; words: DataTableWords }) {
  const { page, totalCount, onPage } = pager;
  const { from, to, last } = pageRange(pager);
  return (
    <div className="flex h-13 shrink-0 items-center justify-end gap-1 border-0 border-t border-solid border-border px-3">
      <span role="status" className="flex-1 ps-2 text-body-sm text-muted-foreground tabular-nums">
        {words.range(from, to, totalCount)}
      </span>
      <IconButton
        variant="ghost"
        label={words.previousPage}
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
      >
        <ShellGlyph name="chevron-left" size="sm" tone="current" />
      </IconButton>
      <IconButton
        variant="ghost"
        label={words.nextPage}
        disabled={last}
        onClick={() => onPage(page + 1)}
      >
        <ShellGlyph name="chevron-right" size="sm" tone="current" />
      </IconButton>
    </div>
  );
}
