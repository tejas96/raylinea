'use client';
import { CUSTOMER_EMAIL_MAX, CUSTOMER_NAME_MAX, CUSTOMER_TYPES } from '@raylinea/domain';
import { type Fact, FactList, Input, PhoneField, Select, TextAct, useFormat } from '@raylinea/ui';
import { Languages, SaveFailure, useDealNames, useLanguageName } from '../../shared';
import { useCustomerPage } from '../page-state';
import { noWayOf } from '../reach';
import { useReader } from '../words';
import type { CustomerFormState } from './use-customer-form';

/** Who they are and how they are reached. */
export function ContactFacts({ form }: { readonly form: CustomerFormState }) {
  const { t, language } = useReader();
  const format = useFormat();
  const names = useDealNames();
  const languageName = useLanguageName();
  const { customer, fact, setFact, open } = useCustomerPage();
  const { value, set, wrong, isResting } = form;
  const phoneError = (isWrong: boolean) =>
    isResting && isWrong ? t('customer.phoneWrong') : undefined;
  const may = customer.mayChange;
  const editable = (each: Fact): Fact => (may ? each : { ...each, field: undefined });
  const ways = new Intl.ListFormat(language, { type: 'conjunction' }).format(
    customer.channels.map((channel) => names.channel(channel)),
  );
  const facts: Fact[] = [
    editable({
      key: 'name',
      label: t('field.name'),
      value: value.name,
      field: () => (
        <Input
          label={t('field.name')}
          value={value.name}
          maxLength={CUSTOMER_NAME_MAX}
          onChange={(name) => set({ name })}
          error={isResting && wrong.name ? t('customer.nameMissing') : undefined}
        />
      ),
    }),
    editable({
      key: 'phone',
      label: t('field.phone'),
      value: value.phone === null ? null : <Figure of={format.phone(value.phone)} />,
      field: () => (
        <PhoneField
          label={t('field.phone')}
          value={value.phone ?? ''}
          onChange={(phone) => set({ phone: phone === '' ? null : phone })}
          error={phoneError(wrong.phone)}
        />
      ),
    }),
    editable({
      key: 'phone2',
      label: t('field.phone2'),
      value: value.phone2 === null ? null : <Figure of={format.phone(value.phone2)} />,
      field: () => (
        <PhoneField
          label={t('field.phone2')}
          value={value.phone2 ?? ''}
          onChange={(phone2) => set({ phone2: phone2 === '' ? null : phone2 })}
          error={phoneError(wrong.phone2)}
        />
      ),
    }),
    editable({
      key: 'email',
      label: t('field.email'),
      value: value.email,
      field: () => (
        <Input
          label={t('field.email')}
          type="email"
          inputMode="email"
          value={value.email ?? ''}
          maxLength={CUSTOMER_EMAIL_MAX}
          onChange={(email) => set({ email: email === '' ? null : email })}
          error={isResting && wrong.email ? t('customer.emailWrong') : undefined}
        />
      ),
    }),
    editable({
      key: 'type',
      label: t('field.type'),
      value: value.type === null ? null : names.type(value.type),
      field: (done) => (
        <Select
          label={t('field.type')}
          startsOpen
          value={value.type ?? undefined}
          onChange={(type) => {
            set({ type: CUSTOMER_TYPES.find((each) => each === type) ?? null });
            done();
          }}
          options={CUSTOMER_TYPES.map((each) => ({ value: each, label: names.type(each) }))}
        />
      ),
    }),
    editable({
      key: 'language',
      label: t('field.language'),
      value: value.language === null ? null : languageName(value.language),
      field: (done) => (
        <Languages
          label={t('field.language')}
          value={value.language}
          onChange={(language) => {
            set({ language });
            done();
          }}
        />
      ),
    }),
    {
      key: 'consent',
      label: t('customer.mayWeWrite'),
      value: customer.channels.length === 0 ? noWayOf(t, customer) : ways,
      onPress: () => open('consent'),
    },
  ];
  return (
    <FactList
      title={t('customer.contact')}
      facts={facts}
      at={fact}
      onAt={setFact}
      foot={<SaveFailure of={form} />}
      more={
        may ? (
          <span className="text-sm">
            <TextAct onPress={() => open('contact')}>{t('customer.addSomebody')}</TextAct>
          </span>
        ) : undefined
      }
    />
  );
}

/** Digits read from left to right in every language. */
const Figure = ({ of }: { readonly of: string }) => <span dir="ltr">{of}</span>;
