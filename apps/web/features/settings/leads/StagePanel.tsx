'use client';
import type { LeadStage } from '@raylinea/contracts';
import { useLeadSetUpActs } from '@raylinea/data/react';
import { STAGE_DAYS_MAX, STAGE_NAME_MAX, STAGE_TONES, type StageTone } from '@raylinea/domain';
import { Input, NumberField, Select, Text } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useDealNames } from '../../shared';
import { useT } from './words';

interface StagePanelProps {
  readonly boardId: string;
  /** `null` makes a new one in `phase`. */
  readonly stage: LeadStage | null;
  readonly phase: string | undefined;
  readonly open: boolean;
  readonly onClose: () => void;
}

interface Typed {
  readonly name?: string;
  readonly usualDays?: number | null;
  readonly tone?: StageTone;
}

/** A colour has a meaning on every screen; the orange one is kept for a plant that runs. */
const TONES = STAGE_TONES.filter((each) => each !== 'accent');
const OPEN_PHASES = ['enquiry', 'visit', 'offer'] as const;

/** What a stage is called here, how long a lead usually stays, and its colour on the board. */
export function StagePanel({ boardId, stage, phase, open, onClose }: StagePanelProps) {
  const t = useT();
  const names = useDealNames();
  const { addStage, changeStage } = useLeadSetUpActs();
  const [typed, setTyped] = useState<Typed>({});
  const [isAsked, setAsked] = useState(false);
  const act = stage === null ? addStage : changeStage;
  const name = typed.name ?? (stage === null ? '' : names.stage(stage));
  const days = typed.usualDays === undefined ? stage?.usualDays : typed.usualDays;
  const tone = typed.tone ?? TONES.find((each) => each === stage?.tone) ?? 'neutral';
  const isEnd = phase === 'closed';
  const isMissing = name.trim() === '';
  const set = (part: Typed) => setTyped((now) => ({ ...now, ...part }));
  const close = () => {
    setTyped({});
    setAsked(false);
    act.clear();
    onClose();
  };
  const send = async () => {
    setAsked(true);
    if (isMissing) return;
    const into = OPEN_PHASES.find((each) => each === phase);
    const answer =
      stage !== null
        ? await changeStage.run({ id: stage.id, version: stage.version, ...typed })
        : into === undefined
          ? null
          : await addStage.run({ boardId, phase: into, ...typed, name: name.trim() });
    if (answer?.kind === 'done') close();
  };
  return (
    <FormPanel
      open={open}
      title={stage === null ? t('leadSet.newStage') : t('leadSet.changeStage')}
      isDirty={Object.keys(typed).length > 0}
      isOut={act.pending}
      failure={act.failure}
      act={stage === null ? t('leadSet.addStage') : undefined}
      onSend={() => void send()}
      onClose={close}
    >
      <Input
        label={t('settings.name')}
        maxLength={STAGE_NAME_MAX}
        value={name}
        onChange={(next) => set({ name: next })}
        error={isAsked && isMissing ? t('leadSet.nameMissing') : undefined}
      />
      {isEnd ? null : (
        <NumberField
          label={t('leadSet.usualDays')}
          hint={t('leadSet.usualDaysWhat')}
          min={1}
          max={STAGE_DAYS_MAX}
          commits="as-typed"
          value={days ?? undefined}
          onCommit={(usualDays) => set({ usualDays })}
          onClear={() => set({ usualDays: null })}
        />
      )}
      <Select
        label={t('leadSet.colour')}
        value={tone}
        onChange={(next) => set({ tone: TONES.find((each) => each === next) ?? 'neutral' })}
        options={TONES.map((each) => ({ value: each, label: t(`leadSet.tone.${each}`) }))}
      />
      {stage !== null && !isEnd && stage.meaning !== null ? (
        <Text variant="caption" color="secondary">
          {t('leadSet.keepsMeaning')}
        </Text>
      ) : null}
    </FormPanel>
  );
}
