'use client';
import type { StoredFile } from '@raylinea/contracts';
import { useUpload } from '@raylinea/data/react';
import type { FileKind } from '@raylinea/domain';
import { type QueueInput, useFileQueue } from './use-file-queue';

type Told = Pick<QueueInput<StoredFile>, 'onSent' | 'onAllSent'>;
export type OnAllSent = NonNullable<Told['onAllSent']>;

/** Files for a record of the company, sent by somebody who works there. */
export function useFileSend(kind: FileKind, told: Told) {
  const { run, pending, share } = useUpload();
  return useFileQueue({
    sendOne: (file) => run({ kind, blob: file, name: file.name }),
    isSending: pending,
    share,
    ...told,
  });
}
