'use client';
import type { Task } from '@raylinea/contracts';
import { useTask, useTaskActs } from '@raylinea/data/react';
import { SUBJECT_KINDS, TASK_TITLE_MAX } from '@raylinea/domain';
import type { ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';
import { useCheck, useSavedForm } from '../../shared';
import { useNamedTask } from '../use-named-task';
import { useT } from '../words';

/** A to-do as its form holds it. */
export interface TaskForm {
  readonly title: string;
  readonly note: string;
  readonly assignee: ComboboxOption | null;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  /** The customer that it is about. */
  readonly subject: TaskSubject | null;
}

/** `label` is `null` when the reader may not see the record. */
export type TaskSubject = NonNullable<Task['subject']>;

const EMPTY: TaskForm = {
  title: '',
  note: '',
  assignee: null,
  dueOn: null,
  dueTime: null,
  subject: null,
};

const formOf = ({ title, note, assignee, dueOn, dueTime, subject }: Task): TaskForm => ({
  title,
  note: note ?? '',
  assignee: { value: assignee.id, label: assignee.name },
  dueOn,
  dueTime,
  subject,
});

/** One to-do and what is typed over it. */
export function useOpenTask(id: string) {
  const t = useT();
  const read = useTask(id);
  const { change } = useTaskActs();
  const check = useCheck<'title'>();
  const named = useNamedTask();
  const task = read.kind === 'ready' ? named(read.value) : null;
  /** The change that this person saved last, for the one quiet word about it. */
  const [savedAs, setSavedAs] = useState<number | null>(null);
  const form = useSavedForm<TaskForm>({
    saved: task === null ? EMPTY : formOf(task),
    version: task?.version ?? 0,
    keepAs: `task:${id}`,
    isFine: ({ title }) => title.trim() !== '' && title.length <= TASK_TITLE_MAX,
    change: {
      ...change,
      run: async ({ version, assignee, subject, ...fields }) => {
        const who = assignee == null ? {} : { assigneeId: assignee.value };
        const about = subject === undefined ? {} : { subject: refOf(subject) };
        const answer = await change.run({ id, version, ...fields, ...who, ...about });
        if (answer.kind === 'done') setSavedAs(answer.output.version);
        return answer;
      },
    },
  });
  return {
    task,
    /** Why it is not here; `null` while it is, or is still on its way. */
    missing: read.kind === 'failed' ? read : null,
    form: {
      ...form,
      // A person is known by the name.
      crossed: form.crossed.map(({ field, theirs, mine }) =>
        field === 'assignee' || field === 'subject'
          ? { field, theirs: labelOf(theirs), mine: labelOf(mine) }
          : { field, theirs, mine },
      ),
    },
    isSaved: !form.isDirty && savedAs !== null && savedAs === task?.version,
    titleField: check.field<string>('title', (title) => form.set({ title })),
    save: () => {
      const isEmpty = form.value.title.trim() === '';
      if (check.passes([['title', isEmpty ? t('task.titleMissing') : null]])) void form.save();
    },
    undo: () => {
      form.reset();
      check.forget('title');
    },
  };
}

const labelOf = (named: unknown) => (named as ComboboxOption | TaskSubject | null)?.label ?? '';

const refOf = (subject: TaskSubject | null) => {
  const kind = SUBJECT_KINDS.find((each) => each === subject?.kind);
  return subject === null || kind === undefined ? null : { kind, id: subject.id };
};

export type OpenTask = ReturnType<typeof useOpenTask>;
