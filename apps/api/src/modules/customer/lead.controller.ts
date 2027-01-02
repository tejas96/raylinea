import { Controller, Inject, Req } from '@nestjs/common';
import { leadContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { responseOf } from '../../common/auth/cookies';
import { LeadDates } from './lead.dates';
import { LeadFile } from './lead.file';
import { LeadGiving } from './lead.giving';
import { LeadLists } from './lead.lists';
import { LeadMerge } from './lead.merge';
import { LeadReports } from './lead.reports';
import { LeadService } from './lead.service';
import { LeadTalks } from './lead.talks';

/** Whose leads somebody sees is asked in every act (`sightOf`). */
const SEES = { page: 'leads' } as const;
const DELETES = { page: 'leads', right: 'lead.delete' } as const;
const SEES_ALL = { page: 'leads', right: 'lead.seeAll' } as const;

@Controller()
export class LeadController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(LeadService) private readonly leads: LeadService,
    @Inject(LeadLists) private readonly lists: LeadLists,
    @Inject(LeadDates) private readonly dates: LeadDates,
    @Inject(LeadTalks) private readonly talks: LeadTalks,
    @Inject(LeadGiving) private readonly giving: LeadGiving,
    @Inject(LeadMerge) private readonly merging: LeadMerge,
    @Inject(LeadReports) private readonly reports: LeadReports,
    @Inject(LeadFile) private readonly files: LeadFile,
  ) {}

  @TsRestHandler(leadContract)
  @RouteAccessMap(leadContract, {
    list: SEES,
    board: SEES,
    map: SEES,
    counts: SEES,
    values: SEES,
    doubles: SEES,
    file: { page: 'leads', right: 'lead.export' },
    sources: SEES_ALL,
    sourceCost: { page: 'leads', right: 'lead.editBoards' },
    answers: SEES_ALL,
    give: SEES,
    create: SEES,
    ofCustomer: SEES,
    read: SEES,
    change: SEES,
    move: SEES,
    askAgain: SEES,
    remove: DELETES,
    restore: DELETES,
    merge: DELETES,
    followUp: SEES,
    endFollowUp: SEES,
    visit: SEES,
    dropVisit: SEES,
    talk: SEES,
    removeTalk: SEES,
  })
  handler(@CurrentActor() actor: Actor, @Req() req: Request) {
    return tsRestHandler(leadContract, {
      list: async ({ query }) => ({ status: 200, body: await this.lists.list(actor, query) }),
      board: async ({ query }) => ({
        status: 200,
        body: { columns: await this.lists.board(actor, query) },
      }),
      map: async ({ query }) => ({ status: 200, body: await this.lists.map(actor, query) }),
      counts: async ({ query }) => ({ status: 200, body: await this.lists.counts(actor, query) }),
      values: async ({ query }) => ({ status: 200, body: await this.lists.values(actor, query) }),
      doubles: async ({ body }) => ({
        status: 200,
        body: { items: await this.lists.doubles(actor, body) },
      }),
      file: async ({ query }) => {
        const { name, csv } = await this.files.make(actor, query);
        responseOf(req).attachment(name);
        return { status: 200, body: csv };
      },
      sources: async ({ query }) => ({
        status: 200,
        body: await this.reports.sources(actor, query),
      }),
      sourceCost: async ({ params, body }) => {
        await this.reports.writeCost(actor, params.source, body);
        return { status: 204, body: undefined };
      },
      answers: async ({ query }) => ({
        status: 200,
        body: await this.reports.answers(actor, query),
      }),
      give: async ({ body }) => ({
        status: 200,
        body: { count: await this.giving.give(actor, body.ids, body.ownerId) },
      }),
      create: async ({ body, headers }) => ({
        status: 201,
        body: await this.leads.create(actor, body, headers),
      }),
      ofCustomer: async ({ params }) => ({
        status: 200,
        body: { items: await this.lists.ofCustomer(actor, params.id) },
      }),
      read: async ({ params }) => ({ status: 200, body: await this.lists.read(actor, params.id) }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.leads.change(actor, params.id, body),
      }),
      move: async ({ params, body }) => ({
        status: 200,
        body: await this.leads.move(actor, params.id, body),
      }),
      askAgain: async ({ params, body }) => ({
        status: 200,
        body: await this.leads.askAgain(actor, params.id, body.note ?? null),
      }),
      remove: async ({ params }) => {
        await this.leads.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
      restore: async ({ params }) => ({
        status: 200,
        body: await this.leads.restore(actor, params.id),
      }),
      merge: async ({ params, body }) => ({
        status: 200,
        body: await this.merging.merge(actor, params.id, body.otherId, body.takes),
      }),
      followUp: async ({ params, body }) => ({
        status: 200,
        body: await this.dates.setFollowUp(actor, params.id, body),
      }),
      endFollowUp: async ({ params }) => ({
        status: 200,
        body: await this.dates.endFollowUp(actor, params.id),
      }),
      visit: async ({ params, body }) => ({
        status: 200,
        body: await this.dates.planVisit(actor, params.id, body),
      }),
      dropVisit: async ({ params }) => ({
        status: 200,
        body: await this.dates.dropVisit(actor, params.id),
      }),
      talk: async ({ params, body, headers }) => ({
        status: 200,
        body: await this.talks.write(actor, params.id, body, headers),
      }),
      removeTalk: async ({ params }) => {
        await this.talks.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
    });
  }
}
