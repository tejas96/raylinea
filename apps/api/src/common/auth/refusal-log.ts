import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { catchError, from, type Observable, switchMap, throwError } from 'rxjs';
import { CompanyDb } from '../db/company-db';
import { ContractException } from '../errors/contract-exception';
import { recordEvent } from '../events/event.repository';
import { matchedRouteKey } from './access';
import { findSession } from './actor';

/** The refusals that say somebody reached for more than they may: the log of a company shows each. */
const WATCHED: readonly string[] = [
  'OWNER_STAYS',
  'OWNER_ONLY',
  'BEYOND_OWN_RIGHTS',
  'WRONG_PASSWORD',
  'CANNOT_ACT_AS',
  'OWN_SEAT',
  'ROLE_CLOSED',
  'RIGHT_LOCKED',
  'MAY_NOT_GIVE',
];

/** Writes down what the services refuse. What a route itself refuses, the guard writes. */
@Injectable()
export class RefusalLog implements NestInterceptor {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(CompanyDb) private readonly db: CompanyDb) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    return next
      .handle()
      .pipe(
        catchError((error: unknown) =>
          from(this.note(req, error)).pipe(switchMap(() => throwError(() => error))),
        ),
      );
  }

  private async note(req: Request, error: unknown): Promise<void> {
    if (!(error instanceof ContractException) || !WATCHED.includes(error.code)) return;
    const actor = findSession(req)?.actor ?? null;
    if (actor === null) return;
    await this.db.write(actor.companyId, (tx) =>
      recordEvent(tx, actor, {
        type: 'auth.refused',
        subject: { id: actor.memberId, label: actor.name },
        facts: { route: matchedRouteKey(req) ?? '', code: error.code },
      }),
    );
  }
}
