'use client';
import type { MarketChoice, Me } from '@raylinea/contracts';
import { useCountries, useCreateCompany } from '@raylinea/data/react';
import { COMPANY_NAME_MAX } from '@raylinea/domain';
import { useReader, useRich } from '@raylinea/i18n/react';
import { Button, Input, TextAct } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLink, CountryChoice, Failure, useCheck, useSignOut } from '../../shared';
import { ClosedPlaces } from '../ClosedPlaces';
import { ForPerson } from '../DoorGate';
import { DoorPage } from '../DoorPage';
import { usePanel } from '../panel-context';
import { CountrySets } from './CountrySets';

export function NewCompany() {
  return <ForPerson at="/new-company">{(me) => <Opened me={me} />}</ForPerson>;
}

/** Whose companies are all closed to them reads that first, before they are asked to open their own. */
function Opened({ me }: { me: Me }) {
  const { t } = useReader();
  const [isMaking, setMaking] = useState(false);
  const isShut = me.companies.length === 0 && me.closedPlaces.length > 0;
  if (!isShut || isMaking) return <NewCompanyForm me={me} />;
  return (
    <DoorPage title={t('door.closed')} other={<NotYou me={me} />}>
      <ClosedPlaces me={me} />
      <div>
        <Button variant="secondary" onClick={() => setMaking(true)}>
          {t('door.makeCompany')}
        </Button>
      </div>
    </DoorPage>
  );
}

function NotYou({ me }: { me: Me }) {
  const rich = useRich();
  const { signOut } = useSignOut();
  return (
    <span>
      {rich('door.notYou', {
        name: me.person.name,
        link: (words) => <TextAct onPress={signOut}>{words}</TextAct>,
      })}
    </span>
  );
}

function NewCompanyForm({ me }: { me: Me }) {
  const { t } = useReader();
  const { replace } = useRouter();
  const countries = useCountries();
  const { here, startIn } = countries;
  const [name, setName] = useState('');
  // Emptied by hand it stays empty, and the guess does not come back.
  const [chosen, setChosen] = useState<MarketChoice | null | undefined>(undefined);
  const choice = chosen === undefined && here !== null ? startIn(here.code) : (chosen ?? null);
  const create = useCreateCompany();
  const check = useCheck<'name' | 'country'>();
  usePanel(name.trim() !== '' && choice !== null);

  const send = async (): Promise<void> => {
    if (choice === null) return;
    const answer = await create.run({ ...choice, name: name.trim() });
    if (answer.kind === 'done') replace('/');
  };

  return (
    <DoorPage
      title={t('door.company')}
      onSend={() => {
        const passes = check.passes([
          ['name', name.trim() === '' ? t('door.companyNameMissing') : null],
          ['country', choice === null ? t('door.countryMissing') : null],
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
        <CountryChoice
          label={t('door.country')}
          countries={countries}
          value={choice}
          {...check.field('country', setChosen)}
        />
        {choice?.own === undefined ? <CountrySets marketCode={choice?.marketCode ?? null} /> : null}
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
  if (me.company !== null) return <AppLink href="/">{t('door.backToApp')}</AppLink>;
  if (me.companies.length > 0) {
    return <AppLink href="/choose-company">{t('door.backToCompanies')}</AppLink>;
  }
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <span>{t('door.invitedInstead')}</span>
      <NotYou me={me} />
    </div>
  );
}
