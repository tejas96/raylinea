import type { FileContentType, StorageProvider } from '@raylinea/domain';

/**
 * The port every stored byte leaves and returns through. A request never carries a
 * file: the api signs a link, the client moves the bytes straight to the store, and the api asks the
 * store what arrived. Only a workflow step reads a whole file back (`read`), and only one whose size is
 * bounded: by its subject's rule (the price list an import reads), or as a document that we made (the papers
 * that a set joins). One adapter speaks the S3 API, which every store the suite has used or
 * will use speaks — so a vendor change is store settings, never a second implementation.
 *
 * A store behind this port MUST refuse an upload whose length or SHA-256 differs from the signed
 * link, and MUST report the stored SHA-256 on `head`. A store that cannot is not a store this
 * suite can use: `complete` fails closed without the checksum.
 */
export interface UploadLinkRequest {
  /** The object key, built from server ids only — never from anything a client sent. */
  readonly key: string;
  readonly byteSize: number;
  /** Base64 SHA-256 of the exact bytes the client will send. */
  readonly checksumSha256: string;
  readonly expiresInSeconds: number;
}

export interface SignedUpload {
  readonly url: string;
  /**
   * The headers to send beside the bytes. The signature covers these and `Content-Length`, which
   * the client's HTTP stack sets from the bytes themselves; send anything else and the store
   * refuses.
   */
  readonly headers: Readonly<Record<string, string>>;
}

export interface DownloadLinkRequest {
  readonly key: string;
  /** Forced onto the response whatever type the bytes were uploaded with. */
  readonly contentType: FileContentType;
  /** What the file is saved as, its ending included, already safe on any device. */
  readonly fileName: string;
  readonly expiresInSeconds: number;
}

export interface StoredObject {
  /** Null when the store kept none — which `complete` treats as a mismatch, never as a pass. */
  readonly checksumSha256: string | null;
  readonly byteSize: number;
}

/**
 * A signed PUT for a document the platform makes in another process — the renderer's proposal PDF,
 * whose size is unknown when the address is minted. The store cannot hold it to a length or a
 * checksum, so whoever keeps it reads the bytes back and checks them against what was printed.
 */
export interface DocumentPutRequest {
  /** The object key, built from server ids only. */
  readonly key: string;
  /** Signed: a PUT with any other type is refused. */
  readonly contentType: FileContentType;
  readonly expiresInSeconds: number;
}

export interface ObjectStore {
  /** Which store this is — what a file row records, so its bytes can always be found again. */
  readonly provider: StorageProvider;
  signUpload(request: UploadLinkRequest): Promise<SignedUpload>;
  signDocumentPut(request: DocumentPutRequest): Promise<SignedUpload>;
  /** Always served as an attachment, so no stored bytes ever render as a page. */
  signDownload(request: DownloadLinkRequest): Promise<string>;
  /** Null when nothing is stored under the key. Throws on an outage — anything but "absent". */
  head(key: string): Promise<StoredObject | null>;
  /** The first `count` bytes, or fewer when the object is shorter. */
  readFirstBytes(key: string, count: number): Promise<Uint8Array>;
  /** Every byte stored under the key. Throws on an outage, and when nothing is stored there. */
  read(key: string): Promise<Uint8Array>;
  /**
   * Stores bytes the platform made itself — a rendered document, never a client's upload. Sent
   * with their SHA-256, so the store refuses bytes that changed on the way; a second put under
   * the same key replaces the first. Throws on an outage or a refusal.
   */
  put(request: PutObjectRequest): Promise<void>;
}

export interface PutObjectRequest {
  /** The object key, built from server ids only. */
  readonly key: string;
  readonly bytes: Uint8Array;
  readonly contentType: FileContentType;
  /** Base64 SHA-256 of `bytes`. */
  readonly checksumSha256: string;
}

/** A `symbol` on purpose: a string DI token collides silently across modules. */
export const OBJECT_STORE = Symbol.for('raylinea.ObjectStore');
