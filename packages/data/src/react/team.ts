'use client';
import type { Invitation, Member, Paginated } from '@raylinea/contracts';
import { MAX_PAGE_LIMIT } from '@raylinea/contracts';
import { mapRead, type Read, type RolePreset, type WorkKindName } from '@raylinea/domain';
import { companyReads, pageReads } from '../cache/keys';
import type { OpenInvitation, TeamListState } from '../team/repository';
import { type NamedDevice, named } from './auth';
import { useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useRead } from './first-read';
import { isLinkOver } from './link';
import { keptUnder, readOf } from './read';
import { useEntry, useMeWrite, useWrite } from './write';

export type { OpenInvitation, TeamListState };

export function useTeam(state: TeamListState): Read<Paginated<Member>> {
  const { team } = useRepositories();
  return useCompanyList(companyReads.members(), state, team.list);
}

export function useMember(id: string): Read<Member> {
  const { team } = useRepositories();
  return useCompanyRead(companyReads.member(id), (signal) => team.read(id, signal));
}

const PICKED = { page: 1, limit: MAX_PAGE_LIMIT, filters: [], state: 'on' } as const;

/**
 * People to choose from, by what is typed: the first ones while nothing is. `takes` leaves out who cannot
 * be given this kind of work, `first` puts one kind of role above the others.
 */
export function useColleagues(
  search = '',
  takes?: WorkKindName,
  { first, ...options }: { readonly enabled?: boolean; readonly first?: RolePreset } = {},
): Read<readonly Member[]> {
  const { team } = useRepositories();
  const picked = { ...PICKED, search, takes, first };
  const people = useCompanyList(companyReads.colleagues(), picked, team.list, options);
  return mapRead(people, ({ items }) => items);
}

/** Those who bring leads from outside, found by typing. */
export function usePartners(
  search = '',
  options?: { readonly enabled?: boolean },
): Read<readonly Member[]> {
  const { team } = useRepositories();
  const picked = { ...PICKED, search, may: 'bringLeads' as const };
  const people = useCompanyList(companyReads.colleagues(), picked, team.list, options);
  return mapRead(people, ({ items }) => items);
}

/** Whom the person may work as, by name and by role. Empty only while nobody at all can be. */
export function useActable(search: string, roleIds: readonly string[]) {
  const { team } = useRepositories();
  const state = {
    ...{ ...PICKED, may: 'actAs' as const, search },
    ...(roleIds.length === 0 ? {} : { roleIds: roleIds.join(',') }),
  };
  return useCompanyList(companyReads.actable(), state, team.list);
}

/** The names of everybody who has a role, also of those who have no access now. */
export function usePeopleOfRole(
  roleId: string,
  options?: { readonly enabled?: boolean },
): Read<readonly string[]> {
  const { team } = useRepositories();
  const state: TeamListState = {
    ...{ page: 1, limit: MAX_PAGE_LIMIT, state: 'all' },
    filters: [{ field: 'roleId', is: 'anyOf', values: [roleId] }],
  };
  const people = useCompanyList(companyReads.members(), state, team.list, options);
  return mapRead(people, ({ items }) => items.map(({ name }) => name));
}

/** The open work of a person, for the question who takes it over. */
export function useOpenWork(id: string) {
  const { team } = useRepositories();
  return useCompanyRead(companyReads.memberWork(id), (signal) => team.work(id, signal));
}

export function useMemberDevices(id: string): Read<readonly NamedDevice[]> {
  const { team } = useRepositories();
  const devices = useCompanyRead(
    companyReads.memberDevices(id),
    (signal) => team.devices(id, signal),
    {
      isEmpty: (all) => all.length === 0,
    },
  );
  return mapRead(devices, (all) => all.map(named));
}

/** What an admin does for a person. */
export function useMemberActs() {
  const { team } = useRepositories();
  return {
    giveRole: useWrite(team.giveRole),
    switchOff: useWrite(team.switchOff),
    switchOn: useWrite(team.switchOn),
    letIn: useWrite(team.letIn),
    makeResetLink: useWrite(team.makeResetLink),
    setPassword: useWrite(team.setPassword),
    signOut: useWrite(team.signOut),
    signOutDevice: useWrite(team.signOutDevice, { key: ({ deviceId }) => deviceId }),
  };
}

export function useHandOverOwnership() {
  const { team } = useRepositories();
  return useMeWrite(team.handOverOwnership);
}

export function useInvitations(): Read<readonly Invitation[]> {
  const { team } = useRepositories();
  const read = useCompanyRead(companyReads.invitations(), team.invitations, {
    isEmpty: ({ items }) => items.length === 0,
  });
  return mapRead(read, ({ items }) => items);
}

/** The role that the person gave last, for the next one they ask to join: `null` for the first. */
export function useLastRole(): Read<string | null> {
  const { team } = useRepositories();
  const read = useCompanyRead(companyReads.invitations(), team.invitations);
  return mapRead(read, ({ lastRoleId }) => lastRoleId);
}

export function useInvitationActs() {
  const { team } = useRepositories();
  const key = (id: string) => id;
  return {
    invite: useWrite(team.invite),
    add: useWrite(team.add),
    renew: useWrite(team.renewInvitation, { key }),
    revoke: useWrite(team.revokeInvitation, { key }),
  };
}

/** The page behind an invite link; `null` when the link ran out. Asked anew for a person who just signed in. */
export function useInvitationLink(
  token: string,
  personId: string | null,
): Read<OpenInvitation | null> {
  const { team } = useRepositories();
  const query = useRead(
    keptUnder(pageReads.inviteLink(token, personId), async (signal) => {
      try {
        return await team.readInvitation(token, signal);
      } catch (error) {
        if (isLinkOver(error)) return null;
        throw error;
      }
    }),
  );
  return readOf(query);
}

export function useAcceptInvitation() {
  const { team } = useRepositories();
  return useEntry(team.acceptInvitation);
}
