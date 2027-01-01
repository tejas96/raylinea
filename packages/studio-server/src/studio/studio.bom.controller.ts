import { Controller, Inject, Req } from '@nestjs/common';
import { bomRatesContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioBomCostService } from './studio.bom-cost.service';
import { StudioBomItemsService } from './studio.bom-items.service';

/** A rate is money: Finance's view-only cell is admitted here, and refused by the service where one is changed. */
const PRICES = { capability: 'onboarding.manage_catalog' } as const;
const DESIGN = { capability: 'studio.create_edit_designs' } as const;

/**
 * What a design's BOM costs to buy, and the company's own items for new designs. In the billing matrix a
 * change is the studio's own, which pauses with the plan; working out a cost writes nothing and never does.
 */
@Controller()
export class StudioBomController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioBomCostService) private readonly costs: StudioBomCostService,
    @Inject(StudioBomItemsService) private readonly items: StudioBomItemsService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(bomRatesContract)
  @RouteBillingMap(bomRatesContract, {
    cost: 'ungated',
    setRate: 'studio_design_edit',
    setItem: 'studio_design_edit',
  })
  @RouteAccessMap(bomRatesContract, {
    cost: PRICES,
    setRate: PRICES,
    items: 'member',
    setItem: DESIGN,
  })
  handler(@Req() req: Request) {
    const reader = readerOf(req);
    const act = actOf(req);
    return tsRestHandler(bomRatesContract, {
      cost: async ({ params, body }) => {
        // A price changes with the catalog and the price book: no browser or web view keeps an answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const cost = await this.costs.cost(reader, params.id, body, act.now);
        return { status: 200 as const, body: cost };
      },
      setRate: async ({ params, body }) => {
        await this.costs.setRate(reader, params.id, body, act);
        return { status: 204 as const, body: undefined };
      },
      items: async () => ({
        status: 200 as const,
        body: await this.items.items(tenantIdOf(req)),
      }),
      setItem: async ({ body }) => {
        await this.items.set(tenantIdOf(req), body, act);
        return { status: 204 as const, body: undefined };
      },
    });
  }
}
