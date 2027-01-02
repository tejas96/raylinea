import { Inject, Injectable } from '@nestjs/common';
import { type Db, shareLink } from '@raylinea/db';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { ADMIN_DB } from '../db/admin.token';

/** A customer comes with the secret alone, so its company is found on the admin path. */
@Injectable()
export class ShareLinkAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async open(tokenHash: string, now: Date) {
    const [row] = await this.db
      .update(shareLink)
      .set({ openedAt: now })
      .where(
        and(
          eq(shareLink.tokenHash, tokenHash),
          isNull(shareLink.revokedAt),
          or(isNull(shareLink.expiresAt), gt(shareLink.expiresAt, now)),
        ),
      )
      .returning({
        companyId: shareLink.tenantId,
        kind: shareLink.kind,
        subjectKind: shareLink.subjectKind,
        subjectId: shareLink.subjectId,
        customerId: shareLink.customerId,
      });
    return row ?? null;
  }
}

export type OpenedLink = NonNullable<Awaited<ReturnType<ShareLinkAdminRepository['open']>>>;
