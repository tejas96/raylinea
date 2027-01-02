import type { SubjectKind } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';

export interface NoteSubject {
  readonly kind: SubjectKind;
  readonly id: string;
}

/** What the team writes about a record. */
export function createNoteRepository({ note }: ApiClient) {
  const keys = createCreationKeys();
  return {
    async create(body: { subject: NoteSubject; text: string; mentions: string[] }) {
      const made = await answerOf(note.create({ body, headers: keys.headersFor(body) }), 201);
      keys.settle();
      return made;
    },
    change: ({ id, ...body }: { id: string; text: string; mentions?: string[]; version: number }) =>
      answerOf(note.change({ params: { id }, body }), 200),
    remove: (id: string) => answerOf(note.remove({ params: { id } }), 204),
    /** Who may see the record, and so can be named in a note about it. */
    people: async ({ kind, id }: NoteSubject, search: string, signal?: AbortSignal) =>
      (
        await answerOf(
          note.people({
            query: { subjectKind: kind, subjectId: id, search },
            fetchOptions: { signal },
          }),
          200,
        )
      ).items,
  };
}
export type NoteRepository = ReturnType<typeof createNoteRepository>;
