'use client';
import { useCustomerActs, useMarketRules } from '@raylinea/data/react';
import { CONTACT_ROLE_MAX, CUSTOMER_EMAIL_MAX, CUSTOMER_NAME_MAX } from '@raylinea/domain';
import { Input, PhoneField, TextAct, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck, useSayFailure } from '../../shared';
import { isMail } from '../overview/use-customer-form';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

interface ContactPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** `null` for somebody new. */
  readonly contactId: string | null;
}

const NOBODY = { name: '', role: '', phone: '', email: '' };

/** Somebody else who speaks for the customer. */
export function ContactPanel({ open, onClose, contactId }: ContactPanelProps) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const rules = useMarketRules();
  const { customer } = useCustomerPage();
  const { addContact, changeContact, removeContact } = useCustomerActs();
  const check = useCheck<'name' | 'phone' | 'email'>();
  const [typed, setTyped] = useState<Partial<typeof NOBODY>>({});
  const saved = customer.contacts.find(({ id }) => id === contactId);
  const value = {
    name: saved?.name ?? '',
    role: saved?.role ?? '',
    phone: saved?.phone ?? '',
    email: saved?.email ?? '',
    ...typed,
  };
  const out = saved === undefined ? addContact : changeContact;
  const set = (part: Partial<typeof NOBODY>) => setTyped({ ...typed, ...part });
  const close = () => {
    setTyped({});
    addContact.clear();
    changeContact.clear();
    onClose();
  };
  const isFine = () =>
    check.passes([
      ['name', value.name.trim() === '' ? t('customer.nameMissing') : null],
      [
        'phone',
        value.phone !== '' && rules.kind === 'ready' && !rules.value.isPhone(value.phone)
          ? t('customer.phoneWrong')
          : null,
      ],
      ['email', value.email !== '' && !isMail(value.email) ? t('customer.emailWrong') : null],
    ]);
  const send = async () => {
    if (!isFine()) return;
    const fields = {
      name: value.name,
      role: value.role === '' ? null : value.role,
      phone: value.phone === '' ? null : value.phone,
      email: value.email === '' ? null : value.email,
    };
    const answer =
      saved === undefined
        ? await addContact.run({ id: customer.id, ...fields })
        : await changeContact.run({
            id: customer.id,
            contactId: saved.id,
            version: saved.version,
            ...fields,
          });
    if (answer.kind === 'done') close();
  };
  const remove = async () => {
    if (saved === undefined) return;
    if (!sayFailure(await removeContact.run({ id: customer.id, contactId: saved.id }))) return;
    close();
    toast.say({ tone: 'success', title: t('customer.contactGone', { name: saved.name }) });
  };
  return (
    <FormPanel
      open={open}
      title={saved === undefined ? t('customer.addSomebody') : t('customer.changeSomebody')}
      isDirty={Object.keys(typed).length > 0}
      isOut={out.pending}
      failure={out.failure}
      act={saved === undefined ? t('customer.addSomebody') : undefined}
      onSend={() => void send()}
      onClose={close}
    >
      <Input
        label={t('field.name')}
        value={value.name}
        maxLength={CUSTOMER_NAME_MAX}
        {...check.field('name', (name: string) => set({ name }), true)}
      />
      <Input
        label={t('customer.role')}
        placeholder={t('customer.rolePlaceholder')}
        value={value.role}
        maxLength={CONTACT_ROLE_MAX}
        onChange={(role) => set({ role })}
      />
      <PhoneField
        label={t('field.phone')}
        value={value.phone}
        {...check.field('phone', (phone: string) => set({ phone }))}
      />
      <Input
        label={t('field.email')}
        type="email"
        inputMode="email"
        value={value.email}
        maxLength={CUSTOMER_EMAIL_MAX}
        {...check.field('email', (email: string) => set({ email }))}
      />
      {saved === undefined ? null : (
        <span className="text-sm">
          <TextAct onPress={() => void remove()}>{t('customer.removeSomebody')}</TextAct>
        </span>
      )}
    </FormPanel>
  );
}
