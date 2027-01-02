import type { FileKind } from '@raylinea/domain';
import { refuse } from '../../common/errors/refuse';
import type { FileRow } from './file.repository';

/** Where the store keeps a file. */
export const keyOf = (row: Pick<FileRow, 'id' | 'tenantId'>) => `${row.tenantId}/${row.id}`;

/** What an upload says about itself before it comes. */
export interface NewFile {
  readonly kind: FileKind;
  readonly name: string;
  readonly contentType: string;
  readonly byteSize: number;
  readonly checksumSha256: string;
}

export function refuseType(): never {
  return refuse('FILE_TYPE_REFUSED', 'This kind of file cannot be stored here.');
}
