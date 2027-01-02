'use client';
import type { Role } from '@raylinea/contracts';
import { useRoles } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Button, PageHead, ReadFrame, SettingRow, Text, TextLink } from '@raylinea/ui';
import { useState } from 'react';
import { useGo, useRoleAbout, useRoleName } from '../../shared';
import type { SettingsPartProps } from '../part-props';
import { Asked } from './Asked';
import { NewRole } from './NewRole';
import { RolePage } from './RolePage';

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
        <Asked roles={roles} />
      </div>
      <section aria-label={t('roles.all')}>
        <Text as="h2" variant="heading">
          {t('roles.all')}
        </Text>
        {roles.map((role) => {
          const href = `/settings/roles/${role.id}`;
          const made = t('roles.madeFrom', { role: roleName({ ...role, name: null }) });
          const about = role.note ?? (role.isReady ? aboutOf(role.preset) : made);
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
      </section>
      <NewRole open={isNew} roles={roles} onClose={() => setNew(false)} />
    </div>
  );
}
