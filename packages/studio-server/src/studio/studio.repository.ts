import { Inject, Injectable } from '@nestjs/common';
import { type DbTransaction, design, type TenantPool, userAccount } from '@raylinea/db/studio';
import type { Coordinate, DesignMount } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { sitePinOf } from '@raylinea/server/wire-parts';
import { and, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { deal, dealInReach, dealOfReader, dealRows, itsDeal } from '../deal/deal.public';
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

/** The site's facts as the deal holds them. */
const siteColumns = {
  siteName: deal.siteName,
  siteAddress: deal.siteAddress,
  siteLatitude: deal.siteLatitude,
  siteLongitude: deal.siteLongitude,
  siteArea: deal.siteArea,
  siteDistrict: deal.siteDistrict,
  siteUtility: deal.siteUtility,
  supplyPhase: deal.supplyPhase,
  sanctionedLoadKw: deal.sanctionedLoadKw,
};
/** What only some hosts are told of a site: the numbers the power company knows it by, and a newer place. */
const toldColumns = {
  consumerNumber: deal.consumerNumber,
  applicationNumber: deal.applicationNumber,
  movedLatitude: deal.movedLatitude,
  movedLongitude: deal.movedLongitude,
};
type SiteRow = Pick<typeof deal.$inferSelect, keyof typeof siteColumns>;

/** The site as the studio reads it, from the deal's columns. */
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
 * The site and the design's mount as a read gives them now, inside a write that holds the deal's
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
    .innerJoin(dealRows(), itsDeal(design))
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

/** A design opened: the design, and what its deal holds of the site and the customer. */
export interface DesignFacts {
  readonly design: DesignRow;
  readonly dealId: string;
  /** The reader's presets reach the deal itself, not its design alone. */
  readonly mayOpenDeal: boolean;
  readonly customerName: string | null;
  readonly customerPhone: string | null;
  /** The roof type the deal was qualified with; `null` where no one has said. */
  readonly roofType: (typeof deal.$inferSelect)['roofType'];
  readonly segment: (typeof deal.$inferSelect)['segment'];
  readonly monthlyBillMinor: number | null;
  readonly site: {
    readonly name: string | null;
    readonly address: string | null;
    readonly pin: { readonly latitude: number; readonly longitude: number } | null;
    readonly area: { readonly area: string; readonly district: string | null } | null;
    readonly utilityOperator: string | null;
    readonly supplyPhase: (typeof deal.$inferSelect)['supplyPhase'];
    readonly sanctionedLoadKw: number | null;
  };
  readonly consumerNumber: string | null;
  readonly applicationNumber: string | null;
  /** Where the host says the site is since a roof was drawn; `null`: where it stands. */
  readonly movedPin: Coordinate | null;
}

/**
 * A design's reads on the runtime pool. A deal's designs are read with the deal; one design by who its
 * deal is in reach of, or whose presets read every design — another company's design and one out of reach
 * answer alike, as no such design.
 */
@Injectable()
export class StudioRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The deal's designs, newest change first; `null` when the deal is not the reader's to see. */
  designsOf(reader: Reader, dealId: string): Promise<readonly DesignRow[] | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if ((await dealOfReader(tx, reader, dealId)) === null) return null;
      return tx
        .select(designColumns)
        .from(design)
        .innerJoin(author, eq(author.id, design.createdBy))
        .where(and(eq(design.tenantId, tenantId), eq(design.dealId, dealId)))
        .orderBy(desc(design.updatedAt), desc(design.id));
    });
  }

  /** One design with its deal's site; `null` when it is not the reader's to read. */
  factsOf(reader: Reader, designId: string): Promise<DesignFacts | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({
          ...designColumns,
          dealId: deal.id,
          mayOpenDeal: sql<boolean>`coalesce(${dealInReach(reader.scope, reader.actorId)}, false)`,
          customerName: deal.customerName,
          customerPhone: deal.customerPhoneE164,
          roofType: deal.roofType,
          segment: deal.segment,
          monthlyBillMinor: deal.monthlyBillMinor,
          ...siteColumns,
          ...toldColumns,
        })
        .from(design)
        .innerJoin(author, eq(author.id, design.createdBy))
        .innerJoin(dealRows(), itsDeal(design))
        .where(
          and(eq(design.tenantId, tenantId), eq(design.id, designId), designReadWhere(reader)),
        );
      if (row === undefined) return null;
      return {
        design: row,
        dealId: row.dealId,
        mayOpenDeal: row.mayOpenDeal,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        roofType: row.roofType,
        segment: row.segment,
        monthlyBillMinor: row.monthlyBillMinor,
        site: siteOf(row),
        consumerNumber: row.consumerNumber,
        applicationNumber: row.applicationNumber,
        movedPin: sitePinOf(row.movedLatitude, row.movedLongitude),
      };
    });
  }
}
