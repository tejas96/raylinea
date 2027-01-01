import { Inject, Injectable } from '@nestjs/common';
import { type MemberRef, siteChangesSchema } from '@raylinea/contracts';
import {
  type DbTransaction,
  designStage,
  designVersion,
  type TenantPool,
  userAccount,
} from '@raylinea/db/studio';
import {
  type DrawingStage,
  type RoofFacts,
  type SiteChange,
  stageOnSheets,
} from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, desc, eq } from 'drizzle-orm';
import { isDrawnSame } from './internal/design-signs';
import { lockedDesign } from './studio.design-read.repository';
import { designNowIn, type VersionMade, versionsIn } from './studio.design-sign-log.repository';
import { type VersionAsk, versionIn } from './studio.design-version.repository';

/** The version that was last for construction, and when that was said. */
interface Construction {
  readonly versionId: string;
  readonly version: number;
  readonly at: Date;
}

/** What the newest line of a design says. */
export interface StageLine {
  readonly id: string;
  readonly stage: DrawingStage;
  readonly construction: Construction | null;
  readonly changes: readonly SiteChange[];
  readonly by: MemberRef;
  readonly at: Date;
}

export interface StageRead {
  /** The save of the design that it is read against; 0: nothing is saved. */
  readonly saved: number;
  /**
   * The version that has the drawings as they stand: the one for construction where it still does, else the newest.
   * `null`: neither does.
   */
  readonly asVersion: number | null;
  /** `null`: nobody said anything yet. */
  readonly line: StageLine | null;
  /** The drawings are not as the version for construction has them. */
  readonly changed: boolean;
}

/** What a person says now, with the line that was on their screen. */
export type StageToKeep = { readonly seen: string | null } & (
  | { readonly is: 'stage'; readonly stage: DrawingStage }
  /** The design as it is now is for construction. */
  | { readonly is: 'construction'; readonly construction: Omit<VersionAsk, 'designId'> }
  | { readonly is: 'changes'; readonly changes: readonly SiteChange[] }
);

/** What the drawings of a design are told against, where they are as built. */
export interface BuiltFrom {
  readonly before:
    | (VersionMade & {
        /** The version that was for construction, and when that was said. */
        readonly version: number;
        readonly at: Date;
      })
    | null;
  readonly byHand: readonly SiteChange[];
}

/** What the drawings of a design say they are. */
export type StageDrawn = {
  /** The version for construction, where its drawings are those of now; `null`: they are not, or none was. */
  readonly crewVersion: number | null;
} & (
  | { readonly stage: Exclude<DrawingStage, 'as_built'>; readonly built: null }
  | { readonly stage: 'as_built'; readonly built: BuiltFrom }
);

/** The newest line of a design; `null`: it has none. */
export async function stageLineIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<StageLine | null> {
  const [row] = await tx
    .select({
      id: designStage.id,
      stage: designStage.stage,
      versionId: designStage.constructionVersionId,
      version: designVersion.number,
      constructionAt: designStage.constructionAt,
      changes: designStage.changes,
      at: designStage.decidedAt,
      by: designStage.decidedBy,
      byName: memberNameOf(userAccount),
    })
    .from(designStage)
    .innerJoin(userAccount, eq(userAccount.id, designStage.decidedBy))
    .leftJoin(designVersion, eq(designVersion.id, designStage.constructionVersionId))
    .where(and(eq(designStage.tenantId, tenantId), eq(designStage.designId, designId)))
    .orderBy(desc(designStage.decidedAt), desc(designStage.id))
    .limit(1);
  if (row === undefined) return null;
  const { id, stage, versionId, version, constructionAt, changes, at, by, byName } = row;
  return {
    ...{ id, stage, at, by: { userId: by, name: byName ?? '' } },
    construction:
      versionId === null || version === null || constructionAt === null
        ? null
        : { versionId, version, at: constructionAt },
    changes: siteChangesSchema.parse(changes),
  };
}

/** The version for construction, and whether its drawings are those of the design as it is saved now. */
async function builtFromIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  { versionId }: Construction,
  roofs: RoofFacts,
): Promise<{ readonly on: VersionMade; readonly isNow: boolean }> {
  const on = (await versionsIn(tx, tenantId, [versionId])).get(versionId);
  if (on === undefined) throw new Error('the version for construction is not there');
  const { now } = await designNowIn(tx, tenantId, designId);
  return { on, isNow: now !== null && isDrawnSame(on, now, roofs) };
}

