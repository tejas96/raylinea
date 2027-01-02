'use client';
import type { Lead } from '@raylinea/contracts';
import { useCompanyDays, useKnownMe, useLeadActs, useNextWorkday } from '@raylinea/data/react';
import { LOST_NOTE_MAX } from '@raylinea/domain';
import { type ComboboxOption, DatePicker, TextAct, Textarea, TimeField } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, PersonPick, useSayFailure } from '../../shared';
import { useT } from '../words';

interface VisitPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly lead: Lead;
}

const ROWS = 2;

interface Typed {
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  readonly note: string;
  readonly who: ComboboxOption | null;
}

/** When somebody looks at the roof, and who. It becomes their to-do and stands on their day. */
export function VisitPanel({ open, onClose, lead }: VisitPanelProps) {
  const t = useT();
  const days = useCompanyDays();
  const nextWorkday = useNextWorkday();
  const me = useKnownMe();
  const sayFailure = useSayFailure();
  const { visit, dropVisit } = useLeadActs();
  const [typed, setTyped] = useState<Partial<Typed>>({});
  const at = lead.visit === null || lead.visit.isDone ? null : lead.visit;
  const face = at?.assignee ?? lead.owner;
  const value: Typed = {
    dueOn: at?.dueOn ?? null,
    dueTime: at?.dueTime ?? null,
    note: at?.note ?? '',
    who: face === null ? null : { value: face.id, label: face.name },
    ...typed,
  };
  const set = (part: Partial<Typed>) => setTyped({ ...typed, ...part });
  const close = () => {
    setTyped({});
    visit.clear();
    onClose();
  };
  const send = async () => {
    const who = value.who?.value ?? me?.member?.id;
    const answer = await visit.run({
      id: lead.id,
      dueOn: value.dueOn ?? nextWorkday ?? '',
      dueTime: value.dueTime,
      note: value.note.trim() === '' ? null : value.note,
      ...(who === undefined ? {} : { assigneeId: who }),
    });
    if (answer.kind === 'done') close();
  };
  return (
    <FormPanel
      open={open}
      title={at === null ? t('talk.visitPlan') : t('talk.visitMove')}
      isDirty={Object.keys(typed).length > 0}
      isOut={visit.pending}
      failure={visit.failure}
      act={at === null ? t('customer.planVisit') : t('talk.visitMove')}
      onSend={() => void send()}
      onClose={close}
    >
      <div className="grid grid-cols-2 gap-(--sp-4)">
        <DatePicker
          label={t('field.dueOn')}
          value={value.dueOn ?? nextWorkday ?? undefined}
          min={days?.today}
          onChange={(dueOn) => set({ dueOn })}
        />
        <TimeField
          label={t('field.dueTime')}
          value={value.dueTime}
          onChange={(dueTime) => set({ dueTime })}
        />
      </div>
      <PersonPick
        label={t('talk.whoGoes')}
        takes="lead"
        value={value.who}
        onChange={(who) => set({ who })}
      />
      <Textarea
        label={t('talk.visitNote')}
        rows={ROWS}
        value={value.note}
        maxLength={LOST_NOTE_MAX}
        onChange={(note) => set({ note })}
      />
      {at === null ? null : (
        <span className="text-sm">
          <TextAct
            onPress={() =>
              void dropVisit.run(lead.id).then((answer) => {
                if (sayFailure(answer)) close();
              })
            }
          >
            {t('talk.visitOff')}
          </TextAct>
        </span>
      )}
    </FormPanel>
  );
}
