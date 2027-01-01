import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CatalogImportFixedWire,
  CatalogImportRowsQuery,
  CatalogImportRowWire,
  Paginated,
} from '@raylinea/contracts';
import type {
  CatalogImportStepInput,
  CatalogImportStepResult,
} from '@raylinea/contracts/workflows';
import {
  type CatalogImportMappedRow,
  type CatalogImportRowFix,
  type CatalogImportRowMatch,
  countImportMatches,
  effectiveImportCells,
  fixedImportRow,
  fixesImportRow,
  hasImportPreview,
  type ImportProductName,
  importFixProblem,
  importProductNames,
  mappedRows,
  namesOneOf,
  type Rights,
  takesImportFix,
  wroteImportRow,
} from '@raylinea/domain';
import { matchImportRows } from '@raylinea/domain/server';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { FileService, readSheetRows } from '@raylinea/server/file';
import { stepCannotSucceed } from '@raylinea/server/temporal/temporal.activity-host';
import { CatalogImportRepository } from './catalog.import.repository';
import { CatalogImportFixRepository } from './catalog.import-fix.repository';
import {
  CatalogImportRowsRepository,
  type JudgedRow,
  type StoredRow,
} from './catalog.import-rows.repository';
import { CatalogService } from './catalog.service';
import { CatalogSliceRepository } from './catalog.slice.repository';
import { importJobOf, importNotFound, PRICE_LIST } from './internal/import-job';
import {
  catalogOf,
  matchInput,
  namingCells,
  verdictMoved,
  verdictOf,
} from './internal/import-judging';
import { rowWire } from './internal/wire';
import { admitWrite } from './internal/write-checks';

/**
 * The import's preview: the matching pass that turns a mapped sheet into
 * judged rows, run as a workflow step, and the grid's page of them. Every read is the manage grant
 * held outright, as every import route is.
 */
