'use client';
import type { Me } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Button, SettingRow, Text } from '@raylinea/ui';
import { AppLink, useGo, useRoleName } from '../../shared';
import { useEnterCompany } from '../../shell';

/** Every company the person works in. One login opens all of them. */
export function Companies({ me }: { me: Me }) {
  const t = useT();
  const go = useGo();
  const roleName = useRoleName();
  const enter = useEnterCompany();
  return (
    <section>
      <Text as="h2" variant="heading">
        {t('me.companies')}
      </Text>
      {me.companies.map(({ id, name, role, isCurrent }) => (
        <SettingRow
          key={id}
          name={name}
          about={isCurrent ? t('me.companyHere', { role: roleName(role) }) : roleName(role)}
        >
          {isCurrent ? null : (
            <Button
              size="sm"
              variant="secondary"
              spokenName={t('me.companyOpenNamed', { name })}
              onClick={() => enter(id)}
            >
              {t('me.companyOpen')}
            </Button>
          )}
        </SettingRow>
      ))}
      <div className="flex flex-wrap items-center gap-x-(--sp-6) gap-y-(--sp-2) pt-(--sp-4) text-sm">
        <Button size="sm" variant="secondary" onClick={() => go('/new-company')}>
          {t('shell.anotherCompany')}
        </Button>
        {me.member?.isOwner === true ? (
          <AppLink href="/settings/data">
            {t('me.companyDelete', { company: me.company?.name ?? '' })}
          </AppLink>
        ) : null}
      </div>
    </section>
  );
}
