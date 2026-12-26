import type { DeviceRead } from '@raylinea/data';
import type { PictureFile } from '@raylinea/data/react';
import { READ_TAG } from '../own-picture-read-tag';

/**
 * The web's half of Your picture: a picked file read in a worker of its own, let go
 * the moment the person stops it or it answers.
 */
export function pickedFileOf(
  file: File,
  pin: { latitude: number; longitude: number },
): PictureFile {
  return {
    name: file.name,
    read: (signal) =>
      new Promise<DeviceRead>((answer, fail) => {
        // Stopped before it started: no worker is made.
        if (signal.aborted) {
          fail(signal.reason);
          return;
        }
        const worker = new Worker(new URL('../own-picture-reader.worker.ts', import.meta.url), {
          type: 'module',
        });
        const stop = () => {
          worker.terminate();
          fail(signal.reason);
        };
        const done = () => {
          worker.terminate();
          signal.removeEventListener('abort', stop);
        };
        signal.addEventListener('abort', stop, { once: true });
        worker.onmessage = (message: MessageEvent<Record<string, unknown> | null>) => {
          // pdf.js's parser speaks on the same port as the reader: only the reader's answer counts.
          const read = message.data?.[READ_TAG] as DeviceRead | undefined;
          if (read === undefined) return;
          done();
          answer(read);
        };
        worker.onerror = () => {
          done();
          answer({ kind: 'refused', refusal: 'broken' });
        };
        worker.postMessage({ file, pin });
      }),
  };
}
