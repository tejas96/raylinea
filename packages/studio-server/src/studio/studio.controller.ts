import { Controller, Inject, Req } from '@nestjs/common';
import { placesContract, studioContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioDocumentService } from './studio.document.service';
import { StudioPictureService } from './studio.picture.service';
import { StudioPlacesService } from './studio.places.service';
import { StudioService } from './studio.service';
import { StudioSiteDataService } from './studio.site-data.service';
import { StudioSteelCostService } from './studio.steel-cost.service';
import { StudioSunYieldService } from './studio.sun-yield.service';
import { StudioWeatherService } from './studio.weather.service';

const DESIGN = { capability: 'studio.create_edit_designs' } as const;
/** A rate is money: the steel's price is the catalog grant's, Finance's view-only cell included. */
const PRICES = { capability: 'onboarding.manage_catalog' } as const;

/**
 * Designs, their documents and their own pictures. Reading is every member's, on the deals their presets
 * reach; who prices or buys also opens any one design, and who is asked to sign one opens that one. Making and changing one is the create-and-edit
 * grant's, on a deal in their reach. In the billing matrix every write is the studio's own row, which pauses
 * with the plan; reading never pauses.
 */
@Controller()
export class StudioController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioService) private readonly studio: StudioService,
    @Inject(StudioDocumentService) private readonly documents: StudioDocumentService,
    @Inject(StudioPictureService) private readonly pictures: StudioPictureService,
    @Inject(StudioSiteDataService) private readonly siteData: StudioSiteDataService,
    @Inject(StudioSunYieldService) private readonly sunYields: StudioSunYieldService,
    @Inject(StudioWeatherService) private readonly weather: StudioWeatherService,
    @Inject(StudioSteelCostService) private readonly steelCosts: StudioSteelCostService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(studioContract)
  @RouteBillingMap(studioContract, {
    create: 'studio_design_edit',
    saveSite: 'studio_design_edit',
    recommend: 'studio_design_edit',
    saveDocument: 'studio_design_edit',
    addPicture: 'studio_design_edit',
    addCadPlan: 'studio_design_edit',
    // A turn to edit changes nothing in the design: taking and giving it back pause with nothing.
    takeEditTurn: 'ungated',
    giveEditTurn: 'ungated',
  })
  @RouteAccessMap(studioContract, {
    leadDesigns: 'member',
    create: DESIGN,
    detail: 'member',
    saveSite: DESIGN,
    recommend: DESIGN,
    document: 'member',
    saveDocument: DESIGN,
    takeEditTurn: DESIGN,
    giveEditTurn: DESIGN,
    skyPicture: 'member',
    skyGround: 'member',
    siteData: 'member',
    sunYield: 'member',
    weather: 'member',
    steelCost: PRICES,
    addPicture: DESIGN,
    addCadPlan: DESIGN,
    picture: 'member',
  })
  handler(@Req() req: Request) {
    const reader = readerOf(req);
    const act = actOf(req);
    const ok = <Body>(body: Body) => ({ status: 200 as const, body });
    return tsRestHandler(studioContract, {
      leadDesigns: async ({ params }) => {
        // The address of a design's picture is short-lived: no browser or web view keeps the answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.studio.designsOf(reader, params.id, act.now));
      },
      create: async ({ params, body, headers }) => ({
        status: 201 as const,
        body: await this.studio.create(reader, params.id, body, headers, act),
      }),
      detail: async ({ params }) => ok(await this.studio.detail(reader, params.id)),
      saveSite: async ({ params, body }) =>
        ok(await this.studio.saveSite(reader, params.id, body, act)),
      recommend: async ({ params, body }) =>
        ok(await this.studio.recommend(reader, params.id, body.recommended, act.now)),
      document: async ({ params }) => {
        // Nothing of a design is kept on the device (`F4`): no browser or web view caches it.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.documents.documentOf(reader, params.id));
      },
      saveDocument: async ({ params, body }) =>
        ok(await this.documents.save(reader, params.id, body, act)),
      takeEditTurn: async ({ params }) => ok(await this.documents.takeTurn(reader, params.id, act)),
      giveEditTurn: async ({ params }) => {
        await this.documents.giveTurn(reader, params.id, act);
        return { status: 204 as const, body: undefined };
      },
      addPicture: async ({ params, body, headers }) => ({
        status: 201 as const,
        body: await this.pictures.add(reader, params.id, { read: 'device', ...body }, headers, act),
      }),
      addCadPlan: async ({ params, body, headers }) => ({
        status: 201 as const,
        body: await this.pictures.add(reader, params.id, { read: 'server', ...body }, headers, act),
      }),
      picture: async ({ params }) => {
        // The links to its parts are short-lived: no browser or web view keeps the answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.pictures.picture(reader, params.id, params.pictureId, Date.now()));
      },
      skyPicture: async ({ params, query }) => {
        // No browser or web view keeps this answer, and we store no sky picture: the straight-down one is read
        // from the height data, which we keep for 30 days. The pictures of the house in a proposal are another
        // thing: they show the map under a design, and stay.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.documents.skyPicture(reader, params.id, query.view));
      },
      skyGround: async ({ params }) => {
        // Its tile session ends: the studio asks again before then, never from a kept answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.documents.skyGround(reader, params.id));
      },
      siteData: async ({ params }) => {
        // Made from Google's data, kept on the server for 30 days: no device keeps the answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.siteData.siteData(reader, params.id));
      },
      sunYield: async ({ params }) => {
        // It fills in while the studio is open, so no browser or web view keeps an answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.sunYields.sunYield(reader, params.id));
      },
      weather: async ({ params }) => {
        // It fills in while the studio is open, so no browser or web view keeps an answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.weather.weather(reader, params.id));
      },
      steelCost: async ({ params, query }) => {
        // A price changes with the price book: no browser or web view keeps an answer.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        return ok(await this.steelCosts.steelCost(reader, params.id, query.kg));
      },
    });
  }
}

/**
 * The place search of Site details. It reads no company record, but each ask can cost money at the
 * map service, so it is the design grant's alone — the only people who fill that form.
 */
@Controller()
export class PlacesController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioPlacesService) private readonly places: StudioPlacesService) {}

  @TsRestHandler(placesContract)
  @RouteAccessMap(placesContract, { suggest: DESIGN, details: DESIGN, at: DESIGN })
  handler(@Req() req: Request) {
    const tenantId = tenantIdOf(req);
    const ok = <Body>(body: Body) => ({ status: 200 as const, body });
    return tsRestHandler(placesContract, {
      suggest: async ({ query }) =>
        ok(await this.places.suggest(tenantId, query.query, query.session)),
      details: async ({ query }) =>
        ok(await this.places.details(tenantId, query.placeId, query.session)),
      at: async ({ query }) => ok(await this.places.at(tenantId, query)),
    });
  }
}
