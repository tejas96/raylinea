import { type HttpStatus, SetMetadata } from '@nestjs/common';
import type { Capability } from '@raylinea/domain';
import type { AppRouter } from '@ts-rest/core';
import type { Request } from 'express';

/**
 * What a route needs before its handler runs (`F2-25`): nothing; the session COOKIE,
 * which the handler itself verifies (the refresh grant is scoped to `/auth` and never becomes
 * a token); a live session by token; an active membership; or a capability the membership's
 * roles grant. Declared per route, beside the contract it serves, as a COMPLETE map — a route
 * the map does not name is denied, so silence is denial rather than a hole.
 */
// biome-ignore lint/plugin/app-vocabulary: the API guard's own route-access type, not a vocabulary a client shares; it stays here by the owner's ruling recorded in T-FPLAT-083
export type RouteAccess =
  | 'public'
  | 'session-cookie'
  | 'session'
  | 'member'
  | { readonly capability: Capability };

export const ROUTE_ACCESS = Symbol('raylinea.RouteAccess');

type RouteName<R extends AppRouter> = Extract<keyof R, string>;

/**
 * A route the guard may refuse answers 401, and a status its contract does not declare leaves as
 * an opaque 500 (`common/filters/declared-statuses.ts`). So only a route whose contract declares
 * 401 may take an access the guard checks; any other is `public`. A widened `responses` names no
 * status for sure, so it counts as one with no 401.
 */
type AccessAllowed<Route> = Route extends { readonly responses: infer Answers }
  ? number extends keyof Answers
    ? 'public'
    : HttpStatus.UNAUTHORIZED extends keyof Answers
      ? RouteAccess
      : 'public'
  : never;

/** `METHOD /path` as express reports the matched route back; the key the guard looks up. */
export function routeKey(method: string, path: string): string {
  return `${method.toUpperCase()} ${path}`;
}

/**
 * Declares every route's access on the controller method that serves the router. The map is
 * typed against the router's keys, so a route added to the contract fails to compile here until
 * it says what it needs.
 */
export function RouteAccessMap<R extends AppRouter>(
  router: R,
  access: { readonly [Name in RouteName<R>]: AccessAllowed<R[Name]> },
): MethodDecorator {
  const byKey = new Map<string, RouteAccess>();
  for (const name of Object.keys(access) as RouteName<R>[]) {
    const route = router[name] as { method: string; path: string };
    byKey.set(routeKey(route.method, route.path), access[name]);
  }
  return SetMetadata(ROUTE_ACCESS, byKey);
}

/** The key of the route express matched for this request, or `undefined` when none matched. */
export function matchedRouteKey(req: Request): string | undefined {
  const path = (req.route as { path?: string } | undefined)?.path;
  return path === undefined ? undefined : routeKey(req.method, path);
}

/** The access the matched route declared, or `undefined` for a route nobody declared. */
export function accessOf(
  declared: Map<string, RouteAccess> | undefined,
  req: Request,
): RouteAccess | undefined {
  const key = matchedRouteKey(req);
  return key === undefined ? undefined : declared?.get(key);
}
