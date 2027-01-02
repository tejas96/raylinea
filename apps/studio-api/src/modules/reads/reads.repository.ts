import { Inject, Injectable } from '@nestjs/common';
import type { PersonRead } from '@raylinea/contracts';
import { dealCard, personCard, type TenantPool } from '@raylinea/db/studio';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { type AsksOfDeal, asksOfDeal } from '@raylinea/studio-server/customer-link';
import { and, eq } from 'drizzle-orm';

/** What a product's card said of a deal and its site, as it stands now. */
export type DealFacts = Pick<
  typeof dealCard.$inferSelect,
  | 'segment'
  | 'roofType'
  | 'monthlyBillMinor'
  | 'consumerNumber'
  | 'applicationNumber'
  | 'siteName'
  | 'siteAddress'
  | 'siteArea'
  | 'siteDistrict'
  | 'siteLatitude'
  | 'siteLongitude'
  | 'siteUtility'
  | 'supplyPhase'
  | 'sanctionedLoadKw'
>;

/** The product's own id of each person of a company, by the studio's. */
export type PeopleRefs = ReadonlyMap<string, NonNullable<PersonRead['ref']>>;

/** A product's deals by the product's own ids. */
@Injectable()
export class ReadsRepository {
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The studio's id of a deal of this company; `null`: the company has no such one. */
  dealIdOf(tenantId: string, ref: string): Promise<string | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({ dealId: dealCard.dealId })
        .from(dealCard)
        .where(and(eq(dealCard.tenantId, tenantId), eq(dealCard.externalRef, ref)));
      return row?.dealId ?? null;
    });
  }

  /** The deal with what its customer asked. */
  deal(
    tenantId: string,
    dealId: string,
  ): Promise<{ readonly facts: DealFacts; readonly asks: AsksOfDeal }> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [facts] = await tx
        .select({
          segment: dealCard.segment,
          roofType: dealCard.roofType,
          monthlyBillMinor: dealCard.monthlyBillMinor,
          consumerNumber: dealCard.consumerNumber,
          applicationNumber: dealCard.applicationNumber,
          siteName: dealCard.siteName,
          siteAddress: dealCard.siteAddress,
          siteArea: dealCard.siteArea,
          siteDistrict: dealCard.siteDistrict,
          siteLatitude: dealCard.siteLatitude,
          siteLongitude: dealCard.siteLongitude,
          siteUtility: dealCard.siteUtility,
          supplyPhase: dealCard.supplyPhase,
          sanctionedLoadKw: dealCard.sanctionedLoadKw,
        })
        .from(dealCard)
        .where(and(eq(dealCard.tenantId, tenantId), eq(dealCard.dealId, dealId)));
      if (facts === undefined) throw new Error('a deal that was found is not there');
      return { facts, asks: await asksOfDeal(tx, tenantId, dealId) };
    });
  }

  peopleOf(tenantId: string): Promise<PeopleRefs> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({ userId: personCard.userAccountId, ref: personCard.externalRef })
        .from(personCard)
        .where(eq(personCard.tenantId, tenantId));
      return new Map(rows.map(({ userId, ref }) => [userId, ref]));
    });
  }
}
