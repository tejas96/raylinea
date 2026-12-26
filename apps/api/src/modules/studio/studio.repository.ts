import { Inject, Injectable } from '@nestjs/common';
import {
  customer,
  type DbTransaction,
  design,
  lead,
  type TenantPool,
  userAccount,
} from '@raylinea/db';
import type { DesignMount } from '@raylinea/domain';
import { and, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { TENANT_DB } from '../../common/db/tenant.token';
import {
  findLeadInScope,
  type LeadReader,
  leadCustomerJoin,
  leadScopeWhere,
  memberNameOf,
  sitePinOf,
} from '../crm/crm.public';
import { designReadWhere } from './studio.design-read.repository';

const author = alias(userAccount, 'design_author');

const designColumns = {
  id: design.id,
  ordinal: design.ordinal,
  mount: design.mount,
  status: design.status,
  recommended: design.recommended,
  createdBy: design.createdBy,
  createdByName: memberNameOf(author),
  createdAt: design.createdAt,
  updatedAt: design.updatedAt,
};

/** The site's facts as the lead holds them. */
const siteColumns = {
  siteName: lead.siteName,
  siteAddress: lead.siteAddress,
  siteLatitude: lead.siteLatitude,
  siteLongitude: lead.siteLongitude,
  siteArea: lead.siteArea,
  siteDistrict: lead.siteDistrict,
  siteUtility: lead.siteUtility,
  supplyPhase: lead.supplyPhase,
  sanctionedLoadKw: lead.sanctionedLoadKw,
};
type SiteRow = { [K in keyof typeof siteColumns]: (typeof siteColumns)[K]['_']['data'] | null };

/** The site as the studio reads it, from the lead's columns. */
function siteOf(row: SiteRow): DesignFacts['site'] {
  return {
    name: row.siteName,
    address: row.siteAddress,
    pin: sitePinOf(row.siteLatitude, row.siteLongitude),
    area: row.siteArea === null ? null : { area: row.siteArea, district: row.siteDistrict },
    utilityOperator: row.siteUtility,
    supplyPhase: row.supplyPhase,
    sanctionedLoadKw: row.sanctionedLoadKw,
  };
}

/**
 * The site and the design's mount as a read gives them now, inside a write that holds the lead's
 * lock; `null` when there is no such design.
 */
export async function siteSeenNowOf(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<(DesignFacts['site'] & { readonly mount: DesignMount }) | null> {
  const [row] = await tx
    .select({ ...siteColumns, mount: design.mount })
    .from(design)
    .innerJoin(lead, and(eq(lead.id, design.leadId), eq(lead.tenantId, design.tenantId)))
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId)));
  return row === undefined ? null : { ...siteOf(row), mount: row.mount };
}

/** One design as stored, with its author's name. */
export interface DesignRow {
  readonly id: string;
  readonly ordinal: number;
  readonly mount: DesignMount;
  readonly status: (typeof design.$inferSelect)['status'];
  readonly recommended: boolean;
  readonly createdBy: string;
  readonly createdByName: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** A design opened: the design, and what its lead holds of the site and the customer. */
export interface DesignFacts {
  readonly design: DesignRow;
  readonly leadId: string;
  /** The reader's presets reach the lead itself, not its design alone. */
  readonly leadInReach: boolean;
  readonly customerName: string | null;
  readonly customerPhone: string | null;
  /** The roof type the lead was qualified with; `null` where no one has said. */
  readonly roofType: (typeof lead.$inferSelect)['roofType'];
  readonly segment: (typeof lead.$inferSelect)['segment'];
  readonly monthlyBillMinor: number | null;
  readonly site: {
    readonly name: string | null;
    readonly address: string | null;
    readonly pin: { readonly latitude: number; readonly longitude: number } | null;
    readonly area: { readonly area: string; readonly district: string | null } | null;
    readonly utilityOperator: string | null;
    readonly supplyPhase: (typeof lead.$inferSelect)['supplyPhase'];
    readonly sanctionedLoadKw: number | null;
  };
}

/**
 * A design's reads on the runtime pool. A lead's designs are read with the lead; one design by who its
 * lead is in reach of, or whose presets read every design — another company's design and one out of reach
 * answer alike, as no such design.
 */
@Injectable()
export class StudioRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The lead's designs, newest change first; `null` when the lead is not the reader's to see. */
  designsOf(reader: LeadReader, leadId: string): Promise<readonly DesignRow[] | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if ((await findLeadInScope(tx, reader, leadId)) === null) return null;
      return tx
        .select(designColumns)
        .from(design)
        .innerJoin(author, eq(author.id, design.createdBy))
        .where(and(eq(design.tenantId, tenantId), eq(design.leadId, leadId)))
        .orderBy(desc(design.updatedAt), desc(design.id));
    });
  }

  /** One design with its lead's site; `null` when it is not the reader's to read. */
  factsOf(reader: LeadReader, designId: string): Promise<DesignFacts | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({
          ...designColumns,
          leadId: lead.id,
          leadInReach: sql<boolean>`coalesce(${leadScopeWhere(reader.scope, reader.actorId)}, false)`,
          customerName: customer.name,
          customerPhone: customer.phoneE164,
          roofType: lead.roofType,
          segment: lead.segment,
          monthlyBillMinor: lead.monthlyBillMinor,
          ...siteColumns,
        })
        .from(design)
        .innerJoin(author, eq(author.id, design.createdBy))
        .innerJoin(lead, and(eq(lead.id, design.leadId), eq(lead.tenantId, design.tenantId)))
        .innerJoin(customer, leadCustomerJoin)
        .where(
          and(eq(design.tenantId, tenantId), eq(design.id, designId), designReadWhere(reader)),
        );
      if (row === undefined) return null;
      return {
        design: row,
        leadId: row.leadId,
        leadInReach: row.leadInReach,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        roofType: row.roofType,
        segment: row.segment,
        monthlyBillMinor: row.monthlyBillMinor,
        site: siteOf(row),
      };
    });
  }
}
