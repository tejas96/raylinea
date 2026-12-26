import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { type DesignPaperActivities, designPaperWorkflow } from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '../../common/temporal/temporal.activity-host';
import { StudioBomPaperFilesService } from './studio.bom-paper-files.service';

/** The api's two steps of a paper's PDF, on the workflow's queue: the print between them is the worker's. */
@Injectable()
export class StudioBomPaperActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(StudioBomPaperFilesService) private readonly files: StudioBomPaperFilesService,
  ) {}

  onModuleInit(): void {
    const activities: DesignPaperActivities = {
      designPaperPage: (input) => this.files.page(input),
      keepDesignPaper: (input) => this.files.keep(input, Date.now()),
    };
    this.host.register({ taskQueue: designPaperWorkflow.taskQueue, activities });
  }
}
