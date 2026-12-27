'use client';
import { useSignedPaperLink } from '@raylinea/data/react';
import { useEffect, useRef } from 'react';
import { saveFile } from '../../../lib/save-file';
import { fileToPhone, inPhoneWebView } from '../../../lib/web-view-host';

/** The signed paper saved on the device: a browser saves it itself, and inside the phone app the app does. */
export function useSignedPaperSave(fileId: string): {
  readonly save: () => void;
  /** The last press gave no file. */
  readonly failed: boolean;
} {
  const { linkOf, failed, sayFailed } = useSignedPaperLink();
  const going = useRef<AbortController | null>(null);
  useEffect(() => () => going.current?.abort(), []);
  const take = async (signal: AbortSignal) => {
    const { url, name, type } = await linkOf(fileId);
    if (signal.aborted) return;
    if (!inPhoneWebView()) {
      saveFile(url, sayFailed);
      return;
    }
    if (name === undefined || type === undefined) throw new Error('the file came with no name');
    await fileToPhone('save-file', { url, name, type }, signal);
  };
  return {
    save: () => {
      going.current?.abort();
      const press = new AbortController();
      going.current = press;
      take(press.signal).catch(() => {
        if (!press.signal.aborted) sayFailed();
      });
    },
    failed,
  };
}
