'use client';
import { mayFully } from '@raylinea/domain';
import { useRights } from './use-rights';
import { useSession } from './use-session';

/**
 * Why a person of the separate studio may read the company's choices and not change them: their
 * company is paused, or they are a viewer. `null` for one who may change them, and for every person of
 * Raylinea: its screens ask each right by itself.
 */
export function useLookOnly(): 'paused' | 'viewer' | null {
  const studio = useSession().user?.tenant?.studio;
  const changes = mayFully(useRights(), 'onboarding.manage_tenant_settings');
  if (studio === undefined || changes) return null;
  return studio.paused ? 'paused' : 'viewer';
}
