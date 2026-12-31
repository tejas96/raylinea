import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type FileContentType,
  type FileDownload,
  OBJECT_STORE,
  type ObjectStore,
  type SignedUpload,
} from '@raylinea/contracts';
import type { PageToPrint, PrintKind } from '@raylinea/contracts/workflows';
import { MADE_DOCUMENT_MAX_BYTES, type SubjectKind } from '@raylinea/domain';
import { mintPrintGrant } from '../../common/auth/print-grant';
import { ENV } from '../../config/env';
import { FileRepository } from './file.repository';
import { documentKeyOf } from './internal/object-key';
import { signedLink } from './internal/signed-link';

/** The record a document belongs to. */
export interface DocumentOf {
  readonly tenantId: string;
  readonly subjectKind: SubjectKind;
  readonly subjectRef: string;
  /** Which of the record's files, where it has more than one: by who holds it, or by what it is. Each is made and kept apart. */
  readonly copy?: string | null;
}

/** A document another process PUT through `putAddress`, and what it says it PUT. */
export interface DocumentPut extends DocumentOf {
  readonly contentType: FileContentType;
  readonly byteSize: number;
  readonly checksumSha256: string;
  readonly now: number;
}

/** What the platform made, and the record it belongs to. */
export interface DocumentMade extends DocumentOf {
  readonly contentType: FileContentType;
  readonly bytes: Uint8Array;
  readonly now: number;
}

/**
 * Documents the platform makes itself — an invoice's PDF, a design's CAD file — kept in the one files table
 * like any upload, with no uploader. The user file flow matches the uploader, so it never serves one, and the
 * storage meter counts none.
 */
