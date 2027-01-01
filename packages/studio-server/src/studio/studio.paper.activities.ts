import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type DesignPaperActivities,
  type DesignSheetActivities,
  designPaperWorkflow,
} from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '@raylinea/server/temporal/temporal.activity-host';
import { StudioPaperFilesService } from './studio.paper-files.service';

/**
 * The api's two steps of a paper's PDF, and of the picture of one sheet of drawings, on the one queue of both
 * workflows: the print between them is the worker's.
 */
@Injectable()
export class StudioPaperActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
  ) {}

  onModuleInit(): void {
    const activities: DesignPaperActivities & DesignSheetActivities = {
      designPaperPage: (input) => this.files.page(input),
      keepDesignPaper: (input) => this.files.keep(input, Date.now()),
      designSheetPage: (input) => this.files.page(input),
      keepDesignSheet: (input) => this.files.keep(input, Date.now()),
    };
    this.host.register({ taskQueue: designPaperWorkflow.taskQueue, activities });
  }
}
