import {
  type ColumnFilter,
  columnFiltersSchema,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
} from '@raylinea/contracts';
import type { ListState } from './filters';

/** What of a list's state has a name of its own in every list. The rest is the list's: a tab, a day. */
const SHARED = new Set(['page', 'limit', 'filters', 'direction', 'sort', 'search']);

function filtersIn(text: string | null): readonly ColumnFilter[] | null {
  if (text === null) return null;
  try {
    const read = columnFiltersSchema.safeParse(JSON.parse(text));
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

/**
 * The state of a list as the page's address holds it, over what the page starts with. An address is
 * typed by people and kept for years: a part that cannot be read is left out, and the list opens.
 */
export function listStateFrom<S extends ListState>(address: string, start: S): S {
  const asked = new URLSearchParams(address);
  const page = Number(asked.get('page'));
  const limit = Number(asked.get('limit'));
  const direction = asked.get('direction');
  const own = Object.keys(start).filter((name) => !SHARED.has(name) && asked.has(name));
  return {
    ...start,
    ...Object.fromEntries(own.map((name) => [name, asked.get(name)])),
    search: asked.get('search') ?? start.search,
    sort: asked.get('sort') ?? start.sort,
    direction: direction === 'asc' || direction === 'desc' ? direction : start.direction,
    filters: filtersIn(asked.get('filters')) ?? start.filters,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_PAGE_LIMIT) : start.limit,
  };
}

/** The same the other way: only what differs from the start, so that a fresh list has a short address. */
export function listStateText<S extends ListState>(state: S, start: S): string {
  const written = Object.entries(state).flatMap(([name, value]) => {
    const text = name === 'filters' ? JSON.stringify(value) : String(value ?? '');
    const usual = Reflect.get(start, name);
    const usualText = name === 'filters' ? JSON.stringify(usual) : String(usual ?? '');
    return text === usualText ? [] : [[name, text] as [string, string]];
  });
  return new URLSearchParams(written).toString();
}

export function startedList<S extends ListState>(
  start: Omit<S, 'page' | 'limit' | 'filters'> & Partial<Pick<S, 'limit' | 'filters'>>,
): S {
  return { limit: DEFAULT_PAGE_LIMIT, filters: [], ...start, page: 1 } as unknown as S;
}
