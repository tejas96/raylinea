'use client';
import type { Task } from '@raylinea/contracts';
import { useTask, useTaskActs } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { type ComboboxOption, useToast } from '@raylinea/ui';
import { useCheck, useDraft } from '../../shared';

/** A to-do as its form holds it. */
export interface TaskForm {
  readonly title: string;
  readonly note: string;
  readonly assignee: ComboboxOption | null;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
}

const EMPTY: TaskForm = { title: '', note: '', assignee: null, dueOn: null, dueTime: null };

const formOf = ({ title, note, assignee, dueOn, dueTime }: Task): TaskForm => ({
  title,
  note: note ?? '',
  assignee: { value: assignee.id, label: assignee.name },
  dueOn,
  dueTime,
});

/** One to-do and what is typed over it. */
export function useOpenTask(id: string) {
  const t = useT();
  const toast = useToast();
  const read = useTask(id);
  const { change } = useTaskActs();
  const check = useCheck<'title'>();
  const task = read.kind === 'ready' ? read.value : null;
  const draft = useDraft<TaskForm>(task === null ? EMPTY : formOf(task), { keepAs: `task:${id}` });

  const send = async (version: number): Promise<void> => {
    const { assignee, ...fields } = draft.changes;
    const sent = { ...fields, ...(assignee == null ? {} : { assigneeId: assignee.value }) };
    const answer = await change.run({ id, version, ...sent });
    if (answer.kind !== 'done') return;
    draft.reset();
    toast.say({ tone: 'success', title: t('save.saved') });
  };
  return {
    task,
    /** It was deleted, or this person may no longer see it. */
    isGone: read.kind === 'failed',
    draft,
    titleField: check.field<string>('title', (title) => draft.set({ title })),
    failure: change.failure,
    isSaving: change.pending,
    /** After a clash it goes over what the other person saved: their version is read by then. */
    save: () => {
      const isEmpty = draft.value.title.trim() === '';
      const passes = check.passes([['title', isEmpty ? t('task.titleMissing') : null]]);
      if (passes && task !== null) void send(task.version);
    },
    undo: () => {
      draft.reset();
      change.clear();
      check.forget('title');
    },
  };
}

export type OpenTask = ReturnType<typeof useOpenTask>;
