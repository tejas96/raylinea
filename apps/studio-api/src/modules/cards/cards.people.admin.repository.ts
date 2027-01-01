import { type PersonOnCard, personOnCardSchema } from '@raylinea/contracts';
import {
  type DbTransaction,
  personCard,
  tenantMembership,
  userAccount,
  uuidv7,
} from '@raylinea/db/studio';
import type { UiLanguage } from '@raylinea/domain';
import { inBatches } from '@raylinea/server/db/in-batches';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { changedColumns } from './cards.diff';

type AccountColumns = Partial<typeof userAccount.$inferInsert>;

/** The product's facts of a person. Their language is theirs to change, so it comes only when it differs. */
const accountFacts = (
  companyLanguage: UiLanguage,
): ((person: PersonOnCard) => AccountColumns)[] => [
  ({ name }) => ({ name }),
  ({ phone }) => ({ contactPhoneE164: phone }),
  ({ language }) => ({ interfaceLanguage: language ?? companyLanguage }),
];

/**
 * The company's people are the card's list: a new one gets an account, a changed one is changed, and
 * one who is not on it any more can no longer come in. Their row stays, as designs and papers name them.
 */
export async function takePeople(
  tx: DbTransaction,
  tenantId: string,
  people: readonly PersonOnCard[],
  companyLanguage: UiLanguage,
  now: Date,
): Promise<void> {
  const held = await tx
    .select({
      userId: personCard.userAccountId,
      ref: personCard.externalRef,
      lastCard: personCard.lastCard,
      status: tenantMembership.status,
    })
    .from(personCard)
    .innerJoin(
      tenantMembership,
      and(
        eq(tenantMembership.tenantId, personCard.tenantId),
        eq(tenantMembership.userAccountId, personCard.userAccountId),
      ),
    )
    .where(eq(personCard.tenantId, tenantId));
  const byRef = new Map(held.map((row) => [row.ref, row]));
  const listed = new Set(people.map(({ ref }) => ref));
  await addPeople(
    tx,
    tenantId,
    people.filter(({ ref }) => !byRef.has(ref)),
    companyLanguage,
    now,
  );
  for (const person of people) {
    const row = byRef.get(person.ref);
    if (row !== undefined) await changePerson(tx, tenantId, row, person, companyLanguage);
  }
  const back = held.filter((row) => row.status !== 'active' && listed.has(row.ref));
  const gone = held.filter((row) => row.status === 'active' && !listed.has(row.ref));
  await setMembership(tx, tenantId, back, 'active');
  await setMembership(tx, tenantId, gone, 'deactivated');
}

async function addPeople(
  tx: DbTransaction,
  tenantId: string,
  people: readonly PersonOnCard[],
  companyLanguage: UiLanguage,
  now: Date,
): Promise<void> {
  await inBatches(people, async (batch) => {
    const made = batch.map((person) => ({ person, userAccountId: uuidv7() }));
    await tx.insert(userAccount).values(
      made.map(({ person: { name, phone, language }, userAccountId }) => ({
        id: userAccountId,
        name,
        // Only shown: no person signs in here, and two of them may share a phone.
        contactPhoneE164: phone,
        interfaceLanguage: language ?? companyLanguage,
        unitPreference: 'metric' as const,
        createdAt: now,
      })),
    );
    await tx.insert(tenantMembership).values(
      made.map(({ userAccountId }) => ({
        ...{ tenantId, userAccountId, status: 'active' as const },
        ...{ coachMarksDismissed: 0, authorizationVersion: 0, createdAt: now },
      })),
    );
    await tx.insert(personCard).values(
      made.map(({ person, userAccountId }) => ({
        ...{ tenantId, userAccountId, externalRef: person.ref },
        ...{ access: person.access, seesAll: person.seesAll, lastCard: person },
      })),
    );
  });
}

async function changePerson(
  tx: DbTransaction,
  tenantId: string,
  row: { readonly userId: string; readonly lastCard: Readonly<Record<string, unknown>> },
  person: PersonOnCard,
  companyLanguage: UiLanguage,
): Promise<void> {
  const before = personOnCardSchema.parse(row.lastCard);
  const facts = changedColumns(accountFacts(companyLanguage), person, before);
  if (Object.keys(facts).length > 0) {
    await tx.update(userAccount).set(facts).where(eq(userAccount.id, row.userId));
  }
  const rights = changedColumns<PersonOnCard, PersonOnCard>([(card) => card], person, before);
  if (Object.keys(rights).length === 0) return;
  await tx
    .update(personCard)
    .set({ access: person.access, seesAll: person.seesAll, lastCard: person })
    .where(and(eq(personCard.tenantId, tenantId), eq(personCard.userAccountId, row.userId)));
}

async function setMembership(
  tx: DbTransaction,
  tenantId: string,
  rows: readonly { readonly userId: string }[],
  status: 'active' | 'deactivated',
): Promise<void> {
  await inBatches(rows, async (batch) => {
    await tx
      .update(tenantMembership)
      .set({ status, authorizationVersion: sql`${tenantMembership.authorizationVersion} + 1` })
      .where(
        and(
          eq(tenantMembership.tenantId, tenantId),
          inArray(
            tenantMembership.userAccountId,
            batch.map(({ userId }) => userId),
          ),
        ),
      );
  });
}
