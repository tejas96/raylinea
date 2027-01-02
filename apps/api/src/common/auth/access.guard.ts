import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ErrorFacts } from '@raylinea/contracts';
import { MEMBER_HEADER, RIGHTS_MARK_HEADER, SEAT_MOVED } from '@raylinea/contracts';
import type { Request } from 'express';
import { CompanyDb } from '../db/company-db';
import { ContractException } from '../errors/contract-exception';
import { recordEvent } from '../events/event.repository';
import { accessOf, matchedRouteKey, ROUTE_ACCESS, type RouteAccess, routeKey } from './access';
import { type Actor, attachSignedIn, type SignedIn } from './actor';
import { responseOf } from './cookies';
import { rightsMarkOf } from './rights-mark';
import { SessionReader } from './session-reader';

const READS = ['GET', 'HEAD'];
/** What a person who only looks may still send: to see pictures, to stop, to look at another, to leave. */
const SENDS = /\/(?:files\/links|auth\/(?:acting|looking|company|sign-out|sign-out-everywhere))$/;

/** The name of what the actor lacks, or `null` when the route is open to them. */
function lacking(access: RouteAccess, actor: Actor): string | null {
  if (access === 'member') return null;
  if (access === 'owner') return actor.isOwner ? null : 'owner';
  if (typeof access === 'string') {
    return actor.rights.has(access as never) ? null : access;
  }
  if ('anyOf' in access) {
    return access.anyOf.some((right) => actor.rights.has(right)) ? null : access.anyOf.join(' ');
  }
  if (actor.hiddenPages.has(access.page)) return `page.${access.page}`;
  return access.right === undefined ? null : lacking(access.right, actor);
}

/**
 * The ONE deny-by-default guard. Every route's access is read from the map its controller declared; a
 * route with no entry is denied. The company every read and write is pinned to comes from the session
 * it finds here, never from the client.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(SessionReader) private readonly sessions: SessionReader,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const declared = this.reflector.get<Map<string, RouteAccess> | undefined>(
      ROUTE_ACCESS,
      context.getHandler(),
    );
    const access = accessOf(declared, req);
    if (access === undefined) {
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
    const signedIn = await this.sessions.read(req);
    if (signedIn !== null) {
      attachSignedIn(req, signedIn);
      responseOf(req).setHeader(RIGHTS_MARK_HEADER, rightsMarkOf(signedIn));
    }
    if (access === 'public') return true;
    if (signedIn === null) throw new UnauthorizedException('Sign in to continue.');
    // Before every kind of access: the own password is not changed from behind a look either.
    if (!READS.includes(req.method) && !SENDS.test(req.path)) refuseBehindMask(signedIn);
    if (access === 'own-password') return true;
    if (signedIn.mustChoosePassword) throw refusal('Choose your own password first.', 'password');
    if (access !== 'any-seat') refuseMovedSeat(req, signedIn.actor);
    if (access === 'any-seat' || access === 'signed-in') return true;
    // 403 and not 401: the person is signed in, and belongs to no company (now).
    if (signedIn.actor === null) throw refusal('This needs a company.', 'company');
    await this.refuseLacking(access, signedIn.actor, matchedRouteKey(req) ?? '');
    return true;
  }

  private async refuseLacking(access: RouteAccess, actor: Actor, route: string): Promise<void> {
    const right = lacking(access, actor);
    if (right === null) return;
    await this.db.write(actor.companyId, (tx) =>
      recordEvent(tx, actor, {
        type: 'auth.refused',
        subject: { id: actor.memberId, label: actor.name },
        facts: { route, right },
      }),
    );
    throw refusal('Your role does not allow this.', right);
  }
}

/**
 * A window goes on showing the company it was drawn for, while another window of the same browser moved
 * the session. What it sends would land in the wrong company, so the caller says whom it shows. A caller
 * that says nothing is an older app, and is let through.
 */
function refuseMovedSeat(req: Request, actor: Actor | null): void {
  const shown = req.headers[MEMBER_HEADER];
  if (shown === undefined || shown === actor?.memberId) return;
  throw new ContractException(
    SEAT_MOVED,
    'You are in another company now. Nothing was done.',
    HttpStatus.CONFLICT,
  );
}

/** Who only looks writes nothing, and neither does who still seems to work as somebody and may not. */
function refuseBehindMask({ actor, actingEnded }: SignedIn): void {
  if (actor?.looking != null) throw refusal('You only look at the app now.', 'looking');
  if (actingEnded === null) return;
  throw refusal('You do not work as this person any more. Nothing was saved.', 'actingEnded', {
    name: actingEnded.name ?? '',
  });
}

const refusal = (message: string, right: string, facts: ErrorFacts = {}) =>
  new ContractException('FORBIDDEN', message, HttpStatus.FORBIDDEN, undefined, { ...facts, right });
