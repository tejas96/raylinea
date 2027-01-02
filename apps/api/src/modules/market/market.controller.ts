import { Controller, Inject, NotFoundException } from '@nestjs/common';
import { marketContract, marketPackContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { MarketPackService } from './market.service';

/**
 * The countries to choose from, and the pack of one. The code is a path segment, never tenant identity: the pack
 * is platform reference data, and `NOT_FOUND` for an unknown code reveals nothing about a
 * tenant. Marked PUBLIC on purpose: a pack is platform reference data with no tenant fact in it.
 */
@Controller()
export class MarketPackController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(MarketPackService) private readonly packs: MarketPackService) {}

  @TsRestHandler(marketContract)
  @RouteAccessMap(marketContract, { list: 'public' })
  markets() {
    return tsRestHandler(marketContract, {
      list: async () => ({ status: 200, body: { items: await this.packs.list() } }),
    });
  }

  @TsRestHandler(marketPackContract)
  @RouteAccessMap(marketPackContract, { current: 'public' })
  pack() {
    return tsRestHandler(marketPackContract, {
      current: async ({ params, query }) => {
        const body = await this.packs.current(params.marketCode, query.country);
        if (body === null) {
          throw new NotFoundException('No market pack is published under that code.');
        }
        return { status: 200, body };
      },
    });
  }
}
