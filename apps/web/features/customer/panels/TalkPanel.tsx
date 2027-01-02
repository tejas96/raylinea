'use client';
import type { Lead } from '@raylinea/contracts';
import { talkResults, useCompanyDays, useCustomer, useLeadActs } from '@raylinea/data/react';
import { TALK_NOTE_MAX, type TalkKind, type TalkResult } from '@raylinea/domain';
import {
  Button,
  DatePicker,
  SidePanel,
  Text,
  TextAct,
  Textarea,
  TextLink,
  TimeField,
  Unfold,
  useFormat,
} from '@raylinea/ui';
import { type KeyboardEvent, useState } from 'react';
import { Failure, useDealNames, useHold, useLeave } from '../../shared';
import { useT } from '../words';
import { type ChosenDay, NextDay } from './NextDay';

interface TalkPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly lead: Lead;
  readonly kind: Extract<TalkKind, 'call' | 'visit'>;
  /** They do not want it: why is asked while it is known. */
  readonly onLost: () => void;
}

/** What the keyboard saves with Ctrl and Enter: the usual end of each. */
const USUAL: Readonly<Record<TalkPanelProps['kind'], TalkResult>> = {
  call: 'talked',
  visit: 'done',
};
const ROWS = 3;

/**
 * **How a call or a visit went.** What was said and the next day come first, both as one likes; the press
 * on how it went saves all of it. So a call that nobody answered is one press.
 */
export function TalkPanel({ open, onClose, lead, kind, onLost }: TalkPanelProps) {
  const t = useT();
  const names = useDealNames();
  const { leave } = useLeave();
  const { talk } = useLeadActs();
  const form = useTalkForm();
  const { note, next, earlier } = form;
  const isDirty = note !== '' || next !== null || earlier !== null;
  useHold(open && isDirty);
  const close = () => {
    talk.clear();
    onClose();
  };
  const save = async (result: TalkResult) => {
    const answer = await talk.run({
      ...{ id: lead.id, kind, result },
      channel: kind === 'call' ? 'call' : null,
      note: note.trim() === '' ? null : note,
      next,
      ...form.at(),
    });
    if (answer.kind !== 'done') return;
    form.reset();
    onClose();
    if (result === 'notInterested') onLost();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || talk.pending) return;
    event.preventDefault();
    void save(USUAL[kind]);
  };
  return (
    <SidePanel
      open={open}
      onClose={() => leave(close)}
      title={kind === 'call' ? t('talk.callTitle') : t('talk.visitTitle')}
      subtitle={kind === 'call' ? undefined : t('talk.visitWhat')}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: one key for the whole form */}
      <div onKeyDown={onKey} className="flex flex-col gap-(--sp-6)">
        {kind === 'call' ? <Numbers of={lead.customer.id} /> : null}
        <Textarea
          label={t('talk.note')}
          rows={ROWS}
          value={note}
          maxLength={TALK_NOTE_MAX}
          onChange={form.setNote}
        />
        <NextDay value={next} onChange={form.setNext} />
        <Earlier form={form} />
        <fieldset className="flex flex-col gap-(--sp-2)">
          <legend className="mb-(--sp-2)">
            <Text variant="field-label">{t('talk.howWas')}</Text>
          </legend>
          {talkResults(kind).map((result) => (
            <Button
              key={result}
              variant={result === USUAL[kind] ? 'primary' : 'secondary'}
              fullWidth
              disabled={talk.pending}
              loading={talk.pending && form.sent === result}
              onClick={() => {
                form.setSent(result);
                void save(result);
              }}
            >
              {t('talk.saveAs', { result: names.result(result) })}
            </Button>
          ))}
          <Failure of={talk.failure} />
        </fieldset>
      </div>
    </SidePanel>
  );
}

/** What is typed of one talk. Nothing is set that nobody set. */
function useTalkForm() {
  const days = useCompanyDays();
  const [note, setNote] = useState('');
  const [next, setNext] = useState<ChosenDay | null>(null);
  const [earlier, setEarlier] = useState<ChosenDay | null>(null);
  const [sent, setSent] = useState<TalkResult | null>(null);
  return {
    ...{ note, setNote, next, setNext, earlier, setEarlier, sent, setSent, days },
    at: () =>
      earlier === null || earlier.dueTime === null || days === null
        ? {}
        : { at: days.instantOf(earlier.dueOn, earlier.dueTime) },
    reset: () => {
      setNote('');
      setNext(null);
      setEarlier(null);
    },
  };
}

/** The numbers to ring, in case the phone did not: on a computer nobody hears it. */
function Numbers({ of }: { readonly of: string }) {
  const t = useT();
  const format = useFormat();
  const read = useCustomer(of);
  if (read.kind !== 'ready') return null;
  const customer = read.value;
  const people = [
    { key: 'first', name: customer.name, phone: customer.phone },
    { key: 'second', name: t('talk.second'), phone: customer.phone2 },
    ...customer.contacts.map(({ id, name, phone }) => ({ key: id, name, phone })),
  ];
  return (
    <ul className="flex flex-col gap-(--sp-1) text-sm">
      {people.map(({ key, name, phone }) =>
        phone === null ? null : (
          <li key={key} className="flex flex-wrap justify-between gap-x-(--sp-4)">
            <span className="wrap-anywhere text-muted-foreground">{name}</span>
            <span dir="ltr">
              <TextLink href={`tel:${phone}`}>{format.phone(phone)}</TextLink>
            </span>
          </li>
        ),
      )}
    </ul>
  );
}

/** A talk of yesterday that is written down today. */
function Earlier({ form }: { readonly form: ReturnType<typeof useTalkForm> }) {
  const t = useT();
  const { earlier, setEarlier, days } = form;
  if (days === null) return null;
  if (earlier === null) {
    return (
      <span className="text-sm">
        <TextAct onPress={() => setEarlier({ dueOn: days.today, dueTime: days.clock() })}>
          {t('talk.earlier')}
        </TextAct>
      </span>
    );
  }
  return (
    <Unfold>
      <div className="grid grid-cols-2 gap-(--sp-4)">
        <DatePicker
          label={t('talk.day')}
          value={earlier.dueOn}
          max={days.today}
          onChange={(dueOn) => setEarlier({ ...earlier, dueOn })}
        />
        <TimeField
          label={t('field.dueTime')}
          value={earlier.dueTime}
          onChange={(dueTime) => setEarlier({ ...earlier, dueTime })}
        />
      </div>
    </Unfold>
  );
}
