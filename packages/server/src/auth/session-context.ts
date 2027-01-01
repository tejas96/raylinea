import { UnauthorizedException } from '@nestjs/common';
import type { ResolvedSession, SessionProjection, StudioSession } from '@raylinea/contracts';
import type { Rights, RolePreset } from '@raylinea/domain';
import type { Request } from 'express';

/**
 * Where the guard leaves the resolved session for the handler. A WeakMap keyed by the request
 * rather than a property on it: nothing else can plant one, and the request's own type stays
 * express's.
 */
const sessions = new WeakMap<Request, ResolvedSession>();

export function attachSession(req: Request, resolved: ResolvedSession): void {
  sessions.set(req, resolved);
}

function resolvedOf(req: Request): ResolvedSession {
  const resolved = sessions.get(req);
  if (!resolved) throw new UnauthorizedException('No session on this request.');
  return resolved;
}

/** The session the guard resolved. A handler on a public route must not call this. */
export function sessionOf(req: Request): ResolvedSession['session'] {
  return resolvedOf(req).session;
}

/** The session as a person of Raylinea has it. A person of a connected product never gets this far. */
export function productSession(session: ResolvedSession['session']): SessionProjection {
  if (isStudioSession(session)) throw new Error('a studio session reached a route of Raylinea');
  return session;
}
export const productSessionOf = (req: Request): SessionProjection => productSession(sessionOf(req));

/** The session as a person of a connected product has it, in the separate studio's own server. */
export function studioSessionOf(req: Request): StudioSession {
  const session = sessionOf(req);
  if (!isStudioSession(session)) throw new Error('a session of Raylinea reached the studio');
  return session;
}

const isStudioSession = (session: ResolvedSession['session']): session is StudioSession =>
  session.membership !== null && 'access' in session.membership;

/**
 * The company this session acts under. The guard admits a `member` or capability route only with
 * a membership, so an absent one is a broken guard rather than a request to answer: it throws
 * loudly instead of inventing a status the route never declared.
 */
export function tenantIdOf(req: Request): string {
  const membership = sessionOf(req).membership;
  if (membership === null) throw new Error('the guard admitted a capability route with no company');
  return membership.tenantId;
}

/**
 * Raylinea's presets that this session holds in that company; none for a person of a connected
 * product, who has no role. Throws with no company, as `tenantIdOf` does.
 */
export function rolesOf(req: Request): readonly RolePreset[] {
  const { session } = resolvedOf(req);
  if (session.membership === null) {
    throw new Error('the guard admitted a member route with no company');
  }
  return 'roles' in session.membership ? session.membership.roles : [];
}

/** What this session may do in that company. Throws with no company, as `tenantIdOf` does. */
export function rightsOf(req: Request): Rights {
  const { rights } = resolvedOf(req);
  if (rights === null) throw new Error('the guard admitted a member route with no company');
  return rights;
}

/** The session row's id — for a sign-out and for binding a new company to this device. */
export function sessionIdOf(req: Request): string {
  const { sessionId } = resolvedOf(req);
  if (sessionId === null) throw new Error('a session with no row reached a route that needs one');
  return sessionId;
}

/** Who asked for a change and when — what the audit entry the change writes is recorded under. */
export interface Act {
  readonly actorUserId: string;
  readonly now: number;
}

export function actOf(req: Request): Act {
  return { actorUserId: sessionOf(req).actor.userId, now: Date.now() };
}
