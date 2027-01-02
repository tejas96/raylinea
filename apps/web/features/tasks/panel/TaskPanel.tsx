'use client';
import { useT } from '@raylinea/i18n/react';
import { SidePanel, Text } from '@raylinea/ui';
import { useState } from 'react';
import { RecordHistory, useLeave } from '../../shared';
import { useTaskAsks } from '../list/use-task-asks';
import { Comment } from './Comment';
import { TaskFields } from './TaskFields';
import { TaskFoot } from './TaskFoot';
import { TaskOrigin } from './TaskOrigin';
import { type OpenTask, useOpenTask } from './use-open-task';

interface TaskPanelProps {
  /** The to-do in view; `null` while none is. */
  readonly id: string | null;
  readonly onClose: () => void;
}

/** One to-do beside the list: all of it can be changed, and everybody who sees it can write to it. */
export function TaskPanel({ id, onClose }: TaskPanelProps) {
  const [last, setLast] = useState(id);
  // The last one stays drawn while the panel goes out.
  if (id !== null && id !== last) setLast(id);
  return last === null ? null : (
    <Opened key={last} id={last} isOpen={id !== null} onClose={onClose} />
  );
}

interface OpenedProps {
  readonly id: string;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

function Opened({ id, isOpen, onClose }: OpenedProps) {
  const t = useT();
  const { leave } = useLeave();
  const open = useOpenTask(id);
  const { askDelete, asks } = useTaskAsks({ onDeleted: onClose });
  const { task } = open;
  return (
    <>
      <SidePanel
        open={isOpen}
        onClose={() => leave(onClose)}
        title={t('task.one')}
        footer={
          task === null || !task.mayChange ? undefined : (
            <TaskFoot open={open} task={task} onDelete={askDelete} />
          )
        }
      >
        {task === null ? <NotHere open={open} /> : <Body open={open} task={task} />}
      </SidePanel>
      {asks}
    </>
  );
}

function NotHere({ open }: { open: OpenTask }) {
  const t = useT();
  return open.isGone ? <Text color="secondary">{t('task.gone')}</Text> : null;
}

function Body({ open, task }: { open: OpenTask; task: NonNullable<OpenTask['task']> }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-(--sp-6)">
      {task.mayChange ? <TaskFields open={open} /> : <TaskOrigin task={task} isWhole />}
      {task.mayChange ? <TaskOrigin task={task} /> : null}
      <Comment id={task.id} />
      <div>
        <Text as="h3" variant="heading">
          {t('history.title')}
        </Text>
        <RecordHistory kind="task" id={task.id} />
      </div>
    </div>
  );
}
