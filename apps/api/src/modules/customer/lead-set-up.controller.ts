import { Controller, Inject } from '@nestjs/common';
import { leadSetUpContract, territoryContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { LeadBoardsService } from './lead-boards.service';
import { LeadListsService } from './lead-lists.service';
import { LeadRulesService } from './lead-rules.service';
import { LeadSetUpService } from './lead-set-up.service';
import { LeadStagesService } from './lead-stages.service';
import { TerritoryService } from './territory.service';

/** Whoever sees leads reads the boards, lists and areas; one right changes them. */
const SEES = { page: 'leads' } as const;
const EDITS = 'lead.editBoards';

@Controller()
export class LeadSetUpController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(LeadSetUpService) private readonly setUp: LeadSetUpService,
    @Inject(LeadBoardsService) private readonly boards: LeadBoardsService,
    @Inject(LeadStagesService) private readonly stages: LeadStagesService,
    @Inject(LeadListsService) private readonly lists: LeadListsService,
    @Inject(LeadRulesService) private readonly rules: LeadRulesService,
    @Inject(TerritoryService) private readonly areas: TerritoryService,
  ) {}

  @TsRestHandler(leadSetUpContract)
  @RouteAccessMap(leadSetUpContract, {
    read: SEES,
    rules: SEES,
    changeRules: EDITS,
    addBoard: EDITS,
    changeBoard: EDITS,
    removeBoard: EDITS,
    addStage: EDITS,
    orderStages: EDITS,
    changeStage: EDITS,
    removeStage: EDITS,
    addChoice: EDITS,
    changeChoice: EDITS,
    addOwnField: EDITS,
    changeOwnField: EDITS,
    orderOwnFields: EDITS,
    removeOwnField: EDITS,
    bringOwnField: EDITS,
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(leadSetUpContract, {
      read: async () => ({ status: 200, body: await this.setUp.read(actor) }),
      rules: async () => ({ status: 200, body: await this.rules.read(actor) }),
      changeRules: async ({ body }) => ({
        status: 200,
        body: await this.rules.change(actor, body),
      }),
      addBoard: async ({ body }) => ({
        status: 200,
        body: await this.boards.addBoard(actor, body),
      }),
      changeBoard: async ({ params, body }) => ({
        status: 200,
        body: await this.boards.changeBoard(actor, params.id, body),
      }),
      removeBoard: async ({ params, body }) => ({
        status: 200,
        body: await this.boards.removeBoard(actor, params.id, body.moveToId),
      }),
      addStage: async ({ params, body }) => ({
        status: 200,
        body: await this.stages.addStage(actor, params.id, body),
      }),
      orderStages: async ({ params, body }) => ({
        status: 200,
        body: await this.stages.orderStages(actor, params.id, body.ids),
      }),
      changeStage: async ({ params, body }) => ({
        status: 200,
        body: await this.stages.changeStage(actor, params.id, body),
      }),
      removeStage: async ({ params, body }) => ({
        status: 200,
        body: await this.stages.removeStage(actor, params.id, body.moveToId),
      }),
      addChoice: async ({ body }) => ({
        status: 200,
        body: await this.lists.addChoice(actor, body),
      }),
      changeChoice: async ({ params, body }) => ({
        status: 200,
        body: await this.lists.changeChoice(actor, params.id, body),
      }),
      addOwnField: async ({ body }) => ({
        status: 200,
        body: await this.lists.addOwnField(actor, body),
      }),
      changeOwnField: async ({ params, body }) => ({
        status: 200,
        body: await this.lists.changeOwnField(actor, params.id, body),
      }),
      orderOwnFields: async ({ body }) => ({
        status: 200,
        body: await this.lists.orderOwnFields(actor, body.ids),
      }),
      removeOwnField: async ({ params }) => ({
        status: 200,
        body: await this.lists.setOwnFieldGone(actor, params.id, true),
      }),
      bringOwnField: async ({ params }) => ({
        status: 200,
        body: await this.lists.setOwnFieldGone(actor, params.id, false),
      }),
    });
  }

  @TsRestHandler(territoryContract)
  @RouteAccessMap(territoryContract, { list: SEES, create: EDITS, change: EDITS, remove: EDITS })
  territories(@CurrentActor() actor: Actor) {
    return tsRestHandler(territoryContract, {
      list: async () => ({ status: 200, body: await this.areas.list(actor) }),
      create: async ({ body }) => ({ status: 200, body: await this.areas.create(actor, body) }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.areas.change(actor, params.id, body),
      }),
      remove: async ({ params }) => ({
        status: 200,
        body: await this.areas.remove(actor, params.id),
      }),
    });
  }
}
