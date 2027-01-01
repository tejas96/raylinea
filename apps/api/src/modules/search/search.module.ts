import { Module } from '@nestjs/common';
import { CatalogModule } from '@raylinea/studio-server/catalog';
import { SettingsModule } from '@raylinea/studio-server/settings';
import { SearchController } from './search.controller';
import { SearchRepository } from './search.repository';
import { SearchService } from './search.service';

/**
 * The global search: one read over the CRM's records, the team and the catalog.
 * It reads each through that module's public surface — the CRM's scope predicate, the catalog's
 * list — and owns no table.
 */
@Module({
  imports: [SettingsModule, CatalogModule],
  controllers: [SearchController],
  providers: [SearchService, SearchRepository],
})
export class SearchModule {}
