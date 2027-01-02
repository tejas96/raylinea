import { Inject, Injectable } from '@nestjs/common';
import { type CompanyCard, companyCardSchema, uuidSchema } from '@raylinea/contracts';
import {
  businessProfile,
  companyCard,
  type Db,
  type DbTransaction,
  personCard,
  taxRegistration,
  tenant,
  tenantMembership,
} from '@raylinea/db/studio';
import type { TrancheTemplateDefault, UiLanguage } from '@raylinea/domain';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import {
  type ProposalDefaultsToWrite,
  seedTenantSettings,
  writeBrandColour,
  writeProposalDefaults,
} from '@raylinea/studio-server/settings';
import { and, eq, notInArray, sql } from 'drizzle-orm';
import { changedColumns } from './cards.diff';
import { takePeople } from './cards.people.admin.repository';

/** A company card with its logo in the store: what the next card is compared with. */
export type KeptCompanyCard = Omit<CompanyCard, 'logo' | 'people'> & {
  readonly logoFileId: string | null;
};
/* A newer server may have written the row: a field that this one does not know is left out. */
const keptCardSchema = companyCardSchema
  .omit({ logo: true, people: true })
  .extend({ logoFileId: uuidSchema.nullable() })
  .strip();

/** A company as its next card meets it. */
export interface HeldCompany {
  readonly tenantId: string;
  readonly marketCode: string;
  /** The number of the last card taken; `null` until the first one is. */
  readonly number: number | null;
  /** The number of the last proposal defaults taken; 0 until the first are. */
  readonly defaultsNumber: number;
  readonly language: UiLanguage;
}

type TenantColumns = Partial<typeof tenant.$inferInsert>;
type ProfileColumns = Partial<typeof businessProfile.$inferInsert>;

const TENANT_FACTS: readonly ((card: KeptCompanyCard) => TenantColumns)[] = [
  ({ name }) => ({ companyName: name }),
  ({ city }) => ({ city }),
  ({ timeZone }) => ({ timezone: timeZone }),
  ({ language }) => ({ defaultLanguage: language }),
  ({ usualSystemKwp: kwp }) => ({ typicalSystemKwp: kwp === null ? null : String(kwp) }),
];

const PROFILE_FACTS: readonly ((card: KeptCompanyCard) => ProfileColumns)[] = [
  ({ address }) => ({ address }),
  ({ postalCode }) => ({ postalCode }),
  ({ logoFileId }) => ({ logoFileId }),
  // Whole details and half-typed ones are never stored together.
  ({ bankDetails }) => ({ bankDetails, ...(bankDetails !== null && { bankDetailsTyped: null }) }),
  ({ phone }) => ({ phoneE164: phone }),
  ({ email }) => ({ email }),
  ({ website }) => ({ website }),
];

/**
 * A product's companies. A card crosses tenancy, as it comes before its company is known, so it is
 * written on the admin path, and every statement here names the company itself.
 */
@Injectable()
export class CompanyCardAdminRepository {
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async find(productId: string, ref: string): Promise<HeldCompany | null> {
    return heldBy(this.db, productId, ref);
  }

