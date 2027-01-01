import type { LeadScope, Rights, RolePreset } from '@raylinea/domain';
import type { Request } from 'express';
import { rightsOf, rolesOf, sessionOf, tenantIdOf } from './session-context';

/**
 * Who reads or acts: the company, the person, what they may do, and the deals that they reach.
 * Built once per request from the session.
 */
export interface Reader {
  readonly tenantId: string;
  readonly actorId: string;
  /** Raylinea's own presets (`rolesOf`): what only Raylinea's modules ask. Shared code asks `rights`. */
  readonly roles: readonly RolePreset[];
  readonly rights: Rights;
  readonly scope: LeadScope;
}

export function readerOf(req: Request): Reader {
  const rights = rightsOf(req);
  return {
    tenantId: tenantIdOf(req),
    actorId: sessionOf(req).actor.userId,
    roles: rolesOf(req),
    rights,
    scope: rights.leads,
  };
}

/** How the acting person is named on what they write — a notice's asker, an enquiry's `askedBy`. */
export function actorNameOf(req: Request): string {
  return sessionOf(req).actor.displayName;
}
