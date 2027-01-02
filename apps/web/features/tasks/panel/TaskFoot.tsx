'use client';
import type { Task } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { SaveFailure } from '../../shared';
import { type TaskInHand, useTaskDo } from '../list/use-task-do';
import type { OpenTask } from './use-open-task';

interface TaskFootProps {
  readonly open: OpenTask;
  readonly task: Task;
  readonly onDelete: (task: TaskInHand) => void;
}

/** One main act at a time: what is typed is saved first, and only then can it be done. */
export function TaskFoot({ open, task, onDelete }: TaskFootProps) {
  const t = useT();
  const { tick, isOut } = useTaskDo();
  const isDone = task.doneAt !== null;
  const { draft, save, undo, isSaving, failure } = open;
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <SaveFailure of={failure} onKeepMine={save} onTakeTheirs={undo} />
      <div className="flex flex-wrap items-center justify-between gap-(--sp-2)">
        <Button variant="ghost" onClick={() => onDelete(task)}>
          {t('task.delete')}
        </Button>
        {draft.isDirty ? (
          <div className="flex gap-(--sp-2)">
            <Button variant="ghost" disabled={isSaving} onClick={undo}>
              {t('save.undo')}
            </Button>
            <Button loading={isSaving} onClick={save}>
              {t('save.changes')}
            </Button>
          </div>
        ) : (
          <Button
            variant={isDone ? 'secondary' : 'primary'}
            loading={isOut(task.id)}
            onClick={() => tick(task, !isDone)}
          >
            {isDone ? t('task.reopenIt') : t('task.finishIt')}
          </Button>
        )}
      </div>
    </div>
  );
}
