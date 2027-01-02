'use client';
import type { Role } from '@raylinea/contracts';
import { useRoles } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Button, PageHead, ReadFrame, SettingRow, Text, TextLink } from '@raylinea/ui';
import { useState } from 'react';
import { useGo, useRoleName } from '../../shared';
import type { SettingsPartProps } from '../part-props';
import { NewRole } from './NewRole';
import { RolePage } from './RolePage';
import { useRoleAbout } from './use-role-words';

/** Every role with what it is for, or one of them open. */
export function RolesPart({ path: [id] }: SettingsPartProps) {
  const { t } = useReader();
  const roles = useRoles();
  return (
    <ReadFrame read={roles} isNone={() => false} empty={null} failed={t('settings.failed')}>
      {(all) => {
        if (all === null) return null;
        return id === undefined ? <RoleList roles={all} /> : <RolePage id={id} roles={all} />;
      }}
    </ReadFrame>
  );
}

function RoleList({ roles }: { roles: readonly Role[] }) {
  const { t } = useReader();
  const go = useGo();
  const roleName = useRoleName();
  const aboutOf = useRoleAbout();
  const [isNew, setNew] = useState(false);
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <div>
        <PageHead
          title={t('settings.roles')}
          lead={t('roles.lead')}
          act={<Button onClick={() => setNew(true)}>{t('roles.new')}</Button>}
        />
        {roles.map((role) => {
          const href = `/settings/roles/${role.id}`;
          const about = role.isReady
            ? aboutOf(role.preset)
            : t('roles.madeFrom', { role: roleName({ ...role, name: null }) });
          return (
            <SettingRow
              key={role.id}
              name={
                <TextLink href={href} onNavigate={go} tone="ink">
                  {roleName(role)}
                </TextLink>
              }
              about={about}
            >
              <span className="text-sm text-muted-foreground">
                {t('roles.people', { count: role.peopleCount })}
              </span>
            </SettingRow>
          );
        })}
      </div>
      <ThreeQuestions roles={roles} />
      <NewRole open={isNew} roles={roles} onClose={() => setNew(false)} />
    </div>
  );
}

/** What an owner asks most, and the rights that answer it. */
const QUESTIONS = {
  prices: ['price.seeBuying'],
  discounts: ['discount.approve'],
  deletes: ['lead.delete', 'proposal.delete', 'payment.delete'],
} as const satisfies Readonly<Record<string, readonly Right[]>>;
const ASKED = Object.keys(QUESTIONS) as readonly (keyof typeof QUESTIONS)[];

/** Who sees buying prices, who gives discounts, and who deletes: the answer over all roles at once. */
function ThreeQuestions({ roles }: { roles: readonly Role[] }) {
  const { t, language } = useReader();
  const roleName = useRoleName();
  const list = new Intl.ListFormat(language, { type: 'conjunction' });
  const answer = (rights: readonly Right[]) =>
    list.format(
      roles.filter((role) => rights.some((right) => role.rights.includes(right))).map(roleName),
    );
  return (
    <section aria-label={t('roles.asked')}>
      <Text as="h2" variant="heading">
        {t('roles.asked')}
      </Text>
      {ASKED.map((key) => (
        <SettingRow key={key} name={t(`roles.ask.${key}`)} about={answer(QUESTIONS[key])} />
      ))}
    </section>
  );
}
