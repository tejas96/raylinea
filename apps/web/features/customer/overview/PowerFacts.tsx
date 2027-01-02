'use client';
import type { Connection, Site } from '@raylinea/contracts';
import { useMoneyText, usePowerHelp } from '@raylinea/data/react';
import { ACCOUNT_NUMBER_MAX, type ConnectionFact, TARIFF_MAX } from '@raylinea/domain';
import {
  Combobox,
  type Fact,
  FactList,
  Input,
  MonthBars,
  NumberField,
  Select,
  useFormat,
} from '@raylinea/ui';
import { SaveFailure, useAmount } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { ConnectionMenu } from './ConnectionMenu';
import { UseField } from './UseField';
import { type PowerFormState, usePowerForm } from './use-power-form';

interface PowerFactsProps {
  readonly site: Site;
  readonly connection: Connection;
  /** The first one has the plain names, by which the next step opens them. */
  readonly isFirst: boolean;
}

const PHASES = ['1', '3'] as const;

/** One power connection: what it uses, what it costs, and what stands on the bill. */
export function PowerFacts({ site, connection, isFirst }: PowerFactsProps) {
  const t = useT();
  const help = usePowerHelp();
  const { customer, fact, setFact } = useCustomerPage();
  const form = usePowerForm(customer.id, connection);
  const use = useUseFact(form, connection);
  const bill = useBillFact(form);
  const onBill = useBillWords(form, site.address.region ?? null);
  if (help === null) return null;
  const facts = [use, bill, ...help.asks.map((ask) => onBill[ask])].map(
    (each): Fact => ({
      ...each,
      key: isFirst ? each.key : `${connection.id}:${each.key}`,
      field: customer.mayChange ? each.field : undefined,
    }),
  );
  return (
    <FactList
      title={isFirst ? t('customer.power') : t('customer.morePower')}
      facts={facts}
      at={fact}
      onAt={setFact}
      foot={<SaveFailure of={form} />}
      more={customer.mayChange ? <ConnectionMenu site={site} connection={connection} /> : undefined}
    />
  );
}

function useUseFact(form: PowerFormState, connection: Connection): Fact {
  const t = useT();
  const format = useFormat();
  const { useKind, useAmount: typed, useMonths } = form.value;
  const said = () => {
    if (useKind === 'twelveMonths') {
      if (useMonths === null) return null;
      return (
        <span className="flex flex-col gap-(--sp-2)">
          <MonthBars label={t('customer.byMonth')} values={useMonths} unit="kWh" />
          {connection.yearlyUse === null
            ? null
            : t('customer.inYear', { use: format.withUnit(connection.yearlyUse, 'kWh') })}
        </span>
      );
    }
    if (typed === null) return null;
    const use = format.withUnit(typed, 'kWh');
    return useKind === 'year' ? t('customer.inYear', { use }) : t('customer.inMonth', { use });
  };
  return {
    key: 'use',
    label: t('field.use'),
    value: said(),
    field: () => <UseField form={form} />,
  };
}

function useBillFact(form: PowerFormState): Fact {
  const t = useT();
  const write = useAmount();
  const { typedOf, keptOf } = useMoneyText();
  const { billAmount } = form.value;
  return {
    key: 'bill',
    label: t('field.billAmount'),
    value: billAmount === null ? null : t('customer.billOf', { amount: write(billAmount) }),
    field: () => (
      <NumberField
        label={t('field.billAmount')}
        currency
        min={0}
        commits="as-typed"
        value={billAmount === null ? undefined : typedOf(billAmount)}
        onCommit={(typed) => form.set({ billAmount: keptOf(typed) })}
        onClear={() => form.set({ billAmount: null })}
      />
    ),
  };
}

/** What a power bill says, by the names that the market asks for. */
function useBillWords(
  form: PowerFormState,
  region: string | null,
): Readonly<Record<ConnectionFact, Fact>> {
  const t = useT();
  const format = useFormat();
  const help = usePowerHelp();
  const { value, set } = form;
  const text = (key: 'accountNumber' | 'meterNumber' | 'tariff', most: number): Fact => ({
    key,
    label: t(`field.${key}`),
    value: value[key],
    field: () => (
      <Input
        label={t(`field.${key}`)}
        value={value[key] ?? ''}
        maxLength={most}
        onChange={(typed) => set({ [key]: typed === '' ? null : typed })}
      />
    ),
  });
  const companies = help?.gridCompanies(region) ?? [];
  return {
    gridCompany: {
      key: 'gridCompany',
      label: t('field.gridCompany'),
      value: value.gridCompany,
      field: (done) => (
        <Combobox
          label={t('field.gridCompany')}
          startsOpen={companies.length > 0}
          placeholder={t('customer.gridPlaceholder')}
          value={
            value.gridCompany === null
              ? null
              : { value: value.gridCompany, label: value.gridCompany }
          }
          onChange={(company) => {
            set({ gridCompany: company?.value ?? null });
            if (company !== null) done();
          }}
          options={companies.map((name) => ({ value: name, label: name }))}
          add={{
            label: (name) => t('customer.addGrid', { name }),
            onAdd: (name) => {
              set({ gridCompany: name });
              done();
            },
          }}
        />
      ),
    },
    accountNumber: text('accountNumber', ACCOUNT_NUMBER_MAX),
    meterNumber: text('meterNumber', ACCOUNT_NUMBER_MAX),
    tariff: text('tariff', TARIFF_MAX),
    phases: {
      key: 'phases',
      label: t('field.phases'),
      value: value.phases === null ? null : t('customer.phasesOf', { count: value.phases }),
      field: (done) => (
        <Select
          label={t('field.phases')}
          startsOpen
          value={value.phases === null ? undefined : String(value.phases)}
          onChange={(phases) => {
            set({ phases: Number(phases) });
            done();
          }}
          options={PHASES.map((each) => ({
            value: each,
            label: t('customer.phasesOf', { count: Number(each) }),
          }))}
        />
      ),
    },
    load: {
      key: 'load',
      label: t('field.loadKw'),
      value: value.loadKw === null ? null : format.withUnit(value.loadKw, 'kW'),
      field: () => (
        <NumberField
          label={t('field.loadKw')}
          unit="kW"
          min={0}
          precision={2}
          commits="as-typed"
          value={value.loadKw ?? undefined}
          onCommit={(loadKw) => set({ loadKw })}
          onClear={() => set({ loadKw: null })}
        />
      ),
    },
  };
}
