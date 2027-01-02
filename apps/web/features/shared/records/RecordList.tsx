'use client';
import type { Paginated } from '@raylinea/contracts';
import { type ListState, readAs } from '@raylinea/data/react';
import type { Read } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, DataTable, type DataTableProps, EmptyState, Text } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { useGo } from '../leave/use-go';
import { RecordBar, type RecordBarProps } from './RecordBar';

/** The columns a list can be sorted by. */
type SortOf<S extends ListState> = NonNullable<S['sort']>;

interface RecordListProps<Row, S extends ListState>
  extends Pick<DataTableProps<Row, SortOf<S>>, 'keyOf' | 'name' | 'columns' | 'acts' | 'bare'>,
    RecordBarProps<S> {
  readonly rows: Read<Paginated<Row>>;
  /** What can be done with many rows at once: buttons, given the chosen and a way to let them go. */
  readonly many?: (chosen: readonly string[], clear: () => void) => ReactNode;
  /** Just before a row opens: what the record's page wants to know of the list. */
  readonly onLeave?: (rows: readonly Row[]) => void;
  /** In place of the whole list while there is not one record: a `FirstPage`. */
  readonly first: ReactNode;
}

const NONE: readonly string[] = [];

/**
 * **A page of records**: the search and the filters over a table that sorts and turns its pages, all of
 * it in the address. A row opens its record.
 */
export function RecordList<Row, S extends ListState>({
  label,
  rows,
  list,
  search,
  filters,
  conditions,
  onColumn,
  after,
  many,
  onLeave,
  first,
  name,
  ...table
}: RecordListProps<Row, S>) {
  const t = useT();
  const go = useGo();
  const [chosen, setChosen] = useState(NONE);
  const { state } = list;
  if (rows.kind === 'empty') return first;
  const totalCount = rows.kind === 'ready' ? rows.value.totalCount : undefined;
  return (
    <div className="flex flex-col gap-(--sp-4)">
      {many !== undefined && chosen.length > 0 ? (
        <div className="flex flex-wrap items-center gap-(--sp-2)">
          <Text variant="label" className="me-(--sp-2)">
            {t('records.chosen', { count: chosen.length })}
          </Text>
          {many(chosen, () => setChosen(NONE))}
          <Button variant="ghost" onClick={() => setChosen(NONE)}>
            {t('records.chooseNone')}
          </Button>
        </div>
      ) : (
        <RecordBar {...{ label, list, search, filters, conditions, onColumn, after }} />
      )}
      <DataTable
        {...table}
        label={label}
        name={name}
        rows={readAs(rows, ({ items }) => items)}
        onOpen={(row) => {
          if (rows.kind === 'ready') onLeave?.(rows.value.items);
          go(name.href(row));
        }}
        choice={many === undefined ? undefined : { chosen, onChange: setChosen }}
        sorting={{
          by:
            state.sort === undefined
              ? null
              : { key: state.sort, way: state.direction === 'desc' ? 'down' : 'up' },
          onSort: ({ key, way }) => list.sortBy(key, way === 'down' ? 'desc' : 'asc'),
        }}
        pager={
          totalCount === undefined
            ? undefined
            : { page: state.page, limit: state.limit, totalCount, onPage: list.goTo }
        }
        empty={
          <EmptyState
            scene="search"
            title={t('records.noneFound')}
            description={t('records.noneFoundWhat')}
            action={
              <Button variant="secondary" onClick={list.clear}>
                {t('records.clear')}
              </Button>
            }
          />
        }
      />
    </div>
  );
}
