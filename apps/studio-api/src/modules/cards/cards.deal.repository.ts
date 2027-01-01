import { Inject, Injectable } from '@nestjs/common';
import { type DealCard, dealCardSchema } from '@raylinea/contracts';
import {
  type DbTransaction,
  deal,
  dealCard,
  personCard,
  proposal,
  proposalVersion,
  type TenantPool,
  uuidv7,
} from '@raylinea/db/studio';
import { type Coordinate, type MinorUnits, roundPin } from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { withdrawOfClosedDeal } from '@raylinea/studio-server/proposals';
import { movesWithThePin } from '@raylinea/studio-server/studio';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { takeContacts } from './cards.contacts.repository';
import { changedColumns } from './cards.diff';

type CardRow = typeof dealCard.$inferSelect;
type CardColumns = Partial<CardRow>;

/** A card as it is compared: its bill in whole units of the company's money, read before. */
export interface DealToTake {
  readonly ref: string;
  readonly card: DealCard;
  readonly billOf: (card: DealCard) => MinorUnits | null;
}

export type DealTaken =
  | {
      readonly outcome: 'done';
      readonly taken: boolean;
      readonly number: number;
      readonly dealId: string;
    }
  | { readonly outcome: 'unknown-people'; readonly refs: readonly string[] }
  | { readonly outcome: 'not-its-version' };

