import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type LeadImportActivities,
  type LeadImportStep,
  leadImportWorkflow,
  type WorkflowInput,
} from '@raylinea/contracts/workflows';
import { uuidv7 } from '@raylinea/db/uuid';
import { guessColumns, IMPORT_ROWS_MAX } from '@raylinea/domain';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { recordOutboxEvent } from '../../common/temporal/outbox.repository';
import { TemporalActivityHost } from '../../common/temporal/temporal.activity-host';
import { FileService } from '../file/file.public';
import { CustomerAdminRepository } from './customer.admin.repository';
import { lockCustomerRow } from './customer.repository';
import { checkRows, stageOf } from './lead-import.check';
import { type ImportGround, LeadImportGround } from './lead-import.ground';
import { newMeanings } from './lead-import.reader';
import {
  addRows,
  changeImport,
  changeRow,
  countRows,
  dropOldRows,
  type ImportRow,
  lockImport,
  readImport,
  rowsAfter,
  rowsToDo,
  type SheetRow,
  setResults,
} from './lead-import.repository';
import { fillIn, saveNew } from './lead-import.save';
import { readSheet } from './lead-import.sheet';
import { undoRows } from './lead-import.undo';

const CHECKED_AT_ONCE = 500;
const SAVED_AT_ONCE = 50;
const SAMPLES = 3;
const SAMPLE_MAX = 60;
/** As long as an import can be taken back; then its rows go. */
const KEPT_MS = 86_400_000;
const DONE = { isDone: true } as const;
const AGAIN = { isDone: false } as const;
type Round = { readonly isDone: boolean };

/** What the product does with a sheet by itself. Every round can run twice. */
@Injectable()
export class LeadImportSteps implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(FileService) private readonly files: FileService,
    @Inject(LeadImportGround) private readonly grounds: LeadImportGround,
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(CustomerAdminRepository) private readonly all: CustomerAdminRepository,
  ) {}

  onModuleInit(): void {
    const activities: LeadImportActivities = {
      runLeadImportRound: (input) => this.round(input),
      failLeadImport: ({ tenantId, importId }) => this.fail(tenantId, importId, 'stopped'),
    };
    this.host.register({ taskQueue: leadImportWorkflow.taskQueue, activities });
    this.clock.register({
      name: 'lead.forgetSheets',
      every: 'hour',
      due: (now) => this.all.withOldSheets(new Date(+now - KEPT_MS)),
      run: (companyId, now) =>
        this.db.write(companyId, (tx) => dropOldRows(tx, companyId, new Date(+now - KEPT_MS))),
    });
  }

  private round({
    tenantId,
    importId,
    step,
  }: WorkflowInput<typeof leadImportWorkflow>): Promise<Round> {
    const steps: Readonly<Record<LeadImportStep, () => Promise<Round>>> = {
      read: () => this.read(tenantId, importId),
      check: () => this.check(tenantId, importId),
      save: () => this.save(tenantId, importId),
      undo: () => this.undo(tenantId, importId),
    };
    return steps[step]();
  }

  private async fail(companyId: string, importId: string, problem: string): Promise<void> {
    await this.db.write(companyId, async (tx) => {
      await changeImport(tx, await lockImport(tx, companyId, importId), {
        state: 'failed',
        problem,
      });
    });
  }

  private async read(companyId: string, importId: string): Promise<Round> {
    const { state, fileId, known } = await this.db.read(companyId, async (tx) => {
      const row = await readImport(tx, companyId, importId);
      return { ...row, known: (await this.grounds.of(tx, row)).headings };
    });
    if (state !== 'reading' || fileId === null) return DONE;
    const file = await this.files.bytesOf(companyId, fileId);
    const sheet = file === null ? 'unreadable' : await readSheet(file.bytes, file.type, known);
    if (typeof sheet === 'string') {
      await this.fail(companyId, importId, sheet);
      return DONE;
    }
    await this.db.write(companyId, async (tx) => {
      const row = await lockImport(tx, companyId, importId);
      await addRows(tx, row, sheet.rows);
      const targets = guessColumns(sheet.headings, known);
      await changeImport(tx, row, {
        fileId: null,
        state: isEnough(targets) ? 'checking' : 'matching',
        targets,
        headings: sheet.headings.map((name, at) => ({
          name,
          samples: samplesOf(sheet.rows.map(({ cells }) => cells[at])),
        })),
        counts: { ...row.counts, rows: sheet.rows.length },
      });
      if (isEnough(targets)) await startImportStep(tx, row, 'check');
    });
    await this.files.remove(companyId, fileId);
    return DONE;
  }

  /** In one go: whether a contact stands twice in the file is known only from all rows before it. */
  private check(companyId: string, importId: string): Promise<Round> {
    return this.db.write(companyId, async (tx) => {
      const before = await lockImport(tx, companyId, importId);
      if (before.state !== 'checking') return DONE;
      const ground = await this.grounds.of(tx, before);
      const rows = await rowsAfter(tx, before, 0, IMPORT_ROWS_MAX);
      const meanings = newMeanings(ground.rows, rows, ground.known);
      const how = { ...ground, rows: { ...ground.rows, meanings } };
      const stages = await checkAll(tx, how, before, rows);
      const counts = {
        ...(await countRows(tx, before)),
        ...Object.fromEntries([...stages].map(([id, count]) => [`stage:${id}`, count])),
      };
      await changeImport(tx, before, { state: 'checked', meanings, counts });
      return DONE;
    });
  }

  private save(companyId: string, importId: string): Promise<Round> {
    return this.db.write(companyId, async (tx) => {
      const sheet = await lockImport(tx, companyId, importId);
      if (sheet.state !== 'saving') return DONE;
      const ground = await this.grounds.of(tx, sheet);
      const rows = await rowsToDo(tx, sheet, 'save', SAVED_AT_ONCE);
      // Looked up again: somebody may have come in by another way since the check.
      for (const each of await checkRows(tx, ground, sheet, rows, new Map())) {
        await this.saveRow(tx, ground, sheet, each);
      }
      const counts = { ...sheet.counts, ...(await countRows(tx, sheet)) };
      if (rows.length === SAVED_AT_ONCE) {
        await changeImport(tx, sheet, { counts });
        return AGAIN;
      }
      await changeImport(tx, sheet, { counts, state: 'saved', savedAt: new Date() });
      await recordEvent(tx, ground.actor, {
        type: 'lead.imported',
        subject: { id: companyId, label: null },
        facts: { count: counts.done, name: sheet.fileName },
      });
      return DONE;
    });
  }

  private async saveRow(
    tx: CompanyTx,
    ground: Parameters<typeof saveNew>[1],
    sheet: ImportRow,
    checked: Parameters<typeof saveNew>[3],
  ): Promise<void> {
    const { row, result, reasons, there } = checked;
    if (result === 'new') {
      const leadId = await saveNew(tx, ground, sheet, checked);
      await changeRow(tx, row, { leadId, isNew: true });
      return;
    }
    if (result === 'update' && there !== undefined) {
      const customer = await lockCustomerRow(tx, sheet.tenantId, there.customerId);
      const told = await fillIn(tx, ground, sheet, checked, there, customer);
      await changeRow(tx, row, { leadId: there.leadId, reasons: told, result });
      return;
    }
    await changeRow(tx, row, { result, reasons });
  }

  private undo(companyId: string, importId: string): Promise<Round> {
    return this.db.write(companyId, async (tx) => {
      const sheet = await lockImport(tx, companyId, importId);
      if (sheet.state !== 'undoing') return DONE;
      const ground = await this.grounds.of(tx, sheet);
      const { gone, left } = await undoRows(tx, ground, sheet, sheet.savedAt ?? sheet.updatedAt);
      await changeImport(tx, sheet, {
        state: 'undone',
        undoneAt: new Date(),
        counts: { ...sheet.counts, done: left },
      });
      await recordEvent(tx, ground.actor, {
        type: 'lead.importUndone',
        subject: { id: companyId, label: null },
        facts: { count: gone, name: sheet.fileName },
      });
      return DONE;
    });
  }
}

