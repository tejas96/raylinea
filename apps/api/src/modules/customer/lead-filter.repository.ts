import type { LeadFilterQuery, LeadListQuery, LeadView } from '@raylinea/contracts';
import { connection, customer, customerContact, lead, leadStage, site, task } from '@raylinea/db';
import { type OwnFieldKind, type Place, UNKNOWN_SOURCE } from '@raylinea/domain';
import { and, eq, exists, isNotNull, isNull, type SQL, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import {
  type FilterColumn,
  holdsText,
  type ListClauses,
  listClauses,
} from '../../common/db/list-clauses';
import { isInPlaces, type Sight, seenLeads } from '../../common/deal/lead-sight.repository';

/** What a list is narrowed by, with all that the words of a query stand for read already. */
export interface LeadScopeRead {
  readonly sight: Sight;
  readonly today: string;
  readonly timeZone: string;
  readonly ownFields: readonly { readonly id: string; readonly kind: OwnFieldKind }[];
  /** The places of the area that is asked for. */
  readonly places: readonly Place[] | null;
}

const inAddress = (name: string) => sql`${site.address} ->> ${name}`;
/** An address without a form has its town in the last line. */
export const town = sql`coalesce(${inAddress('city')}, ${inAddress('line4')}, ${inAddress('line3')}, ${inAddress('line2')})`;

/** The one open follow-up of a lead. */
export const withFollowUp = and(
  eq(task.tenantId, lead.tenantId),
  eq(task.leadId, lead.id),
  eq(task.kind, 'followUp'),
  isNull(task.doneAt),
  isNull(task.archivedAt),
);

const DIGITS_MIN = 4;

/** A number is found however it was typed, and a customer by whom else one talks to. */
function alsoFound(tx: CompanyTx, search: string | undefined): SQL | undefined {
  if (search === undefined || search === '') return undefined;
  const digits = search.replaceAll(/\D/g, '');
  const isNumber = digits.length >= DIGITS_MIN;
  const meter = exists(
    tx
      .select({ one: sql`1` })
      .from(connection)
      .where(
        and(
          eq(connection.tenantId, lead.tenantId),
          eq(connection.siteId, lead.siteId),
          holdsText([connection.accountNumber, connection.meterNumber], search),
        ),
      ),
  );
  const contact = exists(
    tx
      .select({ one: sql`1` })
      .from(customerContact)
      .where(
        and(
          eq(customerContact.tenantId, customer.tenantId),
          eq(customerContact.customerId, customer.id),
          holdsText(
            [customerContact.name, ...(isNumber ? [customerContact.phone] : [])],
            isNumber ? digits : search,
          ),
        ),
      ),
  );
  return isNumber
    ? sql`(${holdsText([customer.phone, customer.phone2], digits)} or ${contact} or ${meter})`
    : sql`(${contact} or ${meter})`;
}

/** What the house's main meter says. */
const ofMeter = (name: 'grid_company' | 'tariff') =>
  sql`(select ${sql.identifier(name)} from connection where connection.tenant_id = ${lead.tenantId} and connection.site_id = ${lead.siteId} and connection.is_main)`;

const OWN_AS: Readonly<Record<OwnFieldKind, FilterColumn['as']>> = {
  text: 'text',
  choice: 'text',
  yesNo: 'text',
  number: 'number',
  date: 'day',
};

export function filterColumns(
  ownFields: LeadScopeRead['ownFields'],
): Readonly<Record<string, FilterColumn>> {
  return {
    name: { value: customer.name },
    phone: { value: customer.phone, as: 'phone' },
    email: { value: customer.email },
    type: { value: customer.type },
    language: { value: customer.language },
    city: { value: town },
    region: { value: sql`${inAddress('region')}` },
    postCode: { value: sql`${inAddress('postCode')}` },
    pin: { value: site.latitude },
    stage: { value: lead.stageId },
    source: { value: sql`nullif(${lead.source}, ${UNKNOWN_SOURCE})` },
    owner: { value: lead.ownerId },
    designer: { value: lead.designerId },
    partner: { value: lead.partnerId },
    pays: { value: lead.pays },
    gridCompany: { value: ofMeter('grid_company') },
    tariff: { value: ofMeter('tariff') },
    lostReason: { value: lead.lostReason },
    value: { value: lead.valueAmount, as: 'number' },
    size: { value: lead.sizeKwp, as: 'number' },
    arrivedAt: { value: lead.arrivedAt, as: 'instant' },
    lastTalkAt: { value: lead.lastTalkAt, as: 'instant' },
    closedAt: { value: lead.closedAt, as: 'instant' },
    dueOn: { value: task.dueOn, as: 'day' },
    ...Object.fromEntries(
      ownFields.map(({ id, kind }) => [
        `own.${id}`,
        { value: sql`(${lead.own} ->> ${id})`, as: OWN_AS[kind] },
      ]),
    ),
  };
}

export function clausesOf(tx: CompanyTx, query: LeadListQuery, scope: LeadScopeRead): ListClauses {
  return listClauses(query, {
    id: lead.id,
    sort: {
      arrivedAt: lead.arrivedAt,
      name: sql`lower(${customer.name})`,
      value: lead.valueAmount,
      size: lead.sizeKwp,
      stage: leadStage.position,
      dueOn: sql`(${task.dueOn} + coalesce(${task.dueTime}, '23:59:59')::time)`,
      lastTalkAt: lead.lastTalkAt,
    },
    start:
      query.view === 'due'
        ? { sort: 'dueOn', direction: 'asc' }
        : { sort: 'arrivedAt', direction: 'desc' },
    search: [customer.name, customer.email, sql`${site.address}`],
    alsoFound: alsoFound(tx, query.search),
    filter: filterColumns(scope.ownFields),
    timeZone: scope.timeZone,
  });
}

/** The same rule in every view, count and number of a tab. */
export function inView(view: LeadView, today: string): SQL | undefined {
  const isOpen = eq(lead.outcome, 'open');
  const views: Readonly<Record<LeadView, SQL | undefined>> = {
    open: isOpen,
    due: and(isOpen, sql`${task.dueOn} <= ${today}::date`),
    unanswered: and(isOpen, isNull(lead.triedAt), isNotNull(lead.answerDueAt)),
    won: eq(lead.outcome, 'won'),
    lost: eq(lead.outcome, 'lost'),
    all: undefined,
    deleted: undefined,
  };
  return and(
    view === 'deleted'
      ? and(isNotNull(lead.archivedAt), isNull(lead.mergedInto))
      : isNull(lead.archivedAt),
    views[view],
  );
}

function ofPeople(people: LeadFilterQuery['people'], memberId: string): SQL | undefined {
  if (people === undefined) return undefined;
  if (people === 'nobody') return isNull(lead.ownerId);
  return eq(lead.ownerId, people === 'mine' ? memberId : people);
}

export function whereOf(
  tx: CompanyTx,
  query: Omit<LeadListQuery, 'view'>,
  scope: LeadScopeRead,
): SQL | undefined {
  return and(
    seenLeads(tx, scope.sight),
    query.boardId === undefined ? undefined : eq(lead.boardId, query.boardId),
    ofPeople(query.people, scope.sight.memberId),
    scope.places === null ? undefined : isInPlaces(scope.places),
    clausesOf(tx, { ...query, view: 'all' }, scope).where,
  );
}
