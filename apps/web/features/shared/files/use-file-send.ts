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

const previewOf = (file: File) =>
  file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

/** Files go out one after another, so a weak network gives all of it to the one that is going. */
export function useFileSend(kind: FileKind, onSent: (file: StoredFile) => void) {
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

  const send = async ({ key, file }: OneFile): Promise<void> => {
    mark(key, { state: 'sending', share: 0 });
    const answer = await upload.run({ kind, blob: file, name: file.name });
    if (!isHere.current) return;
    if (answer.kind === 'done') {
      mark(key, { state: 'sent' });
      onSent(answer.output);
    } else if (answer.kind === 'failed') {
      const onRetry = () => void send({ key, file, progress: { state: 'waiting' } });
      mark(key, { state: 'failed', error: say(answer.error), onRetry });
    }
  };

  const add = async (added: readonly File[]): Promise<void> => {
    const queue = added.map((file): OneFile => {
      const preview = previewOf(file);
      if (preview !== undefined) made.current.push(preview);
      return { key: crypto.randomUUID(), file, preview, progress: { state: 'waiting' } };
    });
    setFiles((before) => [...before, ...queue]);
    for (const one of queue) if (isHere.current) await send(one);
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
    add: (added: readonly File[]) => void add(added),
    remove: (key: string) => setFiles((before) => before.filter((each) => each.key !== key)),
  };
}
