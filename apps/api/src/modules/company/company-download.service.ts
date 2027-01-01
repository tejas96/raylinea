import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyDownload } from '@raylinea/contracts';
import type { Actor } from '../../common/auth/actor';
import { systemActor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import type { StoredEvent } from '../../common/db/stored-event';
import { recordEvent } from '../../common/events/event.repository';
import { EventListeners } from '../../common/events/event-listeners';
import { csvOf } from '../../common/files/csv';
import { zipOf } from '../../common/files/zip';
import { NoticeRules } from '../../common/notices/notice-rules';
import { readProfile } from '../auth/auth.public';
import { FileService } from '../file/file.public';
import { lockProfile, readDownload, readDownloadOf } from './company.repository';
import { readAllData } from './company-data.repository';

/** The longest a big company's file may take; after it, asking again starts another. */
const MINUTES = 30;
const MINUTE_MS = 60_000;
const DAY_LENGTH = 10;

/** All data of a company as one file. Only its owner asks for it, and only the owner opens it. */
@Injectable()
export class CompanyDownloadService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(FileService) private readonly files: FileService,
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      name: 'company.makeDownload',
      types: ['company.downloadAsked'],
      minutes: MINUTES,
      handle: (event) => this.make(event),
    });
    this.notices.register({
      name: 'company.downloadReady',
      kind: 'company.downloadReady',
      types: ['company.downloadReady'],
      to: async ({ facts }) => [typeof facts.askedById === 'string' ? facts.askedById : null],
    });
  }

  async state({ companyId }: Actor): Promise<CompanyDownload> {
    const { asked, made } = await this.db.read(companyId, (tx) => readDownload(tx, companyId));
    const askedAt = asked?.at.toISOString() ?? null;
    const isMade = made?.at != null && asked !== null && made.at >= asked.at;
    if (isMade) return { state: 'ready', askedAt, fileId: made.id };
    const isRunning = asked !== null && Date.now() - asked.at.getTime() < MINUTES * MINUTE_MS;
    return { state: isRunning ? 'running' : 'none', askedAt, fileId: null };
  }

  async ask(actor: Actor): Promise<CompanyDownload> {
    this.files.needStore();
    const before = await this.state(actor);
    if (before.state === 'running') return before;
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const { brandName } = await readProfile(tx, companyId);
      await recordEvent(tx, actor, {
        type: 'company.downloadAsked',
        subject: { id: companyId, label: brandName },
      });
    });
    return this.state(actor);
  }

  /** It can run again after any step: what the last run did is skipped, and the rest is done. */
  private async make(event: StoredEvent): Promise<void> {
    const { tenantId: companyId, id } = event;
    const before = await this.db.read(companyId, (tx) => readDownloadOf(tx, companyId, id));
    if (!before.isMade) await this.build(event);
    await this.db.write(companyId, async (tx) => {
      // Two runs at once take turns here, and only the first says it.
      await lockProfile(tx, companyId);
      if ((await readDownloadOf(tx, companyId, id)).isTold) return;
      await recordEvent(tx, systemActor(companyId), {
        type: 'company.downloadReady',
        subject: { id: companyId, label: event.subjectLabel },
        facts: { fileId: id, askedById: event.actingId ?? event.actorId },
      });
    });
  }

  private async build(event: StoredEvent): Promise<void> {
    const { tenantId: companyId, id } = event;
    const entries = await this.db.read(companyId, async (tx) => {
      const made: { name: string; bytes: Uint8Array }[] = [];
      for await (const { table, columns, rows } of readAllData(tx, companyId)) {
        const csv = csvOf([
          columns,
          ...rows.map((row) => columns.map((name) => row[name] as string)),
        ]);
        made.push({ name: `${table}.csv`, bytes: Buffer.from(csv, 'utf8') });
      }
      return made;
    });
    const day = event.at.toISOString().slice(0, DAY_LENGTH);
    await this.files.keep(companyId, {
      id,
      kind: 'companyDownload',
      name: `${event.subjectLabel ?? companyId} ${day}.zip`,
      contentType: 'application/zip',
      bytes: zipOf(entries),
    });
  }
}
