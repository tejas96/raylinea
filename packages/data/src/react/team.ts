'use client';
import type { Invitation, Member, Paginated } from '@raylinea/contracts';
import { MAX_PAGE_LIMIT } from '@raylinea/contracts';
import { mapRead, type Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../errors/errors';
import type { TeamListState, TeamRepository } from '../team/repository';
import { type NamedDevice, named } from './auth';
import { useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { readOf } from './read';
import { useEntry, useMeWrite, useWrite } from './write';

export type { TeamListState };

export function useTeam(state: TeamListState): Read<Paginated<Member>> {
  const { team } = useRepositories();
  return useCompanyList(['member'], state, team.list);
}

export function useMember(id: string): Read<Member> {
  const { team } = useRepositories();
  return useCompanyRead(['member', id], (signal) => team.read(id, signal));
}

const PICKED = { page: 1, limit: MAX_PAGE_LIMIT, filters: [], state: 'on' } as const;

/** People to choose from, by what is typed: the first ones while nothing is. */
export function useColleagues(search = ''): Read<readonly Member[]> {
  const { team } = useRepositories();
  const people = useCompanyList(['member', 'pick'], { ...PICKED, search }, team.list);
  return mapRead(people, ({ items }) => items);
}

/** The open work of a person, for the question who takes it over. */
export function useOpenWork(id: string) {
  const { team } = useRepositories();
  return useCompanyRead(['member', id, 'work'], (signal) => team.work(id, signal));
}

export function useMemberDevices(id: string): Read<readonly NamedDevice[]> {
  const { team } = useRepositories();
  const devices = useCompanyRead(['member', id, 'device'], (signal) => team.devices(id, signal), {
    isEmpty: (all) => all.length === 0,
  });
  return mapRead(devices, (all) => all.map(named));
}

/** What an admin does for a person. */
export function useMemberActs() {
  const { team } = useRepositories();
  return {
    giveRole: useWrite(team.giveRole),
    switchOff: useWrite(team.switchOff),
    switchOn: useWrite(team.switchOn),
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
  return useCompanyRead(['invitation'], team.invitations, {
    isEmpty: (invitations) => invitations.length === 0,
  });
}

export function useInvitationActs() {
  const { team } = useRepositories();
  const key = (id: string) => id;
  return {
    invite: useWrite(team.invite),
    renew: useWrite(team.renewInvitation, { key }),
    revoke: useWrite(team.revokeInvitation, { key }),
  };
}

/** What an invite link shows to whom. */
export type OpenInvitation = Awaited<ReturnType<TeamRepository['readInvitation']>>;

/** The page behind an invite link; `null` when the link ran out. Asked anew for a person who just signed in. */
export function useInvitationLink(
  token: string,
  personId: string | null,
): Read<OpenInvitation | null> {
  const { team } = useRepositories();
  const query = useQuery({
    queryKey: ['link', 'invite', token, personId],
    queryFn: async ({ signal }): Promise<OpenInvitation | null> => {
      try {
        return await team.readInvitation(token, signal);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'LINK_OVER') return null;
        throw error;
      }
    },
  });
  return readOf(query);
}

export function useAcceptInvitation() {
  const { team } = useRepositories();
  return useEntry(team.acceptInvitation);
}
