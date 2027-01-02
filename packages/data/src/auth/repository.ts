import type { authContract } from '@raylinea/contracts';
import type { ClientInferRequest } from '@ts-rest/core';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

type Sent = ClientInferRequest<typeof authContract>;

/** The door: accounts, sessions and passwords. */
export function createAuthRepository({ auth }: ApiClient) {
  return {
    me: async (signal?: AbortSignal) =>
      (await answerOf(auth.me({ fetchOptions: { signal } }), 200)).me,
    signUp: (body: Sent['signUp']['body']) => answerOf(auth.signUp({ body }), 200),
    /** Signed in, or the devices to choose from when the company allows no more. */
    signIn: (body: Sent['signIn']['body']) => answerOf(auth.signIn({ body }), 200),
    signOut: () => answerOf(auth.signOut(), 204),
    signOutEverywhere: () => answerOf(auth.signOutEverywhere(), 204),
    devices: async (signal?: AbortSignal) =>
      (await answerOf(auth.devices({ fetchOptions: { signal } }), 200)).items,
    signOutDevice: (id: string) => answerOf(auth.signOutDevice({ params: { id } }), 204),
    switchCompany: (companyId: string) =>
      answerOf(auth.switchCompany({ body: { companyId } }), 200),
    forgot: (body: Sent['forgot']['body']) => answerOf(auth.forgot({ body }), 200),
    isResetOpen: async (token: string) =>
      (await answerOf(auth.readReset({ body: { token } }), 200)).isOpen,
    help: (signal?: AbortSignal) => answerOf(auth.readHelp({ fetchOptions: { signal } }), 200),
    reset: (body: Sent['reset']['body']) => answerOf(auth.reset({ body }), 200),
    recover: (body: Sent['recover']['body']) => answerOf(auth.recover({ body }), 200),
    changePassword: (body: Sent['changePassword']['body']) =>
      answerOf(auth.changePassword({ body }), 204),
    actAs: (memberId: string) => answerOf(auth.actAs({ body: { memberId } }), 200),
    lookAs: (body: Sent['lookAs']['body']) => answerOf(auth.lookAs({ body }), 200),
    stopActing: () => answerOf(auth.stopActing(), 200),
  };
}
export type AuthRepository = ReturnType<typeof createAuthRepository>;
