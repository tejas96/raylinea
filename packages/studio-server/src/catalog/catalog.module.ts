import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { CatalogAdminRepository } from './catalog.admin.repository';
import { CatalogController } from './catalog.controller';
import { CatalogImportActivityRegistration } from './catalog.import.activities';
import { CatalogImportController } from './catalog.import.controller';
import { CatalogImportRepository } from './catalog.import.repository';
import { CatalogImportService } from './catalog.import.service';
import { CatalogImportFixRepository } from './catalog.import-fix.repository';
import { CatalogImportPreviewService } from './catalog.import-preview.service';
import { CatalogImportRowsRepository } from './catalog.import-rows.repository';
import { CatalogImportRunRepository } from './catalog.import-run.repository';
import { CatalogImportRunService } from './catalog.import-run.service';
import { CatalogOpenDraftsRepository } from './catalog.open-drafts.repository';
import { CatalogPlatformService } from './catalog.platform.service';
import { CatalogPriceBookController } from './catalog.price-book.controller';
import { CatalogPriceBookRepository } from './catalog.price-book.repository';
import { CatalogPriceBookService } from './catalog.price-book.service';
import { CatalogPricesRepository } from './catalog.prices.repository';
import { CatalogRatesRepository } from './catalog.rates.repository';
import { CatalogReleasePreviewRepository } from './catalog.release-preview.repository';
import { CatalogReleaseReadsRepository } from './catalog.release-reads.repository';
import { CatalogReleasesController } from './catalog.releases.controller';
import { CatalogReleasesRepository } from './catalog.releases.repository';
import { CatalogReleasesService } from './catalog.releases.service';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';
import { CatalogSliceRepository } from './catalog.slice.repository';

/**
 * The catalog: the platform book's publish, and the tenant's market slice, own
 * SKUs, overrides, rate ledger and labelled releases behind the catalog routes; and the price book,
 * the rates panel of the same surface; and the spreadsheet import,
 * whose steps run here beside the tables they write.
 */
@Module({
  imports: [MarketModule, FileModule],
  controllers: [
    CatalogController,
    CatalogReleasesController,
    CatalogPriceBookController,
    CatalogImportController,
  ],
  providers: [
    CatalogPlatformService,
    CatalogAdminRepository,
    CatalogService,
    CatalogOpenDraftsRepository,
    CatalogSliceRepository,
    CatalogRepository,
    CatalogPricesRepository,
    CatalogRatesRepository,
    CatalogReleasesService,
    CatalogReleasesRepository,
    CatalogReleasePreviewRepository,
    CatalogReleaseReadsRepository,
    CatalogPriceBookService,
    CatalogPriceBookRepository,
    CatalogImportService,
    CatalogImportRepository,
    CatalogImportPreviewService,
    CatalogImportRowsRepository,
    CatalogImportFixRepository,
    CatalogImportRunService,
    CatalogImportRunRepository,
    CatalogImportActivityRegistration,
  ],
  exports: [CatalogPlatformService, CatalogPriceBookService, CatalogService],
})
export class CatalogModule {}
