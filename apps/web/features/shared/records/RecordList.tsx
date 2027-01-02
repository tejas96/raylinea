'use client';
import type { Paginated, TranslatedText } from '@raylinea/contracts';
import { type ListControls, type ListState, readAs } from '@raylinea/data/react';
import type { Read } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  Button,
  DataTable,
  type DataTableProps,
  EmptyState,
  type Filter,
  FilterBar,
} from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useGo } from '../leave/use-go';

/** The columns a list can be sorted by. */
type SortOf<S extends ListState> = NonNullable<S['sort']>;

interface RecordListProps<Row, S extends ListState>
  extends Pick<DataTableProps<Row, SortOf<S>>, 'keyOf' | 'name' | 'columns' | 'acts' | 'bare'> {
  /** What the list holds, as its spoken name and its failed read say it. */
  readonly label: TranslatedText;
  readonly rows: Read<Paginated<Row>>;
  /** `useRecords`. */
  readonly list: ListControls<S>;
  /** What the search looks in: "Search a name or a phone number". */
  readonly search: TranslatedText;
  readonly filters?: readonly Filter[];
  /** In place of the whole list while there is not one record: a `FirstPage`. */
  readonly first: ReactNode;
}

const NO_FILTERS: readonly Filter[] = [];

/**
 * **A page of records**: the search and the filters over a table that sorts and turns its pages, all of
 * it in the address. A row opens its record.
 */
export function RecordList<Row, S extends ListState>({
  label,
  rows,
  list,
  search,
  filters = NO_FILTERS,
  first,
  name,
  ...table
}: RecordListProps<Row, S>) {
  const t = useT();
  const go = useGo();
  const { state } = list;
  if (rows.kind === 'empty') return first;
  const totalCount = rows.kind === 'ready' ? rows.value.totalCount : undefined;
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <FilterBar
        label={label}
        search={{ value: state.search ?? '', onChange: list.search, placeholder: search }}
        filters={filters}
        onClear={list.clear}
      />
      <DataTable
        {...table}
        label={label}
        name={name}
        rows={readAs(rows, ({ items }) => items)}
        onOpen={(row) => go(name.href(row))}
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
