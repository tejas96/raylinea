import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { type CatalogImportActivities, catalogImportWorkflow } from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '@raylinea/server/temporal/temporal.activity-host';
import { CatalogImportService } from './catalog.import.service';
import { CatalogImportPreviewService } from './catalog.import-preview.service';
import { CatalogImportRunService } from './catalog.import-run.service';

/**
 * The import's steps, registered with the step host: they run here, beside the catalog's tables
 * and the stored file, and the worker's `catalogImport` workflow calls them on `raylinea-catalog`.
 */
@Injectable()
export class CatalogImportActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(CatalogImportService) private readonly imports: CatalogImportService,
    @Inject(CatalogImportPreviewService) private readonly previews: CatalogImportPreviewService,
    @Inject(CatalogImportRunService) private readonly runs: CatalogImportRunService,
  ) {}

  onModuleInit(): void {
    const activities: CatalogImportActivities = {
      readCatalogImport: (input) => this.imports.readFile(input, Date.now()),
      endCatalogImportRead: (input) => this.imports.endRead(input, Date.now()),
      matchCatalogImport: (input) => this.previews.matchRows(input, Date.now()),
      endCatalogImportMatch: (input) => this.previews.endMatch(input, Date.now()),
      applyCatalogImportRows: (input) => this.runs.applyRows(input, Date.now()),
      endCatalogImportRun: (input) => this.runs.endRun(input, Date.now()),
    };
    this.host.register({ taskQueue: catalogImportWorkflow.taskQueue, activities });
  }
}
