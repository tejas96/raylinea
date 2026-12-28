import {
  designSignSaidSchema,
  designVersionFactsSchema,
  studioDocumentSchema,
} from '@raylinea/contracts';
import { type DbTransaction, designSign, designVersion, userAccount } from '@raylinea/db';
import type { DesignSignKind, RoofFacts } from '@raylinea/domain';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { memberNameOf } from '../crm/crm.public';
import { type SignedOn, type SignLine, type SignStand, standOf } from './internal/design-signs';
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

/** What each version was made of: its drawing and its site. */
async function versionsIn(
  tx: DbTransaction,
  tenantId: string,
  ids: readonly string[],
): Promise<ReadonlyMap<string, SignedOn>> {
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

/** Where the two signs of a design stand, against the save it has now; `saved` 0: nothing is saved. */
export interface SignsNow {
  readonly saved: number;
  readonly signs: Readonly<Record<DesignSignKind, SignStand>>;
}

const NOT_SIGNED: SignStand = { state: 'awaiting', line: null, changes: [] };

/** The two signs of a design as it is saved now. It asks nobody's right: its caller did. */
export async function signsNowIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  roofs: RoofFacts,
): Promise<SignsNow> {
  const row = await documentRowOf(tx, tenantId, designId, false);
  const site = await siteSeenNowOf(tx, tenantId, designId);
  const newest = await newestLinesIn(tx, tenantId, designId);
  if (row === null || row.version < 1 || site === null || newest.length === 0) {
    return { saved: row?.version ?? 0, signs: { steel: NOT_SIGNED, electric: NOT_SIGNED } };
  }
  const approved = newest.filter(({ decision }) => decision === 'approved');
  const versions = await versionsIn(tx, tenantId, [...new Set(approved.map((l) => l.versionId))]);
  const now = { document: studioDocumentSchema.parse(row.body), site };
  const stand = (kind: DesignSignKind) => standOf(kind, newest, versions, now, roofs);
  return { saved: row.version, signs: { steel: stand('steel'), electric: stand('electric') } };
}
