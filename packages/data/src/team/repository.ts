import type { InviteRequest, teamContract } from '@raylinea/contracts';
import type { RolePreset, WorkKindName } from '@raylinea/domain';
import type { ClientInferRequest } from '@ts-rest/core';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { type ListState, listQueryOf } from '../client/filters';

type Sent = ClientInferRequest<typeof teamContract>;

export interface TeamListState extends ListState {
  readonly sort?: 'name' | 'joinedAt' | 'lastSeenAt';
  readonly state: 'on' | 'off' | 'all';
  /** Only those who can be given this kind of work. */
  readonly takes?: WorkKindName;
  /** Only those whom the person may work as. */
  readonly may?: 'actAs' | 'bringLeads';
  /** Only those with one of these roles, their ids joined by a comma. */
  readonly roleIds?: string;
  /** Those with a role of this kind stand above the others. */
  readonly first?: RolePreset;
}

/** The people of the company and their invites. */
export function createTeamRepository({ team }: ApiClient) {
  return {
    list: (state: TeamListState, signal?: AbortSignal) =>
      answerOf(team.list({ query: listQueryOf(state), fetchOptions: { signal } }), 200),
    read: (id: string, signal?: AbortSignal) =>
      answerOf(team.read({ params: { id }, fetchOptions: { signal } }), 200),
    giveRole: ({ id, ...body }: { id: string } & Sent['giveRole']['body']) =>
      answerOf(team.giveRole({ params: { id }, body }), 200),
    work: async (id: string, signal?: AbortSignal) =>
      (await answerOf(team.work({ params: { id }, fetchOptions: { signal } }), 200)).items,
    switchOff: ({ id, ...body }: { id: string } & Sent['switchOff']['body']) =>
      answerOf(team.switchOff({ params: { id }, body }), 200),
    /** Opens the place of somebody who got a new password with the help of another company. */
    letIn: (id: string) => answerOf(team.letIn({ params: { id } }), 200),
    switchOn: (id: string) => answerOf(team.switchOn({ params: { id } }), 200),
    makeResetLink: (id: string) => answerOf(team.makeResetLink({ params: { id } }), 200),
    setPassword: ({ id, ...body }: { id: string } & Sent['setPassword']['body']) =>
      answerOf(team.setPassword({ params: { id }, body }), 204),
    devices: async (id: string, signal?: AbortSignal) =>
      (await answerOf(team.devices({ params: { id }, fetchOptions: { signal } }), 200)).items,
    signOut: (id: string) => answerOf(team.signOut({ params: { id } }), 204),
    signOutDevice: ({ id, deviceId }: { id: string; deviceId: string }) =>
      answerOf(team.signOutDevice({ params: { id, deviceId } }), 204),
    handOverOwnership: (body: Sent['handOverOwnership']['body']) =>
      answerOf(team.handOverOwnership({ body }), 200),
    /** The open ones, and the role that the person gave last, for the next one. */
    invitations: (signal?: AbortSignal) =>
      answerOf(team.invitations({ fetchOptions: { signal } }), 200),
    /** Somebody who starts today with a password from hand to hand. */
    add: (body: Sent['add']['body']) => answerOf(team.add({ body }), 201),
    invite: (body: InviteRequest) => answerOf(team.invite({ body }), 200),
    renewInvitation: (id: string) => answerOf(team.renewInvitation({ params: { id } }), 200),
    revokeInvitation: (id: string) => answerOf(team.revokeInvitation({ params: { id } }), 204),
    readInvitation: (token: string, signal?: AbortSignal) =>
      answerOf(team.readInvitation({ body: { token }, fetchOptions: { signal } }), 200),
    acceptInvitation: (body: Sent['acceptInvitation']['body']) =>
      answerOf(team.acceptInvitation({ body }), 200),
  };
}
export type TeamRepository = ReturnType<typeof createTeamRepository>;

/** What an invite link shows to whom. */
export type OpenInvitation = Awaited<ReturnType<TeamRepository['readInvitation']>>;
