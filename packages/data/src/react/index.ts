/**
 * @raylinea/data/react — the React Query adapter. Swapping the query library touches this
 * directory and nothing else: repositories and screens are unaffected.
 */

export type { ListState } from '../client/filters';
export type { Action, ActionAnswer, ActionOptions } from './action';
export { useAction } from './action';
export * from './auth';
export * from './company';
export { useCompanyFeed, useCompanyList, useCompanyRead } from './company-read';
export * from './event';
export * from './fact';
export * from './file';
export * from './list-state';
export * from './market';
export * from './market-rules';
export * from './number';
export * from './page-state';
export * from './profile';
export { DataProvider } from './provider';
export { readAs } from './read-as';
export * from './role';
export * from './search';
export { type Access, useAccess, useMe } from './seat';
export * from './task';
export * from './team';
export { usePaginatedList } from './use-paginated-list';
export { useWrite } from './write';
