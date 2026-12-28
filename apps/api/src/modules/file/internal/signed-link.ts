import type { FileDownload, ObjectStore } from '@raylinea/contracts';
import { FILE_DOWNLOAD_LINK_SECONDS } from '@raylinea/domain';
import type { FileRow } from '../file.repository';
import { fileNameOf } from './file-name';

const SECOND_MS = 1_000;

export const expiresAt = (now: number, seconds: number): string =>
  new Date(now + seconds * SECOND_MS).toISOString();

/**
 * A short-lived link to a stored file, saved as `name`, whose ending is its type's. `null`: a page only
 * draws it, or nobody named it, and it goes by the record it belongs to.
 */
export async function signedLink(
  store: ObjectStore,
  row: FileRow,
  name: string | null,
  now: number,
): Promise<FileDownload> {
  const url = await store.signDownload({
    key: row.externalId,
    contentType: row.contentType,
    fileName: fileNameOf(name ?? row.subjectKind.replaceAll('_', ' '), row.contentType),
    expiresInSeconds: FILE_DOWNLOAD_LINK_SECONDS,
  });
  return { url, expiresAt: expiresAt(now, FILE_DOWNLOAD_LINK_SECONDS) };
}
