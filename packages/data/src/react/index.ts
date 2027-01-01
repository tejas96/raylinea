/**
 * @raylinea/data/react — the React Query adapter. Swapping the query library touches this
 * directory and nothing else: repositories and screens are unaffected.
 */

export type { Action, ActionAnswer, ActionOptions } from './action';
export { useAction } from './action';
export { DataProvider } from './provider';
export { usePaginatedList } from './use-paginated-list';
