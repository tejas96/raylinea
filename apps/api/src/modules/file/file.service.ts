import {
  ForbiddenException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CreateHeaders,
  type DeclaredFile,
  type DeclareFile,
  type FileContentType,
  fileContract,
  type NamedDownload,
  OBJECT_STORE,
  type ObjectStore,
  type StoredFile,
} from '@raylinea/contracts';
import {
  FILE_SIGNATURE_BYTES,
  FILE_SUBJECT_RULES,
  FILE_UPLOAD_LINK_SECONDS,
  type FileSubjectKind,
  type FileSubjectRule,
  judgeFileDeclaration,
  matchesFileSignature,
  maxBytesOf,
  mayReadFile,
  mayUploadFile,
  type RolePreset,
} from '@raylinea/domain';
import { PinoLogger } from 'nestjs-pino';
import type { Act } from '../../common/auth/session-context';
import { CreationReplies, creationKeyOf } from '../../common/creation-key';
import { ContractException } from '../../common/errors/contract-exception';
import { fileNames } from '../../common/file-names';
import { UsageService } from '../billing/billing.public';
import { FileRepository, type FileRow } from './file.repository';
import { FileSubjectRegistry } from './file.subject.registry';
import { expiresAt, savedNameOf, signedLink } from './internal/signed-link';
import { isFileSubjectKind, isTheCaller, ruleOf } from './internal/subject-kind';
import { SUBJECT_LOOKUPS } from './internal/subject-lookup';

/**
 * The one files table's three acts: declare a file and hand back a link the
 * client uploads to directly, confirm what arrived, and hand out a short-lived link to read it.
 * The bytes never pass through here — only a HEAD and the first few bytes, which is how a store
 * that cannot be told the type is still held to it.
 */
