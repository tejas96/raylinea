import { Controller, Inject, Req } from '@nestjs/common';
import { studioReadsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { ProductsService } from '../cards/cards.public';
import { ReadsService } from './reads.service';

/** What a product's own server reads, with its secret key: `public` to the guard, as its cards are. */
@Controller()
export class ReadsController {
  constructor(
    @Inject(ReadsService) private readonly reads: ReadsService,
    @Inject(ProductsService) private readonly products: ProductsService,
  ) {}

  @TsRestHandler(studioReadsContract)
  @RouteAccessMap(studioReadsContract, {
    deal: 'public',
    design: 'public',
    proposal: 'public',
    proposalPdf: 'public',
    designFile: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(studioReadsContract, {
      deal: async ({ params }) => ({
        status: 200,
        body: await this.reads.deal(await this.products.productOf(req), params),
      }),
      design: async ({ params, query }) => ({
        status: 200,
        body: await this.reads.design(
          await this.products.productOf(req),
          params,
          params.design,
          query.version,
        ),
      }),
      proposal: async ({ params }) => ({
        status: 200,
        body: await this.reads.proposal(
          await this.products.productOf(req),
          params,
          params.proposal,
        ),
      }),
      proposalPdf: async ({ params, query }) => ({
        status: 200,
        body: await this.reads.proposalPdf(
          await this.products.productOf(req),
          params,
          params.proposal,
          query.version,
        ),
      }),
      designFile: async ({ params, query }) => ({
        status: 200,
        body: await this.reads.designFile(
          await this.products.productOf(req),
          params,
          params,
          query,
        ),
      }),
    });
  }
}