  /** The company, made on its first card with the settings that every company starts with. */
  async make(
    productId: string,
    ref: string,
    card: CompanyCard,
    start: {
      readonly currencyCode: string;
      readonly standardSplits: readonly TrancheTemplateDefault[];
    },
    now: number,
  ): Promise<HeldCompany> {
    return this.db.transaction(async (tx) => {
      // Two first cards at once: the second waits here, and finds what the first made.
      const lock = `company-card:${productId}:${ref}`;
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock}, 0))`);
      const held = await heldBy(tx, productId, ref);
      if (held !== null) return held;
      const at = new Date(now);
      const [made] = await tx
        .insert(tenant)
        .values({
          companyName: card.name,
          city: card.city,
          marketCode: card.country,
          currencyCode: start.currencyCode,
          defaultLanguage: card.language,
          timezone: card.timeZone,
          createdAt: at,
        })
        .returning({ id: tenant.id });
      if (made === undefined) throw new Error('tenant insert returned no row');
      const tenantId = made.id;
      await seedTenantSettings(tx, { tenantId, now, standardSplits: start.standardSplits });
      // An empty last card: the company stands, and nothing of a card is taken yet.
      await tx.insert(companyCard).values({
        ...{ tenantId, productId, externalRef: ref, cardNumber: 0, lastCard: {} },
        receivedAt: at,
      });
      return {
        ...{ tenantId, marketCode: card.country, number: null },
        ...{ defaultsNumber: 0, language: card.language },
      };
    });
  }

  /** Takes a card over, unless its number is not above the one held: then it answers that number. */
  async take(
    tenantId: string,
    card: KeptCompanyCard,
    people: CompanyCard['people'],
    now: Date,
  ): Promise<{ readonly taken: boolean; readonly number: number }> {
    return this.db.transaction(async (tx) => {
      const [held] = await tx
        .select({ number: companyCard.cardNumber, lastCard: companyCard.lastCard })
        .from(companyCard)
        .where(eq(companyCard.tenantId, tenantId))
        .for('update');
      if (held === undefined) throw new Error('a company card vanished before it was taken');
      const before = lastCardOf(held.lastCard);
      if (before !== null && card.number <= held.number) {
        return { taken: false, number: held.number };
      }
      const facts = changedColumns(TENANT_FACTS, card, before);
      if (Object.keys(facts).length > 0) {
        await tx.update(tenant).set(facts).where(eq(tenant.id, tenantId));
      }
      const profile = changedColumns(PROFILE_FACTS, card, before);
      if (Object.keys(profile).length > 0) {
        await tx
          .update(businessProfile)
          .set({ ...profile, updatedAt: now })
          .where(eq(businessProfile.tenantId, tenantId));
      }
      await takeTaxRegistrations(tx, tenantId, card, before, now);
      if (card.brandColour !== (before?.brandColour ?? null)) {
        await writeBrandColour(tx, tenantId, card.brandColour, now);
      }
      if (people !== undefined) await takePeople(tx, tenantId, people, card.language, now);
      await tx
        .update(companyCard)
        .set({
          ...{ cardNumber: card.number, lastCard: card, paused: card.paused, receivedAt: now },
        })
        .where(eq(companyCard.tenantId, tenantId));
      return { taken: true, number: card.number };
    });
  }

  /** Takes the proposal defaults over whole, unless their number is not above the one held. */
  async takeDefaults(
    tenantId: string,
    number: number,
    defaults: ProposalDefaultsToWrite,
    now: Date,
  ): Promise<{ readonly taken: boolean; readonly number: number }> {
    return this.db.transaction(async (tx) => {
      const [held] = await tx
        .select({ number: companyCard.defaultsNumber })
        .from(companyCard)
        .where(eq(companyCard.tenantId, tenantId))
        .for('update');
      if (held === undefined) throw new Error('a company card vanished before it was taken');
      if (number <= held.number) return { taken: false, number: held.number };
      await writeProposalDefaults(tx, tenantId, defaults, now);
      await tx
        .update(companyCard)
        .set({ defaultsNumber: number })
        .where(eq(companyCard.tenantId, tenantId));
      return { taken: true, number };
    });
  }

  /** The person a token is asked for, where the product still has them on its list. */
  async personOf(
    productId: string,
    company: string,
    person: string,
  ): Promise<{ readonly tenantId: string; readonly userId: string } | null> {
    const [row] = await this.db
      .select({ tenantId: personCard.tenantId, userId: personCard.userAccountId })
      .from(companyCard)
      .innerJoin(personCard, eq(personCard.tenantId, companyCard.tenantId))
      .innerJoin(
        tenantMembership,
        and(
          eq(tenantMembership.tenantId, personCard.tenantId),
          eq(tenantMembership.userAccountId, personCard.userAccountId),
          eq(tenantMembership.status, 'active'),
        ),
      )
      .where(
        and(
          eq(companyCard.productId, productId),
          eq(companyCard.externalRef, company),
          eq(personCard.externalRef, person),
        ),
      );
    return row ?? null;
  }
}

async function heldBy(
  db: Db | DbTransaction,
  productId: string,
  ref: string,
): Promise<HeldCompany | null> {
  const [row] = await db
    .select({
      tenantId: companyCard.tenantId,
      marketCode: tenant.marketCode,
      number: companyCard.cardNumber,
      lastCard: companyCard.lastCard,
      defaultsNumber: companyCard.defaultsNumber,
      language: tenant.defaultLanguage,
    })
    .from(companyCard)
    .innerJoin(tenant, eq(tenant.id, companyCard.tenantId))
    .where(and(eq(companyCard.productId, productId), eq(companyCard.externalRef, ref)));
  if (row === undefined) return null;
  const { lastCard, number, ...company } = row;
  return { ...company, number: lastCardOf(lastCard) === null ? null : number };
}

/** The last card, read with today's defaults for a field that it is older than; `null`: none was taken. */
const lastCardOf = (stored: Readonly<Record<string, unknown>>): KeptCompanyCard | null =>
  Object.keys(stored).length === 0 ? null : keptCardSchema.parse(stored);

/** The registrations are one fact: a changed list replaces the stored one. */
async function takeTaxRegistrations(
  tx: DbTransaction,
  tenantId: string,
  card: KeptCompanyCard,
  before: KeptCompanyCard | null,
  now: Date,
): Promise<void> {
  const { taxRegistrations } = changedColumns<
    KeptCompanyCard,
    Pick<KeptCompanyCard, 'taxRegistrations'>
  >([({ taxRegistrations: rows }) => ({ taxRegistrations: rows })], card, before);
  if (taxRegistrations === undefined) return;
  const kept = taxRegistrations.map(({ registrationType }) => registrationType);
  await tx
    .delete(taxRegistration)
    .where(
      and(
        eq(taxRegistration.tenantId, tenantId),
        kept.length === 0 ? undefined : notInArray(taxRegistration.registrationType, kept),
      ),
    );
  if (taxRegistrations.length === 0) return;
  await tx
    .insert(taxRegistration)
    .values(taxRegistrations.map((row) => ({ ...row, tenantId, createdAt: now })))
    .onConflictDoUpdate({
      target: [taxRegistration.tenantId, taxRegistration.registrationType],
      set: { value: sql`excluded.value` },
    });
}
