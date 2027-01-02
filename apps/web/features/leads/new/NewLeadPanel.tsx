'use client';
import { useDoubles, useLeadActs } from '@raylinea/data/react';
import { CUSTOMER_EMAIL_MAX, CUSTOMER_NAME_MAX } from '@raylinea/domain';
import { AnimatePresence, Input, PhoneField, Text, TextAct, Unfold } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, isCode, useGo } from '../../shared';
import { Doubles } from './Doubles';
import { MoreOfLead } from './MoreOfLead';
import { type NewLeadForm, useNewLead } from './use-new-lead';
import { useT } from './words';

interface NewLeadPanelProps {
  readonly open: boolean;
  /** The lead whose house the new one is like. */
  readonly like: string | null;
  readonly onClose: () => void;
}

/** Somebody asks for a plant: a name and a number are enough, and their page opens with the next step. */
export function NewLeadPanel({ open, like, onClose }: NewLeadPanelProps) {
  const t = useT();
  const go = useGo();
  const form = useNewLead(like);
  const { create } = useLeadActs();
  const [isMore, setMore] = useState(false);
  const { value, customer } = form;
  const doubles = useDoubles(
    customer === null
      ? {
          phone: value.phone === '' ? null : value.phone,
          email: value.email,
          address: { ...value.place.address },
        }
      : {},
  );
  const isHere = doubles.length > 0 || isCode(create.failure, 'IS_DOUBLE');
  const close = () => {
    form.clear();
    setMore(false);
    create.clear();
    onClose();
  };
  const send = async () => {
    if (!form.passes()) return;
    const answer = await create.run(form.request(isHere));
    if (answer.kind !== 'done') return;
    const { id, customer: made } = answer.output;
    close();
    go(`/customers/${made.id}?lead=${id}`, true);
  };
  return (
    <FormPanel
      open={open}
      title={like === null ? t('lead.new') : t('lead.newSimilar')}
      isDirty={form.draft.isDirty}
      isOut={create.pending}
      failure={isCode(create.failure, 'IS_DOUBLE') ? null : create.failure}
      act={isHere ? t('lead.saveAnyway') : t('lead.save')}
      onSend={() => void send()}
      onClose={close}
    >
      {like === null ? null : <Text color="secondary">{t('lead.similarWhat')}</Text>}
      {customer === null ? (
        <Person form={form} />
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-(--sp-4) gap-y-(--sp-1) text-sm">
          <Text variant="label">{t('lead.newFor', { name: customer.name })}</Text>
          <TextAct onPress={form.forSomebodyElse}>{t('lead.forSomebodyElse')}</TextAct>
        </div>
      )}
      <Doubles of={doubles} onDone={close} />
      <AnimatePresence initial={false}>
        {isMore ? (
          <Unfold key="more">
            <MoreOfLead form={form} />
          </Unfold>
        ) : null}
      </AnimatePresence>
      {isMore ? null : (
        <span className="text-sm">
          <TextAct onPress={() => setMore(true)}>{t('lead.more')}</TextAct>
        </span>
      )}
    </FormPanel>
  );
}

/** Whom to call, and where. One of the two ways is enough. */
function Person({ form }: { readonly form: NewLeadForm }) {
  const t = useT();
  const { value, check, draft } = form;
  return (
    <>
      <Input
        label={t('field.name')}
        value={value.name}
        maxLength={CUSTOMER_NAME_MAX}
        {...check.field('name', (name: string) => draft.set({ name }), true)}
      />
      <PhoneField
        label={t('field.phone')}
        value={value.phone}
        {...check.field('phone', (phone: string) => draft.set({ phone }))}
      />
      <Input
        label={t('field.email')}
        type="email"
        inputMode="email"
        value={value.email}
        maxLength={CUSTOMER_EMAIL_MAX}
        {...check.field('email', (email: string) => draft.set({ email }))}
      />
    </>
  );
}
