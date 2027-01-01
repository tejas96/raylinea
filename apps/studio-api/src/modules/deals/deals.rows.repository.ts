import { dealContact as contactRow, dealCard } from '@raylinea/db/studio';
import type { LeadLifecycleState, LeadStage } from '@raylinea/domain';
import { type DealHost, deal } from '@raylinea/studio-server/deal';
import { and, eq, or, sql } from 'drizzle-orm';

/**
 * A card says open, closed or won. The studio side asks a stage only to tell a won deal from the rest.
 * Both are plain text: the CRM's own types are not in this database.
 */
const WON: LeadStage = 'won';
const NOT_WON: LeadStage = 'proposal';
const CLOSED: LeadLifecycleState = 'lost';

/** The deals and contacts of the product's cards, as the studio side reads them. */
export const dealTables: DealHost['tables'] = {
  deals: {
    columns: {
      id: dealCard.dealId,
      tenantId: dealCard.tenantId,
      customerId: dealCard.customerId,
      ownerUserId: dealCard.ownerUserId,
      createdBy: sql`null::uuid`,
      stage: sql`(case when ${dealCard.state} = 'won' then ${WON} else ${NOT_WON} end)`,
      state: sql`(case when ${dealCard.state} = 'closed' then ${CLOSED} end)`,
      wonAt: dealCard.wonAt,
      customerName: dealCard.customerName,
      customerPhoneE164: dealCard.customerPhoneE164,
      city: dealCard.city,
      preferredLanguage: dealCard.preferredLanguage,
      canDial: sql`(not ${dealCard.doNotCall})`,
      segment: dealCard.segment,
      roofType: dealCard.roofType,
      monthlyBillMinor: dealCard.monthlyBillMinor,
      siteName: dealCard.siteName,
      siteAddress: dealCard.siteAddress,
      siteArea: dealCard.siteArea,
      siteDistrict: dealCard.siteDistrict,
      siteLatitude: dealCard.siteLatitude,
      siteLongitude: dealCard.siteLongitude,
      movedLatitude: dealCard.movedLatitude,
      movedLongitude: dealCard.movedLongitude,
      siteUtility: dealCard.siteUtility,
      consumerNumber: dealCard.consumerNumber,
      applicationNumber: dealCard.applicationNumber,
      supplyPhase: dealCard.supplyPhase,
      sanctionedLoadKw: dealCard.sanctionedLoadKw,
    },
    from: sql`${dealCard}`,
  },
  contacts: {
    columns: {
      id: contactRow.id,
      tenantId: contactRow.tenantId,
      customerId: contactRow.customerId,
      name: contactRow.name,
      removedAt: contactRow.removedAt,
    },
    from: sql`${contactRow}`,
  },
  reach: (scope, actorId) =>
    scope.kind === 'all'
      ? sql`true`
      : sql`exists (select 1 from ${dealCard} where ${and(
          eq(dealCard.dealId, deal.id),
          eq(dealCard.tenantId, deal.tenantId),
          namedOn(actorId),
        )})`,
};

/** Over a row of `deal_card`: whether the card names this person. */
export const namedOn = (actorId: string) =>
  or(eq(dealCard.ownerUserId, actorId), sql`${actorId}::uuid = any(${dealCard.seenBy})`);