@Injectable()
export class FileDocumentService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(FileRepository) private readonly files: FileRepository,
    @Inject(OBJECT_STORE) private readonly store: ObjectStore,
  ) {}

  /** The document the platform already made for this record, or for this copy of it, if it did. */
  kept(
    tenantId: string,
    subjectKind: SubjectKind,
    subjectRef: string,
    copy: string | null = null,
  ): Promise<string | null> {
    return this.files.documentOf(tenantId, this.store.provider, subjectKind, subjectRef, copy);
  }

  /** Every byte of it, for a workflow step only (the port says why); `null`: it is not made. An outage throws. */
  async readKept(
    tenantId: string,
    subjectKind: SubjectKind,
    subjectRef: string,
  ): Promise<Uint8Array | null> {
    const kept = await this.kept(tenantId, subjectKind, subjectRef);
    return kept === null
      ? null
      : this.store.read(documentKeyOf(tenantId, subjectKind, subjectRef, null));
  }

  /**
   * Stores the bytes, then writes their row, and answers its id. A record whose row exists already
   * keeps it and its bytes: a second render differs byte for byte (its timestamp), and the row,
   * which never changes, must go on describing what the store holds. A run stopped between the
   * store and the row stores again over its own unrecorded bytes. An outage throws, and the step
   * is retried.
   */
  async keep(made: DocumentMade): Promise<string> {
    const { tenantId, subjectKind, subjectRef, copy = null } = made;
    const kept = await this.kept(tenantId, subjectKind, subjectRef, copy);
    if (kept !== null) return kept;
    const checksumSha256 = createHash('sha256').update(made.bytes).digest('base64');
    await this.store.put({
      key: documentKeyOf(tenantId, subjectKind, subjectRef, copy),
      bytes: made.bytes,
      contentType: made.contentType,
      checksumSha256,
    });
    return this.files.keepDocument(
      tenantId,
      {
        ...{ subjectKind, subjectRef, copy },
        provider: this.store.provider,
        contentType: made.contentType,
        byteSize: made.bytes.length,
        checksumSha256,
      },
      made.now,
    );
  }

  /** The same, where its bytes are made only for a record that has none yet: the first person who asks waits for them. */
  async keepOnce({
    make,
    ...of
  }: Omit<DocumentMade, 'bytes' | 'now'> & {
    readonly make: () => Promise<Uint8Array>;
  }): Promise<string> {
    const { tenantId, subjectKind, subjectRef, copy = null } = of;
    const kept = await this.kept(tenantId, subjectKind, subjectRef, copy);
    return kept ?? this.keep({ ...of, bytes: await make(), now: Date.now() });
  }

  /**
   * A signed address the renderer PUTs a record's document to, in its own process — for a document
   * too large to pass between workflow steps (a proposal's PDF). It is the copy's one key, so a
   * second print replaces the first's unrecorded bytes and never leaves a second object.
   */
  putAddress(of: DocumentOf, contentType: FileContentType): Promise<SignedUpload> {
    return this.store.signDocumentPut({
      key: documentKeyOf(of.tenantId, of.subjectKind, of.subjectRef, of.copy ?? null),
      contentType,
      expiresInSeconds: DOCUMENT_PUT_SECONDS,
    });
  }

  /**
   * What the renderer needs to print a record on the web app's own print page: the page behind a
   * short-lived grant, the origins it may load from, and where its file is PUT. The store is one of those
   * origins, as the company's logo lies there; a signed address says where it stands, whichever way it is
   * set up.
   */
  async pageToPrint(
    kind: PrintKind,
    of: DocumentOf,
    contentType: FileContentType,
  ): Promise<PageToPrint> {
    const { subjectRef, copy = null } = of;
    const grant = mintPrintGrant(ENV.AUTH_TOKEN_SECRET, kind, subjectRef, copy, Date.now());
    const put = await this.putAddress(of, contentType);
    return {
      url: `${ENV.WEB_ORIGIN}/print/${kind}/${subjectRef}?grant=${encodeURIComponent(grant)}`,
      origins: [ENV.WEB_ORIGIN, ENV.API_PUBLIC_ORIGIN, new URL(put.url).origin],
      put,
    };
  }

  /**
   * Records the document PUT through `putAddress`, once, after reading it back: the address held
   * the bytes to no length or checksum, so the row describes only bytes checked against what the
   * renderer printed. A record whose row exists answers it. `null`: the store does not hold what
   * was printed — printing again is the only cure. An outage throws, and the step is retried.
   */
  async keepPut(put: DocumentPut): Promise<string | null> {
    const { tenantId, subjectKind, subjectRef, copy = null } = put;
    const kept = await this.kept(tenantId, subjectKind, subjectRef, copy);
    if (kept !== null) return kept;
    const key = documentKeyOf(tenantId, subjectKind, subjectRef, copy);
    const stored = await this.store.head(key);
    if (
      stored === null ||
      stored.byteSize !== put.byteSize ||
      put.byteSize > MADE_DOCUMENT_MAX_BYTES
    ) {
      return null;
    }
    const bytes = await this.store.read(key);
    if (createHash('sha256').update(bytes).digest('base64') !== put.checksumSha256) return null;
    return this.files.keepDocument(
      tenantId,
      {
        subjectKind,
        subjectRef,
        copy,
        provider: this.store.provider,
        contentType: put.contentType,
        byteSize: put.byteSize,
        checksumSha256: put.checksumSha256,
      },
      put.now,
    );
  }

  /**
   * A short-lived link to a document the platform made for this company — an invoice's or a credit
   * note's PDF, which its own record's route asks for; `null` when the company holds no
   * such file. `name`: what it is saved as, its ending left out; `null` for a picture that a page draws.
   */
  async signedDownload(
    tenantId: string,
    fileId: string,
    name: string | null,
    now: number,
  ): Promise<FileDownload | null> {
    const row = await this.files.find(tenantId, fileId);
    return row === null ? null : signedLink(this.store, row, name, now);
  }
}

/** Covers both of a render's tries (two minutes each, ten seconds apart) and the print's own grant. */
const DOCUMENT_PUT_SECONDS = 600;

/** A Temporal payload is held to 2 MB; a document's PDF is tens of KB, so this is a broken render. */
const MAX_PDF_BYTES = 1_048_576;

/** A rendered PDF's bytes from its payload, refused when they cannot be a document. */
export function pdfBytesOf(pdfBase64: string, documentId: string): Uint8Array {
  const bytes = new Uint8Array(Buffer.from(pdfBase64, 'base64'));
  if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) {
    throw new Error(`document ${documentId}'s PDF is ${bytes.length} bytes: not a document`);
  }
  return bytes;
}
