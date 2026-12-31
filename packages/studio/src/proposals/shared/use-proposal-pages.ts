'use client';
import type { ProposalDocument } from '@raylinea/contracts';
import { useProposalMarketNames, useProposalReaderDocument } from '@raylinea/data/react';
import { proposalDocumentReadWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { type ProposalReaderDocument, useFormat } from '@raylinea/ui';

/**
 * A document as the page parts draw it, in the reader's language: `useProposalReaderDocument`
 * over the company's market names. `null` while a draft has no price typed or the names are out.
 */
export function useProposalPages(document: ProposalDocument | null): ProposalReaderDocument | null {
  const t = useTranslate();
  const format = useFormat();
  const { taxName } = useProposalMarketNames();
  return useProposalReaderDocument({ document }, format, taxName, (input) =>
    proposalDocumentReadWords(t, { ...input, format }),
  );
}
