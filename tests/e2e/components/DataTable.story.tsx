import type { TranslatedText } from '@raylinea/contracts';
import { createTranslator, DATA_TABLE, dataTableWords } from '@raylinea/i18n';
import { Button, DataTable, type DataTableProps, Pagination } from '@raylinea/ui';
import { useState } from 'react';

const en = await createTranslator('en');
/* The table's own words: `selected`, `selectNamed`, `pageRange` and the rest are functions it calls
   while it renders, so they are bound here, in the browser, with the blocked states' titles. */
const words = dataTableWords(en.t);
const blocked = {
  emptyTitle: en.t(DATA_TABLE.emptyTitle),
  errorTitle: en.t(DATA_TABLE.errorTitle),
  unavailableTitle: en.t(DATA_TABLE.unavailableTitle),
};

/** A table with its own words and its blocked states' titles bound here. */
export function WordedDataTable(
  props: Pick<
    DataTableProps,
    | 'columns'
    | 'rows'
    | 'read'
    | 'stackBelow'
    | 'onCellCommit'
    | 'selectable'
    | 'totalRow'
    | 'caption'
    | 'head'
    | 'sortable'
  >,
) {
  return <DataTable {...blocked} {...props} words={words} />;
}

/**
 * A stacked table whose one record is broken. `rowIssue` is read while the table renders, and a
 * function handed to `mount` answers from the test process — a promise, never the sentence — so
 * the sentence is bound here, in the browser.
 */
export function FlaggedStackedTable({
  label,
  value,
  issue,
  withEditor = false,
}: {
  label: TranslatedText;
  value: string;
  issue: TranslatedText;
  /** The record holds an editor and a select box — a card that lies on the page. */
  withEditor?: boolean;
}) {
  return (
    <DataTable
      {...blocked}
      words={words}
      read={{ kind: 'ready' }}
      columns={[{ key: 'name', label, primary: true, editable: withEditor }]}
      rows={[{ id: 1, name: value }]}
      rowIssue={() => issue}
      onCellCommit={withEditor ? () => undefined : undefined}
      selectable={withEditor}
      stackBelow={Number.MAX_SAFE_INTEGER}
    />
  );
}

/**
 * A table whose rows open only when `rowOpens` lets them, each with an act of its own; the frame
 * reports the opened row as `data-opened` and an act as `data-acted`.
 */
export function OpeningTable({
  label,
  act,
  stacked = false,
}: {
  label: TranslatedText;
  act: TranslatedText;
  stacked?: boolean;
}) {
  const [opened, setOpened] = useState('');
  const [acted, setActed] = useState('');
  return (
    <div data-opened={opened} data-acted={acted}>
      <DataTable
        {...blocked}
        words={words}
        read={{ kind: 'ready' }}
        columns={[{ key: 'name', label, primary: true }]}
        rows={[
          { id: 1, name: 'Vikram Deshpande', opens: true },
          { id: 2, name: 'Deepak Jadhav', opens: false },
        ]}
        rowOpens={(row) => row.opens}
        onRowClick={(row) => setOpened(row.name)}
        actionsLabel={act}
        rowActions={(row) => (
          <Button variant="secondary" size="sm" onClick={() => setActed(row.name)}>
            {act}
          </Button>
        )}
        stackBelow={stacked ? Number.MAX_SAFE_INTEGER : 0}
      />
    </div>
  );
}

/**
 * A one-record table whose name column has a kind tile before it and a quiet line under it. Both are read while the table renders, so they are bound here, in the browser.
 */
export function KindTable({
  label,
  value,
  sub,
  stacked = false,
}: {
  label: TranslatedText;
  value: string;
  sub: string;
  stacked?: boolean;
}) {
  return (
    <DataTable
      {...blocked}
      words={words}
      read={{ kind: 'ready' }}
      columns={[
        {
          key: 'name',
          label,
          primary: true,
          leading: () => ({ glyph: 'layers', hue: 'ocean' }),
          sub: () => sub,
        },
      ]}
      rows={[{ id: 1, name: value }]}
      stackBelow={stacked ? Number.MAX_SAFE_INTEGER : 0}
    />
  );
}

/**
 * `Pagination` on its own, over 45 records in pages of 20; the frame reports the page it is on as
 * `data-page`. The readout is read while the pager renders, so it is bound here.
 */
export function PagedList({
  previousLabel,
  nextLabel,
}: {
  previousLabel: TranslatedText;
  nextLabel: TranslatedText;
}) {
  const [page, setPage] = useState(0);
  return (
    <div data-page={page}>
      <Pagination
        page={page}
        pageSize={20}
        rowCount={45}
        onPageChange={setPage}
        previousLabel={previousLabel}
        nextLabel={nextLabel}
        readout={words.pageRange}
      />
    </div>
  );
}
