import type { Rights } from '@raylinea/domain';
import type { SessionProjection } from '../session';
import type { StudioSession } from '../studio-app/session';

/**
 * The port the deny-by-default guard resolves a request's identity through.
 *
 * It lives in contracts, not in the auth module, for the reason `common/` may never import a
 * module: the guard is framework plumbing beneath the modules, so it depends on this
 * INTERFACE and the auth module provides the implementation. Declaring the guard's dependency
 * on a service class instead is what made the previous attempt fail at boot.
 *
 * Returning `null` means "no valid session", never "an anonymous one" — there is no anonymous
 * actor in this product. A route that genuinely needs no session is marked public explicitly;
 * silence is denial.
 */

/** What resolving a request yields: the session every screen sees, and what the person may do. */
export interface ResolvedSession {
  /** A person of Raylinea, or a person of a product that connects to the separate studio. */
  readonly session: SessionProjection | StudioSession;
  /** What they may do in the company they act under; `null` while they have none. */
  readonly rights: Rights | null;
  /** What a person reads who may not do this, where the app says it in its own words. */
  readonly refusal?: string;
  /**
   * The session row's id — what a sign-out revokes and a company signup binds. Never a secret.
   * `null` where no row stands behind it: the product signs its person in and out.
   */
  readonly sessionId: string | null;
}

export interface SessionResolver {
  /** Resolve the CURRENT request's session. Implementations must not cache across requests. */
  resolve(request: unknown): Promise<ResolvedSession | null>;
}

/**
 * A DI token, and a `symbol` on purpose: a string token collides silently across modules,
 * and the collision surfaces as the wrong provider being injected rather than as an error.
 */
export const SESSION_RESOLVER = Symbol.for('raylinea.SessionResolver');
