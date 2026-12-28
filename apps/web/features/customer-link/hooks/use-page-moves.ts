'use client';
import { copyText } from '../../../lib/copy-text';
import { openExternal } from '../../../lib/open-external';
import { saveFile } from '../../../lib/save-file';

/**
 * What the customer's page hands to the browser: a file saved from its short-lived link, and a
 * number put on the clipboard. Each says when it did not happen, so the page says so where the
 * person acted.
 */
export function usePageMoves(fileLink: (fileId: string) => Promise<string | null>) {
  return {
    /** Saves a file the page lists; `notOpened` where its link could not be read, or gave no file. */
    openFile: (fileId: string, notOpened: () => void) => {
      void fileLink(fileId).then((url) => (url === null ? notOpened() : saveFile(url, notOpened)));
    },
    openAddress: (url: string) => openExternal(url),
    copy: copyText,
  };
}
