import type { StoredFile } from '@raylinea/contracts';
import type { FileRow } from './file.repository';

export function wireOf(row: FileRow): StoredFile {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    contentType: row.contentType,
    byteSize: row.byteSize,
    addedAt: row.declaredAt.toISOString(),
  };
}
