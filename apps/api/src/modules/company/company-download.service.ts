import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyDownload } from '@raylinea/contracts';
import { dayAt } from '@raylinea/domain';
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
    return stateOf(await this.db.read(companyId, (tx) => readDownload(tx, companyId)));
  }

  async ask(actor: Actor): Promise<CompanyDownload> {
    this.files.needStore();
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      // Two presses take turns here: one file is made at a time.
      const { brandName } = await lockProfile(tx, companyId);
      if (stateOf(await readDownload(tx, companyId)).state === 'running') return;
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
    const { entries, timeZone } = await this.db.read(companyId, async (tx) => {
      const made: { name: string; bytes: Uint8Array }[] = [];
      for await (const { table, columns, rows } of readAllData(tx, companyId)) {
        const csv = csvOf([
          columns,
          ...rows.map((row) => columns.map((name) => row[name] as string)),
        ]);
        made.push({ name: `${table}.csv`, bytes: Buffer.from(csv, 'utf8') });
      }
      return { entries: made, timeZone: (await readProfile(tx, companyId)).timeZone };
    });
    const day = dayAt({ timeZone }, event.at);
    await this.files.keep(companyId, {
      id,
      kind: 'companyDownload',
      name: `${event.subjectLabel ?? companyId} ${day}.zip`,
      contentType: 'application/zip',
      bytes: zipOf(entries),
    });
  }
}

type Download = Awaited<ReturnType<typeof readDownload>>;

/** Made and taken away again, it is as if nobody had asked. */
function stateOf({ asked, made }: Download): CompanyDownload {
  const askedAt = asked?.at.toISOString() ?? null;
  const isMade = made?.at != null && asked !== null && made.at >= asked.at;
  if (isMade) return { state: 'ready', askedAt, fileId: made.id };
  const isNew = asked !== null && Date.now() - asked.at.getTime() < MINUTES * MINUTE_MS;
  return { state: isNew ? 'running' : 'none', askedAt, fileId: null };
}
