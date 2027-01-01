/**
 * @raylinea/data/react — the React Query adapter. Swapping the query library touches this
 * directory and nothing else: repositories and screens are unaffected.
 */

export type { Action, ActionAnswer, ActionOptions } from './action';
export { useAction } from './action';
export { DataProvider } from './provider';
export { useDayPart } from './use-day-part';
export { useLeaveAsk } from './use-leave-ask';
export { usePaginatedList } from './use-paginated-list';
export { useSession } from './use-session';
export type { GateNeed } from './use-session-gate';
export { useSessionGate } from './use-session-gate';
export { useSessionPhase } from './use-session-phase';
export type { OpenGoogle } from './use-sign-in';
export { useSignInScreen } from './use-sign-in-screen';
export { useTenant } from './use-tenant';
