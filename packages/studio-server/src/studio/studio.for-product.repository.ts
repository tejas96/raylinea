import { Inject, Injectable } from '@nestjs/common';
import {
  type DesignVersionFacts,
  designVersionFactsSchema,
  type MemberRef,
  studioDocumentSchema,
} from '@raylinea/contracts';
import { designPaper, designVersion, type TenantPool, userAccount } from '@raylinea/db/studio';
import type { StudioDocument } from '@raylinea/domain';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, desc, eq } from 'drizzle-orm';
import { dealIdOfDesign } from './studio.design-read.repository';

/** One kept version of a design, as a list names it. */
export interface KeptVersion {
  readonly version: number;
  readonly madeAt: Date;
  readonly by: MemberRef;
}

/** The drawing of a version, and what it counted. */
export interface VersionRead {
  readonly version: number;
  readonly document: StudioDocument;
  readonly count: DesignVersionFacts['count'];
}

/** One paper as a list names it. Its words stay unread, so one that a later release made is in the list too. */
export interface MadePaper {
  readonly id: string;
  readonly kind: string;
  /** Which of the handover papers. */
  readonly what: string | null;
  readonly reader: string | null;
  readonly version: number | null;
  readonly withRates: boolean;
  readonly day: string;
  readonly madeAt: Date;
}

/** What a product reads of a design beside its signs and its stage. Each asks for the company, and its caller for the deal. */
@Injectable()
export class StudioForProductRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** Whether the design is of this deal. */
  isOfDeal(tenantId: string, dealId: string, designId: string): Promise<boolean> {
    return this.db.withTenantTransaction(
      tenantId,
      async (tx) => (await dealIdOfDesign(tx, tenantId, designId)) === dealId,
    );
  }

  /** Every kept version, the newest first. */
  versionsOf(tenantId: string, designId: string): Promise<readonly KeptVersion[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({
          version: designVersion.number,
          madeAt: designVersion.createdAt,
          userId: designVersion.createdBy,
          name: memberNameOf(userAccount),
        })
        .from(designVersion)
        .innerJoin(userAccount, eq(userAccount.id, designVersion.createdBy))
        .where(and(eq(designVersion.tenantId, tenantId), eq(designVersion.designId, designId)))
        .orderBy(desc(designVersion.number));
      return rows.map(({ userId, name, ...row }) => ({ ...row, by: { userId, name: name ?? '' } }));
    });
  }

  version(tenantId: string, designId: string, number: number): Promise<VersionRead | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({ body: designVersion.body, facts: designVersion.facts })
        .from(designVersion)
        .where(
          and(
            eq(designVersion.tenantId, tenantId),
            eq(designVersion.designId, designId),
            eq(designVersion.number, number),
          ),
        );
      if (row === undefined) return null;
      const { count } = designVersionFactsSchema.parse(row.facts);
      return { version: number, document: studioDocumentSchema.parse(row.body), count };
    });
  }

  /** Every paper that was made of the design, the newest first. */
  papersOf(tenantId: string, designId: string): Promise<readonly MadePaper[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({
          id: designPaper.id,
          content: designPaper.content,
          version: designVersion.number,
          withRates: designPaper.withRates,
          madeAt: designPaper.createdAt,
        })
        .from(designPaper)
        .leftJoin(
          designVersion,
          and(
            eq(designVersion.id, designPaper.designVersionId),
            eq(designVersion.tenantId, designPaper.tenantId),
          ),
        )
        .where(and(eq(designPaper.tenantId, tenantId), eq(designPaper.designId, designId)))
        .orderBy(desc(designPaper.createdAt), desc(designPaper.id));
      return rows.map(({ content, ...row }) => ({
        ...row,
        // A BOM says no kind.
        kind: content.kind ?? 'bom',
        what: saidIn(content, 'what'),
        reader: saidIn(content, 'reader'),
        day: content.day,
      }));
    });
  }
}

/** One word of a paper, where its kind has it. */
function saidIn(content: object, name: string): string | null {
  const said: unknown = Reflect.get(content, name);
  return typeof said === 'string' ? said : null;
}
