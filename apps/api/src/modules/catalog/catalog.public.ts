import indiaPlatformItems from './internal/in-platform-items.json';

/**
 * The catalog module's export surface (apps/api/CLAUDE.md): the module, the publish service the
 * command drives, the catalog read global search reuses, the price book's steel rate the
 * studio prices its steel with, the prices its BOM buys at, and the first India list it
 * publishes: panels, inverters, batteries, small inverters and an optimiser in `IN`, with no price. An
 * item checked against its datasheet names it (`source`); one with none stays
 * `representative`. A model whose maker does not make it is `discontinued`, never taken out: a design may
 * name it. Data, parsed at the door by the service.
 */
export type { PlatformPublishOutcome } from './catalog.admin.repository';
export {
  type Buyer,
  itemPricedByIn,
  itemPricesIn,
  lockPricesIn,
  type PricedBy,
  savePriceIn,
  saveSteelPriceIn,
  steelHasNoRoomIn,
  steelPricedByIn,
  steelPriceIn,
} from './catalog.bought-prices.repository';
export { CatalogModule } from './catalog.module';
export { CatalogPlatformService } from './catalog.platform.service';
export { CatalogPriceBookService, type SteelRate } from './catalog.price-book.service';
export { CatalogService } from './catalog.service';
export { amountAtScale } from './internal/write-checks';

export const IN_PLATFORM_ITEMS: readonly unknown[] = indiaPlatformItems;
