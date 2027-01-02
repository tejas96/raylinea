import { Inject, Injectable } from '@nestjs/common';
import type { Lead, MemberFace } from '@raylinea/contracts';
import { isMobile, mayGiveLead, openChannels, placeOf, yearlyUseOf } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberFaces } from '../../common/db/versions';
import { type Deal, DealSources } from '../../common/deal/deal-sources';
import { type Sight, sightOf } from '../../common/deal/lead-sight.repository';
import { MarketPackService } from '../market/market.public';
import { consentsOf } from './consent.repository';
import { type LeadWhole, readLead } from './lead.repository';
import { type LeadTaskRow, leadTasksOf, mainConnections } from './lead-facts.repository';

const TIME = 'HH:mm'.length;
type FaceOf = (id: string | null) => MemberFace | null;

const dueWire = (row: LeadTaskRow, face: FaceOf) => ({
  taskId: row.id,
  dueOn: row.dueOn,
  dueTime: row.dueTime?.slice(0, TIME) ?? null,
  note: row.note,
  assignee: face(row.assigneeId) ?? { id: row.assigneeId, name: '', photoFileId: null },
});

/** Leads as the API answers them: with the line, the next step and the ways to reach the customer. */
@Injectable()
export class LeadWriter {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(DealSources) private readonly deals: DealSources,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  /** One by its id, read again after a change of it. */
  async byId(tx: CompanyTx, actor: Actor, id: string, sight?: Sight): Promise<Lead> {
    const eyes = sight ?? (await sightOf(tx, actor));
    const [written] = await this.all(tx, actor, [await readLead(tx, eyes, id)]);
    if (written === undefined) throw new Error('a lead was not written out');
    return written;
  }

  async all(tx: CompanyTx, actor: Actor, rows: readonly LeadWhole[]): Promise<Lead[]> {
    if (rows.length === 0) return [];
    const { companyId, currencyCode, rights } = actor;
    const pack = await this.market.packFor(actor);
    const ids = rows.map(({ lead }) => lead.id);
    const taskOf = await leadTasksOf(tx, companyId, ids);
    const deals = await this.deals.of(
      tx,
      actor,
      rows.map(({ lead }) => ({
        leadId: lead.id,
        customerId: lead.customerId,
        siteId: lead.siteId,
      })),
    );
    const meters = await mainConnections(
      tx,
      companyId,
      rows.map(({ lead }) => lead.siteId),
    );
    const words = await consentsOf(
      tx,
      companyId,
      rows.map(({ customer }) => customer),
    );
    const faces = await memberFaces(
      tx,
      companyId,
      rows.flatMap(({ lead }) => [
        lead.ownerId,
        lead.designerId,
        lead.partnerId,
        taskOf(lead.id, 'followUp')?.assigneeId ?? null,
        taskOf(lead.id, 'visit')?.assigneeId ?? null,
      ]),
    );
    const face: FaceOf = (id) => faces.get(id ?? '') ?? null;
    return rows.map(({ lead, customer, site }) => {
      const followUp = taskOf(lead.id, 'followUp');
      const visit = taskOf(lead.id, 'visit');
      const meter = meters.get(lead.siteId);
      const { phone, email } = customer;
      const person = {
        phone,
        email,
        isMobile: phone === null ? null : isMobile(pack.formats, phone),
      };
      return {
        id: lead.id,
        customer: {
          id: customer.id,
          name: customer.name,
          type: customer.type,
          phone,
          email,
          language: customer.language,
        },
        siteId: lead.siteId,
        place: placeOf(site.address),
        boardId: lead.boardId,
        stageId: lead.stageId,
        stageSince: lead.stageSince.toISOString(),
        outcome: lead.outcome,
        owner: face(lead.ownerId),
        designer: face(lead.designerId),
        partner: face(lead.partnerId),
        source: lead.source,
        pays: lead.pays,
        lender: lead.lender,
        valueAmount:
          lead.valueAmount === null || !rights.has('money.see') ? null : String(lead.valueAmount),
        currencyCode,
        sizeKwp: lead.sizeKwp,
        yearlyUse: meter === undefined ? null : yearlyUseOf(meter),
        lostReason: lead.lostReason,
        lostNote: lead.lostNote,
        closedAt: isoOf(lead.closedAt),
        own: { ...lead.own },
        arrivedAt: lead.arrivedAt.toISOString(),
        askedAgainAt: isoOf(lead.askedAgainAt),
        reachedAt: isoOf(lead.reachedAt),
        lastTalkAt: isoOf(lead.lastTalkAt),
        followUp: followUp === null || followUp.doneAt !== null ? null : dueWire(followUp, face),
        visit: visit === null ? null : { ...dueWire(visit, face), isDone: visit.doneAt !== null },
        ...dealOf(deals, lead.id),
        channels: [...openChannels(pack.channels, person, words.get(customer.id) ?? [])],
        mayGive: mayGiveLead(actor, lead, actor.memberId),
        mayDelete: rights.has('lead.delete'),
        isDeleted: lead.archivedAt !== null,
        version: lead.version,
      };
    });
  }
}

const isoOf = (at: Date | null) => at?.toISOString() ?? null;

function dealOf(deals: ReadonlyMap<string, Deal>, id: string): Pick<Lead, 'next' | 'way'> {
  const deal = deals.get(id);
  if (deal === undefined) throw new Error('a sale has no next step');
  const parts = Object.fromEntries(
    Object.entries(deal.way.parts).map(([name, part]) => [name, { ...part }]),
  );
  return { next: { ...deal.next }, way: { ...deal.way, parts } };
}
