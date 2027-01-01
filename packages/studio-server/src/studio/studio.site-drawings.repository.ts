import { studioDocumentSchema } from '@raylinea/contracts';
import { type DbTransaction, design, designDocument } from '@raylinea/db/studio';
import { type Coordinate, drawingsAfterPinMove } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { sitePinOf } from '@raylinea/server/wire-parts';
import { and, eq, inArray } from 'drizzle-orm';
import { dealOfCompany } from '../deal/deal.public';

/** The site's pin as the deal holds it now, before a save moves it. */
export async function storedPinOf(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<Coordinate | null> {
  const on = await dealOfCompany(tx, tenantId, dealId);
  return on && sitePinOf(on.siteLatitude, on.siteLongitude);
}

/** The drawing of each design of the deal. */
async function drawnOf(
  tx: DbTransaction,
  { tenantId, dealId }: { readonly tenantId: string; readonly dealId: string },
) {
  const rows = await tx
    .select({
      designId: designDocument.designId,
      body: designDocument.body,
      version: designDocument.version,
    })
    .from(designDocument)
    .innerJoin(
      design,
      and(eq(design.tenantId, designDocument.tenantId), eq(design.id, designDocument.designId)),
    )
    .where(and(eq(designDocument.tenantId, tenantId), eq(design.dealId, dealId)));
  return rows.map(({ body, ...row }) => ({ ...row, document: studioDocumentSchema.parse(body) }));
}

/**
 * Whether a drawing of the deal stands by its pin, so a pin moved to `after` would take it along or
 * leave it behind: then only a person moves it. The caller holds the deal's lock.
 */
export async function movesWithThePin(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  after: Coordinate,
): Promise<boolean> {
  const before = await storedPinOf(tx, on.tenantId, on.dealId);
  const documents = (await drawnOf(tx, on)).map((row) => row.document);
  const moved = drawingsAfterPinMove(documents, before, after, false);
  return moved.kind === 'refused' || moved.documents.some((document) => document !== null);
}

/**
 * Every design of the deal follows its pin (`drawingsAfterPinMove`): a fix keeps each roof on its
 * house, another site clears the roofs once the person agreed. `false` when roofs would be left
 * behind and they were not asked; nothing is written then. The caller holds the deal's lock, the
 * one a document save takes first, so no save lands between the read and the write. Each document
 * written is a new version by this person: a studio still open on the old one is refused its next
 * save, and reads the moved one.
 */
export async function drawingsFollowPin(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  move: {
    readonly before: Coordinate | null;
    readonly after: Coordinate;
    readonly remove: boolean;
  },
  act: Act,
): Promise<boolean> {
  const { tenantId } = on;
  const rows = await drawnOf(tx, on);
  const documents = rows.map((row) => row.document);
  const after = drawingsAfterPinMove(documents, move.before, move.after, move.remove);
  if (after.kind === 'refused') return false;
  const now = new Date(act.now);
  const written: string[] = [];
  for (const [i, row] of rows.entries()) {
    const document = after.documents[i];
    if (document == null) continue;
    await tx
      .update(designDocument)
      .set({
        schemaVersion: document.schemaVersion,
        body: document,
        version: row.version + 1,
        savedAt: now,
        savedBy: act.actorUserId,
        savedOpening: null,
      })
      .where(and(eq(designDocument.tenantId, tenantId), eq(designDocument.designId, row.designId)));
    written.push(row.designId);
  }
  if (written.length > 0) {
    await tx
      .update(design)
      .set({ updatedAt: now, updatedBy: act.actorUserId })
      .where(and(eq(design.tenantId, tenantId), inArray(design.id, written)));
  }
  return true;
}
