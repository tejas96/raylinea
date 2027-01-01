import { type LeadScope, type Rights, type RolePreset, rightsOfRoles } from '@raylinea/domain';
import type { Request } from 'express';
import { rolesOf, sessionOf, tenantIdOf } from './session-context';

/**
 * Who reads or acts: the company, the person, what they may do, and the leads their presets reach.
 * Built once per request from the session.
 */
export interface Reader {
  readonly tenantId: string;
  readonly actorId: string;
  readonly roles: readonly RolePreset[];
  readonly rights: Rights;
  readonly scope: LeadScope;
}

/** The session's company, person, presets and the leads those presets reach. */
export function readerOf(req: Request): Reader {
  const roles = rolesOf(req);
  const rights = rightsOfRoles(roles);
  return {
    tenantId: tenantIdOf(req),
    actorId: sessionOf(req).actor.userId,
    roles,
    rights,
    scope: rights.leads,
  };
}

/** How the acting person is named on what they write — a notice's asker, an enquiry's `askedBy`. */
export function actorNameOf(req: Request): string {
  return sessionOf(req).actor.displayName;
}
