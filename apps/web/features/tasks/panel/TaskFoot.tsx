'use client';
import type { Task } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Button, Text } from '@raylinea/ui';
import { SaveFailure } from '../../shared';
import { type TaskInHand, useTaskDo } from '../list/use-task-do';
import type { OpenTask } from './use-open-task';

interface TaskFootProps {
  readonly open: OpenTask;
  readonly task: Task;
  readonly onDelete: (task: TaskInHand) => void;
  readonly onGiveBack: () => void;
}

/** One main act at a time: what is typed is saved first, and only then can it be marked as done. */
export function TaskFoot({ open, task, onDelete, onGiveBack }: TaskFootProps) {
  const t = useT();
  const { tick, isTicking } = useTaskDo();
  const isDone = task.doneAt !== null;
  const { form, isSaved, save, undo } = open;
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <SaveFailure of={form} by={task.updatedByName} />
      <div aria-live="polite" className="empty:hidden">
        {isSaved ? <Text color="secondary">{t('save.saved')}</Text> : null}
      </div>
      {form.isDirty ? (
        <div className="flex flex-wrap justify-between gap-(--sp-2)">
          <Button variant="ghost" disabled={form.isSaving} onClick={undo}>
            {t('save.undo')}
          </Button>
          <Button loading={form.isSaving} disabled={form.crossed.length > 0} onClick={save}>
            {t('save.changes')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-between gap-(--sp-2)">
          <Otherwise task={task} onDelete={onDelete} onGiveBack={onGiveBack} />
          <Button
            variant={isDone ? 'secondary' : 'primary'}
            loading={isTicking(task.id)}
            onClick={() => tick(task, !isDone)}
          >
            {isDone ? t('task.reopenIt') : t('task.finishIt')}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Whose job it is to give, deletes it. Who got it says that they cannot do it. */
function Otherwise({ task, onDelete, onGiveBack }: Omit<TaskFootProps, 'open'>) {
  const t = useT();
  if (task.mayReturn) {
    return (
      <Button variant="ghost" onClick={onGiveBack}>
        {t('task.cannot')}
      </Button>
    );
  }
  if (!task.mayDelete) return <span />;
  return (
    <Button variant="ghost" onClick={() => onDelete(task)}>
      {t('task.delete')}
    </Button>
  );
}
