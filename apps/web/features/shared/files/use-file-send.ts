'use client';
import type { StoredFile } from '@raylinea/contracts';
import { useUpload } from '@raylinea/data/react';
import type { FileKind } from '@raylinea/domain';
import type { DropzoneFile, FileProgress } from '@raylinea/ui';
import { useEffect, useRef, useState } from 'react';
import { useRefusal } from '../refusal';

interface OneFile {
  readonly key: string;
  readonly file: File;
  readonly progress: FileProgress;
  readonly preview?: string;
}

type FileSent = (file: StoredFile) => void;
type AllSent = (files: readonly StoredFile[]) => void;

const previewOf = (file: File) =>
  file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

/** Files go out one after another, so a weak network gives all of it to the one that is going. */
export function useFileSend(
  kind: FileKind,
  { onSent, onAllSent }: { onSent?: FileSent; onAllSent?: AllSent },
) {
  const say = useRefusal();
  const upload = useUpload();
  const [files, setFiles] = useState<readonly OneFile[]>([]);
  const made = useRef<string[]>([]);
  /** Whoever closed this while a file was on its way does not want it any more. */
  const isHere = useRef(true);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
      made.current.forEach(URL.revokeObjectURL);
    };
  }, []);

  const mark = (key: string, progress: FileProgress) =>
    setFiles((before) => before.map((each) => (each.key === key ? { ...each, progress } : each)));

  const send = async ({ key, file }: OneFile): Promise<StoredFile | null> => {
    mark(key, { state: 'sending', share: 0 });
    const answer = await upload.run({ kind, blob: file, name: file.name });
    if (!isHere.current) return null;
    if (answer.kind === 'done') {
      mark(key, { state: 'sent' });
      onSent?.(answer.output);
      return answer.output;
    }
    if (answer.kind === 'failed') {
      const onRetry = () => void sendAll([{ key, file, progress: { state: 'waiting' } }]);
      mark(key, { state: 'failed', error: say(answer.error), onRetry });
    }
    return null;
  };

  const sendAll = async (queue: readonly OneFile[]): Promise<void> => {
    const sent: StoredFile[] = [];
    for (const one of queue) {
      const file = isHere.current ? await send(one) : null;
      if (file !== null) sent.push(file);
    }
    if (sent.length > 0 && isHere.current) onAllSent?.(sent);
  };

  const add = (added: readonly File[]): void => {
    const queue = added.map((file): OneFile => {
      const preview = previewOf(file);
      if (preview !== undefined) made.current.push(preview);
      return { key: crypto.randomUUID(), file, preview, progress: { state: 'waiting' } };
    });
    setFiles((before) => [...before, ...queue]);
    void sendAll(queue);
  };

  return {
    files: files.map(
      ({ key, file, preview, progress }): DropzoneFile => ({
        key,
        name: file.name,
        size: file.size,
        preview,
        progress:
          progress.state === 'sending' ? { state: 'sending', share: upload.share } : progress,
      }),
    ),
    isSending: upload.pending,
    add,
    remove: (key: string) => setFiles((before) => before.filter((each) => each.key !== key)),
  };
}
