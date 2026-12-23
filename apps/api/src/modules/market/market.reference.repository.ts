import { Inject, Injectable } from '@nestjs/common';
import { type Db, marketPack, marketPackVersion } from '@raylinea/db';
import type { PackEnvelope } from '@raylinea/domain';
import { desc, eq } from 'drizzle-orm';
import { REFERENCE_DB } from '../../common/db/reference.token';

/**
 * The read of the pack tables. No tenant predicate, and that is correct: the pack is readable
 * global reference data — every tenant reads its market's pack and none owns it,
 * which is why the RLS-subject role has SELECT here and nothing else.
 *
 * It takes the REFERENCE pool rather than the tenant one, and its name says so: an unpinned
 * read belongs to a repository the fence can see (`common/db/reference.token.ts`), never to
 * one whose other reads are scoped to a company.
 */
/** Far above the number of markets we will ever author; a ceiling, never a page size. */
const MARKET_CODE_CEILING = 500;

@Injectable()
export class MarketPackReferenceRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(REFERENCE_DB) private readonly db: Db) {}

  /**
   * Every authored market's code — the list a phone's dial code is resolved against. Bounded:
   * the set is one row per market we have authored, and a market is an owner decision rather
   * than tenant data, so the ceiling is generous and exists to stop an unbounded scan reaching
   * the wire at all if the table ever grows a way it should not.
   */
  async marketCodes(): Promise<string[]> {
    const rows = await this.db
      .select({ marketCode: marketPack.marketCode })
      .from(marketPack)
      .limit(MARKET_CODE_CEILING);
    return rows.map((row) => row.marketCode);
  }

  /**
   * The market's current revision, or null for a market with none. Ordered by the revision the
   * server assigned, never by `published_at`: that instant is the publishing machine's clock,
   * and a skewed clock must not make an older revision read as current. The primary key serves
   * this read; nothing sorts on the date here.
   */
  async currentEnvelope(marketCode: string): Promise<PackEnvelope | null> {
    const [row] = await this.db
      .select({
        market: marketPackVersion.marketCode,
        revision: marketPackVersion.revision,
        publishedAt: marketPackVersion.publishedAt,
        pack: marketPackVersion.pack,
      })
      .from(marketPackVersion)
      .where(eq(marketPackVersion.marketCode, marketCode))
      .orderBy(desc(marketPackVersion.revision))
      .limit(1);
    if (!row) return null;
    return { ...row, publishedAt: row.publishedAt.toISOString() };
  }
}
