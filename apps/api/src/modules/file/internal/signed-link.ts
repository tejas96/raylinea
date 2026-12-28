import type { FileDownload, ObjectStore } from '@raylinea/contracts';
import { FILE_DOWNLOAD_LINK_SECONDS } from '@raylinea/domain';
import type { FileRow } from '../file.repository';
import { fileNameOf } from './file-name';

const SECOND_MS = 1_000;

export const expiresAt = (now: number, seconds: number): string =>
  new Date(now + seconds * SECOND_MS).toISOString();

/** What a stored file is saved as, its ending its type's. `null`: nobody named it, and it goes by its record. */
export const savedNameOf = (
  { subjectKind, contentType }: Pick<FileRow, 'subjectKind' | 'contentType'>,
  name: string | null,
): string => fileNameOf(name ?? subjectKind.replaceAll('_', ' '), contentType);

/** A short-lived link to a stored file, saved as `savedNameOf` says. */
export async function signedLink(
  store: ObjectStore,
  row: FileRow,
  name: string | null,
  now: number,
): Promise<FileDownload> {
  const url = await store.signDownload({
    key: row.externalId,
    contentType: row.contentType,
    fileName: savedNameOf(row, name),
    expiresInSeconds: FILE_DOWNLOAD_LINK_SECONDS,
  });
  return { url, expiresAt: expiresAt(now, FILE_DOWNLOAD_LINK_SECONDS) };
}
