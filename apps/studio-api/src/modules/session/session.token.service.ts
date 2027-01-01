import { Injectable } from '@nestjs/common';
import { type LentToken, type StudioClaims, studioClaimsSchema } from '@raylinea/contracts';
import { jwtVerify, SignJWT } from 'jose';
import { ENV } from '../../env';

const ALGORITHM = 'HS256';
/** No token of Raylinea's own sign-in opens the studio, also where the two share a secret. */
const AUDIENCE = 'raylinea-studio';
const TOKEN_MINUTES = 15;
const MS_PER_MINUTE = 60_000;
const MS_PER_SECOND = 1_000;

/** The token that a product lends to the studio's page: one person, one company, 15 minutes. */
@Injectable()
export class StudioTokenService {
  private readonly key = new TextEncoder().encode(ENV.AUTH_TOKEN_SECRET);

  async mint({ sub, tenantId }: StudioClaims, now: number): Promise<LentToken> {
    const expiresAt = Math.floor((now + TOKEN_MINUTES * MS_PER_MINUTE) / MS_PER_SECOND);
    const token = await new SignJWT({ tenantId })
      .setProtectedHeader({ alg: ALGORITHM })
      .setAudience(AUDIENCE)
      .setSubject(sub)
      .setIssuedAt(Math.floor(now / MS_PER_SECOND))
      .setExpirationTime(expiresAt)
      .sign(this.key);
    return { token, expiresAt: new Date(expiresAt * MS_PER_SECOND).toISOString() };
  }

  /** What a good token says and until when; `null` for any other text. */
  async verify(
    token: string,
    now: number,
  ): Promise<(StudioClaims & { readonly expiresAt: string }) | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        audience: AUDIENCE,
        currentDate: new Date(now),
        requiredClaims: ['exp'],
      });
      const claims = studioClaimsSchema.parse({ sub: payload.sub, tenantId: payload.tenantId });
      return { ...claims, expiresAt: new Date(Number(payload.exp) * MS_PER_SECOND).toISOString() };
    } catch {
      return null;
    }
  }
}
