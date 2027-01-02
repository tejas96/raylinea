import { type HttpStatus, SetMetadata } from '@nestjs/common';
import type { Page, Right } from '@raylinea/domain';
import type { AppRouter } from '@ts-rest/core';
import type { Request } from 'express';

/** A route of a page that a role can hide, and the right it may need besides. */
export interface PageAccess {
  readonly page: Page;
  readonly right?: Right;
}

/** A route for whoever has one of several rights; its service looks at which. */
export interface AnyRightAccess {
  readonly anyOf: readonly Right[];
}

/**
 * What a route needs before its handler runs: nothing, a signed-in person, a member of a company, its
 * owner, one right, one of several, or a page that the role does not hide. `own-password` is open to a signed-in person
 * who has still to choose their own password; everything else but `public` is shut to them. `any-seat` is
 * for what moves the session itself to another company or person: only there may the caller still show
 * the one before. Declared per route, beside the contract it serves, as a COMPLETE map — a route the map
 * does not name is denied, so silence is denial.
 */
export type RouteAccess =
  | Right
  | PageAccess
  | AnyRightAccess
  | 'public'
  | 'own-password'
  | 'any-seat'
  | 'signed-in'
  | 'member'
  | 'owner';

export const ROUTE_ACCESS = Symbol('raylinea.RouteAccess');

type RouteName<R extends AppRouter> = Extract<keyof R, string>;

/**
 * A route the guard may refuse answers 401, and a status its contract does not declare leaves as an
 * opaque 500. So only a route whose contract declares 401 may take an access the guard checks.
 */
type AccessAllowed<Route> = Route extends { readonly responses: infer Answers }
  ? HttpStatus.UNAUTHORIZED extends keyof Answers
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