@Injectable()
export class CatalogImportPreviewService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CatalogImportRepository) private readonly jobs: CatalogImportRepository,
    @Inject(CatalogImportRowsRepository) private readonly rows: CatalogImportRowsRepository,
    @Inject(FileService) private readonly files: FileService,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(CatalogSliceRepository) private readonly slice: CatalogSliceRepository,
    @Inject(CatalogImportFixRepository) private readonly fixes: CatalogImportFixRepository,
  ) {}

  /**
   * The match step: the mapped sheet read whole from the stored file, every filled row matched
   * against the items it names, the verdicts stored — unless a newer mapping has superseded the one
   * read here, when nothing is written. A store or database outage throws, and Temporal retries.
   */
  async matchRows(
    { tenantId, jobId }: CatalogImportStepInput,
    now: number,
  ): Promise<CatalogImportStepResult> {
    const job = await this.jobs.find(tenantId, jobId);
    if (job === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    if (job.status !== 'matching' || job.mapping === null) return { status: job.status };
    const { contentType, bytes } = await this.files.readStored(tenantId, job.fileId, PRICE_LIST);
    const sheet = await readSheetRows(bytes, contentType, job.mapping.sheet);
    // The read step opened this file and counted this sheet, so this is never the person's to fix.
    if (!sheet.readable) throw stepCannotSucceed(`import ${jobId}'s mapped sheet no longer reads`);
    const rows = mappedRows(sheet.rows, job.mapping);
    const scope = await this.catalog.scopeOf(tenantId, now);
    const named = await this.slice.named(tenantId, scope.marketCode, importProductNames(rows));
    const verdicts = matchImportRows(
      rows.map((row) => ({ cells: row.cells, leftOut: false, answer: null })),
      catalogOf(named, scope.formats),
    );
    const judged = rows.map((row, index) => judgedRow(row, verdicts[index], rows));
    const status = await this.rows.replace(tenantId, jobId, job.mappingRevision, judged, now);
    if (status === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    return { status };
  }

  /** A pass that failed past every retry: the job goes back to `mapped` for the confirm again. */
  async endMatch(
    { tenantId, jobId }: CatalogImportStepInput,
    now: number,
  ): Promise<CatalogImportStepResult> {
    const status = await this.jobs.endMatch(tenantId, jobId, now);
    if (status === null) throw stepCannotSucceed(`import ${jobId} is not in company ${tenantId}`);
    return { status };
  }

  /** A page of the preview grid: the file's price beside the price the catalog holds today. */
  async page(
    tenantId: string,
    rights: Rights,
    id: string,
    query: CatalogImportRowsQuery,
    now: number,
  ): Promise<Paginated<CatalogImportRowWire>> {
    admitWrite(rights);
    const job = await importJobOf(this.jobs, tenantId, id);
    if (!hasImportPreview(job.status)) {
      throw new ConflictException('The matching pass has not previewed this import’s rows.');
    }
    const scope = await this.catalog.scopeOf(tenantId, now);
    const { rows, totalCount } = await this.rows.page(tenantId, id, {
      outcomes: query.outcomes ?? (query.outcome === undefined ? undefined : [query.outcome]),
      results: query.results ?? (query.result === undefined ? undefined : [query.result]),
      search: query.q,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      shownOn: { pricedOn: scope.resolve.pricedOn, marketCode: scope.marketCode },
    });
    return { items: rows.map((row) => rowWire(row, scope.formats)), totalCount };
  }

  /**
   * One fix to one row, under the job's lock: the row's next state, then every row
   * naming its product before or after the fix judged again. A row's verdict depends only on rows
   * and items of its own product, so these are the verdicts a whole new pass would give. On a
   * completed job only a row its run left open takes a fix, and a row it wrote keeps its verdict.
   */
  async fix(
    tenantId: string,
    rights: Rights,
    id: string,
    rowNumber: number,
    fix: CatalogImportRowFix,
    now: number,
  ): Promise<CatalogImportFixedWire> {
    admitWrite(rights);
    const scope = await this.catalog.scopeOf(tenantId, now);
    const fixed = await this.fixes.inLockedJob(tenantId, id, async (job) => {
      if (!takesImportFix(job.status)) {
        throw new ConflictException(`An import that is ${job.status} takes no fix.`);
      }
      const row = await job.row(rowNumber);
      if (row === null) throw new NotFoundException('That row is not in this import.');
      if (!fixesImportRow(job.status, row.result)) {
        throw new ConflictException('The run wrote that row into the catalog.');
      }
      const problem = importFixProblem(row, fix);
      if (problem !== null) {
        throw new ContractException(
          'DOMAIN_RULE_VIOLATION',
          'That row asks no question to answer.',
          HttpStatus.UNPROCESSABLE_ENTITY,
          [{ path: 'answer', issue: problem }],
        );
      }
      const next: StoredRow = { ...row, ...fixedImportRow(row, fix) };
      const names = importProductNames([row, next].map(namingCells));
      const group = productGroup(await job.naming(names), next, names);
      const named = await job.named(scope.marketCode, names);
      const verdicts = matchImportRows(group.map(matchInput), catalogOf(named, scope.formats));
      const moved = group.flatMap((member, index) => {
        const judged = { ...member, ...verdictOf(member, verdicts[index], group) };
        if (wroteImportRow(member.result)) return [];
        return member.rowNumber === rowNumber || verdictMoved(member, judged) ? [judged] : [];
      });
      await job.write(moved, now);
      const rows = await job.rows(
        moved.map((member) => member.rowNumber),
        { pricedOn: scope.resolve.pricedOn, marketCode: scope.marketCode },
      );
      return { rows, counts: await job.counts() };
    });
    if (fixed === null) throw importNotFound();
    return {
      rows: fixed.rows.map((row) => rowWire(row, scope.formats)),
      counts: countImportMatches(fixed.counts),
    };
  }
}

/**
 * The rows naming one of these products, with the fixed row as it now stands — kept by the pass's
 * own identity, since the database only narrowed to rows containing the names. The rows a run
 * wrote lead, then the rest in sheet order: the pass matches a repeated product once, on its first
 * row, so an open row naming a product the run already priced asks which is meant, and one import
 * never prices one product twice across its runs.
 */
function productGroup(
  candidates: readonly StoredRow[],
  fixed: StoredRow,
  names: readonly ImportProductName[],
): StoredRow[] {
  const naming = candidates.filter(
    (row) => row.rowNumber !== fixed.rowNumber && namesOneOf(effectiveImportCells(row), names),
  );
  const writtenFirst = (row: StoredRow) => (wroteImportRow(row.result) ? 0 : 1);
  return [...naming, fixed].sort(
    (one, other) => writtenFirst(one) - writtenFirst(other) || one.rowNumber - other.rowNumber,
  );
}

function judgedRow(
  row: CatalogImportMappedRow,
  match: CatalogImportRowMatch | undefined,
  judged: readonly CatalogImportMappedRow[],
): JudgedRow {
  return { rowNumber: row.rowNumber, cells: row.cells, ...verdictOf(row, match, judged) };
}