/** Writes what becomes of each row, and answers how many new ones will stand on each stage. */
async function checkAll(
  tx: CompanyTx,
  ground: ImportGround,
  sheet: ImportRow,
  rows: readonly SheetRow[],
): Promise<ReadonlyMap<string, number>> {
  const seen = new Map<string, number>();
  const stages = new Map<string, number>();
  for (let at = 0; at < rows.length; at += CHECKED_AT_ONCE) {
    const some = rows.slice(at, at + CHECKED_AT_ONCE);
    const checked = await checkRows(tx, ground, sheet, some, seen);
    await setResults(
      tx,
      sheet,
      checked.map(({ row, result, reasons }) => ({ id: row.id, result, reasons })),
    );
    for (const { read } of checked.filter(({ result }) => result === 'new')) {
      const stage = await stageOf(tx, ground, read);
      if (stage !== undefined) stages.set(stage.id, (stages.get(stage.id) ?? 0) + 1);
    }
  }
  return stages;
}

/** A lead needs a name and one way to reach them. */
export const isEnough = (targets: readonly string[]): boolean =>
  targets.includes('name') && ['phone', 'phone2', 'email'].some((key) => targets.includes(key));

const samplesOf = (cells: readonly unknown[]): string[] =>
  [
    ...new Set(cells.flatMap((cell) => (cell == null ? [] : [String(cell).slice(0, SAMPLE_MAX)]))),
  ].slice(0, SAMPLES);

/** Hands a step to the worker in the transaction of the change. */
export async function startImportStep(
  tx: CompanyTx,
  { tenantId, id }: Pick<ImportRow, 'tenantId' | 'id'>,
  step: LeadImportStep,
): Promise<void> {
  await recordOutboxEvent(tx, tenantId, leadImportWorkflow, {
    tenantId,
    eventId: uuidv7(),
    importId: id,
    step,
  });
}
