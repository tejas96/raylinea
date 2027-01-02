import type { ProfileChange } from '@raylinea/contracts';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** What a person sets for themselves. */
export function createProfileRepository({ profile }: ApiClient) {
  return {
    change: (body: ProfileChange) => answerOf(profile.change({ body }), 200),
    changeLogin: (body: { email: string | null; phoneE164: string | null; password: string }) =>
      answerOf(profile.changeLogin({ body }), 200),
    changePhoto: (fileId: string | null) =>
      answerOf(profile.changePhoto({ body: { fileId } }), 200),
    makeRecoveryCode: async (password: string) =>
      (await answerOf(profile.makeRecoveryCode({ body: { password } }), 200)).code,
    askDeletion: (password: string) => answerOf(profile.askDeletion({ body: { password } }), 200),
    cancelDeletion: () => answerOf(profile.cancelDeletion(), 204),
  };
}
export type ProfileRepository = ReturnType<typeof createProfileRepository>;
