import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { CatalogImportWire } from '@raylinea/contracts';
import type {
  CatalogImportStepInput,
  CatalogImportStepResult,
} from '@raylinea/contracts/workflows';
import {
  type CatalogImportRowMatch,
  hasImportRun,
  importProductNames,
  type Rights,
} from '@raylinea/domain';
import { matchImportRows } from '@raylinea/domain/server';
import type { Act } from '@raylinea/server/auth/session-context';
import { OutboxDispatcher } from '@raylinea/server/temporal/outbox.dispatcher';
import { stepCannotSucceed } from '@raylinea/server/temporal/temporal.activity-host';
import { CatalogImportRepository } from './catalog.import.repository';
import { CatalogImportService } from './catalog.import.service';
import { CatalogImportRunRepository, type RowWrite } from './catalog.import-run.repository';
import type { RateToAppend } from './catalog.rates.repository';
import { CatalogService } from './catalog.service';
import { importNotFound } from './internal/import-job';
import { catalogOf, matchInput, namingCells, verdictOf } from './internal/import-judging';
import { admitWrite } from './internal/write-checks';

/**
 * The import's run: a previewed job handed to the `catalogImport`
 * workflow, whose step writes its rows into the catalog batch by batch — each row judged again
 * against the catalog as it stands, so a preview gone stale never makes a second SKU — and keeps
 * what it did with every row. A completed job whose open rows were fixed runs again over only
 * those rows. The route is the manage grant held outright, as every import route is.
 */
@Injectable()
export class CatalogImportRunService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CatalogImportRepository) private readonly jobs: CatalogImportRepository,
    @Inject(CatalogImportRunRepository) private readonly runs: CatalogImportRunRepository,
    @Inject(CatalogImportService) private readonly imports: CatalogImportService,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
  ) {}

  /**
   * Runs a previewed import, or runs a completed one again over its fixed open rows; one running,
   * or completed with nothing to write, is answered as it stands, with no second handoff.
   */
  async run(tenantId: string, rights: Rights, id: string, act: Act): Promise<CatalogImportWire> {
    admitWrite(rights);
    const started = await this.runs.start(tenantId, id, act);
    if (started === null) throw importNotFound();
    if ('eventId' in started) {
      // After the commit, never inside it: the sweep starts the workflow if this start is lost.
      await this.dispatcher.dispatchNow(started.eventId);
    } else if (!hasImportRun(started.status)) {
      throw new ConflictException(`An import that is ${started.status} has no preview to run.`);
    }
    return this.imports.import(tenantId, rights, id);
  }

  /**
   * The run step: the next batch written into the catalog, dated the day it is written on the
   * tenant's clock and acted by whoever pressed import. A job no longer running is answered where it is.
   */
  async applyRows(
    { tenantId, jobId }: CatalogImportStepInput,
    now: number,
  ): Promise<CatalogImportStepResult> {
    const job = await this.jobs.find(tenantId, jobId);
    if (job === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    if (job.status !== 'running') return { status: job.status };
    // A step answering `running` without writing would loop the workflow for good.
    if (job.runAt === null || job.runBy === null) {
      throw stepCannotSucceed(`import ${jobId} is running with no one who ran it`);
    }
    // Dated the day this batch is written, never the day the run was pressed: a batch past
    // midnight would otherwise backdate its prices (rule b4).
    const scope = await this.catalog.scopeOf(tenantId, now);
    const priced = (amount: string): RateToAppend => ({
      amount,
      currency: scope.currencyCode,
      effectiveOn: scope.resolve.pricedOn,
    });
    const act = { actorUserId: job.runBy, now };
    const status = await this.runs.applyNext(
      tenantId,
      jobId,
      scope.marketCode,
      act,
      async (batch) => {
        const named = await batch.named(importProductNames(batch.rows.map(namingCells)));
        const verdicts = matchImportRows(
          batch.rows.map(matchInput),
          catalogOf(named, scope.formats),
        );
        const overrideOf = (id: string) => named.find((item) => item.id === id)?.overrideId ?? null;
        return batch.rows.map((row, index) =>
          rowWrite(row.rowNumber, verdicts[index], { priced, overrideOf, judged: batch.rows }),
        );
      },
    );
    if (status === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    return { status };
  }

  /** A run that failed past every retry: the rows not yet written are failed, and the job completes. */
  async endRun(
    { tenantId, jobId }: CatalogImportStepInput,
    now: number,
  ): Promise<CatalogImportStepResult> {
    const status = await this.runs.end(tenantId, jobId, now);
    if (status === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    return { status };
  }
}

/**
 * What a row judged again writes. A verdict that is no longer a write means the row's product
 * changed in the catalog since the person saw the preview: it is failed, never guessed at.
 */
function rowWrite(
  rowNumber: number,
  match: CatalogImportRowMatch | undefined,
  {
    priced,
    overrideOf,
    judged,
  }: {
    readonly priced: (amount: string) => RateToAppend;
    readonly overrideOf: (platformItemId: string) => string | null;
    readonly judged: readonly { readonly rowNumber: number }[];
  },
): RowWrite {
  switch (match?.outcome) {
    case 'price_override': {
      const id = match.platformItemId;
      const item = { on: 'platform_item', id, overrideId: overrideOf(id) } as const;
      return { rowNumber, on: 'price', item, rate: priced(match.rate) };
    }
    case 'own_item_price': {
      const item = { on: 'own_item', id: match.ownItemId } as const;
      return { rowNumber, on: 'price', item, rate: priced(match.rate) };
    }
    case 'new_item': {
      const { brand, model, spec } = match;
      const item = { brand, model, spec, certifications: [], preferred: false };
      return { rowNumber, on: 'new_item', item, rate: priced(match.rate) };
    }
    default:
      return {
        rowNumber,
        on: 'nothing',
        failure: 'changed_since_preview',
        verdict: verdictOf({ rowNumber }, match, judged),
      };
  }
}
