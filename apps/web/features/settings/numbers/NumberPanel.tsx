'use client';
import type { NumberSeries } from '@raylinea/contracts';
import {
  type NumberForm,
  numberChangeOf,
  numberFormOf,
  useChangeNumberSeries,
  useNumberCheck,
} from '@raylinea/data/react';
import {
  NUMBER_DIGITS_MAX,
  NUMBER_PATTERN_MAX,
  NUMBER_RESTARTS,
  RUNNING_NUMBER_MAX,
} from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, NumberField, RadioGroup, Text } from '@raylinea/ui';
import { FormPanel, SaveFailure, useSavedForm } from '../../shared';
import { useNumberWords } from './use-number-words';

interface NumberPanelProps {
  readonly series: NumberSeries;
  readonly all: readonly NumberSeries[];
  readonly open: boolean;
  readonly onClose: () => void;
}

const LETTERS_MAX = NUMBER_PATTERN_MAX - '/{year}/{number}'.length;

/** How one kind of paper is numbered, under the number that would be printed next. */
export function NumberPanel({ series, all, open, onClose }: NumberPanelProps) {
  const t = useT();
  const { nameOf, problemOf } = useNumberWords();
  const change = useChangeNumberSeries();
  const check = useNumberCheck(series, all);
  const form = useSavedForm<NumberForm>({
    saved: numberFormOf(series),
    version: series.version,
    isFine: (value) => check(value).problem === null,
    change: {
      ...change,
      run: async ({ version, ...changes }) => {
        const sent = numberChangeOf(series, changes, version);
        return sent === null ? { kind: 'out' } : change.run(sent);
      },
    },
  });
  const { value, set, isDirty } = form;
  const checked = check(value);
  const { problem } = checked;
  const said = problemOf(checked, series);
  const send = async (): Promise<void> => {
    if (!isDirty || (await form.save())) onClose();
  };
  return (
    <FormPanel
      open={open}
      title={t('settings.numberOf', { name: nameOf(series.kind) })}
      isDirty={isDirty}
      isOut={form.isSaving}
      failure={form.failure}
      why={<SaveFailure of={form} by={series.updatedByName} />}
      onSend={() => void send()}
      onClose={onClose}
    >
      <div aria-live="polite" className="pb-(--sp-2)">
        <Text color="secondary">{t('settings.numberLooks')}</Text>
        <Text variant="title" as="p">
          {checked.preview}
        </Text>
      </div>
      <Input
        label={t('field.numberLetters')}
        maxLength={LETTERS_MAX}
        value={value.letters}
        onChange={(letters) => set({ letters })}
        helper={t('settings.lettersWhat')}
        error={problem === null || problem === 'numberGiven' ? undefined : said}
      />
      <RadioGroup
        label={t('field.numberSign')}
        value={value.sign}
        onChange={(sign) => set({ sign })}
        options={checked.bySign.map(({ sign, preview }) => ({
          value: sign,
          label: t('settings.numberLike', { number: preview }),
        }))}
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
          error={problem === 'numberGiven' ? said : undefined}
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
