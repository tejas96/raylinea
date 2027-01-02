'use client';
import type { OpenedPaperLink, Paper } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useState } from 'react';
import { companyReads, pageReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useRead } from './first-read';
import { isLinkOver } from './link';
import { keptUnder, readOf } from './read';
import { useWrite } from './write';

export function usePapers(customerId: string): Read<readonly Paper[]> {
  const { paper } = useRepositories();
  return useCompanyRead(companyReads.papers(customerId), (signal) =>
    paper.list(customerId, signal),
  );
}

export function usePaperActs() {
  const { paper } = useRepositories();
  return {
    ask: useWrite(paper.ask),
    addFiles: useWrite(paper.addFiles),
    check: useWrite(paper.check, { key: ({ id }) => id }),
    removeFile: useWrite(paper.removeFile, { key: ({ fileId }) => fileId }),
  };
}

/** What a company asked a customer for, as the link in their message shows it; `null` when it ran out. */
export function usePaperLink(secret: string | null): Read<OpenedPaperLink | null> {
  const { paper } = useRepositories();
  const query = useRead({
    ...keptUnder(pageReads.paperLink(secret), async (signal) => {
      try {
        return await paper.openLink(secret ?? '', signal);
      } catch (error) {
        if (isLinkOver(error)) return null;
        throw error;
      }
    }),
    enabled: secret !== null,
    inFirstPage: false,
  });
  return readOf(query);
}

/** Sends one file of a customer, and says how much of it has left, from 0 to 1. */
export function useSendPaper() {
  const { paper } = useRepositories();
  const [share, setShare] = useState(0);
  const send = useWrite((input: Parameters<typeof paper.sendByLink>[0]) => {
    setShare(0);
    return paper.sendByLink(input, { onShare: setShare });
  });
  return { ...send, share };
}
