'use client';
import type { OwnFieldRead } from '@raylinea/contracts';
import { useLeadListActs } from '@raylinea/data/react';
import { OWN_FIELD_KINDS, OWN_FIELD_NAME_MAX, type OwnFieldKind } from '@raylinea/domain';
import { Input, Select, Textarea } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel } from '../../shared';
import { useT } from './words';

interface OwnFieldPanelProps {
  /** `null` makes a new one. */
  readonly field: OwnFieldRead | null;
  readonly open: boolean;
  readonly onClose: () => void;
}

interface Typed {
  readonly name?: string;
  readonly kind?: OwnFieldKind;
  /** One choice on each line. */
  readonly options?: string;
}

const ROWS = 5;
const linesOf = (text: string) => [
  ...new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== ''),
  ),
];

/** One own field. Its kind is fixed once it is made, as leads hold values of it. */
export function OwnFieldPanel({ field, open, onClose }: OwnFieldPanelProps) {
  const t = useT();
  const { addOwnField, changeOwnField } = useLeadListActs();
  const [typed, setTyped] = useState<Typed>({});
  const [isAsked, setAsked] = useState(false);
  const act = field === null ? addOwnField : changeOwnField;
  const name = typed.name ?? field?.name ?? '';
  const kind = OWN_FIELD_KINDS.find((each) => each === field?.kind) ?? typed.kind ?? 'text';
  const options = typed.options ?? field?.options.join('\n') ?? '';
  const isMissing = name.trim() === '';
  const needsOptions = kind === 'choice' && linesOf(options).length === 0;
  const set = (part: Typed) => setTyped((now) => ({ ...now, ...part }));
  const close = () => {
    setTyped({});
    setAsked(false);
    act.clear();
    onClose();
  };
  const send = async () => {
    setAsked(true);
    if (isMissing || needsOptions) return;
    const sent = {
      name: name.trim(),
      ...(kind === 'choice' ? { options: linesOf(options) } : {}),
    };
    const answer =
      field === null
        ? await addOwnField.run({ ...sent, kind })
        : await changeOwnField.run({ id: field.id, version: field.version, ...sent });
    if (answer.kind === 'done') close();
  };
  return (
    <FormPanel
      open={open}
      title={field === null ? t('leadSet.newField') : t('leadSet.changeField')}
      isDirty={Object.keys(typed).length > 0}
      isOut={act.pending}
      failure={act.failure}
      act={field === null ? t('leadSet.addField') : undefined}
      onSend={() => void send()}
      onClose={close}
    >
      <Input
        label={t('settings.name')}
        maxLength={OWN_FIELD_NAME_MAX}
        value={name}
        onChange={(next) => set({ name: next })}
        error={isAsked && isMissing ? t('leadSet.nameMissing') : undefined}
      />
      {field === null ? (
        <Select
          label={t('leadSet.fieldKind')}
          value={kind}
          onChange={(next) => set({ kind: OWN_FIELD_KINDS.find((each) => each === next) })}
          options={OWN_FIELD_KINDS.map((each) => ({
            value: each,
            label: t(`leadSet.kind.${each}`),
          }))}
        />
      ) : null}
      {kind === 'choice' ? (
        <Textarea
          label={t('leadSet.options')}
          helper={t('leadSet.optionsWhat')}
          rows={ROWS}
          value={options}
          onChange={(next) => set({ options: next })}
          error={isAsked && needsOptions ? t('leadSet.optionsMissing') : undefined}
        />
      ) : null}
    </FormPanel>
  );
}
