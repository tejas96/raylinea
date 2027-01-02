'use client';
import { type ReadLine, useAccess, useKnownMe, useTaskLine } from '@raylinea/data/react';
import { type LinePerson, TASK_TITLE_MAX } from '@raylinea/domain';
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
  const { language } = useReader();
  const { can } = useAccess();
  const me = useKnownMe()?.member?.id;
  const [chosen, setChosen] = useState<Chosen>({});
  const mayGive = can('task.give');
  const read: ReadLine = useTaskLine(line, language, {
    mayGive,
    pressedId: chosen.person === undefined ? undefined : (chosen.person?.value ?? null),
  });
  const optionOf = ({ id, name }: LinePerson): ComboboxOption => ({ value: id, label: name });
  const others = read.offered.filter(({ id }) => id !== me).map(optionOf);
  const named = read.person === null || read.person.id === me ? null : optionOf(read.person);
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
    /** Whom the line may mean. */
    offered: others,
    /** How many signs are too many; 0 while it fits. */
    over: Math.max(0, title.length - TASK_TITLE_MAX),
    setDay: (day: string | null) => setChosen((before) => ({ ...before, day })),
    setPerson: (person: ComboboxOption | null) => setChosen((before) => ({ ...before, person })),
    forget: () => setChosen({}),
  };
}

export type TypedLine = ReturnType<typeof useTypedTask>;
