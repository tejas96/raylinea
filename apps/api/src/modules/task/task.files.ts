import { ForbiddenException, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { TaskFile } from '@raylinea/contracts';
import { mayDeleteTask } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { memberNames } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { EventListeners } from '../../common/events/event-listeners';
import { type FileRow, FileService, hangFile, readFilesOf, wireFile } from '../file/file.public';
import { lockTask, type TaskRow } from './task.repository';

/** A to-do is no store of photos: a job with more has a project. */
const MOST = 50;

const subjectOf = (id: string) => ({ kind: 'task', id }) as const;

/** The photos and papers on a to-do. Whoever sees it adds to it and opens what is there. */
@Injectable()
export class TaskFiles implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(FileService) private readonly files: FileService,
    @Inject(EventListeners) private readonly listeners: EventListeners,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      name: 'task.dropFiles',
      types: ['task.deleted'],
      handle: ({ tenantId: companyId, subjectId }) => this.dropAll(companyId, subjectId),
    });
  }

  list(actor: Actor, id: string): Promise<TaskFile[]> {
    return this.db.read(actor.companyId, async (tx) =>
      this.wire(tx, actor, await lockTask(tx, actor, id)),
    );
  }

  add(actor: Actor, id: string, fileIds: readonly string[]): Promise<TaskFile[]> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockTask(tx, actor, id);
      const before = new Set(
        (await readFilesOf(tx, companyId, subjectOf(id))).map((one) => one.id),
      );
      const added = [...new Set(fileIds)].filter((fileId) => !before.has(fileId));
      if (before.size + added.length > MOST) {
        return refuse('TOO_MANY', 'There is no room for one more.');
      }
      const names: string[] = [];
      for (const fileId of added) {
        const use = { fileId, kind: 'attachment', subject: subjectOf(id) } as const;
        names.push((await hangFile(tx, companyId, { ...use, by: actor.memberId })).name);
      }
      if (names.length > 0) await this.note(tx, actor, row, 'task.fileAdded', names);
      return this.wire(tx, actor, row);
    });
  }

  async remove(actor: Actor, id: string, fileId: string): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const row = await lockTask(tx, actor, id);
      const all = await readFilesOf(tx, companyId, subjectOf(id));
      const file = foundOne(all.filter((one) => one.id === fileId));
      if (!mayRemove(actor, row, file)) {
        throw new ForbiddenException('Only who added this file can delete it.');
      }
      await this.note(tx, actor, row, 'task.fileRemoved', [file.name]);
    });
    await this.files.remove(companyId, fileId);
  }

  /** Nobody can open what hung on a deleted to-do, so its bytes go too. */
  private async dropAll(companyId: string, id: string): Promise<void> {
    const all = await this.db.read(companyId, (tx) => readFilesOf(tx, companyId, subjectOf(id)));
    for (const file of all) await this.files.remove(companyId, file.id);
  }

  private async wire(tx: CompanyTx, actor: Actor, row: TaskRow): Promise<TaskFile[]> {
    const { companyId } = actor;
    const files = await readFilesOf(tx, companyId, subjectOf(row.id));
    const names = await memberNames(
      tx,
      companyId,
      files.flatMap(({ uploadedBy }) => uploadedBy ?? []),
    );
    return files.map((file) => ({
      ...wireFile(file),
      addedByName: file.uploadedBy === null ? null : (names.get(file.uploadedBy) ?? null),
      mayRemove: mayRemove(actor, row, file),
    }));
  }

  /** Whom the bell tells is in the facts, as with a comment. */
  private async note(
    tx: CompanyTx,
    actor: Actor,
    row: TaskRow,
    type: 'task.fileAdded' | 'task.fileRemoved',
    names: readonly string[],
  ): Promise<void> {
    const { id, title, customerId, leadId, projectId, assigneeId, giverId } = row;
    await recordEvent(tx, actor, {
      type,
      subject: { id, label: title },
      customerId,
      leadId,
      projectId,
      facts: { count: names.length, files: names, assigneeId, giverId },
    });
  }
}

const mayRemove = (actor: Actor, row: TaskRow, { uploadedBy }: FileRow) =>
  uploadedBy === actor.memberId || mayDeleteTask(actor, row);
