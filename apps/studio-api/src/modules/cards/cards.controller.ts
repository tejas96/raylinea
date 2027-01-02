import { Controller, Inject, Req, UnauthorizedException } from '@nestjs/common';
import { studioCardsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { bearerOf } from '../session/session.public';
import { ProposalDefaultsService } from './cards.defaults.service';
import { ProductsService } from './cards.products.service';
import { CardsService } from './cards.service';

/**
 * What a product's own server calls, with its secret key. `public` to the guard, as no person stands
 * behind the call: each handler asks for the key first, and a person's token is no key.
 */
@Controller()
export class CardsController {
  constructor(
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(ProposalDefaultsService) private readonly defaults: ProposalDefaultsService,
    @Inject(ProductsService) private readonly products: ProductsService,
  ) {}

  @TsRestHandler(studioCardsContract)
  @RouteAccessMap(studioCardsContract, {
    company: 'public',
    proposalDefaults: 'public',
    deal: 'public',
    session: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(studioCardsContract, {
      company: async ({ params, body }) => ({
        status: 200,
        body: await this.cards.company(await this.productOf(req), params.company, body),
      }),
      proposalDefaults: async ({ params, body }) => ({
        status: 200,
        body: await this.defaults.take(await this.productOf(req), params.company, body),
      }),
      deal: async ({ params, body }) => ({
        status: 200,
        body: await this.cards.deal(await this.productOf(req), params.company, params.deal, body),
      }),
      session: async ({ body }) => ({
        status: 200,
        body: await this.cards.session(await this.productOf(req), body),
      }),
    });
  }

  private async productOf(req: Request): Promise<string> {
    const key = bearerOf(req);
    const productId = key === null ? null : await this.products.productOf(key);
    if (productId === null)
      throw new UnauthorizedException('This needs the secret key of a product.');
    return productId;
  }
}
