'use client';
import type { OwnerDashboard } from '@raylinea/contracts';
import {
  type NeedsYouKind,
  needsYouKindsOf,
  type Read,
  showsOwnerDashboard,
  type WinRate,
  winRateOf,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useAction } from './action';
import { useRepositories } from './context';
import { recordReadOf } from './read';
import { useShell } from './use-shell';
import { useTenantId } from './use-tenant-id';

export interface OwnerDashboardScreen {
  /** Whether the home in force is the owner dashboard: the EPC Owner's and the Sales Manager's. */
  readonly shown: boolean;
  readonly read: Exclude<Read<OwnerDashboard>, { readonly kind: 'empty' }>;
  /** What needs the reader, in its fixed order, with nothing waiting left out. */
  readonly needsYou: readonly NeedsYouKind[];
  /** Win rate on closed deals, or *too few* below the floor. */
  readonly winRate: WinRate | null;
  /** Sets this month's company target — `null` clears it. */
  setTarget(amount: string | null): void;
  readonly targetSaving: boolean;
  readonly targetFailed: boolean;
  /** Gives the waiting leads to the suggested member in one tap (plan gap 17). */
  assignWaiting(): void;
  readonly assigning: boolean;
  readonly assignFailed: boolean;
}

/**
 * The owner dashboard: one read scoped by role, what needs the reader first, then
 * cash, this month against the target, the pipeline and win/loss. Read-only, save the target set
 * inline; a home without it reads nothing.
 */
export function useOwnerDashboard(): OwnerDashboardScreen {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = useTenantId();
  const shown = showsOwnerDashboard(useShell().home);
  const key = queryKeys.dashboards.owner(tenantId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => repositories.dashboards.owner(signal),
    enabled: shown && tenantId !== '',
  });
  const target = useAction(
    (input: { readonly month: string; readonly amount: string | null }) =>
      repositories.dashboards.setTarget(input),
    { onDone: () => void queryClient.invalidateQueries({ queryKey: key }) },
  );
  const assign = useAction(
    (input: { readonly leadIds: readonly string[]; readonly assigneeId: string }) =>
      repositories.leadAssign.bulkAssign({
        leadIds: [...input.leadIds],
        assigneeId: input.assigneeId,
      }),
    {
      onDone: () => {
        void queryClient.invalidateQueries({ queryKey: key });
        void queryClient.invalidateQueries({ queryKey: queryKeys.crm.all(tenantId) });
      },
    },
  );
  const value = query.data;
  return {
    shown,
    read: recordReadOf(query),
    needsYou:
      value === undefined
        ? []
        : needsYouKindsOf({
            unassigned: value.needsYou.unassigned.count,
            paymentsLate: value.needsYou.paymentsLate.count,
            blockedOnUs: value.needsYou.blockedOnUs.count,
            waitingLongest: value.needsYou.waitingLongest.length,
            // Absent on an api built before proposals: nothing waits unopened there.
            proposalsUnopened: value.needsYou.proposalsUnopened?.count ?? 0,
            myOverdueTasks: value.needsYou.myOverdueTasks,
          }),
    winRate: value === undefined ? null : winRateOf(value.winLoss.won, value.winLoss.lost),
    setTarget: (amount) => {
      if (value === undefined || target.isOut()) return;
      void target.run({ month: value.month, amount });
    },
    targetSaving: target.pending,
    targetFailed: target.failure !== null,
    assignWaiting: () => {
      const waiting = value?.needsYou.unassigned;
      if (waiting?.suggested == null || waiting.leadIds.length === 0 || assign.isOut()) return;
      void assign.run({ leadIds: waiting.leadIds, assigneeId: waiting.suggested.userId });
    },
    assigning: assign.pending,
    assignFailed: assign.failure !== null,
  };
}
