import { Inject, Injectable } from '@nestjs/common';
import type { ImportField, LeadImport, LeadImportRow } from '@raylinea/contracts';
import { csvOf, type ImportChoice } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import { memberNames, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { readFiles } from '../file/file.public';
import { MarketPackService } from '../market/market.public';
import { LeadCompanies } from './lead.company';
import { LeadImportGround, type NamedColumn } from './lead-import.ground';
import {
  addImport,
  changeImport,
  type ImportRow,
  listImports,
  listRows,
  lockImport,
  type RowResult,
  readImport,
  type SheetRow,
} from './lead-import.repository';
import { isEnough, startImportStep } from './lead-import.steps';
import { rowsAsCsv, templateOf } from './lead-import.table';

const DAY_MS = 86_400_000;
const BUSY: readonly ImportRow['state'][] = ['reading', 'checking', 'saving', 'undoing'];
const COUNTS = ['rows', 'created', 'updated', 'skipped', 'failed', 'done'] as const;
const STAGE = 'stage:';

/** An old list on its way in, as a person moves it on. The work itself is in `lead-import.steps.ts`. */
@Injectable()
export class LeadImportService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
    @Inject(LeadImportGround) private readonly grounds: LeadImportGround,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  list(actor: Actor, { page, limit }: { readonly page: number; readonly limit: number }) {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listImports(tx, actor.companyId, page, limit);
      return { items: await wireAll(tx, rows), totalCount };
    });
  }

  async columns(actor: Actor): Promise<ImportField[]> {
    return (await this.ownColumns(actor)).map(({ key, group, kind, name }) => ({
      key,
      group,
      kind,
      name,
    }));
  }

  /** A sheet to fill in, with a sale that came and one that did not. */
  async template(actor: Actor): Promise<{ readonly name: string; readonly csv: string }> {
    const pack = await this.market.packFor(actor);
    const reader = await createTranslator(actor.language, pack.formats);
    const rows = templateOf(reader, pack, await this.ownColumns(actor), actor);
    return { name: `${reader.t('importFile.name')}.csv`, csv: csvOf(rows) };
  }

  create(actor: Actor, fileId: string): Promise<LeadImport> {
    const { companyId, memberId } = actor;
    return this.db.write(companyId, async (tx) => {
      const [file] = await readFiles(tx, companyId, [fileId]);
      const isMine = file?.kind === 'leadList' && file.uploadedBy === memberId;
      if (file === undefined || !isMine || file.uploadedAt === null) {
        return refuse('FILE_UNUSABLE', 'This file did not come, or it is no list.');
      }
      const { pack } = await this.companies.of(tx, await companySelf(tx, companyId));
      const now = new Date();
      const row = await addImport(tx, {
        tenantId: companyId,
        fileId,
        fileName: file.name,
        state: 'reading',
        headings: [],
        targets: [],
        meanings: {},
        dialCode: pack.formats.phone.dialCode,
        choice: 'skip',
        counts: {},
        madeBy: memberId,
        madeAt: now,
        version: 1,
        updatedAt: now,
      });
      await startImportStep(tx, row, 'read');
      return wireOne(tx, row);
    });
  }

  read(actor: Actor, id: string): Promise<LeadImport> {
    return this.db.read(actor.companyId, async (tx) =>
      wireOne(tx, await readImport(tx, actor.companyId, id)),
    );
  }

  rows(
    actor: Actor,
    id: string,
    {
      result,
      page,
      limit,
    }: {
      readonly result?: RowResult | 'asks';
      readonly page: number;
      readonly limit: number;
    },
  ) {
    return this.db.read(actor.companyId, async (tx) => {
      const sheet = await readImport(tx, actor.companyId, id);
      const { rows, totalCount } = await listRows(tx, sheet, result, page, limit);
      return { items: rows.map(rowWire), totalCount };
    });
  }

  change(
    actor: Actor,
    id: string,
    {
      version,
      ...sent
    }: {
      readonly targets?: readonly string[];
      readonly meanings?: Readonly<Record<string, Readonly<Record<string, string | null>>>>;
      readonly dialCode?: string;
      readonly choice?: ImportChoice;
      readonly version: number;
    },
  ): Promise<LeadImport> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockImport(tx, companyId, id);
      refuseBusy(row, ['matching', 'checked']);
      await refuseStale(tx, companyId, { ...row, updatedBy: row.madeBy }, version);
      const targets = sent.targets ?? row.targets;
      if (!isEnough(targets)) {
        refuse('NEEDS_NAME', 'A name and a way to reach them are needed.');
      }
      const changed = await changeImport(tx, row, {
        ...sent,
        meanings: mergedMeanings(row, sent.meanings, targets),
        state: 'checking',
      });
      await startImportStep(tx, changed, 'check');
      return wireOne(tx, changed);
    });
  }

  save(actor: Actor, id: string): Promise<LeadImport> {
    return this.next(actor, id, 'save');
  }

  undo(actor: Actor, id: string): Promise<LeadImport> {
    return this.next(actor, id, 'undo');
  }

  async report(actor: Actor, id: string) {
    const pack = await this.market.packFor(actor);
    const reader = await createTranslator(actor.language, pack.formats);
    const columns = await this.ownColumns(actor);
    return this.db.read(actor.companyId, async (tx) => {
      const sheet = await readImport(tx, actor.companyId, id);
      const { rows } = await listRows(tx, sheet, undefined, 1, Number.MAX_SAFE_INTEGER);
      const name = reader.t('importFile.report', { name: sheet.fileName });
      return { name: `${name}.csv`, csv: csvOf(rowsAsCsv(reader, pack, columns, sheet, rows)) };
    });
  }

  private next(actor: Actor, id: string, step: 'save' | 'undo'): Promise<LeadImport> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockImport(tx, companyId, id);
      if (step === 'undo' && !mayUndo(row)) refuseBusy(row, []);
      if (step === 'save' && row.problem !== 'stopped') refuseBusy(row, ['checked']);
      const changed = await changeImport(tx, row, {
        state: step === 'save' ? 'saving' : 'undoing',
        problem: null,
      });
      await startImportStep(tx, changed, step);
      return wireOne(tx, changed);
    });
  }

  private ownColumns(actor: Actor): Promise<readonly NamedColumn[]> {
    return this.db.write(actor.companyId, async (tx) =>
      this.grounds.columns(tx, await this.companies.of(tx, await companySelf(tx, actor.companyId))),
    );
  }
}

