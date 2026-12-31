import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type BomPaperContent,
  bomPaperContentSchema,
  type DrawingsPaperContent,
  drawingsPaperContentSchema,
  type EnergyPaperContent,
  energyPaperContentSchema,
  type RoofPaperContent,
  roofPaperContentSchema,
} from '@raylinea/contracts';
import {
  type DbTransaction,
  type DesignPaperEnvelope,
  designPaper,
  type TenantPool,
} from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';

/** What each kind of paper says, as it was made. */
interface PaperContents {
  readonly bom: BomPaperContent;
  readonly energy: EnergyPaperContent;
  readonly drawings: DrawingsPaperContent;
  readonly roof: RoofPaperContent;
}
export type DesignPaperKind = keyof PaperContents;

/** A paper as it was made, of which design, and whether it holds money. */
export type StoredPaper<Kind extends DesignPaperKind = DesignPaperKind> = {
  readonly [Of in Kind]: {
    readonly kind: Of;
    readonly id: string;
    readonly designId: string;
    readonly withRates: boolean;
    readonly content: PaperContents[Of];
  };
}[Kind];

export const isPaperOf = <Kind extends DesignPaperKind>(
  paper: StoredPaper,
  kind: Kind,
): paper is StoredPaper & StoredPaper<Kind> => paper.kind === kind;

interface PaperOfVersion<Content> {
  readonly tenantId: string;
  readonly designId: string;
  /** The save of the design it was counted from. */
  readonly saved: number;
  /** `undefined`: the page it comes from sends no count, so the paper is of no version. */
  readonly versionId: string | undefined;
  readonly withRates: boolean;
  readonly content: Content;
}

/** Of all it says, its day and its maker with it: the same made again that day is the same paper. */
const paperHashOf = (content: DesignPaperEnvelope): string =>
  createHash('sha256').update(JSON.stringify(content)).digest('hex');

/** The paper as it is kept: the one that is there already, where the same was made before. */
export async function paperKeptIn<Content extends DesignPaperEnvelope>(
  tx: DbTransaction,
  { tenantId, designId, saved, versionId, withRates, content }: PaperOfVersion<Content>,
  act: Act,
): Promise<{ readonly id: string; readonly content: Content }> {
  const contentHash = paperHashOf(content);
  const [kept] = await tx
    .insert(designPaper)
    .values({
      ...{ tenantId, designId, version: saved, designVersionId: versionId },
      ...{ content, contentHash, withRates },
      ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
    })
    .onConflictDoNothing({
      target: [designPaper.tenantId, designPaper.designId, designPaper.contentHash],
    })
    .returning({ id: designPaper.id });
  if (kept !== undefined) return { id: kept.id, content };
  const [same] = await tx
    .select({ id: designPaper.id })
    .from(designPaper)
    .where(
      and(
        eq(designPaper.tenantId, tenantId),
        eq(designPaper.designId, designId),
        eq(designPaper.contentHash, contentHash),
      ),
    );
  if (same === undefined) throw new Error('the paper is neither written nor there');
  return { id: same.id, content };
}

/** A kind of a later release fits no shape: its read fails here, and one that is tried again meets a machine that knows it. */
function readOf(content: DesignPaperEnvelope) {
  switch (content.kind) {
    case undefined:
      return { kind: 'bom', content: bomPaperContentSchema.parse(content) } as const;
    case 'drawings':
      return { kind: 'drawings', content: drawingsPaperContentSchema.parse(content) } as const;
    case 'roof':
      return { kind: 'roof', content: roofPaperContentSchema.parse(content) } as const;
    default:
      return { kind: 'energy', content: energyPaperContentSchema.parse(content) } as const;
  }
}

/** The papers of a company's designs, on the runtime pool. A paper is written once and never changed. */
@Injectable()
export class StudioPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  find(tenantId: string, paperId: string): Promise<StoredPaper | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const { id, designId, withRates, content } = designPaper;
      const [row] = await tx
        .select({ id, designId, withRates, content })
        .from(designPaper)
        .where(and(eq(designPaper.tenantId, tenantId), eq(designPaper.id, paperId)));
      return row === undefined ? null : { ...row, ...readOf(row.content) };
    });
  }
}
