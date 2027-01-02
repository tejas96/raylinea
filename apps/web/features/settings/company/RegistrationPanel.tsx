'use client';
import type { CompanyRegistration } from '@raylinea/contracts';
import { type MarketRules, useRemoveRegistration, useSaveRegistration } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Combobox, DatePicker, Input, Select, TextAct, useToast } from '@raylinea/ui';
import { FormPanel, useRefusal, useRegions } from '../../shared';
import { type LicenceForm, useLicence } from './use-licence';

interface RegistrationPanelProps {
  readonly saved: CompanyRegistration | null;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly rules: MarketRules;
}

const NUMBER_MAX = 60;
const ISSUER_MAX = 120;

/** One licence: its kind, its number, the state that gave it, and its last day where it has one. */
export function RegistrationPanel({ saved, open, onClose, rules }: RegistrationPanelProps) {
  const { t } = useReader();
  const form = useLicence(saved, rules);
  const close = () => {
    onClose();
    form.clear();
  };
  const send = async (): Promise<void> => {
    if (await form.send()) close();
  };
  return (
    <FormPanel
      open={open}
      title={saved === null ? t('settings.licenceAdd') : t('settings.licenceChange')}
      act={saved === null ? t('settings.licenceAdd') : undefined}
      isDirty={form.isDirty}
      isOut={form.isOut}
      failure={form.failure}
      onSend={() => void send()}
      onClose={close}
    >
      {saved === null && form.kinds.length > 1 ? <KindField form={form} /> : null}
      <LicenceFields form={form} rules={rules} />
      {saved === null ? null : <RemoveLicence saved={saved} onGone={onClose} />}
    </FormPanel>
  );
}

function KindField({ form }: { readonly form: LicenceForm }) {
  const { t, marketWords } = useReader();
  const { typed, set, check, kinds } = form;
  return (
    <Select
      label={t('settings.licenceKind')}
      placeholder={t('settings.licenceKindChoose')}
      value={typed.type}
      onChange={(type) => {
        check.forget('type');
        set({ type });
      }}
      error={check.errorOf('type')}
      options={kinds.map(({ type, name }) => ({
        value: type,
        label: marketWords(name, `market.${type}.name`),
      }))}
    />
  );
}

/** Asked only once the kind is known: each has its own number, and some a state or a last day. */
function LicenceFields({
  form,
  rules,
}: {
  readonly form: LicenceForm;
  readonly rules: MarketRules;
}) {
  const { t, marketWords } = useReader();
  const { typed, set, check, kind } = form;
  if (kind === undefined) return null;
  const { type, format, issuer } = kind;
  return (
    <>
      {kind.isByRegion ? <RegionField form={form} rules={rules} /> : null}
      <Input
        label={t('settings.licenceNumber')}
        type="handle"
        maxLength={NUMBER_MAX}
        value={typed.number}
        {...check.field('number', (number: string) => set({ number }))}
        helper={marketWords(format, `market.${type}.format`)}
      />
      {issuer === null ? null : (
        <Input
          label={t('settings.mayBeEmpty', { name: marketWords(issuer, `market.${type}.issuer`) })}
          maxLength={ISSUER_MAX}
          value={typed.issuer}
          onChange={(given) => set({ issuer: given })}
        />
      )}
      {kind.ends ? (
        <DatePicker
          label={t('settings.licenceLastDay')}
          far
          value={typed.validUntil === '' ? undefined : typed.validUntil}
          onChange={(validUntil) => set({ validUntil })}
          helper={t('settings.licenceLastDayWhat')}
        />
      ) : null}
    </>
  );
}

function RegionField({ form, rules }: { readonly form: LicenceForm; readonly rules: MarketRules }) {
  const { t, marketWords } = useReader();
  const { options } = useRegions();
  const { typed, set, check } = form;
  const term = rules.term('region');
  return (
    <Combobox
      label={term === null ? t('field.address') : marketWords(term.label, term.name)}
      placeholder={t('settings.regionPlaceholder')}
      value={options.find(({ value }) => value === typed.region) ?? null}
      onChange={(region) => {
        check.forget('region');
        set({ region: region?.value ?? '' });
      }}
      error={check.errorOf('region')}
      options={options}
    />
  );
}

/** Gone at once, and back with one press: nobody is asked whether they are sure. */
function RemoveLicence({
  saved,
  onGone,
}: {
  readonly saved: CompanyRegistration;
  readonly onGone: () => void;
}) {
  const { t } = useReader();
  const say = useRefusal();
  const toast = useToast();
  const remove = useRemoveRegistration();
  const save = useSaveRegistration();
  const run = async (): Promise<void> => {
    const answer = await remove.run(saved.id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind !== 'done') return;
    onGone();
    const { type, number, region, issuer, validUntil } = saved;
    toast.say({
      tone: 'success',
      title: t('settings.licenceGone'),
      act: {
        label: t('save.undo'),
        onPress: () => void save.run({ type, number, region, issuer, validUntil }),
      },
    });
  };
  return (
    <span className="text-sm">
      <TextAct onPress={() => void run()}>{t('settings.licenceRemove')}</TextAct>
    </span>
  );
}
