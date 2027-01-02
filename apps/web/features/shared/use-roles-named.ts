'use client';
import { useRoles } from '@raylinea/data/react';
import { useRoleName } from './role-name';

/** The roles whose name holds what is typed: the server knows a ready role by no word of any language. */
export function useRolesNamed(typed: string): readonly string[] {
  const roles = useRoles();
  const roleName = useRoleName();
  const asked = typed.trim().toLowerCase();
  if (asked === '' || roles.kind !== 'ready') return [];
  return roles.value
    .filter((role) => roleName(role).toLowerCase().includes(asked))
    .map(({ id }) => id);
}
