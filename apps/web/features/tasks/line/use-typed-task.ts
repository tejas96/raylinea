'use client';
import { type ReadLine, useAccess, useKnownMe, useTaskLine } from '@raylinea/data/react';
import { TASK_TITLE_MAX } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import type { ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';

interface Chosen {
  /** A day that was pressed; `null` for none, and `undefined` while the words decide. */
  readonly day?: string | null;
  /** The same for a person: `null` is oneself. */
  readonly person?: ComboboxOption | null;
}

/** What a typed line will become: its words, and over them what the person pressed. */
export function useTypedTask(line: string) {
  const { t, language } = useReader();
  const { can } = useAccess();
  const me = useKnownMe()?.member?.id;
  const [chosen, setChosen] = useState<Chosen>({});
  const mayGive = can('task.give');
  // Who was pressed away stays a word of the sentence.
  const read: ReadLine = useTaskLine(
    line,
    {
      language,
      before: t('task.line.before'),
      after: t('task.line.after'),
      keep: t('task.line.keep'),
      about: t('task.line.about'),
      who: t('task.line.who'),
    },
    mayGive && chosen.person === undefined,
  );
  const named =
    read.person === null || read.person.id === me
      ? null
      : { value: read.person.id, label: read.person.name };
  const hasDay = chosen.day === undefined;
  const title = hasDay ? read.title : line.trim();
  return {
    mayGive,
    title,
    dueOn: hasDay ? read.dueOn : (chosen.day ?? null),
    dueTime: hasDay ? read.dueTime : null,
    /** A figure that looks like a date and was not taken; nothing once a day was pressed. */
    unread: hasDay ? read.unread : null,
    person: chosen.person === undefined ? named : chosen.person,
    /** How many signs are too many; 0 while it fits. */
    over: Math.max(0, title.length - TASK_TITLE_MAX),
    setDay: (day: string | null) => setChosen((before) => ({ ...before, day })),
    setPerson: (person: ComboboxOption | null) => setChosen((before) => ({ ...before, person })),
    forget: () => setChosen({}),
  };
}

export type TypedLine = ReturnType<typeof useTypedTask>;
