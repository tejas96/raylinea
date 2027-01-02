'use client';
import type { Lead } from '@raylinea/contracts';
import { useAccess, useFinancing, useMoneyText } from '@raylinea/data/react';
import { LENDER_MAX } from '@raylinea/domain';
import { type Fact, FactList, Input, NumberField, Select, useFormat } from '@raylinea/ui';
import { PersonPick, SaveFailure, useAmount, useDealNames, useMoment } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { useOwnFacts, YesNo } from './OwnFacts';
import type { CustomerFormState } from './use-customer-form';
import { type SaleFormState, useSaleForm } from './use-sale-form';

interface SaleFactsProps {
  readonly lead: Lead;
  /** The question about the bank account is the person's, and is asked here beside how they pay. */
  readonly person: CustomerFormState;
}

const SIZE_DIGITS = 2;

/** What the sale is about: how big, worth how much, paid how, and who works on it. */
export function SaleFacts({ lead, person }: SaleFactsProps) {
  const t = useT();
  const { fact, setFact, customer } = useCustomerPage();
  const { can } = useAccess();
  const form = useSaleForm(lead);
  const names = useDealNames();
  const size = useSizeFacts(form);
  const pay = usePayFacts(form, person);
  const people = usePeopleFacts(form, can('lead.assign'));
  const { dayOf } = useMoment();
  const ownFacts = useOwnFacts(form, names.ownFields);
  const may = customer.mayChange && !lead.isDeleted;
  const facts: readonly Fact[] = [
    ...size,
    ...pay,
    {
      key: 'source',
      label: t('field.source'),
      value: form.value.source === 'unknown' ? null : names.source(form.value.source),
      field: (done) => (
        <Select
          label={t('field.source')}
          startsOpen
          value={form.value.source}
          onChange={(source) => {
            form.set({ source });
            done();
          }}
          options={names.choices
            .filter(({ list, isOff, key }) => list === 'source' && (!isOff || key === lead.source))
            .map(({ key }) => ({ value: key, label: names.source(key) }))}
        />
      ),
    },
    ...people,
    { key: 'arrived', label: t('customer.arrived'), value: dayOf(lead.arrivedAt) },
    ...ownFacts,
  ];
  return (
    <FactList
      title={t('customer.sale')}
      isWide
      facts={may ? facts : facts.map((each) => ({ ...each, field: undefined }))}
      at={fact}
      onAt={setFact}
      foot={<SaveFailure of={form} />}
    />
  );
}

function useSizeFacts(form: SaleFormState): readonly Fact[] {
  const t = useT();
  const format = useFormat();
  const write = useAmount();
  const { typedOf, keptOf } = useMoneyText();
  const { sizeKwp, valueAmount } = form.value;
  return [
    {
      key: 'size',
      label: t('field.sizeKwp'),
      value: sizeKwp === null ? null : format.withUnit(sizeKwp, 'kWp'),
      field: () => (
        <NumberField
          label={t('field.sizeKwp')}
          unit="kWp"
          min={0}
          precision={SIZE_DIGITS}
          commits="as-typed"
          value={sizeKwp ?? undefined}
          onCommit={(typed) => form.set({ sizeKwp: typed })}
          onClear={() => form.set({ sizeKwp: null })}
        />
      ),
    },
    {
      key: 'value',
      label: t('field.valueAmount'),
      value: valueAmount === null ? null : write(valueAmount),
      field: () => (
        <NumberField
          label={t('field.valueAmount')}
          currency
          min={0}
          commits="as-typed"
          value={valueAmount === null ? undefined : typedOf(valueAmount)}
          onCommit={(typed) => form.set({ valueAmount: keptOf(typed) })}
          onClear={() => form.set({ valueAmount: null })}
        />
      ),
    },
  ];
}

function usePayFacts(form: SaleFormState, person: CustomerFormState): readonly Fact[] {
  const t = useT();
  const names = useDealNames();
  const ways = useFinancing();
  const { customer } = useCustomerPage();
  const { pays, lender } = form.value;
  const isLent = pays !== null && ways.find(({ id }) => id === pays)?.hasLender === true;
  const linked = person.value.isAccountLinked;
  const pay: Fact = {
    key: 'pays',
    label: t('field.pays'),
    value: pays === null ? null : names.pays(pays),
    field: (done) => (
      <Select
        label={t('field.pays')}
        startsOpen
        value={pays ?? undefined}
        onChange={(way) => {
          form.set({ pays: way });
          done();
        }}
        options={ways.map(({ id }) => ({ value: id, label: names.pays(id) }))}
      />
    ),
  };
  const bank: Fact = {
    key: 'lender',
    label: t('field.lender'),
    value: lender,
    field: () => (
      <Input
        label={t('field.lender')}
        value={lender ?? ''}
        maxLength={LENDER_MAX}
        onChange={(typed) => form.set({ lender: typed === '' ? null : typed })}
      />
    ),
  };
  const link: Fact = {
    key: 'linked',
    label: t('field.isAccountLinked'),
    value: linked === null ? null : linked ? t('ownField.yes') : t('ownField.no'),
    field: (done) => (
      <YesNo
        label={t('field.isAccountLinked')}
        value={linked}
        onChange={(isAccountLinked) => {
          person.set({ isAccountLinked });
          done();
        }}
      />
    ),
  };
  return [pay, ...(isLent ? [bank] : []), ...(customer.names === null ? [] : [link])];
}

function usePeopleFacts(form: SaleFormState, mayAssign: boolean): readonly Fact[] {
  const t = useT();
  const { designer, partner } = form.value;
  const fact = (key: 'designer' | 'partner', person: typeof designer): Fact => ({
    key,
    label: t(`field.${key}`),
    value: person?.label ?? null,
    field: (done) => (
      <PersonPick
        label={t(`field.${key}`)}
        takes="lead"
        first={key === 'designer' ? 'designer' : undefined}
        isPartner={key === 'partner'}
        value={person}
        canClear
        startsOpen
        onChange={(next) => {
          form.set({ [key]: next });
          if (next !== null) done();
        }}
      />
    ),
  });
  const people = [fact('designer', designer), fact('partner', partner)];
  if (mayAssign) return people;
  return people.flatMap((each) => (each.value === null ? [] : [{ ...each, field: undefined }]));
}
