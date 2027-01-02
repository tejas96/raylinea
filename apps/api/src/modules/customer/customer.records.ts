import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { areasOf, type FactBook, maySeeLead, placeOf, yearlyUseOf } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { sightOf, sightsOf } from '../../common/deal/lead-sight.repository';
import { FactSources, type FactSubject, factsFrom } from '../../common/facts/fact-sources';
import { SearchSources } from '../../common/search/search-sources';
import { Subjects } from '../../common/subjects/subjects';
import { readCustomers } from './customer.repository';
import { type LeadWhole, readLeads } from './lead.repository';
import { mainConnections } from './lead-facts.repository';
import { stagesOf } from './lead-set-up.repository';
import {
  findCustomers,
  type HungKind,
  leadOfCustomer,
  namedByCustomer,
  peopleOfLeads,
} from './record.repository';

const HUNG: readonly HungKind[] = ['site', 'talk', 'paper'];
const FACT_PARTS = ['customer', 'lead', 'site', 'connection'] as const;

/** Customers and leads as the rest of the product knows them: by name, in the search, by their facts. */
@Injectable()
export class CustomerRecords implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(SearchSources) private readonly search: SearchSources,
    @Inject(FactSources) private readonly facts: FactSources,
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'lead',
      read: async (tx, actor, ids) => {
        const rows = await readLeads(tx, await sightOf(tx, actor), ids, { withDeleted: true });
        return rows.map(({ lead, customer }) => ({
          id: lead.id,
          label: customer.name,
          customerId: customer.id,
          leadId: lead.id,
          memberId: lead.ownerId,
        }));
      },
      seenBy: (tx, companyId, id, more) => seenBy(tx, companyId, { leadId: id }, more),
    });
    this.subjects.register({
      name: 'customer',
      read: async (tx, actor, ids) =>
        (await readCustomers(tx, await sightOf(tx, actor), ids)).map(({ id, name }) => ({
          id,
          label: name,
          customerId: id,
        })),
      seenBy: (tx, companyId, id, more) => seenBy(tx, companyId, { customerId: id }, more),
    });
    for (const name of HUNG) {
      this.subjects.register({
        name,
        read: async (tx, actor, ids) => namedByCustomer(tx, await sightOf(tx, actor), name, ids),
      });
    }
    this.search.register({
      name: 'customer',
      find: async (tx, actor, text, limit) => {
        if (actor.hiddenPages.has('leads')) return [];
        const rows = await findCustomers(tx, await sightOf(tx, actor), text, limit);
        return rows.map(({ id, name, address }) => ({
          kind: 'customer',
          id,
          label: name,
          detail: address === null ? null : placeOf(address),
          day: null,
        }));
      },
    });
    for (const name of FACT_PARTS) {
      this.facts.register({
        name,
        read: async (tx, actor, subject) => {
          const whole = await leadBehind(tx, actor, subject);
          return whole === null ? {} : factsOf(tx, whole, name);
        },
      });
    }
  }
}

/** The people of the team who see a lead, or any lead of a customer: the same rule as for a list. */
async function seenBy(
  tx: CompanyTx,
  companyId: string,
  of: Parameters<typeof peopleOfLeads>[2],
  { withOutside } = { withOutside: false },
): Promise<readonly string[]> {
  const leads = await peopleOfLeads(tx, companyId, of);
  const sights = await sightsOf(tx, companyId);
  return sights
    .filter(
      (sight) =>
        (withOutside || !sight.isFromOutside) &&
        (sight.seesCompany ||
          leads.some(({ address, ...people }) => {
            const area = { id: '', places: sight.places ?? [], memberIds: [] };
            return maySeeLead(sight, {
              ...people,
              isInArea: areasOf([area], address).length > 0,
            });
          })),
    )
    .map(({ memberId }) => memberId);
}

async function leadBehind(
  tx: CompanyTx,
  actor: Actor,
  { leadId, customerId }: FactSubject,
): Promise<LeadWhole | null> {
  const id =
    leadId ?? (customerId == null ? null : await leadOfCustomer(tx, actor.companyId, customerId));
  if (id === null) return null;
  const [whole] = await readLeads(tx, await sightOf(tx, actor), [id]);
  return whole ?? null;
}

async function factsOf(
  tx: CompanyTx,
  { lead, customer, site }: LeadWhole,
  part: (typeof FACT_PARTS)[number],
): Promise<FactBook> {
  if (part === 'customer') {
    return factsFrom(
      { kind: 'customer', id: customer.id, at: customer.updatedAt },
      {
        'customer.name': ['name', customer.name],
        'customer.type': ['type', customer.type],
        'customer.language': ['language', customer.language],
      },
    );
  }
  if (part === 'site') {
    const given = (name: string) => site.address[name] ?? null;
    return factsFrom(
      { kind: 'site', id: site.id, at: site.updatedAt },
      {
        'site.region': ['address', given('region')],
        'site.city': ['address', given('city')],
        'site.postCode': ['address', given('postCode')],
      },
    );
  }
  if (part === 'connection') {
    const meter = (await mainConnections(tx, lead.tenantId, [site.id])).get(site.id);
    if (meter === undefined) return {};
    return factsFrom(
      { kind: 'site', id: site.id, at: meter.updatedAt },
      {
        'connection.gridCompany': ['gridCompany', meter.gridCompany],
        'connection.load': ['loadKw', meter.loadKw],
        'connection.yearlyUse': ['useAmount', yearlyUseOf(meter)],
      },
    );
  }
  const stage = (await stagesOf(tx, lead.tenantId, lead.boardId)).find(
    ({ id }) => id === lead.stageId,
  );
  return factsFrom(
    { kind: 'lead', id: lead.id, at: lead.updatedAt },
    {
      'lead.source': ['source', lead.source],
      'lead.stage': ['stageId', stage?.id ?? null],
      'lead.outcome': ['outcome', lead.outcome],
      'lead.owner': ['ownerId', lead.ownerId],
      'lead.designer': ['designerId', lead.designerId],
      'lead.partner': ['partnerId', lead.partnerId],
      'lead.value': ['valueAmount', lead.valueAmount === null ? null : String(lead.valueAmount)],
      'lead.size': ['sizeKwp', lead.sizeKwp],
      'lead.arrivedAt': ['arrivedAt', lead.arrivedAt],
      'lead.lastTalkAt': ['lastTalkAt', lead.lastTalkAt],
      'lead.pays': ['pays', lead.pays],
    },
  );
}
