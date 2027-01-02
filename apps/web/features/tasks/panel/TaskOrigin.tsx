'use client';
import type { Task } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Text, useFormat } from '@raylinea/ui';
import { AppLink, addressOf, useDue } from '../../shared';

interface TaskOriginProps {
  readonly task: Task;
  /** For a person who may only read it: the whole to-do in words. */
  readonly isWhole?: boolean;
}

/** From whom it is, and what it belongs to. */
export function TaskOrigin({ task, isWhole = false }: TaskOriginProps) {
  const t = useT();
  const format = useFormat();
  const due = useDue();
  const { giver, createdAt, subject, title, note, assignee, dueOn, dueTime } = task;
  const day = format.date(createdAt);
  const address = subject === null ? null : addressOf(subject.kind, subject.id);
  const origin = () => {
    if (giver === null) return t('task.madeByItself', { day });
    return giver.id === assignee.id
      ? t('task.writtenOn', { day })
      : t('task.givenOn', { who: giver.name, day });
  };
  return (
    <div className="flex flex-col gap-(--sp-2)">
      {isWhole ? (
        <>
          <Text as="h3" variant="heading">
            {title}
          </Text>
          {note === null ? null : <Text>{note}</Text>}
          <Text color="secondary">
            {dueOn === null
              ? t('task.forPerson', { who: assignee.name })
              : t('task.forPersonBy', { who: assignee.name, when: due(dueOn, dueTime).said })}
          </Text>
        </>
      ) : null}
      <Text color="secondary">{origin()}</Text>
      {subject !== null && subject.label === null ? (
        <Text color="secondary">{t('task.hiddenSubject')}</Text>
      ) : null}
      {address === null || subject?.label == null ? null : (
        <span className="text-sm">
          <AppLink href={address}>{subject.label}</AppLink>
        </span>
      )}
    </div>
  );
}
