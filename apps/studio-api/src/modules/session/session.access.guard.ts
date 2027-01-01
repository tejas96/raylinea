import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { studioAppContract as studio } from '@raylinea/contracts';
import {
  accessOf,
  matchedRouteKey,
  ROUTE_ACCESS,
  type RouteAccess,
  routeKey,
} from '@raylinea/server/auth/access';
import { studioSessionOf } from '@raylinea/server/auth/session-context';
import type { Request } from 'express';

const keysOf = (...routes: readonly { readonly method: string; readonly path: string }[]) =>
  new Set(routes.map(({ method, path }) => routeKey(method, path)));

/**
 * What is not a `GET` and still changes nothing of the company's work: a paper made to be downloaded, a
 * look at a payment plan, and a person's own choices. A viewer may do these, and so may a paused
 * company. *Design* is both: its own handler refuses to MAKE one.
 */
const LOOKS = keysOf(
  studio.basisPaper.make,
  studio.bomPaper.make,
  studio.drawingsPaper.make,
  studio.energyPaper.make,
  studio.handoverPaper.make,
  studio.roofPaper.make,
  studio.paperSet.make,
  studio.settings.previewTrancheSchedule,
  studio.company.updateMyMembership,
  studio.user.updateMe,
  studio.deals.design,
);

/** What an editor still does in a paused company: the cost is only read, and a turn is given back. */
const WHILE_PAUSED = keysOf(studio.bomRates.cost, studio.studio.giveEditTurn);

/** The log tells the prices and the costs of every deal: for an editor who sees all deals. */
const LOG = keysOf(studio.audit.entries);

/**
 * The studio's two rights and its one pause, held in one place for every route that is not a `GET`: a
 * viewer changes nothing, and nobody changes a paused company. The log is the one look that it holds too. A route not named above is a change, so
 * a new one is closed to both until it is. `SessionGuard` runs first and asks each route's own right.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const declared = this.reflector.get<Map<string, RouteAccess> | undefined>(
      ROUTE_ACCESS,
      context.getHandler(),
    );
    // The customer's own link and the product's own calls have no person.
    if (accessOf(declared, req) === 'public') return true;
    const key = matchedRouteKey(req) ?? '';
    const { access, seesAll, paused } = studioSessionOf(req).membership;
    if (LOG.has(key) && !(access === 'editor' && seesAll)) {
      throw new ForbiddenException('The log is for an editor who sees all deals.');
    }
    if (req.method === 'GET' || LOOKS.has(key)) return true;
    if (access !== 'editor') throw new ForbiddenException('You can look here, but not change it.');
    if (paused && !WHILE_PAUSED.has(key)) {
      throw new ForbiddenException(
        'This company is paused. You can look and download, but not change anything.',
      );
    }
    return true;
  }
}
