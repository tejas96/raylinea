import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { accessOf, matchedRouteKey, ROUTE_ACCESS, type RouteAccess, routeKey } from './access';

/**
 * The ONE deny-by-default guard. Every route's access is read from the map its controller declared;
 * a route with no entry is denied. Sign-in adds its own accesses here, and with them the company id
 * every read and write is pinned to: it comes from the session, never from the client.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const declared = this.reflector.get<Map<string, RouteAccess> | undefined>(
      ROUTE_ACCESS,
      context.getHandler(),
    );
    if (accessOf(declared, req) === 'public') return true;
    /*
     * The message names the KEY that was looked up, because there are two ways to land here and they
     * need opposite fixes: a route that really declares nothing, or a route whose declaration is
     * keyed on the CONTRACT path while the lookup uses the EXPRESS one.
     */
    const attempted = matchedRouteKey(req) ?? routeKey(req.method, '?');
    throw new UnauthorizedException(
      `This route declares no access for ${attempted}. Either it declares none, or its ` +
        'declared path and its served path have diverged.',
    );
  }
}
