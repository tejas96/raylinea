import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { CompanyCardAdminRepository } from './cards.company.admin.repository';
import { CardsController } from './cards.controller';
import { DealCardRepository } from './cards.deal.repository';
import { ProductKeyAdminRepository } from './cards.product-key.admin.repository';
import { ProductsService } from './cards.products.service';
import { CardsService } from './cards.service';

/** The product's door: its key, and the cards of its companies, its people and its deals. */
@Module({
  imports: [FileModule, MarketModule],
  controllers: [CardsController],
  providers: [
    CardsService,
    CompanyCardAdminRepository,
    DealCardRepository,
    ProductKeyAdminRepository,
    ProductsService,
  ],
  exports: [ProductsService],
})
export class CardsModule {}
