import { Inject, Injectable } from '@nestjs/common';
import {
  designSign,
  file,
  leadFile,
  projectFile,
  type TenantPool,
  type TenantScopedDb,
  uuidv7,
} from '@raylinea/db';
import type {
  DesignSignKind,
  FileContentType,
  StorageProvider,
  SubjectKind,
} from '@raylinea/domain';
import { and, eq, isNull } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { TENANT_DB } from '../../common/db/tenant.token';
import { documentKeyOf, objectKeyOf } from './internal/object-key';

export interface FileRow {
  readonly id: string;
  readonly subjectKind: SubjectKind;
  readonly subjectRef: string;
  /** The object key; never leaves the server. */
  readonly externalId: string;
  readonly contentType: FileContentType;
  readonly byteSize: number;
  readonly checksumSha256: string;
  /** Null for a document the platform made itself. */
  readonly uploadedBy: string | null;
  readonly uploadedAt: Date | null;
}

export interface FileToDeclare {
  readonly subjectKind: SubjectKind;
  readonly subjectRef: string;
  readonly provider: StorageProvider;
  readonly contentType: FileContentType;
  readonly byteSize: number;
  readonly checksumSha256: string;
}

const fileColumns = () => ({
  id: file.id,
  subjectKind: file.subjectKind,
  subjectRef: file.subjectRef,
  externalId: file.externalId,
  contentType: file.contentType,
  byteSize: file.byteSize,
  checksumSha256: file.checksumSha256,
  uploadedBy: file.uploadedBy,
  uploadedAt: file.uploadedAt,
});

