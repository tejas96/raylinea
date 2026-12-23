'use client';
import type { MyMembership, Tenant } from '@raylinea/contracts';
import {
  allReads,
  FIRST_RUN_COACH_MARKS,
  type MarkInView,
  markInView,
  offeredDoors,
  type Read,
  type RolePreset,
  type ShellDoor,
  type ShellView,
  shellViewFor,
} from '@raylinea/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from '../cache/keys';
import { ApiError } from '../errors/errors';
import { useRepositories } from './context';
import { readOf } from './read';
import { companyRead, membershipRead } from './shell-reads';
import { useSession } from './use-session';

/**
 * The app shell's facts, as both platforms render them (Law 11): which company, the view the
 * person's presets decide (`shellViewFor` — the home, the switcher, the verb, the slots and the
 * marks), and how many marks are passed. Each platform renders this; neither computes any of it.
 */
export interface Shell extends ShellView {
  /** The company and the membership as one read: both shells draw its states, and so do the blocks. */
  readonly read: Read<readonly [Tenant, MyMembership]>;
  /**
   * The company removed this person while signed in (`S1.wrong.4`): the shell shows that and
   * nothing else, and reads nothing more — every read would be refused. Checked before `read`,
   * since a read already in flight comes back refused.
   */
  readonly accessRemoved: boolean;
  readonly companyName: string | null;
  /** The doors this person's shell opens; a door by address outside them is not found. */
  readonly doors: readonly ShellDoor[];
  /** How many of `coachMarks` are passed; the marks after it are the ones still to show. */
  readonly coachMarksPassed: number | null;
  /** The one mark to show and its place in the run — none while the count loads or once all are passed. */
  readonly coachMarkInView: MarkInView | null;
  chooseHome(preset: RolePreset): void;
  /** The person moved past mark `count` (1-based). A count at or below the stored one sends nothing. */
  passCoachMark(count: number): void;
  /** The run was dismissed or finished: every mark is passed, for good. */
  dismissCoachMarks(): void;
}

/**
 * Mounted only under a session that acts for a company: `landingFor` sends a session with none to the
 * company step before any shell mounts. Without a company nothing is read, and
 * `read` stays `loading`.
 */
export function useShell(): Shell {
  const { user, chosenHome, chooseHome, ended } = useSession();
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = user?.tenant?.id ?? '';
  const roles = user?.tenant?.roles;
  const membershipKey = queryKeys.shell.membership(tenantId);
  const accessRemoved = ended !== null;
  const reading = tenantId !== '' && !accessRemoved;

  const company = useQuery(companyRead(repositories, tenantId, reading));
  const membership = useQuery(membershipRead(repositories, tenantId, reading));

  // The count moves at once and the server catches up. A refusal means another device is ahead,
  // so the server's count is read again; a lost network leaves the raised count until the next
  // read, which may show a mark again — a tap, never lost work.
  const pass = useMutation({
    mutationFn: (count: number) =>
      repositories.tenant.updateMyMembership({ coachMarksDismissed: count }),
    onMutate: async (count) => {
      await queryClient.cancelQueries({ queryKey: membershipKey });
      // The rest of the membership is kept: a pass never erases who set the roles.
      queryClient.setQueryData<MyMembership>(membershipKey, (held) => ({
        rolesSetBy: null,
        ...held,
        coachMarksDismissed: Math.max(held?.coachMarksDismissed ?? 0, count),
      }));
    },
    // Replies can land out of order: an older, lower one never moves the count back down.
    onSuccess: (stored) =>
      queryClient.setQueryData<MyMembership>(membershipKey, (held) => ({
        rolesSetBy: null,
        ...held,
        coachMarksDismissed: Math.max(held?.coachMarksDismissed ?? 0, stored.coachMarksDismissed),
      })),
    onError: (error) => {
      if (error instanceof ApiError)
        void queryClient.invalidateQueries({ queryKey: membershipKey });
    },
  });

  const passed = membership.data?.coachMarksDismissed ?? null;
  const { mutate } = pass;
  const passCoachMark = useCallback(
    (count: number) => {
      if (passed !== null && count > passed) mutate(Math.min(count, FIRST_RUN_COACH_MARKS));
    },
    [passed, mutate],
  );
  const dismissCoachMarks = useCallback(
    () => passCoachMark(FIRST_RUN_COACH_MARKS),
    [passCoachMark],
  );
  const view = shellViewFor(roles ?? [], chosenHome);
  return {
    ...view,
    read: allReads([readOf(company), readOf(membership)] as const),
    accessRemoved,
    companyName: company.data?.companyName ?? null,
    doors: offeredDoors(view),
    coachMarksPassed: passed,
    coachMarkInView: markInView(view.coachMarks, passed),
    chooseHome,
    passCoachMark,
    dismissCoachMarks,
  };
}
