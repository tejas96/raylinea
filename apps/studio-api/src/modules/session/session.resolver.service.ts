import { Inject, Injectable } from '@nestjs/common';
import type { ResolvedSession, SessionResolver, StudioSession } from '@raylinea/contracts';
import { rightsOfAccess } from '@raylinea/domain';
import type { Request } from 'express';
import { StudioPersonRepository } from './session.person.repository';
import { StudioTokenService } from './session.token.service';

/** What anybody of a paused company reads when they change something. */
export const PAUSED_REFUSAL =
  'This company is paused. You can look and download, but not change anything.';

const BEARER = 'Bearer ';

/** The bearer of a request. No cookie: the studio shows inside another website, where a cookie is refused. */
export function bearerOf(req: Request): string | null {
  const given = req.headers.authorization;
  return given?.startsWith(BEARER) ? given.slice(BEARER.length).trim() : null;
}

/** The `SessionResolver` port for a product's people: the token says who, the rows say what they may do. */
@Injectable()
export class StudioSessionResolver implements SessionResolver {
  constructor(
    @Inject(StudioTokenService) private readonly tokens: StudioTokenService,
    @Inject(StudioPersonRepository) private readonly people: StudioPersonRepository,
  ) {}

  async resolve(request: unknown): Promise<ResolvedSession | null> {
    const token = bearerOf(request as Request);
    const claims = token === null ? null : await this.tokens.verify(token, Date.now());
    if (claims === null) return null;
    const { tenantId, expiresAt } = claims;
    const person = await this.people.active(tenantId, claims.sub);
    if (person === null) return null;
    const { name, access, seesAll, paused, ...actor } = person;
    const session: StudioSession = {
      actor: { ...actor, displayName: name ?? '' },
      membership: { tenantId, access, seesAll, paused },
      expiry: { expiresAt, lastForegroundActivityAt: null },
    };
    return {
      session,
      rights: rightsOfAccess({ access, seesAll, paused }),
      refusal: paused ? PAUSED_REFUSAL : 'Only an editor can do this.',
      sessionId: null,
    };
  }
}
