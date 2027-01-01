'use client';
import { landingFor, type SessionLanding, type SessionPhase } from '@raylinea/domain';
import { useSession } from './use-session';

/**
 * Where a visitor belongs, answered once (Law 11): the web's gate reads this and maps it to its own
 * routes. The decision is domain's (`landingFor`). `phase` is handed in because the gate computes it
 * once.
 */
export function useLanding(phase: SessionPhase): SessionLanding {
  const { user, ended } = useSession();
  return landingFor(phase, user, ended);
}
