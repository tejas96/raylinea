'use client';
import { type Rights, rightsOfAccess, rightsOfRoles } from '@raylinea/domain';
import { useMemo } from 'react';
import { useSession } from './use-session';

/** What the signed-in person may do, said with no role; nobody signed in may do nothing. */
export function useRights(): Rights {
  const tenant = useSession().user?.tenant;
  const roles = tenant?.roles;
  const studio = tenant?.studio;
  return useMemo(
    () => (studio === undefined ? rightsOfRoles(roles ?? []) : rightsOfAccess(studio)),
    [roles, studio],
  );
}
