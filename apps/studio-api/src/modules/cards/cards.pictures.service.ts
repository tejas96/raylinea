import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { PictureOnCard } from '@raylinea/contracts';
import { FileDocumentService } from '@raylinea/server/file';
import { cardRefused } from './cards.refusal';

export interface PictureBytes {
  readonly contentType: PictureOnCard['contentType'];
  readonly bytes: Buffer;
}

/** What each kind of picture starts with. */
const FIRST_BYTES = {
  'image/png': Buffer.from('89504e47', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex'),
} as const;

/** The picture itself, where it is what the card says it is; `path` names its field. */
export function pictureBytesOf(
  { contentType, base64 }: Pick<PictureOnCard, 'contentType' | 'base64'>,
  path: string,
): PictureBytes {
  const bytes = Buffer.from(base64, 'base64');
  const first = FIRST_BYTES[contentType];
  if (!bytes.subarray(0, first.length).equals(first)) {
    throw cardRefused(path, `This is not an ${contentType} picture.`);
  }
  return { contentType, bytes };
}

/** The pictures that come inside a card, kept as the company's own files. */
@Injectable()
export class CardPicturesService {
  constructor(@Inject(FileDocumentService) private readonly files: FileDocumentService) {}

  /** One file for each picture: the same one on the next card is the same file. */
  keep(tenantId: string, picture: PictureBytes, now: number): Promise<string> {
    return this.files.keep({
      ...{ tenantId, subjectKind: 'tenant', subjectRef: tenantId },
      ...{ copy: createHash('sha256').update(picture.bytes).digest('hex'), now },
      ...picture,
    });
  }
}
