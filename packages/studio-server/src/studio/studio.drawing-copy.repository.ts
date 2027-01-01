import { studioDocumentSchema } from '@raylinea/contracts';
import { type DbTransaction, designDocument } from '@raylinea/db/studio';
import { drawingCopied, type RoofFacts } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { and, eq } from 'drizzle-orm';

/**
 * A new design starts with the drawing of the one it was copied from: its own document,
 * first saved by the person who made the copy, with no turn to edit taken. The caller holds the
 * deal's lock, the one a document save takes first, so the drawing read is whole. A design nobody
 * saved has no drawing, and its copy opens empty too.
 */
export async function copyDrawing(
  tx: DbTransaction,
  tenantId: string,
  design: { readonly from: string; readonly to: string },
  facts: RoofFacts,
  act: Act,
): Promise<void> {
  const [source] = await tx
    .select({ body: designDocument.body, version: designDocument.version })
    .from(designDocument)
    .where(and(eq(designDocument.tenantId, tenantId), eq(designDocument.designId, design.from)));
  if (source === undefined || source.version === 0) return;
  const document = drawingCopied(studioDocumentSchema.parse(source.body), facts);
  await tx.insert(designDocument).values({
    designId: design.to,
    tenantId,
    schemaVersion: document.schemaVersion,
    body: document,
    version: 1,
    savedAt: new Date(act.now),
    savedBy: act.actorUserId,
  });
}
