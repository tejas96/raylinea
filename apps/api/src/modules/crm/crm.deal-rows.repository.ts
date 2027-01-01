import { contact, customer, lead, project } from '@raylinea/db';
import type { DealHost } from '@raylinea/studio-server/deal';
import { deal } from '@raylinea/studio-server/deal';
import { and, eq, sql } from 'drizzle-orm';
import { leadCustomerJoin } from './crm.lead-columns.repository';
import { leadScopeWhere } from './crm.scope.repository';

/**
 * A lead with its customer, and the project it became, as the studio side reads a deal. The joins
 * are LEFT joins on unique keys, so Postgres drops one that a query reads no column of.
 */
export const dealTables: DealHost['tables'] = {
  deals: {
    columns: {
      id: lead.id,
      tenantId: lead.tenantId,
      customerId: lead.customerId,
      ownerUserId: lead.ownerUserId,
      createdBy: lead.createdBy,
      stage: lead.stage,
      state: lead.lifecycleState,
      wonAt: project.createdAt,
      customerName: customer.name,
      customerPhoneE164: customer.phoneE164,
      city: customer.city,
      preferredLanguage: customer.preferredLanguage,
      canDial: sql`(${customer.doNotCallSetAt} is null and ${customer.wrongNumberAt} is null)`,
      segment: lead.segment,
      roofType: lead.roofType,
      monthlyBillMinor: lead.monthlyBillMinor,
      siteName: lead.siteName,
      siteAddress: lead.siteAddress,
      siteArea: lead.siteArea,
      siteDistrict: lead.siteDistrict,
      siteLatitude: lead.siteLatitude,
      siteLongitude: lead.siteLongitude,
      siteUtility: lead.siteUtility,
      // A lead's pin is moved by a person in the studio, and its connection numbers are typed there.
      movedLatitude: sql`null::numeric`,
      movedLongitude: sql`null::numeric`,
      consumerNumber: sql`null::text`,
      applicationNumber: sql`null::text`,
      supplyPhase: lead.supplyPhase,
      sanctionedLoadKw: lead.sanctionedLoadKw,
    },
    from: sql`${lead} left join ${customer} on ${leadCustomerJoin} left join ${project} on ${and(
      eq(project.leadId, lead.id),
      eq(project.tenantId, lead.tenantId),
    )}`,
  },
  contacts: {
    columns: {
      id: contact.id,
      tenantId: contact.tenantId,
      customerId: contact.customerId,
      name: contact.name,
      removedAt: sql`null::timestamptz`,
    },
    from: sql`${contact}`,
  },
  reach: (scope, actorId) => leadScopeWhere(scope, actorId, deal),
};