/** The words of a column stay as they were said while the column stays. */
function mergedMeanings(
  row: ImportRow,
  sent: ImportRow['meanings'] | undefined,
  targets: readonly string[],
): ImportRow['meanings'] {
  const names = new Set([...Object.keys(row.meanings), ...Object.keys(sent ?? {})]);
  return Object.fromEntries(
    [...names]
      .filter((name) => targets.includes(name))
      .map((name) => [name, { ...row.meanings[name], ...sent?.[name] }]),
  );
}

function refuseBusy({ state }: ImportRow, allowed: readonly ImportRow['state'][]): void {
  if (allowed.includes(state)) return;
  if (BUSY.includes(state)) refuse('IMPORT_BUSY', 'The list is being worked on.');
  refuse('IMPORT_OVER', 'This import is over.');
}

const mayUndo = ({ state, savedAt }: ImportRow): boolean =>
  state === 'saved' && savedAt !== null && Date.now() - +savedAt < DAY_MS;

async function wireAll(tx: CompanyTx, rows: readonly ImportRow[]): Promise<LeadImport[]> {
  const [{ tenantId } = { tenantId: '' }] = rows;
  const names = await memberNames(
    tx,
    tenantId,
    rows.map(({ madeBy }) => madeBy),
  );
  return rows.map((row) => wireOf(row, names.get(row.madeBy) ?? null));
}

async function wireOne(tx: CompanyTx, row: ImportRow): Promise<LeadImport> {
  return wireOf(row, (await memberNames(tx, row.tenantId, [row.madeBy])).get(row.madeBy) ?? null);
}

function wireOf(row: ImportRow, madeByName: string | null): LeadImport {
  const counts = Object.fromEntries(COUNTS.map((name) => [name, row.counts[name] ?? 0]));
  return {
    id: row.id,
    fileName: row.fileName,
    state: row.state,
    problem: row.problem,
    headings: row.headings.map(({ name, samples }) => ({ name, samples: [...samples] })),
    targets: [...row.targets],
    meanings: Object.fromEntries(
      Object.entries(row.meanings).map(([field, words]) => [field, { ...words }]),
    ),
    dialCode: row.dialCode,
    choice: row.choice,
    counts: counts as LeadImport['counts'],
    stages: Object.entries(row.counts).flatMap(([name, count]) =>
      name.startsWith(STAGE) ? [{ stageId: name.slice(STAGE.length), count }] : [],
    ),
    madeByName,
    madeAt: row.madeAt.toISOString(),
    savedAt: row.savedAt?.toISOString() ?? null,
    undoneAt: row.undoneAt?.toISOString() ?? null,
    mayUndo: mayUndo(row),
    version: row.version,
  };
}

const rowWire = ({ id, rowNumber, cells, result, reasons, leadId }: SheetRow): LeadImportRow => ({
  id,
  rowNumber,
  cells: [...cells],
  result,
  reasons: reasons.map((each) => ({ ...each }) as LeadImportRow['reasons'][number]),
  leadId,
});