/** The one files table, on the runtime pool inside the tenant transaction. */
@Injectable()
export class FileRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The pending row, keyed where the bytes will go. A declare retried with its key answers the
   * row the first send made, under the key's lock so two sends never both insert.
   */
  async declare(
    tenantId: string,
    toDeclare: FileToDeclare,
    act: Act,
    key: CreationKey | null,
  ): Promise<Keyed<FileRow>> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (key !== null) {
        await lockCreationKey(tx, key);
        const earlier = await madeWithKey(tx, tenantId, key);
        if (earlier !== null) return earlier;
      }
      const id = uuidv7();
      const [row] = await tx
        .insert(file)
        .values({
          id,
          tenantId,
          ...toDeclare,
          externalId: objectKeyOf(tenantId, id),
          uploadedBy: act.actorUserId,
          declaredAt: new Date(act.now),
          creationKey: key?.key,
          creationFingerprint: key?.fingerprint,
        })
        .returning(fileColumns());
      if (!row) throw new Error('file insert returned no row');
      return { outcome: 'created', row };
    });
  }

  /** Whether a declaration with this key was already made — a retry, which no gate refuses. */
  async declaredWithKey(tenantId: string, key: CreationKey): Promise<boolean> {
    const earlier = await this.db.withTenantTransaction(tenantId, (tx) =>
      madeWithKey(tx, tenantId, key),
    );
    return earlier !== null;
  }

  async find(tenantId: string, id: string): Promise<FileRow | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select(fileColumns())
        .from(file)
        .where(and(eq(file.tenantId, tenantId), eq(file.id, id)))
        .limit(1);
      return row ?? null;
    });
  }

  /** The sign of the design that this file is the signed paper of; `null` while no sign names it. */
  async signOfPaper(
    tenantId: string,
    designId: string,
    id: string,
  ): Promise<DesignSignKind | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [signed] = await tx
        .select({ kind: designSign.kind })
        .from(designSign)
        .where(
          and(
            eq(designSign.tenantId, tenantId),
            eq(designSign.designId, designId),
            eq(designSign.paperFileId, id),
          ),
        )
        .limit(1);
      return signed?.kind ?? null;
    });
  }

  /** What a person called the file on the lead or the project that lists it; `null` where nothing does. */
  async typedNameOf(tenantId: string, id: string): Promise<string | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [onLead] = await tx
        .select({ name: leadFile.name })
        .from(leadFile)
        .where(and(eq(leadFile.tenantId, tenantId), eq(leadFile.fileId, id)));
      if (onLead !== undefined) return onLead.name;
      const [onProject] = await tx
        .select({ name: projectFile.name })
        .from(projectFile)
        .where(and(eq(projectFile.tenantId, tenantId), eq(projectFile.fileId, id)));
      return onProject?.name ?? null;
    });
  }

  /** The row of the document kept for this record, if any: its id, else `null`. */
  async documentOf(
    tenantId: string,
    provider: StorageProvider,
    subjectKind: SubjectKind,
    subjectRef: string,
    copy: string | null,
  ): Promise<string | null> {
    const externalId = documentKeyOf(tenantId, subjectKind, subjectRef, copy);
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [kept] = await tx
        .select({ id: file.id })
        .from(file)
        .where(
          and(
            eq(file.tenantId, tenantId),
            eq(file.provider, provider),
            eq(file.externalId, externalId),
          ),
        )
        .limit(1);
      return kept?.id ?? null;
    });
  }

  /**
   * The row of a document the platform made and already stored: no uploader, confirmed as it is
   * written. Its key is its record's, so a step run again finds the row the first run wrote.
   */
  async keepDocument(
    tenantId: string,
    { copy, ...toKeep }: DocumentToKeep,
    now: number,
  ): Promise<string> {
    const externalId = documentKeyOf(tenantId, toKeep.subjectKind, toKeep.subjectRef, copy);
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [kept] = await tx
        .insert(file)
        .values({
          tenantId,
          ...toKeep,
          externalId,
          uploadedBy: null,
          declaredAt: new Date(now),
          uploadedAt: new Date(now),
        })
        .onConflictDoNothing({ target: [file.tenantId, file.provider, file.externalId] })
        .returning({ id: file.id });
      if (kept) return kept.id;
      const [earlier] = await tx
        .select({ id: file.id })
        .from(file)
        .where(
          and(
            eq(file.tenantId, tenantId),
            eq(file.provider, toKeep.provider),
            eq(file.externalId, externalId),
          ),
        )
        .limit(1);
      if (!earlier) throw new Error(`no file row kept for ${externalId}`);
      return earlier.id;
    });
  }

  /**
   * Sets `uploaded_at` once, from null — the grant allows no other change. Two completes at once
   * both land here; the loser updates nothing and reads the winner's row back.
   */
  async markUploaded(tenantId: string, id: string, now: number): Promise<FileRow> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [updated] = await tx
        .update(file)
        .set({ uploadedAt: new Date(now) })
        .where(and(eq(file.tenantId, tenantId), eq(file.id, id), isNull(file.uploadedAt)))
        .returning(fileColumns());
      if (updated) return updated;
      const [already] = await tx
        .select(fileColumns())
        .from(file)
        .where(and(eq(file.tenantId, tenantId), eq(file.id, id)))
        .limit(1);
      if (!already) throw new Error('the file vanished inside its own transaction');
      return already;
    });
  }
}

/** A document the platform made, kept under its record's one key, or its copy's. */
export interface DocumentToKeep {
  readonly subjectKind: SubjectKind;
  readonly subjectRef: string;
  readonly copy: string | null;
  readonly provider: StorageProvider;
  readonly contentType: FileContentType;
  readonly byteSize: number;
  readonly checksumSha256: string;
}

async function madeWithKey(
  tx: TenantScopedDb,
  tenantId: string,
  key: CreationKey,
): Promise<Keyed<FileRow> | null> {
  const [made] = await tx
    .select({ ...fileColumns(), fingerprint: file.creationFingerprint })
    .from(file)
    .where(and(eq(file.tenantId, tenantId), eq(file.creationKey, key.key)))
    .limit(1);
  if (!made) return null;
  const { fingerprint, ...row } = made;
  return replayOf(row, fingerprint, key);
}
