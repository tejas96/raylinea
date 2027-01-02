'use client';
import { useTaskActs } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useState } from 'react';
import { useDue, useRefusal } from '../../shared';

/** As much of a to-do as an act on it needs: a line of the first page has no more. */
export interface TaskInHand {
  readonly id: string;
  readonly title: string;
  readonly dueOn: string | null;
  readonly dueTime?: string | null;
}

/** What one press does with a to-do. Each is done at once, and the message takes it back. */
export function useTaskDo() {
  const t = useT();
  const toast = useToast();
  const say = useRefusal();
  const due = useDue();
  const { setDone, move, change, remove } = useTaskActs();
  /** What was pressed, by to-do: the circle fills with the press, not with the answer. */
  const [pressed, setPressed] = useState<Readonly<Record<string, boolean>>>({});
  const refused = (error: unknown) => toast.say({ tone: 'danger', title: say(error) });
  const takeBack = (id: string) => setPressed(({ [id]: _, ...others }) => others);

  const tick = async (task: TaskInHand, isDone: boolean): Promise<void> => {
    if (setDone.isOut(task.id)) return;
    setPressed((before) => ({ ...before, [task.id]: isDone }));
    const answer = await setDone.run({ id: task.id, isDone });
    if (answer.kind !== 'done') takeBack(task.id);
    if (answer.kind === 'failed') refused(answer.error);
    if (answer.kind !== 'done') return;
    toast.say({
      id: task.id,
      tone: 'success',
      title: isDone ? t('task.isDone') : t('task.isOpen'),
      message: t('task.named', { title: task.title }),
      act: { label: t('save.undo'), onPress: () => void tick(task, !isDone) },
    });
  };
  /** A day that was taken off took its time along, so both come back. */
  const giveDayBack = async (task: TaskInHand, version: number): Promise<void> => {
    const { id, dueOn, dueTime = null } = task;
    const answer = await change.run({ id, version, dueOn, dueTime });
    if (answer.kind === 'failed') refused(answer.error);
  };
  const moveTo = async (task: TaskInHand, dueOn: string | null): Promise<void> => {
    const answer = await move.run({ id: task.id, dueOn });
    if (answer.kind === 'failed') refused(answer.error);
    if (answer.kind !== 'done') return;
    const before = task.dueOn;
    toast.say({
      id: task.id,
      tone: 'success',
      title:
        dueOn === null ? t('task.dayIsOff') : t('task.movedTo', { day: due(dueOn, null).said }),
      message: t('task.named', { title: task.title }),
      act:
        before === dueOn
          ? undefined
          : {
              label: t('save.undo'),
              onPress: () =>
                void (dueOn === null
                  ? giveDayBack(task, answer.output.version)
                  : moveTo({ ...task, dueOn }, before)),
            },
    });
  };
  const drop = async ({ id }: TaskInHand): Promise<boolean> => {
    const answer = await remove.run(id);
    if (answer.kind === 'failed') refused(answer.error);
    if (answer.kind !== 'done') return false;
    toast.say({ tone: 'success', title: t('task.isDeleted') });
    return true;
  };
  return {
    tick: (task: TaskInHand, isDone: boolean) => void tick(task, isDone),
    moveTo: (task: TaskInHand, dueOn: string | null) => void moveTo(task, dueOn),
    drop,
    /** How the circle stands: as it was pressed, until the list is read again and says the same. */
    isDone: (id: string, isSaved: boolean) => (pressed[id] === !isSaved ? !isSaved : isSaved),
    isTicking: (id: string) => setDone.pendingFor(id),
    isMoving: (id: string) => move.pendingFor(id),
  };
}
