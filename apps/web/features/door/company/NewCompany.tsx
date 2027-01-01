'use client';
import type { Me } from '@raylinea/contracts';
import { useCreateCompany, useLikelyMarket } from '@raylinea/data/react';
import { COMPANY_NAME_MAX } from '@raylinea/domain';
import { useReader, useRich } from '@raylinea/i18n/react';
import { Button, Input, Select, TextAct } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLink, Failure, useCheck, useSignOut } from '../../shared';
import { ForPerson } from '../DoorGate';
import { DoorPage } from '../DoorPage';
import { usePanel } from '../panel-context';
import { useMarketName } from '../use-market-name';
import { CountrySets } from './CountrySets';

export function NewCompany() {
  return <ForPerson at="/new-company">{(me) => <NewCompanyForm me={me} />}</ForPerson>;
}

function NewCompanyForm({ me }: { me: Me }) {
  const { t } = useReader();
  const nameOf = useMarketName();
  const { replace } = useRouter();
  const { markets, here } = useLikelyMarket();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const marketCode = chosen ?? here?.marketCode ?? null;
  const create = useCreateCompany();
  const check = useCheck<'name' | 'country'>();
  usePanel(name.trim() !== '' && marketCode !== null);

  const send = async (): Promise<void> => {
    if (marketCode === null) return;
    const answer = await create.run({ name: name.trim(), marketCode });
    if (answer.kind === 'done') replace('/');
  };

  return (
    <DoorPage
      title={t('door.company')}
      onSend={() => {
        const passes = check.passes([
          ['name', name.trim() === '' ? t('door.companyNameMissing') : null],
          ['country', marketCode === null ? t('door.countryMissing') : null],
        ]);
        if (passes) void send();
      }}
      other={<OtherWays me={me} />}
    >
      <Input
        label={t('door.companyName')}
        name="organization"
        autoComplete="organization"
        maxLength={COMPANY_NAME_MAX}
        value={name}
        {...check.field('name', setName, true)}
      />
      <div className="flex flex-col gap-(--sp-1)">
        <Select
          label={t('door.country')}
          value={marketCode ?? undefined}
          placeholder={t('door.chooseCountry')}
          {...check.field('country', setChosen)}
          options={markets.map((market) => ({ value: market.marketCode, label: nameOf(market) }))}
        />
        <CountrySets marketCode={marketCode} />
      </div>
      <Failure of={create.failure} />
      <Button submits size="lg" fullWidth loading={create.pending}>
        {t('door.openCompany')}
      </Button>
    </DoorPage>
  );
}

/** For somebody who did not mean to open a company: back to the ones they have, or out. */
function OtherWays({ me }: { me: Me }) {
  const { t } = useReader();
  const rich = useRich();
  const { signOut } = useSignOut();
  if (me.company !== null) return <AppLink href="/">{t('door.backToApp')}</AppLink>;
  if (me.companies.length > 0) {
    return <AppLink href="/choose-company">{t('door.backToCompanies')}</AppLink>;
  }
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <span>{t('door.invitedInstead')}</span>
      <span>
        {rich('door.notYou', {
          name: me.person.name,
          link: (words) => <TextAct onPress={signOut}>{words}</TextAct>,
        })}
      </span>
    </div>
  );
}
