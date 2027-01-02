'use client';
import type { Lead } from '@raylinea/contracts';
import { useCompanyDays, useLeadActs } from '@raylinea/data/react';
import { LOST_NOTE_MAX, PUT_OFFS, type PutOff } from '@raylinea/domain';
import {
  Button,
  type ComboboxOption,
  DatePicker,
  Text,
  TextAct,
  Textarea,
  TimeField,
} from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, PersonPick, useDue, useSayFailure } from '../../shared';
import { useT } from '../words';

interface FollowUpPanelProps {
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

const typedOf = ({ followUp }: Lead): Typed => ({
  dueOn: followUp?.dueOn ?? null,
  dueTime: followUp?.dueTime ?? null,
  note: followUp?.note ?? '',
  who: followUp === null ? null : { value: followUp.assignee.id, label: followUp.assignee.name },
});

/** The next word with a customer: put off in one press, or set to a day of one's own. */
export function FollowUpPanel({ open, onClose, lead }: FollowUpPanelProps) {
  const t = useT();
  const days = useCompanyDays();
  const due = useDue();
  const sayFailure = useSayFailure();
  const { followUp, endFollowUp } = useLeadActs();
  const [typed, setTyped] = useState<Partial<Typed>>({});
  const saved = typedOf(lead);
  const value = { ...saved, ...typed };
  const at = lead.followUp;
  const set = (part: Partial<Typed>) => setTyped({ ...typed, ...part });
  const close = () => {
    setTyped({});
    followUp.clear();
    onClose();
  };
  const putOff = async (to: PutOff) => {
    if (sayFailure(await followUp.run({ id: lead.id, putOff: to }))) close();
  };
  const send = async () => {
    const answer = await followUp.run({
      id: lead.id,
      dueOn: value.dueOn ?? days?.today ?? '',
      dueTime: value.dueTime,
      note: value.note.trim() === '' ? null : value.note,
      ...(value.who === null ? {} : { assigneeId: value.who.value }),
    });
    if (answer.kind === 'done') close();
  };
  return (
    <FormPanel
      open={open}
      title={t('talk.followUpTitle')}
      isDirty={Object.keys(typed).length > 0}
      isOut={followUp.pending}
      failure={followUp.failure}
      act={t('talk.setDay')}
      onSend={() => void send()}
      onClose={close}
    >
      {at === null || at.dueOn === null ? null : (
        <Text color="secondary">
          {t('talk.nowOn', { day: due(at.dueOn, at.dueTime).said, who: at.assignee.name })}
        </Text>
      )}
      <div className="grid grid-cols-2 gap-(--sp-2)">
        {PUT_OFFS.map((to) => (
          <Button
            key={to}
            variant="secondary"
            disabled={followUp.pending}
            onClick={() => void putOff(to)}
          >
            {t(`putOff.${to}`)}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-(--sp-4) pt-(--sp-2)">
        <DatePicker
          label={t('field.dueOn')}
          value={value.dueOn ?? undefined}
          min={days?.today}
          onChange={(dueOn) => set({ dueOn })}
        />
        <TimeField
          label={t('field.dueTime')}
          value={value.dueTime}
          onChange={(dueTime) => set({ dueTime })}
        />
      </div>
      <Textarea
        label={t('talk.about')}
        rows={ROWS}
        value={value.note}
        maxLength={LOST_NOTE_MAX}
        onChange={(note) => set({ note })}
      />
      <PersonPick
        label={t('talk.whoCalls')}
        takes="lead"
        value={value.who}
        onChange={(who) => set({ who })}
      />
      {at === null ? null : (
        <span className="text-sm">
          <TextAct
            onPress={() =>
              void endFollowUp.run(lead.id).then((answer) => {
                if (sayFailure(answer)) close();
              })
            }
          >
            {t('talk.callOff')}
          </TextAct>
        </span>
      )}
    </FormPanel>
  );
}
