'use client';
import type { Member } from '@raylinea/contracts';
import {
  useAccess,
  useColleagues,
  useKnownMe,
  useTaskActs,
  useTaskLine,
} from '@raylinea/data/react';
import { TASK_TITLE_MAX } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { AnimatePresence, Button, Chip, Input, Menu, Unfold, useToast } from '@raylinea/ui';
import { type FormEvent, useState } from 'react';
import { Failure, useDue, useHold, useKept } from '../../shared';

interface QuickLineProps {
  /** Takes the keyboard as it opens: for a panel that was asked for. */
  readonly isAsked?: boolean;
  /** Opens the one just written, where all of it can be filled in. */
  readonly onOpen?: (id: string) => void;
}

const KEEP_AS = 'task:new';
const KEPT = { isKept: true };

/**
 * **One line of text is a to-do.** "Call Ravi tomorrow at 4" sets the day and the time, which stand under
 * it and can be taken off. It is mine, unless somebody else is chosen.
 */
export function QuickLine({ isAsked = false, onOpen }: QuickLineProps) {
  const { t, language } = useReader();
  const toast = useToast();
  const due = useDue();
  const { can } = useAccess();
  const { create } = useTaskActs();
  const kept = useKept<string>(KEEP_AS);
  const [line, setLine] = useState(kept.before ?? '');
  /** The person took the day off: the words that named it then belong to the title. */
  const [isPlain, setPlain] = useState(false);
  const [forWhom, setForWhom] = useState<Member | null>(null);
  const [isMissing, setMissing] = useState(false);
  const read = useTaskLine({
    language,
    before: t('task.line.before'),
    after: t('task.line.after'),
  });
  const typed = isPlain ? { title: line.trim(), dueOn: null, dueTime: null } : read(line);
  const isTyped = line.trim() !== '';
  useHold(isTyped, KEPT);

  const type = (next: string) => {
    setLine(next);
    kept.keep(next.trim() === '' ? null : next);
    create.clear();
    setMissing(false);
    if (next.trim() === '') setPlain(false);
  };
  const write = async (): Promise<void> => {
    const { title, dueOn, dueTime } = typed;
    const answer = await create.run({ title, dueOn, dueTime, assigneeId: forWhom?.id });
    if (answer.kind !== 'done') return;
    type('');
    setForWhom(null);
    const { id } = answer.output;
    toast.say({
      tone: 'success',
      title: forWhom === null ? t('task.isWritten') : t('task.isGiven', { who: forWhom.name }),
      message: t('task.named', { title }),
      act: onOpen === undefined ? undefined : { label: t('task.open'), onPress: () => onOpen(id) },
    });
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    setMissing(typed.title === '');
    if (typed.title !== '') void write();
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
            maxLength={TASK_TITLE_MAX}
            onChange={type}
            error={isMissing ? t('task.titleMissing') : undefined}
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
              {typed.dueOn === null ? null : (
                <Chip active onClick={() => setPlain(true)}>
                  {due(typed.dueOn, typed.dueTime).said}
                </Chip>
              )}
              {can('task.give') ? <ForWhom value={forWhom} onChange={setForWhom} /> : null}
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
      <Failure of={create.failure} />
    </form>
  );
}

interface ForWhomProps {
  readonly value: Member | null;
  readonly onChange: (member: Member | null) => void;
}

function ForWhom({ value, onChange }: ForWhomProps) {
  const { t } = useReader();
  const me = useKnownMe()?.member?.id;
  const people = useColleagues();
  const others =
    people.kind === 'ready' ? people.value.filter(({ id, isOn }) => isOn && id !== me) : [];
  if (others.length === 0) return null;
  return (
    <Menu
      align="start"
      selection="single"
      label={t('task.forWhom')}
      items={[
        {
          key: 'me',
          label: t('task.forMe'),
          selected: value === null,
          onSelect: () => onChange(null),
        },
        ...others.map((person) => ({
          key: person.id,
          name: person.name,
          selected: person.id === value?.id,
          onSelect: () => onChange(person),
        })),
      ]}
      trigger={(opener) => (
        <Button size="sm" variant="ghost" opener={opener}>
          {value === null ? t('task.forMe') : t('task.forPerson', { who: value.name })}
        </Button>
      )}
    />
  );
}