@Injectable()
export class FileService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(FileRepository) private readonly files: FileRepository,
    @Inject(OBJECT_STORE) private readonly store: ObjectStore,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
    @Inject(UsageService) private readonly usage: UsageService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
    @Inject(FileSubjectRegistry) private readonly subjects: FileSubjectRegistry,
  ) {
    this.logger.setContext(FileService.name);
  }

  /** Whether a new file of the company would be taken now, for who would ask a person for one they never thought of. */
  takesUploads(tenantId: string, now: number): Promise<boolean> {
    return this.usage.takesUploads(tenantId, now);
  }

  async declare(
    tenantId: string,
    roles: readonly RolePreset[],
    body: DeclareFile,
    headers: CreateHeaders,
    act: Act,
  ): Promise<DeclaredFile> {
    const rule = FILE_SUBJECT_RULES[body.subjectKind];
    const subject = await this.subjects.answerFor(
      tenantId,
      roles,
      body.subjectKind,
      body.subjectRef,
      act,
      'upload',
      null,
    );
    if (!mayUploadFile(roles, rule, subject)) {
      throw new ForbiddenException('You may not store files against this.');
    }
    refuseUnlessAccepted(
      judgeFileDeclaration(rule, body.contentType, body.byteSize),
      rule,
      body.contentType,
    );
    if (!(await SUBJECT_LOOKUPS[body.subjectKind](tenantId, body.subjectRef))) {
      throw new NotFoundException();
    }
    const route = fileContract.declare;
    const key = creationKeyOf(headers, act.actorUserId, route, body);
    // Issuing a NEW upload is storage's one gate; a retry answers what it made first.
    if (key === null || !(await this.files.declaredWithKey(tenantId, key))) {
      await this.usage.refuseUploadOverStorage(tenantId);
    }
    const declared = await this.files.declare(
      tenantId,
      { ...body, provider: this.store.provider },
      act,
      key,
    );
    const row = this.replies.rowOf(declared, route, tenantId);
    if (row.uploadedAt !== null) return { file: toWire(row), upload: null };
    const signed = await this.store.signUpload({
      key: row.externalId,
      byteSize: row.byteSize,
      checksumSha256: row.checksumSha256,
      expiresInSeconds: FILE_UPLOAD_LINK_SECONDS,
    });
    return {
      file: toWire(row),
      upload: {
        url: signed.url,
        method: 'PUT',
        headers: { 'content-type': row.contentType, ...signed.headers },
        expiresAt: expiresAt(act.now, FILE_UPLOAD_LINK_SECONDS),
      },
    };
  }

  /**
   * Makes a file readable once the store holds exactly what was declared. Only its uploader, still
   * permitted, confirms it; confirming again answers the same file and asks the store nothing.
   */
  async complete(
    tenantId: string,
    roles: readonly RolePreset[],
    id: string,
    act: Act,
  ): Promise<StoredFile> {
    const row = await this.files.find(tenantId, id);
    if (row === null || row.uploadedBy !== act.actorUserId) throw new NotFoundException();
    const subject = await this.subjects.answerFor(
      tenantId,
      roles,
      row.subjectKind,
      row.subjectRef,
      act,
      'upload',
      null,
    );
    if (!mayUploadFile(roles, ruleOf(row.subjectKind), subject)) {
      throw new ForbiddenException('You may no longer store files against this.');
    }
    if (row.uploadedAt !== null) return toWire(row);
    await this.holdToDeclaration(row);
    return toWire(await this.files.markUploaded(tenantId, id, act.now));
  }

  async downloadUrl(
    tenantId: string,
    roles: readonly RolePreset[],
    id: string,
    now: number,
    reader: Pick<Act, 'actorUserId'>,
  ): Promise<NamedDownload> {
    const row = await this.files.find(tenantId, id);
    // A document the platform made is served by its own record's route, never this one.
    if (row === null || !isFileSubjectKind(row.subjectKind)) throw new NotFoundException();
    const subject = await this.subjects.answerFor(
      tenantId,
      roles,
      row.subjectKind,
      row.subjectRef,
      reader,
      'read',
      row.id,
    );
    if (!mayReadFile(roles, ruleOf(row.subjectKind), subject)) {
      throw new ForbiddenException('You may not read this file.');
    }
    if (row.uploadedAt === null) throw notUploaded();
    const name =
      row.subjectKind === 'design'
        ? await this.signedPaperName(tenantId, row)
        : await this.files.typedNameOf(tenantId, id);
    const link = await signedLink(this.store, row, name, now);
    return { ...link, name: savedNameOf(row, name), type: row.contentType };
  }

  /** The signed paper of a design by the sign it is of; `null` while no sign names it. */
  private async signedPaperName(tenantId: string, row: FileRow): Promise<string | null> {
    const kind = await this.files.signOfPaper(tenantId, row.subjectRef, row.id);
    return kind === null ? null : (await fileNames()).signedPaper(kind);
  }

  /**
   * A confirmed file of the kind asked, for a module that starts work on it: another company's, or
   * one stored against another kind, is not found; one not yet confirmed has nothing to read.
   */
  async confirmed(tenantId: string, id: string, kind: FileSubjectKind): Promise<StoredFile> {
    return toWire(await this.confirmedRow(tenantId, id, kind));
  }

  /**
   * A confirmed file of a `self` kind that the person asking stored about themselves — a photo
   * another person stored about themselves is not found, as another company's is.
   */
  async confirmedOwn(
    tenantId: string,
    id: string,
    kind: FileSubjectKind,
    act: Act,
  ): Promise<StoredFile> {
    const stored = await this.confirmed(tenantId, id, kind);
    if (!isTheCaller(stored.subjectRef, act)) throw new NotFoundException();
    return stored;
  }

  /**
   * Every byte of a confirmed file — for a workflow step only, never a request (the port says why);
   * the subject's rule has already bounded its size. An outage throws, and the step is retried.
   */
  async readStored(
    tenantId: string,
    id: string,
    kind: FileSubjectKind,
  ): Promise<{ readonly contentType: FileContentType; readonly bytes: Uint8Array }> {
    const row = await this.confirmedRow(tenantId, id, kind);
    const bytes = await this.fromStore(() => this.store.read(row.externalId));
    return { contentType: row.contentType, bytes };
  }

  private async confirmedRow(tenantId: string, id: string, kind: FileSubjectKind) {
    const row = await this.files.find(tenantId, id);
    if (row === null || row.subjectKind !== kind) throw new NotFoundException();
    if (row.uploadedAt === null) throw notUploaded();
    return row;
  }

  /**
   * The checksum — equal digests are equal bytes, so equal length too — then the first bytes
   * against the declared type. Any difference refuses; a store that kept no checksum refuses too.
   */
  private async holdToDeclaration(row: FileRow): Promise<void> {
    const stored = await this.fromStore(() => this.store.head(row.externalId));
    if (stored === null) throw notUploaded();
    const first = await this.fromStore(() =>
      this.store.readFirstBytes(row.externalId, FILE_SIGNATURE_BYTES),
    );
    const asDeclared =
      stored.checksumSha256 === row.checksumSha256 && matchesFileSignature(row.contentType, first);
    if (!asDeclared) {
      throw new ContractException(
        'FILE_CONTENT_MISMATCH',
        'The stored file is not the one declared. Upload it again.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  /** An outage is the store's, never the caller's: nothing was written and a retry is safe. */
  private async fromStore<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      this.logger.warn({ err: error }, 'the object store did not answer');
      throw new ContractException(
        'OBJECT_STORE_UNAVAILABLE',
        'File storage is not answering. Try again in a moment.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}

function refuseUnlessAccepted(
  verdict: ReturnType<typeof judgeFileDeclaration>,
  rule: FileSubjectRule,
  contentType: FileContentType,
): void {
  switch (verdict) {
    case 'accepted':
      return;
    case 'too-large':
      throw new ContractException(
        'FILE_TOO_LARGE',
        `This file is larger than the ${maxBytesOf(rule, contentType)}-byte limit.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    case 'type-not-taken':
      throw new ContractException(
        'FILE_TYPE_NOT_TAKEN',
        `This takes only ${rule.contentTypes.join(', ')}.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
  }
}

function notUploaded(): ContractException {
  return new ContractException(
    'FILE_NOT_UPLOADED',
    'Nothing is stored for this file yet.',
    HttpStatus.CONFLICT,
  );
}

function toWire(row: FileRow): StoredFile {
  return {
    id: row.id,
    subjectKind: row.subjectKind,
    subjectRef: row.subjectRef,
    contentType: row.contentType,
    byteSize: row.byteSize,
    checksumSha256: row.checksumSha256,
    uploadedAt: row.uploadedAt?.toISOString() ?? null,
  };
}
