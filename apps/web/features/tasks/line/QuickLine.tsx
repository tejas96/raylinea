'use client';
import type { NewTask, Task } from '@raylinea/contracts';
import { useTaskActs } from '@raylinea/data/react';
import { TASK_SECTIONS, TASK_TITLE_MAX } from '@raylinea/domain';
import { AnimatePresence, Button, Chip, Input, Unfold, useToast } from '@raylinea/ui';
import { type FormEvent, useState } from 'react';
import { Failure, useHold, useKept } from '../../shared';
import { useT } from '../words';
import { CannotSee } from './CannotSee';
import { LineDay } from './LineDay';
import { LinePerson } from './LinePerson';
import { useLineNote } from './use-line-note';
import { useTypedTask } from './use-typed-task';

interface QuickLineProps {
  /** Takes the keyboard as it opens: for a panel that was asked for. */
  readonly isAsked?: boolean;
  /** Opens the one just written, where all of it can be filled in. */
  readonly onOpen?: (id: string) => void;
  /** Whether a new one stands before the person's eyes now: else a message says where it went. */
  readonly isInView?: (task: Task) => Promise<boolean>;
  /** The record of the page that the line is on. The to-do belongs to it, unless that is pressed away. */
  readonly about?: NonNullable<NewTask['subject']> | null;
}

const KEEP_AS = 'task:new';
const KEPT = { isKept: true };

/**
 * **One line of text is a to-do.** "Call Ravi tomorrow at 4" sets the day and the time, which stand under
 * it and can be taken off. It is mine, unless somebody else is named or chosen.
 */
export function QuickLine({ isAsked = false, onOpen, isInView, about = null }: QuickLineProps) {
  const t = useT();
  const toast = useToast();
  const { create } = useTaskActs();
  const [line, setLine] = useState('');
  const keep = useKept(KEEP_AS, (before) => {
    if (typeof before === 'string') setLine(before);
  });
  const [isMissing, setMissing] = useState(false);
  const typed = useTypedTask(line);
  const note = useLineNote(typed);
  const [isLoose, setLoose] = useState(false);
  const subject = isLoose ? null : about;
  const isTyped = line.trim() !== '';
  useHold(isTyped, KEPT);

  const type = (next: string) => {
    setLine(next);
    keep(next.trim() === '' ? null : next);
    create.clear();
    setMissing(false);
    if (next.trim() === '') typed.forget();
  };
  const write = async (): Promise<void> => {
    const { title, dueOn, dueTime, person } = typed;
    const answer = await create.run({
      ...{ title, dueOn, dueTime, assigneeId: person?.value },
      ...(subject === null ? {} : { subject }),
    });
    if (answer.kind !== 'done') return;
    type('');
    const { id, section } = answer.output;
    if ((await isInView?.(answer.output)) === true) return;
    const named = TASK_SECTIONS.find((each) => each === section) ?? 'later';
    const landed = t('task.landed', { section: t(`taskSection.${named}`) });
    toast.say({
      tone: 'success',
      title: person === null ? landed : t('task.isGiven', { who: person.label }),
      message: t('task.named', { title }),
      act: onOpen === undefined ? undefined : { label: t('task.open'), onPress: () => onOpen(id) },
    });
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    setMissing(typed.title === '');
    if (typed.title !== '' && typed.over === 0) void write();
  };
  const wrong = () => {
    if (isMissing) return t('task.titleMissing');
    if (typed.over === 0) return undefined;
    return t('task.titleLong', { count: typed.title.length, most: TASK_TITLE_MAX });
  };

  return (
    <form noValidate method="post" onSubmit={send}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-(--sp-2)">
        <div>
          <Input
            label={t('task.write')}
            labelSpokenOnly
            placeholder={t('task.example')}
            value={line}
            onChange={type}
            error={wrong()}
            helper={note}
            focusRequest={isAsked ? 1 : undefined}
          />
        </div>
        <Button submits variant="secondary" size="md" loading={create.pending}>
          {t('task.add')}
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {isTyped ? (
          <Unfold>
            <div className="flex flex-wrap items-center gap-(--sp-2) pt-(--sp-2)">
              <LineDay typed={typed} />
              <LinePerson typed={typed} />
              {about === null ? null : (
                <Chip active={!isLoose} onClick={() => setLoose(!isLoose)}>
                  {t('task.forHere')}
                </Chip>
              )}
            </div>
            <div className="pt-(--sp-2) empty:hidden">
              <CannotSee subject={subject} person={typed.person} />
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
      <div className="has-[[data-slot=banner]]:pt-(--sp-2)">
        <Failure of={create.failure} />
      </div>
    </form>
  );
}
