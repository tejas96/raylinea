import { Inject, Injectable } from '@nestjs/common';
import { creditNote, subscriptionInvoice, type TenantPool } from '@raylinea/db';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';

export interface BillingPdf {
  readonly kind: 'invoice' | 'creditNote';
  readonly number: string;
  readonly fileId: string;
}

const pdfWhereMade = (
  kind: BillingPdf['kind'],
  { fileId, number }: { readonly fileId: string | null; readonly number: string },
): BillingPdf | null => (fileId === null ? null : { kind, number, fileId });

/**
 * Which file holds an invoice's or a credit note's PDF, on the tenant pool: the policy
 * and the predicate both, so a company finds only its own documents.
 */
@Injectable()
export class BillingDocumentRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The PDF, and what it is; `null` while it is not made, or for a document this company does not hold. */
  async pdfOf(tenantId: string, documentId: string): Promise<BillingPdf | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [invoice] = await tx
        .select({ fileId: subscriptionInvoice.pdfFileId, number: subscriptionInvoice.number })
        .from(subscriptionInvoice)
        .where(
          and(eq(subscriptionInvoice.tenantId, tenantId), eq(subscriptionInvoice.id, documentId)),
        )
        .limit(1);
      if (invoice !== undefined) return pdfWhereMade('invoice', invoice);
      const [note] = await tx
        .select({ fileId: creditNote.pdfFileId, number: creditNote.number })
        .from(creditNote)
        .where(and(eq(creditNote.tenantId, tenantId), eq(creditNote.id, documentId)))
        .limit(1);
      return note === undefined ? null : pdfWhereMade('creditNote', note);
    });
  }
}
