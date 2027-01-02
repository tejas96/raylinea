/**
 * @raylinea/data/react — the React Query adapter. Swapping the query library touches this
 * directory and nothing else: repositories and screens are unaffected.
 */

export type { ListState } from '../client/filters';
export type { Action, ActionAnswer, ActionOptions } from './action';
export { useAction } from './action';
export {
  type NamedDevice,
  useActAs,
  useChangePassword,
  useDevices,
  useForgot,
  useLookAs,
  useMailMeant,
  useReset,
  useResetLink,
  useSignIn,
  useSignInHelp,
  useSignOut,
  useSignOutDevice,
  useSignUp,
  useStopActing,
  useSwitchCompany,
} from './auth';
export * from './company';
export * from './company-papers';
export { useCompanyFeed, useCompanyList, useCompanyRead } from './company-read';
export * from './event';
export * from './fact';
export * from './file';
export * from './home';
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
export {
  type Access,
  type Elsewhere,
  useAccess,
  useElsewhere,
  useHasLeft,
  useKnownMe,
  useMe,
} from './seat';
export { useSettled } from './settled';
export * from './task';
export * from './team';
export { usePaginatedList } from './use-paginated-list';
export { useWrite } from './write';