/** What the sheets of a design as it stands say they are, with what they are told against as built. */
export async function stageDrawnIn(
  tx: DbTransaction,
  tenantId: string,
  { designId, roofs }: { readonly designId: string; readonly roofs: RoofFacts },
): Promise<StageDrawn> {
  const line = await stageLineIn(tx, tenantId, designId);
  if (line === null) return { stage: 'approval', built: null, crewVersion: null };
  const { stage, construction, changes: byHand } = line;
  const from = construction && (await builtFromIn(tx, tenantId, designId, construction, roofs));
  const crewVersion = from?.isNow === true ? (construction?.version ?? null) : null;
  if (stage !== 'as_built') {
    return { stage: stageOnSheets(stage, crewVersion === null), built: null, crewVersion };
  }
  const before = from &&
    construction && { ...from.on, version: construction.version, at: construction.at };
  return { stage, built: { before, byHand }, crewVersion };
}

/**
 * What the drawings of a company's designs are for, on the runtime pool. A line is written once and never changed. It
 * asks nobody's reach of the design: the service did.
 */
@Injectable()
export class StudioDesignStageRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  read(tenantId: string, designId: string, roofs: RoofFacts): Promise<StageRead> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const line = await stageLineIn(tx, tenantId, designId);
      const { saved, now } = await designNowIn(tx, tenantId, designId);
      const [last] = await tx
        .select({ versionId: designVersion.id, version: designVersion.number })
        .from(designVersion)
        .where(and(eq(designVersion.tenantId, tenantId), eq(designVersion.designId, designId)))
        .orderBy(desc(designVersion.number))
        .limit(1);
      const given = line?.construction ?? null;
      const candidates = [given, last].flatMap((each) => each ?? []);
      const kept = await versionsIn(
        tx,
        tenantId,
        candidates.map(({ versionId }) => versionId),
      );
      const isNow = ({ versionId }: { readonly versionId: string }) => {
        const on = kept.get(versionId);
        return now !== null && on !== undefined && isDrawnSame(on, now, roofs);
      };
      return {
        ...{ saved, line, asVersion: candidates.find(isNow)?.version ?? null },
        changed: given !== null && !isNow(given),
      };
    });
  }

  /**
   * `null`: there is no such design; `false`: somebody wrote since, the design was saved since, or no version was for
   * construction.
   */
  keep(tenantId: string, designId: string, said: StageToKeep, act: Act): Promise<boolean | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (!(await lockedDesign(tx, tenantId, designId))) return null;
      const last = await stageLineIn(tx, tenantId, designId);
      if ((last?.id ?? null) !== said.seen) return false;
      const next = await this.nextOf(tx, tenantId, designId, last, said, act);
      if (next === null) return false;
      const { stage, construction, changes } = next;
      await tx.insert(designStage).values({
        ...{ tenantId, designId, stage, changes },
        constructionVersionId: construction?.versionId ?? null,
        constructionAt: construction?.at ?? null,
        // The newest line decides, so one that is written after another is dated after it.
        decidedAt: new Date(Math.max(act.now, (last?.at.getTime() ?? 0) + 1)),
        decidedBy: act.actorUserId,
      });
      return true;
    });
  }

  /** The whole of the next line; `null`: it cannot be said. */
  private async nextOf(
    tx: DbTransaction,
    tenantId: string,
    designId: string,
    last: StageLine | null,
    said: StageToKeep,
    act: Act,
  ): Promise<
    | (Pick<StageLine, 'stage' | 'changes'> & {
        readonly construction: Pick<Construction, 'versionId' | 'at'> | null;
      })
    | null
  > {
    const { stage = 'approval', construction = null, changes = [] } = last ?? {};
    if (said.is === 'changes') return { stage, construction, changes: said.changes };
    if (said.is === 'stage') {
      const isUntold = said.stage === 'construction' && construction === null;
      return isUntold ? null : { stage: said.stage, construction, changes };
    }
    const of = await versionIn(tx, tenantId, { designId, ...said.construction }, act);
    if (of === null) return null;
    // What a person wrote was of the version before; with none before, it stays.
    const now = { versionId: of.id, at: new Date(act.now) };
    return { stage: 'construction', construction: now, changes: construction ? [] : changes };
  }
}
