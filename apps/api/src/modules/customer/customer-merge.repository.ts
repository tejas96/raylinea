import { consent, customerContact, customerPaper, file, lead, site } from '@raylinea/db';
import { and, eq, ne } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

interface Merge {
  readonly companyId: string;
  /** The customer and the lead that go, and those that stay. */
  readonly from: { readonly customerId: string; readonly leadId: string };
  readonly to: { readonly customerId: string; readonly leadId: string };
}

/**
 * The houses, the contacts, the papers and the other leads of one customer become another one's. The lead
 * that goes keeps its old customer: by it the timeline finds what happened there (`wasOnce`).
 */
export async function mergeCustomer(
  tx: CompanyTx,
  { companyId, from, to: into }: Merge,
): Promise<void> {
  const fromId = from.customerId;
  const toId = into.customerId;
  const to = { customerId: toId };
  await tx
    .update(site)
    .set(to)
    .where(and(eq(site.tenantId, companyId), eq(site.customerId, fromId)));
  await tx
    .update(customerContact)
    .set(to)
    .where(and(eq(customerContact.tenantId, companyId), eq(customerContact.customerId, fromId)));
  await tx
    .update(lead)
    .set(to)
    .where(
      and(eq(lead.tenantId, companyId), eq(lead.customerId, fromId), ne(lead.id, from.leadId)),
    );
  await copyConsents(tx, companyId, fromId, toId);
  await mergePapers(tx, companyId, fromId, toId);
}

/** A ledger is never changed, so what was said there is written down once more here, with its own day. */
async function copyConsents(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  const rows = await tx
    .select()
    .from(consent)
    .where(and(eq(consent.tenantId, companyId), eq(consent.customerId, fromId)));
  if (rows.length === 0) return;
  await tx
    .insert(consent)
    .values(rows.map(({ id: _id, ...row }) => ({ ...row, customerId: toId })));
}

/** A lead that went into the one that goes now leads to the one that stays. */
export async function passMerged(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  await tx
    .update(lead)
    .set({ mergedInto: toId })
    .where(and(eq(lead.tenantId, companyId), eq(lead.mergedInto, fromId)));
}

/** A customer has one paper of each kind: the files of the second one hang on the first. */
async function mergePapers(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  const papersOf = (customerId: string) =>
    tx
      .select()
      .from(customerPaper)
      .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.customerId, customerId)));
  const kept = await papersOf(toId);
  const gone = await papersOf(fromId);
  for (const paper of gone) {
    const same = kept.find(({ type }) => type === paper.type && type !== 'other');
    if (same === undefined) continue;
    await tx
      .update(file)
      .set({ subjectId: same.id })
      .where(and(eq(file.tenantId, companyId), eq(file.subjectId, paper.id)));
    await tx
      .update(customerPaper)
      .set({
        receivedAt: same.receivedAt ?? paper.receivedAt,
        askedAt: same.askedAt ?? paper.askedAt,
      })
      .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.id, same.id)));
    await tx
      .delete(customerPaper)
      .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.id, paper.id)));
  }
  await tx
    .update(customerPaper)
    .set({ customerId: toId })
    .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.customerId, fromId)));
}
