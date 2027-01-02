'use client';
import type { Role } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { CheckboxGroup } from '@raylinea/ui';
import { useRoleName } from '../../shared';

interface GivesToProps {
  readonly roles: readonly Role[];
  /** Ids with a comma between; `null` is everybody, also a role that is made later. */
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
}

/** To whom a role gives its to-dos: all, or the people of some roles. */
export function GivesTo({ roles, value, onChange }: GivesToProps) {
  const t = useT();
  const roleName = useRoleName();
  // Who has no to-dos takes none, whoever gives them.
  const takers = roles.filter(({ rights }) => rights.includes('task.use'));
  const all = takers.map(({ id }) => id);
  const chosen = value === null ? all : value.split(',');
  return (
    <CheckboxGroup
      label={t('roles.givesTo')}
      all={t('roles.givesToAll')}
      helper={chosen.filter((id) => id !== '').length === 0 ? t('roles.givesToNobody') : undefined}
      value={all.filter((id) => chosen.includes(id))}
      onChange={(next) => onChange(next.length === all.length ? null : next.join(','))}
      options={takers.map((role) => ({ value: role.id, label: roleName(role) }))}
    />
  );
}
