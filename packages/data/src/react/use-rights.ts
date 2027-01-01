'use client';
import { type Rights, rightsOfRoles } from '@raylinea/domain';
import { useMemo } from 'react';
import { useSession } from './use-session';

/** What the signed-in person may do, said with no role; nobody signed in may do nothing. */
export function useRights(): Rights {
  const roles = useSession().user?.tenant?.roles;
  return useMemo(() => rightsOfRoles(roles ?? []), [roles]);
}
