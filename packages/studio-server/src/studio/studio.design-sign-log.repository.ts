import {
  type DesignVersionFacts,
  designSignSaidSchema,
  designVersionFactsSchema,
  studioDocumentSchema,
  type VersionDrawing,
} from '@raylinea/contracts';
import { type DbTransaction, designSign, designVersion, userAccount } from '@raylinea/db/studio';
import type { DesignSignKind, RoofFacts } from '@raylinea/domain';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  notSignedYet,
  type SignedOn,
  type SignLine,
  type SignStand,
  standOf,
} from './internal/design-signs';
import { documentRowOf } from './studio.document.repository';
import { siteSeenNowOf } from './studio.repository';

const decider = alias(userAccount, 'sign_decider');
const receiver = alias(userAccount, 'sign_receiver');
const later = alias(designSign, 'later_sign');

/** The newest line of each kind, and any other of the same moment: nothing older decides (`signOffOf`). */
export async function newestLinesIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<readonly SignLine[]> {
  const rows = await tx
    .select({
      id: designSign.id,
      kind: designSign.kind,
      decision: designSign.decision,
      said: designSign.said,
      decidedAt: designSign.decidedAt,
      decidedBy: designSign.decidedBy,
      decidedByName: memberNameOf(decider),
      sentTo: designSign.sentTo,
      sentToName: memberNameOf(receiver),
      paperFileId: designSign.paperFileId,
      versionId: designSign.designVersionId,
      version: designVersion.number,
    })
    .from(designSign)
    .innerJoin(designVersion, eq(designVersion.id, designSign.designVersionId))
    .innerJoin(decider, eq(decider.id, designSign.decidedBy))
    .leftJoin(receiver, eq(receiver.id, designSign.sentTo))
    .where(
      and(
        eq(designSign.tenantId, tenantId),
        eq(designSign.designId, designId),
        sql`not exists (
          select 1 from ${designSign} ${later}
          where ${later.tenantId} = ${designSign.tenantId}
            and ${later.designId} = ${designSign.designId}
            and ${later.kind} = ${designSign.kind}
            and ${later.decidedAt} > ${designSign.decidedAt}
        )`,
      ),
    )
    .orderBy(desc(designSign.id));
  return rows.map((row) => ({ ...row, said: designSignSaidSchema.parse(row.said) }));
}

/** What a version was made of. */
export interface VersionMade extends SignedOn {
  readonly document: VersionDrawing['document'];
  readonly site: DesignVersionFacts['site'];
}

export async function versionsIn(
  tx: DbTransaction,
  tenantId: string,
  ids: readonly string[],
): Promise<ReadonlyMap<string, VersionMade>> {
  if (ids.length === 0) return new Map();
  const rows = await tx
    .select({ id: designVersion.id, body: designVersion.body, facts: designVersion.facts })
    .from(designVersion)
    .where(and(eq(designVersion.tenantId, tenantId), inArray(designVersion.id, [...ids])));
  return new Map(
    rows.map(({ id, body, facts }) => {
      const { site } = designVersionFactsSchema.pick({ site: true }).parse(facts);
      return [id, { document: studioDocumentSchema.parse(body), site }];
    }),
  );
}

/** A design as it is saved now; `now`: `null` where nothing is, or it is not there. */
export async function designNowIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<{ readonly saved: number; readonly now: SignedOn | null }> {
  const row = await documentRowOf(tx, tenantId, designId, false);
  const saved = row?.version ?? 0;
  const site = await siteSeenNowOf(tx, tenantId, designId);
  if (row === null || saved < 1 || site === null) return { saved, now: null };
  return { saved, now: { document: studioDocumentSchema.parse(row.body), site } };
}

/** Where the two signs of a design stand, against the save it has now; `saved` 0: nothing is saved. */
export interface SignsNow {
  readonly saved: number;
  readonly signs: Readonly<Record<DesignSignKind, SignStand>>;
}

/** The two signs of a design as it is saved now. It asks nobody's right: its caller did. */
export async function signsNowIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  roofs: RoofFacts,
): Promise<SignsNow> {
  const { saved, now } = await designNowIn(tx, tenantId, designId);
  const newest = await newestLinesIn(tx, tenantId, designId);
  if (now === null || newest.length === 0) {
    return { saved, signs: { steel: notSignedYet, electric: notSignedYet } };
  }
  const approved = newest.filter(({ decision }) => decision === 'approved');
  const versions = await versionsIn(tx, tenantId, [...new Set(approved.map((l) => l.versionId))]);
  const stand = (kind: DesignSignKind) => standOf(kind, newest, versions, now, roofs);
  return { saved, signs: { steel: stand('steel'), electric: stand('electric') } };
}
