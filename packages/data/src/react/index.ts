/**
 * @raylinea/data/react — the React Query adapter. Swapping the query library touches this
 * directory and nothing else: repositories and screens are unaffected.
 */

export {
  basisPointsOfShare,
  csvOf,
  noticePageOf,
  readRecoveryCode,
  shareOfBasisPoints,
} from '@raylinea/domain';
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
  useRecover,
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
export * from './country';
export * from './customer';
export * from './days';
export * from './event';
export * from './fact';
export * from './file';
export { useFirstAnswers } from './first-page';
export * from './home';
export * from './lead';
export * from './lead-import';
export * from './lead-set-up';
export * from './list-state';
export { useCompanyPack, useLikelyMarket, useMarketOf } from './market';
export * from './market-rules';
export * from './money';
export * from './note';
export * from './number';
export * from './page-state';
export * from './paper';
export * from './place';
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
  useWatchMe,
} from './seat';
export { useSettled } from './settled';
export * from './support';
export * from './task';
export * from './task-line';
export * from './team';
