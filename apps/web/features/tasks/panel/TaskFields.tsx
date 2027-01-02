'use client';
import { readAs, useAccess, useColleagues, useWillRemind } from '@raylinea/data/react';
import { TASK_NOTE_MAX, TASK_TITLE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Combobox, DatePicker, Input, TextAct, Textarea, TimeField } from '@raylinea/ui';
import { useState } from 'react';
import type { OpenTask } from './use-open-task';

const NOTE_ROWS = 3;

/** What is to be done, by whom and by when. */
export function TaskFields({ open: { draft, titleField } }: { open: OpenTask }) {
  const t = useT();
  const willRemind = useWillRemind();
  const { value, set } = draft;
  const { dueOn, dueTime } = value;
  const isOver = draft.isDirty && dueTime !== null && !willRemind({ dueOn, dueTime });
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Input
        label={t('field.title')}
        value={value.title}
        maxLength={TASK_TITLE_MAX}
        {...titleField}
      />
      <Textarea
        label={t('field.note')}
        rows={NOTE_ROWS}
        value={value.note}
        maxLength={TASK_NOTE_MAX}
        onChange={(note) => set({ note })}
      />
      <Assignee value={value.assignee} onChange={(assignee) => set({ assignee })} />
      <div className="grid grid-cols-2 gap-(--sp-4)">
        <DatePicker
          label={t('field.dueOn')}
          value={dueOn ?? undefined}
          onChange={(day) => set({ dueOn: day })}
        />
        <TimeField
          label={t('field.dueTime')}
          value={dueTime}
          disabled={dueOn === null}
          onChange={(time) => set({ dueTime: time })}
          helper={isOver ? t('task.timeOver') : undefined}
        />
      </div>
      {dueOn === null ? null : (
        <div className="text-sm">
          <TextAct onPress={() => set({ dueOn: null, dueTime: null })}>{t('task.noDay')}</TextAct>
        </div>
      )}
    </div>
  );
}

type Person = OpenTask['draft']['value']['assignee'];

function Assignee({ value, onChange }: { value: Person; onChange: (person: Person) => void }) {
  const t = useT();
  const { can } = useAccess();
  const [query, setQuery] = useState('');
  const found = useColleagues(query);
  return (
    <Combobox
      label={t('field.assignee')}
      placeholder={t('task.whoPlaceholder')}
      value={value}
      // Nobody at all is no answer: the last one then stays.
      onChange={(person) => {
        if (person !== null) onChange(person);
      }}
      options={{
        onQuery: setQuery,
        found: readAs(found, (people) =>
          people.filter(({ isOn }) => isOn).map(({ id, name }) => ({ value: id, label: name })),
        ),
      }}
      disabled={!can('task.give')}
      helper={can('task.give') ? undefined : t('task.onlyMe')}
    />
  );
}
