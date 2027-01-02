'use client';
import { useKnownMe } from '@raylinea/data/react';
import { FailedRead, SidePanel, Text } from '@raylinea/ui';
import { useRef, useState } from 'react';
import { RecordHistory, useLeave } from '../../shared';
import { useTaskAsks } from '../list/use-task-asks';
import { isOfLead } from '../use-named-task';
import { useT } from '../words';
import { AboutField } from './AboutField';
import { Comment } from './Comment';
import { GiveBack } from './GiveBack';
import { TaskFields } from './TaskFields';
import { TaskFiles } from './TaskFiles';
import { TaskFoot } from './TaskFoot';
import { TaskOrigin } from './TaskOrigin';
import { TaskTitle } from './TaskTitle';
import { TellPerson } from './TellPerson';
import { type OpenTask, useOpenTask } from './use-open-task';

interface TaskPanelProps {
  readonly open: boolean;
  /** The to-do in view; `null` while none is. */
  readonly id: string | null;
  readonly onClose: () => void;
}

/** One to-do beside the list: all of it can be changed, and everybody who sees it can write to it. */
export function TaskPanel({ open, id, onClose }: TaskPanelProps) {
  const [last, setLast] = useState(id);
  // The last one stays drawn while the panel goes out.
  if (id !== null && id !== last) setLast(id);
  return last === null ? null : <Opened key={last} id={last} isOpen={open} onClose={onClose} />;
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
  const [isGivingBack, setGivingBack] = useState(false);
  const { task } = open;
  return (
    <>
      <SidePanel
        open={isOpen}
        onClose={() => leave(onClose)}
        title={t('task.one')}
        head={task === null ? undefined : <TaskTitle open={open} task={task} />}
        footer={
          task === null || !task.mayChange ? undefined : (
            <TaskFoot
              open={open}
              task={task}
              onDelete={askDelete}
              onGiveBack={() => setGivingBack(true)}
            />
          )
        }
      >
        {task === null ? <NotHere open={open} /> : <Body open={open} task={task} />}
      </SidePanel>
      {asks}
      {task === null ? null : (
        <GiveBack
          task={task}
          open={isGivingBack}
          onClose={() => setGivingBack(false)}
          onGone={onClose}
        />
      )}
    </>
  );
}

function NotHere({ open: { missing } }: { open: OpenTask }) {
  const t = useT();
  const place = useRef<HTMLDivElement>(null);
  if (missing === null) return null;
  return (
    <div ref={place} tabIndex={-1}>
      {missing.failure === 'gone' ? (
        <Text color="secondary">{t('task.gone')}</Text>
      ) : (
        <FailedRead
          title={t('list.failed')}
          failure={missing.failure}
          onRetry={missing.retry}
          focusAfter={place}
        />
      )}
    </div>
  );
}

function Body({ open, task }: { open: OpenTask; task: NonNullable<OpenTask['task']> }) {
  const t = useT();
  const me = useKnownMe()?.member?.id;
  const isGiven = task.giver?.id === me && task.assignee.id !== me && task.doneAt === null;
  return (
    <div className="flex flex-col gap-(--sp-6)">
      {task.mayChange ? <TaskFields open={open} /> : <ToRead task={task} />}
      {task.mayChange && !isOfLead(task) ? (
        <AboutField open={open} />
      ) : (
        <TaskOrigin subject={task.subject} />
      )}
      {isGiven ? <TellPerson task={task} /> : null}
      <TaskFiles task={task} />
      <Comment id={task.id} />
      <div className="flex flex-col gap-(--sp-2)">
        <Text as="h3" variant="heading">
          {t('history.title')}
        </Text>
        <RecordHistory kind="task" id={task.id} />
      </div>
    </div>
  );
}

/** For a person who may only read it. */
function ToRead({ task: { note, assignee } }: { task: NonNullable<OpenTask['task']> }) {
  const t = useT();
  return (
    <>
      {note === null ? null : <Text>{note}</Text>}
      <Text color="secondary">{t('task.forPerson', { who: assignee.name })}</Text>
    </>
  );
}
