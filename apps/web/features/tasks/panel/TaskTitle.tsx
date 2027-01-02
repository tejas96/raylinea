'use client';
import { TASK_TITLE_MAX } from '@raylinea/domain';
import { Text, TitleField } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useDue, useMoment } from '../../shared';
import { isOfLead } from '../use-named-task';
import { useT } from '../words';
import type { OpenTask } from './use-open-task';

interface TaskTitleProps {
  readonly open: OpenTask;
  readonly task: NonNullable<OpenTask['task']>;
}

/** What is to be done, as the title of the panel, and when and from whom in one line under it. */
export function TaskTitle({ open, task }: TaskTitleProps) {
  const t = useT();
  const { titleField, form } = open;
  const { title } = form.value;
  const over = title.length > TASK_TITLE_MAX;
  const error = over
    ? t('task.titleLong', { count: title.length, most: TASK_TITLE_MAX })
    : titleField.error;
  return (
    <div className="flex flex-col gap-(--sp-1)">
      {task.mayChange && !isOfLead(task) ? (
        <TitleField label={t('field.title')} value={title} {...titleField} error={error} />
      ) : (
        <Text as="h3" variant="heading">
          {task.title}
        </Text>
      )}
      <Text color="secondary">
        <Facts task={task} />
      </Text>
    </div>
  );
}

/** "Today, 16:00. From Kavita": what is saved, not what is typed below. */
function Facts({ task }: Pick<TaskTitleProps, 'task'>): ReactNode {
  const t = useT();
  const due = useDue();
  const { dayOf, momentOf } = useMoment();
  const { giver, assignee, dueOn, dueTime, createdAt, doneAt, doneByName } = task;
  if (doneAt !== null) {
    const when = momentOf(doneAt, 'inText');
    return t('task.doneBy', { who: doneByName ?? t('history.system'), when });
  }
  const said = dueOn === null ? t('task.noDay') : due(dueOn, dueTime).said;
  if (giver === null) return t('task.factsAlone', { said, day: dayOf(createdAt, 'inText') });
  return giver.id === assignee.id
    ? said
    : t('home.dueFrom', { said, from: t('task.from', { who: giver.name }) });
}
