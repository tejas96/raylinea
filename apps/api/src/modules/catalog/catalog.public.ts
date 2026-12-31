import indiaPlatformItems from './internal/in-platform-items.json';

/**
 * The catalog module's export surface (apps/api/CLAUDE.md): the module, the publish service the
 * command drives, the catalog read global search reuses, and the first India list it
 * publishes: panels, inverters, batteries, small inverters and an optimiser in `IN`, with no price. An
 * item checked against its datasheet names it (`source`); one with none stays
 * `representative`. A model whose maker does not make it is `discontinued`, never taken out: a design may
 * name it. Data, parsed at the door by the service.
 */
export type { PlatformPublishOutcome } from './catalog.admin.repository';
export { CatalogModule } from './catalog.module';
export { CatalogPlatformService } from './catalog.platform.service';
export { CatalogService } from './catalog.service';

export const IN_PLATFORM_ITEMS: readonly unknown[] = indiaPlatformItems;
