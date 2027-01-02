'use client';
import type { ActionAnswer } from '@raylinea/data/react';
import type { DropzoneFile, FileProgress } from '@raylinea/ui';
import { useEffect, useRef, useState } from 'react';
import { isCode, useRefusal } from '../refusal';

interface OneFile {
  readonly key: string;
  readonly file: File;
  readonly progress: FileProgress;
  readonly preview?: string;
}

export interface QueueInput<Sent> {
  /** Sends one, and says what became of it. */
  readonly sendOne: (file: File) => Promise<ActionAnswer<Sent>>;
  readonly isSending: boolean;
  /** How much of the one that goes has left, from 0 to 1. */
  readonly share: number;
  readonly onSent?: (sent: Sent) => void;
  /**
   * All that could be sent of those chosen together: they go into the record in one step. `isWhole` is
   * false while the reason of another one is still to be read.
   */
  readonly onAllSent?: (sent: readonly Sent[], isWhole: boolean) => Promise<void>;
}

const previewOf = (file: File) =>
  file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

/** Files go out one after another, so a weak network gives all of it to the one that is going. */
export function useFileQueue<Sent>({
  sendOne,
  isSending,
  share,
  onSent,
  onAllSent,
}: QueueInput<Sent>) {
  const say = useRefusal();
  const [files, setFiles] = useState<readonly OneFile[]>([]);
  const made = useRef<string[]>([]);
  /** Those with a reason that the person still has to read: of the server by key, of the place as a count. */
  const failed = useRef(new Set<string>());
  const refused = useRef(0);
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

  const send = async ({ key, file }: OneFile): Promise<{ readonly of: Sent } | null> => {
    mark(key, { state: 'sending', share: 0 });
    failed.current.delete(key);
    const answer = await sendOne(file);
    if (!isHere.current) return null;
    if (answer.kind === 'done') {
      mark(key, { state: 'sent' });
      onSent?.(answer.output);
      return { of: answer.output };
    }
    if (answer.kind === 'failed') {
      const again = () => void sendAll([{ key, file, progress: { state: 'waiting' } }]);
      // Bytes of another kind stay that: a second try ends the same, and no picture of them can be drawn.
      const isHopeless = isCode(answer.error, 'FILE_TYPE_REFUSED');
      mark(key, {
        state: 'failed',
        error: say(answer.error),
        onRetry: isHopeless ? undefined : again,
      });
      failed.current.add(key);
    }
    return null;
  };

  const sendAll = async (queue: readonly OneFile[]): Promise<void> => {
    const sent = new Map<string, Sent>();
    for (const one of queue) {
      const answer = isHere.current ? await send(one) : null;
      if (answer !== null) sent.set(one.key, answer.of);
    }
    if (sent.size === 0 || !isHere.current || onAllSent === undefined) return;
    await onAllSent([...sent.values()], failed.current.size + refused.current === 0);
    // They stand in the record now.
    setFiles((before) => before.filter(({ key }) => !sent.has(key)));
  };

  const add = (added: readonly File[], left: number): void => {
    refused.current = left;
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
        preview: progress.state === 'failed' && !progress.onRetry ? undefined : preview,
        progress: progress.state === 'sending' ? { state: 'sending', share } : progress,
      }),
    ),
    isSending,
    add,
    remove: (key: string) => {
      failed.current.delete(key);
      setFiles((before) => before.filter((each) => each.key !== key));
    },
  };
}
