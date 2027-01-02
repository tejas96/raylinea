import { companyRegistration } from '@raylinea/db';
import { and, asc, eq, isNotNull, isNull, lte, ne, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type RegistrationRow = typeof companyRegistration.$inferSelect;

const rowOf = (companyId: string, id: string) =>
  and(eq(companyRegistration.tenantId, companyId), eq(companyRegistration.id, id));

export function listRegistrations(tx: CompanyTx, companyId: string): Promise<RegistrationRow[]> {
  return tx
    .select()
    .from(companyRegistration)
    .where(eq(companyRegistration.tenantId, companyId))
    .orderBy(asc(companyRegistration.type), asc(companyRegistration.id));
}

export async function lockRegistration(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<RegistrationRow> {
  return foundOne(
    await tx.select().from(companyRegistration).where(rowOf(companyId, id)).for('update'),
  );
}

export async function addRegistration(
  tx: CompanyTx,
  values: typeof companyRegistration.$inferInsert,
): Promise<RegistrationRow> {
  return foundOne(await tx.insert(companyRegistration).values(values).returning());
}

export async function changeRegistration(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<RegistrationRow>,
): Promise<RegistrationRow> {
  return foundOne(
    await tx.update(companyRegistration).set(values).where(rowOf(companyId, id)).returning(),
  );
}

export async function removeRegistration(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<void> {
  await tx.delete(companyRegistration).where(rowOf(companyId, id));
}

/** Those that end up to a day and that nobody was told of yet, each marked as told. */
export function takeEnding(tx: CompanyTx, companyId: string, upTo: string) {
  return tx
    .update(companyRegistration)
    .set({ remindedFor: sql`${companyRegistration.validUntil}` })
    .where(
      and(
        eq(companyRegistration.tenantId, companyId),
        isNotNull(companyRegistration.validUntil),
        lte(companyRegistration.validUntil, upTo),
        or(
          isNull(companyRegistration.remindedFor),
          ne(companyRegistration.remindedFor, companyRegistration.validUntil),
        ),
      ),
    )
    .returning();
}
