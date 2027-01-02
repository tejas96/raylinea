'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ListControls, ListState } from '@raylinea/data/react';
import { type ConditionColumn, Conditions, type Filter, FilterBar } from '@raylinea/ui';
import type { ReactNode } from 'react';

export interface RecordBarProps<S extends ListState> {
  readonly label: TranslatedText;
  /** `useRecords`. */
  readonly list: ListControls<S>;
  /** What the search looks in: "Search a name or a phone number". */
  readonly search: TranslatedText;
  /** The questions that most people ask, each with a button of its own. */
  readonly filters?: readonly Filter[];
  /** Every other column that can be asked, behind one button. */
  readonly conditions?: readonly ConditionColumn[];
  /** A column was opened: the time to read which values it holds. */
  readonly onColumn?: (column: string) => void;
  /** What stands after the questions and asks nothing: which columns a table shows. */
  readonly after?: ReactNode;
}

const NO_FILTERS: readonly Filter[] = [];

/** **What a list is asked**: over a table, a board and a map alike, with the same address. */
export function RecordBar<S extends ListState>({
  label,
  list,
  search,
  filters = NO_FILTERS,
  conditions,
  onColumn,
  after,
}: RecordBarProps<S>) {
  const { state } = list;
  return (
    <FilterBar
      label={label}
      search={{ value: state.search ?? '', onChange: list.search, placeholder: search }}
      filters={filters}
      other={
        conditions === undefined
          ? undefined
          : {
              isAsked: state.filters.length > 0,
              field: (
                <>
                  <Conditions
                    columns={conditions}
                    chosen={state.filters}
                    onChange={list.filter}
                    onOpen={onColumn}
                  />
                  {after}
                </>
              ),
            }
      }
      onClear={list.clear}
    />
  );
}
