import { Inject, Injectable } from '@nestjs/common';
import type { DealRow, DealsQuery, Paginated } from '@raylinea/contracts';
import { dealCard, type TenantPool } from '@raylinea/db/studio';
import type { Reader } from '@raylinea/server/auth/reader';
import { holdingPattern } from '@raylinea/server/db/like-pattern';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { namedOn } from './deals.rows.repository';

/** The open deals that a person may make a design or a proposal for. */
@Injectable()
export class DealsListRepository {
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  list({ tenantId, scope, actorId }: Reader, query: DealsQuery): Promise<Paginated<DealRow>> {
    const { q, page, limit } = query;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const mine = and(
        eq(dealCard.tenantId, tenantId),
        eq(dealCard.state, 'open'),
        scope.kind === 'all' ? undefined : namedOn(actorId),
        q === undefined ? undefined : holds(q),
      );
      const items = await tx
        .select({
          id: dealCard.dealId,
          customerName: dealCard.customerName,
          siteName: dealCard.siteName,
          city: dealCard.city,
          segment: dealCard.segment,
        })
        .from(dealCard)
        .where(mine)
        // A deal's id is made in the order of time.
        .orderBy(desc(dealCard.dealId))
        .limit(limit)
        .offset((page - 1) * limit);
      const totalCount = await tx.$count(dealCard, mine);
      return { items, totalCount };
    });
  }
}

/** What a person typed is a part of a name, or of a number with or without its spaces. */
function holds(typed: string) {
  const digits = typed.replace(/\D/g, '');
  return or(
    ilike(dealCard.customerName, holdingPattern(typed)),
    ilike(dealCard.siteName, holdingPattern(typed)),
    digits === '' ? sql`false` : ilike(dealCard.customerPhoneE164, holdingPattern(digits)),
  );
}
