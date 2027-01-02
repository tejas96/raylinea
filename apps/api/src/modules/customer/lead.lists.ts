import { Inject, Injectable } from '@nestjs/common';
import type {
  Lead,
  LeadColumn,
  LeadCounts,
  LeadDouble,
  LeadFilterQuery,
  LeadListQuery,
  LeadMap,
  LeadValues,
  Paginated,
} from '@raylinea/contracts';
import { dayAt, placeOf } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { filtersOf, refuse } from '../../common/db/list-clauses';
import { memberFaces } from '../../common/db/versions';
import { DealSources } from '../../common/deal/deal-sources';
import { type Sight, sightOf } from '../../common/deal/lead-sight.repository';
import { MarketPackService } from '../market/market.public';
import { readCustomer } from './customer.repository';
import { checkPhones } from './customer.rules';
import { doublesOf, type LookedFor } from './lead.doubles';
import { type LeadWhole, leadsOfCustomer, readLeads } from './lead.repository';
import { LeadWriter } from './lead.writer';
import { filterColumns, type LeadScopeRead } from './lead-filter.repository';
import { boardOf, countLeads, listLeads, mapOf, valuesOf } from './lead-list.repository';
import { ownFieldsOf, stagesOf } from './lead-set-up.repository';
import { readTerritory } from './territory.repository';

type Filter = Omit<LeadFilterQuery, 'view'>;

const PEOPLE: ReadonlySet<string> = new Set(['owner', 'designer', 'partner']);

/** What a filter goes by for this reader, read once for each request. */
export async function readScope(
  tx: CompanyTx,
  actor: Actor,
  { territoryId }: Filter,
): Promise<LeadScopeRead> {
  return {
    sight: await sightOf(tx, actor),
    today: dayAt(actor, Date.now()),
    timeZone: actor.timeZone,
    ownFields: await ownFieldsOf(tx, actor.companyId),
    places:
      territoryId === undefined
        ? null
        : (await readTerritory(tx, actor.companyId, territoryId)).places,
  };
}

/** Leads as a list, as a board and on a map: one filter for all three. */
@Injectable()
export class LeadLists {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly market: MarketPackService,
    @Inject(DealSources) private readonly deals: DealSources,
    @Inject(LeadWriter) private readonly writer: LeadWriter,
  ) {}

  list(actor: Actor, query: LeadListQuery): Promise<Paginated<Lead>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listLeads(tx, query, await readScope(tx, actor, query));
      return { items: await this.writer.all(tx, actor, rows), totalCount };
    });
  }

  counts(actor: Actor, query: Filter): Promise<LeadCounts> {
    return this.db.read(actor.companyId, async (tx) =>
      countLeads(tx, query, await readScope(tx, actor, query)),
    );
  }

  /** The filter on the column itself is left out, or it would offer only what is ticked already. */
  values(actor: Actor, { field, ...query }: LeadFilterQuery & { readonly field: string }) {
    return this.db.read(actor.companyId, async (tx): Promise<LeadValues> => {
      const scope = await readScope(tx, actor, query);
      const columns = filterColumns(scope.ownFields);
      const column = Object.hasOwn(columns, field) ? columns[field] : undefined;
      if (column === undefined) return refuse(`names no column: ${field}`);
      const others = filtersOf(query.filters).filter((filter) => filter.field !== field);
      const asked = {
        ...query,
        people: field === 'owner' ? undefined : query.people,
        filters: JSON.stringify(others),
      };
      const items = await valuesOf(tx, asked, column.value, scope);
      const ids = PEOPLE.has(field) ? items.map(({ value }) => value) : [];
      const people = await memberFaces(tx, actor.companyId, ids);
      return {
        items: items.map((item) => ({ ...item, name: people.get(item.value)?.name ?? null })),
      };
    });
  }

  board(
    actor: Actor,
    query: LeadFilterQuery & {
      readonly boardId: string;
      readonly stageId?: string;
      readonly limit: number;
      readonly page: number;
    },
  ): Promise<LeadColumn[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const scope = await readScope(tx, actor, query);
      const { sums, ids } = await boardOf(tx, query, scope);
      const leads = await this.inOrder(tx, actor, scope.sight, ids);
      const stages = (await stagesOf(tx, actor.companyId, query.boardId)).filter(
        ({ id }) => query.stageId === undefined || id === query.stageId,
      );
      const maySum = actor.rights.has('money.see');
      return stages.map(({ id }) => {
        const own = sums.find(({ stageId }) => stageId === id);
        return {
          stageId: id,
          count: own?.count ?? 0,
          sumAmount: maySum ? (own?.sum ?? null) : null,
          leads: leads.filter(({ stageId }) => stageId === id),
        };
      });
    });
  }

  map(actor: Actor, query: LeadFilterQuery): Promise<LeadMap> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, ...sums } = await mapOf(tx, query, await readScope(tx, actor, query));
      const deals = await this.deals.of(
        tx,
        actor,
        rows.map(({ lead: { id, customerId, siteId } }) => ({ leadId: id, customerId, siteId })),
      );
      return {
        ...sums,
        pins: rows.flatMap(({ lead, customer, site }) =>
          site.latitude === null || site.longitude === null
            ? []
            : [
                {
                  id: lead.id,
                  customerId: customer.id,
                  name: customer.name,
                  place: placeOf(site.address),
                  latitude: site.latitude,
                  longitude: site.longitude,
                  isApproximate: site.pinKind !== 'exact',
                  stageId: lead.stageId,
                  urgency: deals.get(lead.id)?.next.urgency ?? 'later',
                },
              ],
        ),
      };
    });
  }

  read(actor: Actor, id: string): Promise<Lead> {
    return this.db.read(actor.companyId, (tx) => this.writer.byId(tx, actor, id));
  }

  ofCustomer(actor: Actor, customerId: string): Promise<Lead[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      await readCustomer(tx, sight, customerId);
      return this.writer.all(tx, actor, await leadsOfCustomer(tx, sight, customerId));
    });
  }

  async doubles(actor: Actor, looked: LookedFor): Promise<LeadDouble[]> {
    const { phone, phone2 } = looked;
    checkPhones(await this.market.packFor(actor), { phone, phone2 });
    return this.db.read(actor.companyId, async (tx) =>
      doublesOf(tx, await sightOf(tx, actor), looked),
    );
  }

  private async inOrder(
    tx: CompanyTx,
    actor: Actor,
    sight: Sight,
    ids: readonly string[],
  ): Promise<Lead[]> {
    const rows = new Map(
      (await readLeads(tx, sight, ids, { withDeleted: true })).map((row) => [row.lead.id, row]),
    );
    const sorted = ids
      .map((id) => rows.get(id))
      .filter((row): row is LeadWhole => row !== undefined);
    return this.writer.all(tx, actor, sorted);
  }
}
