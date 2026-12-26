import {
  WEB_VIEW_BRIDGE_VERSION,
  type WebViewAsk,
  type WebViewFileDone,
  type WebViewFiles,
} from '@raylinea/contracts';
import { useEffect, useRef } from 'react';
import { saveFile, sendFile } from '../../../files/hand-on-file';

type FileAsk = Extract<
  WebViewAsk,
  { kind: 'files-needed' | 'save-file' | 'send-file' | 'drop-file' }
>;

/** A file comes only over a safe line; a development store has none. */
const safe = (url: string): boolean =>
  url.startsWith('https://') || (__DEV__ && url.startsWith('http://'));

/**
 * The files the studio's page asks the phone to save or send on. Each is answered, also one that failed: the page
 * says so in its own words. One that nobody waits for any more opens nothing and is not answered, whether the page
 * says so (`drop-file`), loads again, or goes.
 */
export function usePageFiles(post: (answer: WebViewFiles | WebViewFileDone) => void) {
  const going = useRef(new Map<string, AbortController>());
  const drop = (url: string) => {
    going.current.get(url)?.abort();
    going.current.delete(url);
  };
  const dropAll = () => {
    for (const url of [...going.current.keys()]) drop(url);
  };
  useEffect(() => {
    const files = going.current;
    return () => {
      for (const file of files.values()) file.abort();
    };
  }, []);

  const onAsk = (asked: FileAsk) => {
    if (asked.kind === 'files-needed') {
      post({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'files' });
      return;
    }
    if (asked.kind === 'drop-file') {
      drop(asked.url);
      return;
    }
    const { url } = asked;
    const done = (ok: boolean) => post({ v: WEB_VIEW_BRIDGE_VERSION, kind: 'file-done', url, ok });
    if (!safe(url)) {
      done(false);
      return;
    }
    drop(url);
    const file = new AbortController();
    going.current.set(url, file);
    const hand = asked.kind === 'save-file' ? saveFile : sendFile;
    void hand(asked, file.signal)
      .then(
        () => true,
        () => false,
      )
      .then((ok) => {
        if (file.signal.aborted) return;
        going.current.delete(url);
        done(ok);
      });
  };
  return { onAsk, dropAll };
}
