'use client';
import type { CompanyRegistration } from '@raylinea/contracts';
import { type MarketRules, useRegistrations } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Button, SettingRow, Text } from '@raylinea/ui';
import { useState } from 'react';
import { useMoment, useRegions } from '../../shared';
import { RegistrationPanel } from './RegistrationPanel';

/** Licences and entries: each with its state and its last day. One that is over leaves the papers by itself. */
export function Registrations({ rules }: { rules: MarketRules }) {
  const { t, marketWords } = useReader();
  const { dayOf } = useMoment();
  const { nameOf: regionOf } = useRegions();
  const read = useRegistrations();
  const [open, setOpen] = useState<CompanyRegistration | 'new' | null>(null);
  const [last, setLast] = useState<CompanyRegistration | 'new'>('new');
  const kinds = rules.pack.identity.registrations;
  if (kinds.length === 0 || read.kind !== 'ready') return null;
  const nameOf = (type: string) => {
    const kind = kinds.find((each) => each.type === type);
    return kind === undefined ? type : marketWords(kind.name, `market.${type}.name`);
  };
  const aboutOf = ({ number, region, issuer, validUntil }: CompanyRegistration) => {
    const isOver = rules.isOver({ validUntil });
    const day = validUntil === null ? null : dayOf(validUntil, 'inText');
    return [
      number,
      region === null ? null : regionOf(region),
      issuer,
      day === null
        ? null
        : isOver
          ? t('settings.licenceOver', { day })
          : t('settings.licenceUntil', { day }),
    ]
      .filter((part) => part !== null)
      .join(', ');
  };
  const show = (which: CompanyRegistration | 'new') => {
    setLast(which);
    setOpen(which);
  };
  return (
    <section aria-label={t('settings.licences')}>
      <div className="flex flex-wrap items-center justify-between gap-(--sp-2)">
        <Text as="h2" variant="heading">
          {t('settings.licences')}
        </Text>
        <Button size="sm" variant="secondary" onClick={() => show('new')}>
          {t('settings.licenceAdd')}
        </Button>
      </div>
      {read.value.length === 0 ? (
        <Text color="secondary">{t('settings.licencesNone')}</Text>
      ) : (
        read.value.map((each) => (
          <SettingRow key={each.id} name={nameOf(each.type)} about={aboutOf(each)}>
            <Button
              size="sm"
              variant="ghost"
              spokenName={t('me.changeOf', { name: `${nameOf(each.type)} ${each.number}` })}
              onClick={() => show(each)}
            >
              {t('me.change')}
            </Button>
          </SettingRow>
        ))
      )}
      <RegistrationPanel
        key={last === 'new' ? 'new' : `${last.id}:${last.version}`}
        saved={last === 'new' ? null : last}
        open={open !== null}
        onClose={() => setOpen(null)}
        rules={rules}
      />
    </section>
  );
}