/** The product's deals, as its cards tell them. */
@Injectable()
export class DealCardRepository {
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  take(tenantId: string, { ref, card, billOf }: DealToTake, now: Date): Promise<DealTaken> {
    return this.db.withTenantTransaction(tenantId, async (tx): Promise<DealTaken> => {
      // One card of a company at a time: two deals of one customer then agree on who that is.
      const lock = `deal-card:${tenantId}`;
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock}, 0))`);
      const [found] = await tx
        .select()
        .from(dealCard)
        .where(and(eq(dealCard.tenantId, tenantId), eq(dealCard.externalRef, ref)))
        .for('no key update');
      const held = found ?? null;
      if (held !== null && card.number <= held.cardNumber) {
        return { outcome: 'done', taken: false, number: held.cardNumber, dealId: held.dealId };
      }
      const people = await peopleOf(tx, tenantId, card);
      if (people.unknown.length > 0) return { outcome: 'unknown-people', refs: people.unknown };
      const state = stateOf(card, held, now);
      if (!(await isOfDeal(tx, tenantId, held, state.wonProposalVersionId))) {
        return { outcome: 'not-its-version' };
      }
      const before = held && dealCardSchema.parse(held.lastCard);
      const customerId = await customerIdOf(tx, tenantId, card.customer.ref, held);
      const dealId = held?.dealId ?? (await newDeal(tx, tenantId, now));
      const on = { tenantId, dealId };
      const columns = {
        ...changedColumns(factsOf(billOf), card, before),
        ...(await placeOf(tx, on, card, before, held)),
        ...people.columns,
        ...state,
        ...numbered(card, customerId, now),
      };
      await write(tx, on, { ref, name: card.customer.name }, columns, held);
      const customer = { ...on, customerId, was: held?.customerId ?? null };
      await takeContacts(
        tx,
        customer,
        card.customer.contacts,
        before?.customer.contacts ?? [],
        now,
      );
      return { outcome: 'done', taken: true, number: card.number, dealId };
    });
  }
}

async function write(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  { ref, name }: { readonly ref: string; readonly name: string },
  columns: CardColumns & ReturnType<typeof numbered> & ReturnType<typeof stateOf>,
  held: CardRow | null,
): Promise<void> {
  const { tenantId, dealId } = on;
  if (held === null) {
    await tx.insert(dealCard).values({ ...columns, ...on, externalRef: ref, customerName: name });
    return;
  }
  await tx
    .update(dealCard)
    .set(columns)
    .where(and(eq(dealCard.tenantId, tenantId), eq(dealCard.dealId, dealId)));
  // A deal that is closed takes its proposals off the customer's link, and opening it brings none back.
  if (columns.state === 'closed' && held.state !== 'closed') {
    await withdrawOfClosedDeal(tx, { tenantId, id: dealId });
  }
}

/** What every card writes of itself and of its customer. */
const numbered = (card: DealCard, customerId: string, now: Date) => ({
  ...{ customerId, customerRef: card.customer.ref },
  ...{ cardNumber: card.number, lastCard: card, receivedAt: now },
});

/** Where the deal stands is the product's alone. The day it was won is the day its card first said so. */
const stateOf = ({ state, wonProposalVersionId }: DealCard, held: CardRow | null, now: Date) =>
  state === 'won'
    ? { state, wonProposalVersionId, wonAt: held?.wonAt ?? now }
    : { state, wonProposalVersionId: null, wonAt: null };

/** The facts that a person may change in the studio too, each taken only where the product changed it. */
const factsOf = (billOf: DealToTake['billOf']): ((card: DealCard) => CardColumns)[] => [
  ({ customer }) => ({ customerName: customer.name }),
  ({ customer }) => ({ customerPhoneE164: customer.phone }),
  ({ customer }) => ({ city: customer.city }),
  ({ customer }) => ({ preferredLanguage: customer.language }),
  ({ customer }) => ({ doNotCall: customer.doNotCall }),
  ({ segment }) => ({ segment }),
  (card) => ({ monthlyBillMinor: billOf(card) }),
  ({ site }) => ({ siteName: site.name }),
  ({ site }) => ({ siteAddress: site.address }),
  // A district belongs to its region: the two are one fact.
  ({ site }) => ({
    siteArea: site.area?.area ?? null,
    siteDistrict: site.area?.district ?? null,
  }),
  ({ site }) => ({ siteUtility: site.powerCompany }),
  ({ site }) => ({ supplyPhase: site.phase }),
  ({ site }) => ({ sanctionedLoadKw: site.loadKw }),
  ({ site }) => ({ roofType: site.roofType }),
  ({ site }) => ({ consumerNumber: site.consumerNumber }),
  ({ site }) => ({ applicationNumber: site.applicationNumber }),
];

/**
 * The site's place. A drawing stands on its pin, so once a roof is drawn a place that the product moved
 * waits beside it until a person answers. A product that knows no place takes none away.
 */
async function placeOf(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  card: DealCard,
  before: DealCard | null,
  held: CardRow | null,
): Promise<CardColumns> {
  const placed = ({ site }: DealCard) => ({ place: site.place && roundPin(site.place) });
  const { place } = changedColumns<DealCard, { place: Coordinate | null }>([placed], card, before);
  if (place === undefined) return {};
  const none = { movedLatitude: null, movedLongitude: null };
  if (place === null) return none;
  if (held !== null && held.siteLatitude !== null) {
    const same = held.siteLatitude === place.latitude && held.siteLongitude === place.longitude;
    if (same) return none;
    if (await movesWithThePin(tx, on, place)) {
      return { movedLatitude: place.latitude, movedLongitude: place.longitude };
    }
  }
  return { siteLatitude: place.latitude, siteLongitude: place.longitude, ...none };
}

/** The studio's ids of the people a card names. One who was taken off the list is still known. */
async function peopleOf(tx: DbTransaction, tenantId: string, { owner, seenBy }: DealCard) {
  const named = [...new Set([...seenBy, ...(owner === null ? [] : [owner])])];
  const rows =
    named.length === 0
      ? []
      : await tx
          .select({ ref: personCard.externalRef, userId: personCard.userAccountId })
          .from(personCard)
          .where(and(eq(personCard.tenantId, tenantId), inArray(personCard.externalRef, named)));
  const ids = new Map(rows.map(({ ref, userId }) => [ref, userId]));
  return {
    unknown: named.filter((ref) => !ids.has(ref)),
    columns: {
      ownerUserId: owner === null ? null : (ids.get(owner) ?? null),
      seenBy: seenBy.flatMap((ref) => ids.get(ref) ?? []),
    },
  };
}

/** Whether the version is one of the deal's; a card that names none is right too. */
async function isOfDeal(
  tx: DbTransaction,
  tenantId: string,
  held: CardRow | null,
  versionId: string | null,
): Promise<boolean> {
  if (versionId === null) return true;
  if (held === null) return false;
  const [row] = await tx
    .select({ id: proposalVersion.id })
    .from(proposalVersion)
    .innerJoin(
      proposal,
      and(
        eq(proposal.id, proposalVersion.proposalId),
        eq(proposal.tenantId, proposalVersion.tenantId),
      ),
    )
    .where(
      and(
        eq(proposalVersion.tenantId, tenantId),
        eq(proposalVersion.id, versionId),
        eq(proposal.dealId, held.dealId),
      ),
    );
  return row !== undefined;
}

/**
 * Who the customer is here. The same customer on another deal gives its id; a deal that had no
 * customer of the product's keeps its own; any other change is a new customer.
 */
async function customerIdOf(
  tx: DbTransaction,
  tenantId: string,
  ref: string | null,
  held: CardRow | null,
): Promise<string> {
  if (held !== null && held.customerRef === ref) return held.customerId;
  if (ref !== null) {
    const [same] = await tx
      .select({ customerId: dealCard.customerId })
      .from(dealCard)
      .where(and(eq(dealCard.tenantId, tenantId), eq(dealCard.customerRef, ref)))
      .limit(1);
    if (same !== undefined) return same.customerId;
    if (held !== null && held.customerRef === null) return held.customerId;
  }
  return uuidv7();
}

async function newDeal(tx: DbTransaction, tenantId: string, now: Date): Promise<string> {
  const [made] = await tx
    .insert(deal)
    .values({ tenantId, createdAt: now })
    .returning({ id: deal.id });
  if (made === undefined) throw new Error('deal insert returned no row');
  return made.id;
}
