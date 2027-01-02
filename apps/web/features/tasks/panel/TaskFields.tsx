'use client';
import { useAccess, useKnownMe, useWillRemind } from '@raylinea/data/react';
import { TASK_NOTE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { DatePicker, Text, TextAct, Textarea, TimeField } from '@raylinea/ui';
import { useState } from 'react';
import { PersonPick } from '../person/PersonPick';
import type { OpenTask } from './use-open-task';

const NOTE_ROWS = 3;

/** The note, by whom and by when. What is to be done is the title of the panel. */
export function TaskFields({ open: { form } }: { open: OpenTask }) {
  const t = useT();
  const willRemind = useWillRemind();
  const { can } = useAccess();
  const { value, set } = form;
  const { dueOn, dueTime } = value;
  const isOver = form.isDirty && dueTime !== null && !willRemind({ dueOn, dueTime });
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Note value={value.note} onChange={(note) => set({ note })} />
      {can('task.give') ? (
        <PersonPick
          label={t('field.assignee')}
          value={value.assignee}
          // Nobody at all is no answer: the last one then stays.
          onChange={(assignee) => {
            if (assignee !== null) set({ assignee });
          }}
        />
      ) : (
        <ForWhom value={value.assignee} />
      )}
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

/** An empty field asks for words that most to-dos do not need, so it opens with a press. */
function Note({ value, onChange }: { value: string; onChange: (note: string) => void }) {
  const t = useT();
  const [isOpen, setOpen] = useState(false);
  if (value === '' && !isOpen) {
    return (
      <div className="text-sm">
        <TextAct onPress={() => setOpen(true)}>{t('task.addNote')}</TextAct>
      </div>
    );
  }
  return (
    <Textarea
      label={t('field.note')}
      rows={NOTE_ROWS}
      value={value}
      maxLength={TASK_NOTE_MAX}
      onChange={onChange}
    />
  );
}

/** Who may not give work to others reads whose it is. */
function ForWhom({ value }: { value: OpenTask['form']['value']['assignee'] }) {
  const t = useT();
  const me = useKnownMe()?.member?.id;
  if (value === null) return null;
  return (
    <Text color="secondary">
      {value.value === me ? t('task.forMe') : t('task.forPerson', { who: value.label })}
    </Text>
  );
}
