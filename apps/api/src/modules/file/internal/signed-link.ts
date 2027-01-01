import type { FileDownload, ObjectStore } from '@raylinea/contracts';
import { FILE_DOWNLOAD_LINK_SECONDS, type FileContentType } from '@raylinea/domain';
import type { FileRow } from '../file.repository';

const SECOND_MS = 1_000;

/** The ending of each type, so a device opens it with the right app. */
const ENDING: Readonly<Record<FileContentType, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

export const expiresAt = (now: number, seconds: number): string =>
  new Date(now + seconds * SECOND_MS).toISOString();

/** What a stored file is saved as: the record it belongs to, with its type's ending. */
const savedNameOf = ({
  subjectKind,
  contentType,
}: Pick<FileRow, 'subjectKind' | 'contentType'>): string =>
  `${subjectKind.replaceAll('_', ' ')}.${ENDING[contentType]}`;

/** A short-lived link to a stored file, saved as `savedNameOf` says. */
export async function signedLink(
  store: ObjectStore,
  row: FileRow,
  now: number,
): Promise<FileDownload> {
  const url = await store.signDownload({
    key: row.externalId,
    contentType: row.contentType,
    fileName: savedNameOf(row),
    expiresInSeconds: FILE_DOWNLOAD_LINK_SECONDS,
  });
  return { url, expiresAt: expiresAt(now, FILE_DOWNLOAD_LINK_SECONDS) };
}
