import { HttpStatus } from '@nestjs/common';
import {
  type ColumnFilter,
  columnFiltersSchema,
  daySchema,
  type ListQuery,
} from '@raylinea/contracts';
import { and, asc, desc, inArray, or, type SQL, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { ContractException } from '../errors/contract-exception';

type Value = AnyPgColumn | SQL;

export interface FilterColumn {
  readonly value: Value;
  /**
   * How its two ends are read by `between`. `instant`: as days on the clock of `timeZone`. A `phone` is
   * stored with its country and without signs, and found as people write it.
   */
  readonly as?: 'text' | 'phone' | 'number' | 'day' | 'instant';
}

/** What a list can be ordered, filtered and searched by, each by the name that its contract gives. */
export interface ListColumns {
  readonly id: AnyPgColumn;
  readonly sort: Readonly<Record<string, Value>>;
  readonly start: { readonly sort: string; readonly direction: 'asc' | 'desc' };
  readonly filter?: Readonly<Record<string, FilterColumn>>;
  readonly search?: readonly Value[];
  /** Rows that a search finds too by something else than these texts. */
  readonly alsoFound?: SQL;
  readonly timeZone?: string;
}

export interface ListClauses {
  readonly where: SQL | undefined;
  readonly orderBy: SQL[];
  readonly limit: number;
  readonly offset: number;
}

const NUMBER = /^-?\d{1,15}(\.\d{1,6})?$/;

const isNumber = (text: string) => NUMBER.test(text);
const isDay = (text: string) => daySchema.safeParse(text).success;

/** What somebody typed, as a text that `like` takes letter by letter. */
export const literal = (typed: string) => typed.replace(/[\\%_]/g, '\\$&');

export function refuse(issue: string): never {
  throw new ContractException(
    'VALIDATION_FAILED',
    'This list cannot be narrowed this way.',
    HttpStatus.BAD_REQUEST,
    [{ path: 'filters', issue }],
  );
}

/** The filters of a query, read and checked. */
export function filtersOf(text: string | undefined): readonly ColumnFilter[] {
  if (text === undefined || text === '') return [];
  let sent: unknown;
  try {
    sent = JSON.parse(text);
  } catch {
    return refuse('is not JSON');
  }
  const read = columnFiltersSchema.safeParse(sent);
  return read.success ? read.data : refuse('is not a list of filters');
}

/** Any of the values holds the text. */
export function holdsText(values: readonly Value[], typed: string): SQL | undefined {
  const pattern = `%${literal(typed)}%`;
  return or(...values.map((value) => sql`${value}::text ilike ${pattern}`));
}

function rangeOf(
  { value, as = 'text' }: FilterColumn,
  ends: { readonly from: string | null; readonly to: string | null },
  timeZone: string,
): SQL | undefined {
  const isEnd = as === 'number' ? isNumber : isDay;
  const { from, to } = ends;
  if (as === 'text' || as === 'phone') return refuse('has a range on a text');
  for (const end of [from, to]) if (end !== null && !isEnd(end)) refuse('has a wrong end');
  const read = {
    number: sql`${value}::numeric`,
    day: sql`${value}::date`,
    instant: sql`(${value} at time zone ${timeZone})::date`,
  }[as];
  const type = as === 'number' ? sql`numeric` : sql`date`;
  return and(
    from === null ? undefined : sql`${read} >= ${from}::${type}`,
    to === null ? undefined : sql`${read} <= ${to}::${type}`,
  );
}

/** A plus and up to three digits of the country stand before the number itself. */
const NUMBER_STARTS_BY = 5;

function phoneClause(is: 'contains' | 'equals' | 'startsWith', text: SQL, typed: string): SQL {
  // The zero before a number at home is not stored.
  const digits = typed.replace(/\D/g, '').replace(/^0+/, '');
  if (digits === '') return sql`false`;
  const at = sql`position(${digits} in ${text})`;
  if (is === 'contains') return sql`${at} > 0`;
  const starts = sql`${at} between 1 and ${NUMBER_STARTS_BY}`;
  return is === 'startsWith' ? starts : sql`(${starts} and ${text} like ${`%${digits}`})`;
}

function clauseOf(filter: ColumnFilter, column: FilterColumn, timeZone: string): SQL | undefined {
  const text = sql`${column.value}::text`;
  if (column.as === 'phone' && 'value' in filter) return phoneClause(filter.is, text, filter.value);
  switch (filter.is) {
    case 'contains':
      return sql`${text} ilike ${`%${literal(filter.value)}%`}`;
    case 'startsWith':
      return sql`${text} ilike ${`${literal(filter.value)}%`}`;
    case 'equals':
      return sql`lower(${text}) = lower(${filter.value})`;
    case 'anyOf':
      return inArray(text, filter.values);
    case 'empty':
      return sql`coalesce(${text}, '') = ''`;
    case 'filled':
      return sql`coalesce(${text}, '') <> ''`;
    case 'between':
      return rangeOf(column, filter, timeZone);
  }
}

/** The query of a list as the parts of its select. Add the company and the list's own conditions. */
export function listClauses(query: ListQuery, columns: ListColumns): ListClauses {
  const { start, timeZone = 'UTC' } = columns;
  const known = query.sort !== undefined && Object.hasOwn(columns.sort, query.sort);
  const sort = columns.sort[known ? (query.sort ?? start.sort) : start.sort] ?? columns.id;
  const inOrder = (query.direction ?? (known ? 'asc' : start.direction)) === 'asc' ? asc : desc;
  const clauses = filtersOf(query.filters).map((filter) => {
    const column = Object.hasOwn(columns.filter ?? {}, filter.field)
      ? columns.filter?.[filter.field]
      : undefined;
    return column === undefined
      ? refuse(`names no column: ${filter.field}`)
      : clauseOf(filter, column, timeZone);
  });
  const searched =
    query.search === undefined || query.search === '' || columns.search === undefined
      ? undefined
      : or(holdsText(columns.search, query.search), columns.alsoFound);
  return {
    where: and(searched, ...clauses),
    // An empty one stands last either way.
    orderBy: [sql`${inOrder(sort)} nulls last`, inOrder(columns.id)],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  };
}
