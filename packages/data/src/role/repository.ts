import type { RoleChange } from '@raylinea/contracts';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** What each role may do and see. */
export function createRoleRepository({ role }: ApiClient) {
  return {
    list: async (signal?: AbortSignal) =>
      (await answerOf(role.list({ fetchOptions: { signal } }), 200)).items,
    create: (body: { fromId: string; name: string; note?: string }) =>
      answerOf(role.create({ body }), 201),
    change: ({ id, ...body }: RoleChange & { id: string }) =>
      answerOf(role.change({ params: { id }, body }), 200),
    reset: ({ id, version }: { id: string; version: number }) =>
      answerOf(role.reset({ params: { id }, body: { version } }), 200),
    remove: ({ id, moveToId }: { id: string; moveToId?: string }) =>
      answerOf(role.remove({ params: { id }, body: { moveToId } }), 204),
  };
}
export type RoleRepository = ReturnType<typeof createRoleRepository>;
