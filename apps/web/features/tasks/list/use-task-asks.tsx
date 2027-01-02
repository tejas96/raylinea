'use client';
import { useT } from '@raylinea/i18n/react';
import { Calendar, ConfirmDialog, Dialog } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { type TaskInHand, useTaskDo } from './use-task-do';

interface TaskAsks {
  /** *Another day*: a calendar, where one press moves it. */
  readonly askDay: (task: TaskInHand) => void;
  readonly askDelete: (task: TaskInHand) => void;
  /** Both asks. Draw it once, beside the lists. */
  readonly asks: ReactNode;
}

/** The two things about a to-do that need an answer first. */
export function useTaskAsks({ onDeleted }: { readonly onDeleted?: () => void } = {}): TaskAsks {
  const t = useT();
  const { moveTo, drop } = useTaskDo();
  const [moving, setMoving] = useState<TaskInHand | null>(null);
  const [dropping, setDropping] = useState<TaskInHand | null>(null);
  const dropNow = async (task: TaskInHand): Promise<void> => {
    setDropping(null);
    if (await drop(task)) onDeleted?.();
  };
  return {
    askDay: setMoving,
    askDelete: setDropping,
    asks: (
      <>
        <Dialog open={moving !== null} onClose={() => setMoving(null)} title={t('task.whichDay')}>
          <Calendar
            value={moving?.dueOn ?? undefined}
            onChange={(day) => {
              if (moving !== null) moveTo(moving, day);
              setMoving(null);
            }}
          />
        </Dialog>
        <ConfirmDialog
          open={dropping !== null}
          title={t('task.deleteAsk')}
          body={t('task.deleteWhat', { title: dropping?.title ?? '' })}
          confirm={t('task.delete')}
          cancel={t('task.keep')}
          onCancel={() => setDropping(null)}
          onConfirm={() => {
            if (dropping !== null) void dropNow(dropping);
          }}
        />
      </>
    ),
  };
}
