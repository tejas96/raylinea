import type { NewTask, TaskChange } from '@raylinea/contracts';
import type { SubjectKind, TaskSection, TaskView } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { type ListState, listQueryOf } from '../client/filters';

export interface TaskScope {
  readonly view: TaskView;
  readonly subjectKind?: SubjectKind;
  readonly subjectId?: string;
  readonly customerId?: string;
  readonly assigneeId?: string;
}

/** Whether somebody can open what a to-do is about. */
export interface SeesAsk {
  readonly subjectKind: SubjectKind;
  readonly subjectId: string;
  readonly memberId: string;
}

export interface TaskListState extends ListState, TaskScope {
  readonly sort?: 'dueOn' | 'createdAt' | 'title';
  readonly section?: TaskSection;
}

export function createTaskRepository({ task }: ApiClient) {
  const keys = createCreationKeys();
  return {
    list: (state: TaskListState, signal?: AbortSignal) =>
      answerOf(task.list({ query: listQueryOf(state), fetchOptions: { signal } }), 200),
    counts: (query: TaskScope, signal?: AbortSignal) =>
      answerOf(task.counts({ query, fetchOptions: { signal } }), 200),
    people: async (signal?: AbortSignal) =>
      (await answerOf(task.people({ fetchOptions: { signal } }), 200)).items,
    sees: async (query: SeesAsk, signal?: AbortSignal) =>
      (await answerOf(task.sees({ query, fetchOptions: { signal } }), 200)).sees,
    read: (id: string, signal?: AbortSignal) =>
      answerOf(task.read({ params: { id }, fetchOptions: { signal } }), 200),
    async create(body: NewTask) {
      const made = await answerOf(task.create({ body, headers: keys.headersFor(body) }), 201);
      keys.settle();
      return made;
    },
    change: ({ id, ...body }: TaskChange & { id: string }) =>
      answerOf(task.change({ params: { id }, body }), 200),
    move: ({ id, dueOn }: { id: string; dueOn: string | null }) =>
      answerOf(task.move({ params: { id }, body: { dueOn } }), 200),
    setDone: ({ id, isDone }: { id: string; isDone: boolean }) =>
      isDone
        ? answerOf(task.finish({ params: { id } }), 200)
        : answerOf(task.reopen({ params: { id } }), 200),
    remove: (id: string) => answerOf(task.remove({ params: { id } }), 204),
    giveBack: ({ id, reason }: { id: string; reason: string }) =>
      answerOf(task.giveBack({ params: { id }, body: { reason } }), 204),
    comment: ({ id, text }: { id: string; text: string }) =>
      answerOf(task.comment({ params: { id }, body: { text } }), 204),
    files: async (id: string, signal?: AbortSignal) =>
      (await answerOf(task.files({ params: { id }, fetchOptions: { signal } }), 200)).items,
    addFiles: async ({ id, fileIds }: { id: string; fileIds: string[] }) =>
      (await answerOf(task.addFiles({ params: { id }, body: { fileIds } }), 200)).items,
    removeFile: ({ id, fileId }: { id: string; fileId: string }) =>
      answerOf(task.removeFile({ params: { id, fileId } }), 204),
  };
}
export type TaskRepository = ReturnType<typeof createTaskRepository>;
