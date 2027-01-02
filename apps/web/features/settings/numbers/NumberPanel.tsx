'use client';
import type { NumberSeries } from '@raylinea/contracts';
import { useChangeNumberSeries, useNumberDraft } from '@raylinea/data/react';
import {
  NUMBER_DIGITS_MAX,
  NUMBER_PATTERN_MAX,
  NUMBER_RESTARTS,
  RUNNING_NUMBER_MAX,
} from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, NumberField, RadioGroup, Text, useToast } from '@raylinea/ui';
import { FormPanel } from '../../shared';

interface NumberPanelProps {
  readonly series: NumberSeries;
  readonly name: string;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The format of one kind of paper, over the number that would be printed next. */
export function NumberPanel({ series, name, open, onClose }: NumberPanelProps) {
  const t = useT();
  const toast = useToast();
  const change = useChangeNumberSeries();
  const { value, set, isDirty, problem, preview, change: changes } = useNumberDraft(series);
  const isPattern = problem !== null && problem !== 'numberGiven';
  const send = async (): Promise<void> => {
    if (problem !== null) return;
    const answer = isDirty && changes !== null ? await change.run(changes) : null;
    if (answer !== null && answer.kind !== 'done') return;
    onClose();
    if (answer !== null) toast.say({ tone: 'success', title: t('save.saved') });
  };
  return (
    <FormPanel
      open={open}
      title={t('settings.numberOf', { name })}
      isDirty={isDirty}
      isOut={change.pending}
      failure={change.failure}
      onSend={() => void send()}
      onClose={onClose}
    >
      <div aria-live="polite" className="pb-(--sp-2)">
        <Text color="secondary">{t('settings.numberLooks')}</Text>
        <Text variant="title" as="p">
          {preview}
        </Text>
      </div>
      <Input
        label={t('field.numberPattern')}
        type="handle"
        maxLength={NUMBER_PATTERN_MAX}
        value={value.pattern}
        onChange={(pattern) => set({ pattern })}
        helper={t('settings.patternWhat')}
        error={isPattern ? t(`numberProblem.${problem}`) : undefined}
      />
      <RadioGroup
        label={t('field.numberRestarts')}
        value={NUMBER_RESTARTS.find((each) => each === value.restarts) ?? null}
        onChange={(restarts) => set({ restarts })}
        options={NUMBER_RESTARTS.map((each) => ({
          value: each,
          label: t(`numberRestart.${each}`),
        }))}
      />
      <div className="grid grid-cols-2 gap-(--sp-4)">
        <NumberField
          label={t('field.nextNumber')}
          min={1}
          max={RUNNING_NUMBER_MAX}
          commits="as-typed"
          steppers={false}
          value={value.next}
          onCommit={(next) => set({ next })}
          error={
            problem === 'numberGiven'
              ? t('numberProblem.numberGiven', { lowest: series.lowestNext })
              : undefined
          }
        />
        <NumberField
          label={t('field.numberDigits')}
          min={1}
          max={NUMBER_DIGITS_MAX}
          commits="as-typed"
          value={value.digits}
          onCommit={(digits) => set({ digits })}
        />
      </div>
    </FormPanel>
  );
}
