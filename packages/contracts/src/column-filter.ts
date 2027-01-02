import type { ColumnFilter } from './list';

/**
 * The filters as an address holds them. A screen reads its address before it draws anything, and the
 * schemas come only with the first call: so the shape is looked at by hand here, and `columnFilterSchema`
 * judges it at the api.
 */
const isText = (value: unknown): value is string => typeof value === 'string';
const isEnd = (value: unknown) => value === null || isText(value);

type Way = ColumnFilter['is'];
type Given = Readonly<Record<string, unknown>>;

const HOLDS: Readonly<Record<Way, (given: Given) => boolean>> = {
  contains: ({ value }) => isText(value),
  equals: ({ value }) => isText(value),
  startsWith: ({ value }) => isText(value),
  anyOf: ({ values }) => Array.isArray(values) && values.length > 0 && values.every(isText),
  empty: () => true,
  filled: () => true,
  between: ({ from, to }) => isEnd(from) && isEnd(to),
};

const isWay = (name: unknown): name is Way => isText(name) && Object.hasOwn(HOLDS, name);

function isFilter(value: unknown): value is ColumnFilter {
  if (typeof value !== 'object' || value === null) return false;
  const given = value as Given;
  return isText(given.field) && isWay(given.is) && HOLDS[given.is](given);
}

/** `null` for a text that is no list of filters: somebody typed it, or it is years old. */
export function readColumnFilters(text: string): readonly ColumnFilter[] | null {
  try {
    const read: unknown = JSON.parse(text);
    return Array.isArray(read) && read.every(isFilter) ? read : null;
  } catch {
    return null;
  }
}
