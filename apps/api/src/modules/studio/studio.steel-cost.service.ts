import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { SteelCostWire } from '@raylinea/contracts';
import type { MinorUnits } from '@raylinea/domain';
import { amountForQuantity, minorUnitsToDecimal } from '@raylinea/domain/server';
import { CatalogPriceBookService } from '../catalog/catalog.public';
import type { LeadReader } from '../crm/crm.public';
import { StudioRepository } from './studio.repository';

/**
 * What a design's steel costs: each weight asked at the company's price for a kg of
 * steel, worked out here because no device computes money. The price is the company's own
 * `per_kg_steel` rate in its price book in force; with none there is no amount anywhere. The route
 * is the catalog grant's, as a rate is money; the design is read as its lead's reader may see it.
 */
@Injectable()
export class StudioSteelCostService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(CatalogPriceBookService) private readonly priceBook: CatalogPriceBookService,
  ) {}

  async steelCost(
    reader: LeadReader,
    designId: string,
    kilos: readonly number[],
  ): Promise<SteelCostWire> {
    if ((await this.designs.factsOf(reader, designId)) === null) {
      throw new NotFoundException('No such design.');
    }
    const rate = await this.priceBook.steelRate(reader.tenantId, Date.now());
    if (rate === null) return { ratePerKg: null };
    const decimal = (amount: MinorUnits) => minorUnitsToDecimal(amount, rate.minorUnitDigits);
    return {
      currencyCode: rate.currencyCode,
      ratePerKg: decimal(rate.perKg),
      amounts: kilos.map((kg) => decimal(amountForQuantity(rate.perKg, kg))),
    };
  }
}
