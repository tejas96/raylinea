import { createHash } from 'node:crypto';
import {
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import {
  type FileLink,
  OBJECT_STORE,
  type ObjectStore,
  type StoredFile,
} from '@raylinea/contracts';
import {
  FILE_SIGNATURE_BYTES,
  type FileKind,
  type FileType,
  fileKindLineOf,
  fileRefusal,
  holdsType,
  isFileKind,
  READ_LINK_SECONDS,
  SHORT_LIVED_KINDS,
  UNFINISHED_FILE_LIFE_MS,
  UPLOAD_LINK_SECONDS,
} from '@raylinea/domain';
import { PinoLogger } from 'nestjs-pino';
import type { Actor, EventActor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { ContractException } from '../../common/errors/contract-exception';
import { refuseConflict } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { Subjects } from '../../common/subjects/subjects';
import { ENV } from '../../config/env';
import { FileAdminRepository } from './file.admin.repository';
import { addFile, deleteFile, type FileRow, markUploaded, readFiles } from './file.repository';
import { keyOf, type NewFile, refuseType } from './file.rules';
import { wireOf } from './file.wire';

const SECOND_MS = 1_000;

/** The files of a company: their rows here, their bytes in the store, and links between the two. */
@Injectable()
export class FileService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(OBJECT_STORE) private readonly store: ObjectStore,
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(FileAdminRepository) private readonly all: FileAdminRepository,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(FileService.name);
  }

  onModuleInit(): void {
    this.clock.register({
      name: 'file.forgetUnfinished',
      every: 'hour',
      sweep: (now) => this.forgetUnfinished(now),
      sweepOne: (now, companyId) => this.forgetUnfinished(now, companyId),
    });
    this.clock.register({
      name: 'file.removeOld',
      every: 'hour',
      sweep: (now) => this.removeOld(now),
      sweepOne: (now, companyId) => this.removeOld(now, companyId),
    });
  }

  private async forgetUnfinished(now: Date, only?: string): Promise<void> {
    const before = new Date(+now - UNFINISHED_FILE_LIFE_MS);
    for (const { id, companyId } of await this.all.unfinished(before, only)) {
      await this.store.removeAll(keyOf({ id, tenantId: companyId }));
      await this.all.forget(id);
    }
  }

  /** The bytes first: a row without them is found again, and bytes without a row never. */
  private async removeOld(now: Date, only?: string): Promise<void> {
    for (const { kind, lifeMs } of SHORT_LIVED_KINDS) {
      for (const { id, companyId } of await this.all.tooOld(kind, new Date(+now - lifeMs), only)) {
        await this.store.removeAll(keyOf({ id, tenantId: companyId }));
        await this.all.drop(id);
      }
    }
  }

  /** Writes the file down and signs the link on which the device sends its bytes. */
  async declare(actor: EventActor, declared: NewFile) {
    this.needStore();
    const { contentType: type, byteSize: bytes, kind } = declared;
    const refused = fileRefusal(kind, { type, bytes });
    if (refused === 'tooLarge') {
      throw new ContractException(
        'FILE_TOO_LARGE',
        'This file is too large.',
        HttpStatus.PAYLOAD_TOO_LARGE,
        undefined,
        { maxBytes: fileKindLineOf(kind).maxBytes },
      );
    }
    if (refused === 'wrongType') return refuseType();
    const row = await this.db.write(actor.companyId, (tx) =>
      addFile(tx, {
        ...declared,
        tenantId: actor.companyId,
        provider: this.store.provider,
        uploadedBy: actor.memberId,
        declaredAt: new Date(),
      }),
    );
    if (row === null) throw new Error('a new file has the id of another');
    const upload = await this.fromStore(() =>
      this.store.signUpload({
        key: keyOf(row),
        byteSize: row.byteSize,
        checksumSha256: row.checksumSha256,
        expiresInSeconds: UPLOAD_LINK_SECONDS,
      }),
    );
    return { id: row.id, upload: { url: upload.url, headers: { ...upload.headers } } };
  }

  /** Reads back what came. Only then can the file be used; a second call answers the same. */
  async confirm(actor: EventActor, id: string): Promise<StoredFile> {
    const row = foundOne(
      await this.db.read(actor.companyId, (tx) => readFiles(tx, actor.companyId, [id])),
    );
    if (row.uploadedBy !== actor.memberId) throw new NotFoundException('There is no such file.');
    if (row.uploadedAt !== null) return wireOf(row);
    const stored = await this.fromStore(() => this.store.head(keyOf(row)));
    if (stored === null) return refuseConflict('FILE_NOT_UPLOADED', 'The file did not come yet.');
    const first = await this.fromStore(() =>
      this.store.readFirstBytes(keyOf(row), FILE_SIGNATURE_BYTES),
    );
    if (stored.checksumSha256 !== row.checksumSha256 || !holdsType(row.contentType, first)) {
      return refuseType();
    }
    await this.db.write(actor.companyId, async (tx) => {
      await markUploaded(tx, actor.companyId, id);
      await recordEvent(tx, actor, {
        type: 'file.added',
        subject: { id, label: row.name },
        facts: { kind: row.kind, bytes: row.byteSize },
      });
    });
    return wireOf(row);
  }

  /** Links to those of the files that the actor may open. */
  async links(actor: Actor, ids: readonly string[]): Promise<FileLink[]> {
    this.needStore();
    const rows = await this.db.read(actor.companyId, async (tx) => {
      const found = await readFiles(tx, actor.companyId, ids);
      return this.openFor(tx, actor, found);
    });
    return Promise.all(rows.map((row) => this.linkTo(row)));
  }

  async link(actor: Actor, id: string): Promise<FileLink> {
    return foundOne(await this.links(actor, [id]));
  }

  /** A link for who may not ask by themselves, as a customer on a shared page. Check the right first. */
  async linkTo(row: FileRow): Promise<FileLink> {
    const { id, name, contentType } = row;
    const url = await this.fromStore(() =>
      this.store.signDownload({
        key: keyOf(row),
        contentType,
        fileName: name,
        expiresInSeconds: READ_LINK_SECONDS,
      }),
    );
    const expiresAt = new Date(Date.now() + READ_LINK_SECONDS * SECOND_MS).toISOString();
    return { id, name, contentType, url, expiresAt };
  }

  /**
   * The address of a picture on a page that works without it, for who is in no company yet: `null` when
   * there is none or the store is away. Check the right first.
   */
  async shownUrl(companyId: string, id: string | null): Promise<string | null> {
    if (id === null || ENV.OBJECT_STORE_PROVIDER === undefined) return null;
    const [row] = await this.db.read(companyId, (tx) => readFiles(tx, companyId, [id]));
    if (row === undefined || row.uploadedAt === null) return null;
    return this.linkTo(row).then(
      ({ url }) => url,
      () => null,
    );
  }

  /** Stores what the product made itself. Give the same `id` again, and nothing is made twice. */
  async keep(
    companyId: string,
    made: {
      readonly id: string;
      readonly kind: FileKind;
      readonly name: string;
      readonly contentType: FileType;
      readonly bytes: Uint8Array;
    },
  ): Promise<void> {
    const { id, kind, name, contentType, bytes } = made;
    const checksumSha256 = createHash('sha256').update(bytes).digest('base64');
    await this.store.put({
      key: keyOf({ id, tenantId: companyId }),
      bytes,
      contentType,
      checksumSha256,
    });
    const now = new Date();
    await this.db.write(companyId, (tx) =>
      addFile(tx, {
        id,
        tenantId: companyId,
        kind,
        name,
        contentType,
        byteSize: bytes.length,
        checksumSha256,
        provider: this.store.provider,
        declaredAt: now,
        uploadedAt: now,
      }),
    );
  }

  /** The whole of a small file, for a module that reads what is in it. */
  async bytesOf(companyId: string, id: string) {
    const [row] = await this.db.read(companyId, (tx) => readFiles(tx, companyId, [id]));
    if (row === undefined || row.uploadedAt === null) return null;
    const bytes = await this.fromStore(() => this.store.readFirstBytes(keyOf(row), row.byteSize));
    return { name: row.name, type: row.contentType, bytes };
  }

  /** One file that no record names any more. */
  async remove(companyId: string, id: string): Promise<void> {
    await this.db.write(companyId, (tx) => deleteFile(tx, companyId, id));
    await this.fromStore(() => this.store.removeAll(keyOf({ id, tenantId: companyId })));
  }

  /** Everything a company ever stored. */
  async removeAll(companyId: string): Promise<void> {
    await this.store.removeAll(`${companyId}/`);
  }

  needStore(): void {
    if (ENV.OBJECT_STORE_PROVIDER !== undefined) return;
    throw new ContractException(
      'FILE_STORE_ABSENT',
      'This installation cannot store files.',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }

  /** One's own, and those on a record that the actor may see, if their kind asks for no more. */
  private async openFor(tx: CompanyTx, actor: Actor, rows: readonly FileRow[]) {
    const label = await this.subjects.labels(
      tx,
      actor,
      rows.flatMap(({ subjectKind: kind, subjectId: id }) =>
        kind === null || id === null ? [] : [{ kind, id }],
      ),
    );
    return rows.filter((row) => {
      if (row.uploadedAt === null || !isFileKind(row.kind)) return false;
      const { right } = fileKindLineOf(row.kind);
      if (right === 'owner') return actor.isOwner;
      if (right !== undefined && !actor.rights.has(right)) return false;
      if (row.uploadedBy === actor.memberId) return true;
      const { subjectKind: kind, subjectId: id } = row;
      return kind !== null && id !== null && label({ kind, id }) !== null;
    });
  }

  /** An outage is the store's, never the caller's: nothing was lost and another try is safe. */
  private async fromStore<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      this.logger.warn({ err: error }, 'the object store did not answer');
      throw new ContractException(
        'FILE_STORE_AWAY',
        'The file store does not answer now. Try again in a moment.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
