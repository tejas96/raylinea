'use client';
import type { ProposalDocument } from '@raylinea/contracts';
import {
  proposalReaderLanguage,
  usePrintableProposal,
  useProposalReaderDocument,
} from '@raylinea/data/react';
import { IN_PACK } from '@raylinea/domain';
import { proposalDocumentReadWords, proposalDocumentTitle } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { ProposalPrintDocument } from '@raylinea/ui/print';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { CustomerReader } from '../components/CustomerReader';

/**
 * The printer's page: one frozen version, drawn by the same parts as the preview, the
 * document screen and the customer's link — the proposal has ONE renderer, so its PDF cannot differ.
 * Only the document renderer opens it, with a short-lived grant. A grant that does not hold, or a
 * document with a page this web does not know, is never ready: it says at once that it was refused.
 */
export function PrintProposalScreen({ versionId, grant }: { versionId: string; grant: string }) {
  const read = usePrintableProposal(versionId, grant);
  const document = read.kind === 'ready' ? read.value : null;
  return (
    <CustomerReader language={proposalReaderLanguage(document)}>
      {document === null ? (
        <PrintedNothing refused={read.kind === 'failed'} />
      ) : (
        <PrintedDocument document={document} />
      )}
    </CustomerReader>
  );
}

function PrintedNothing({ refused }: { refused: boolean }) {
  usePrintReady(false);
  usePrintRefused(refused);
  return null;
}

function PrintedDocument({ document }: { document: ProposalDocument }) {
  const { t, locale } = useI18n();
  const format = useFormat();
  /* The launch market's tax name, until a version's read carries its own market's. */
  const pages = useProposalReaderDocument({ document }, format, IN_PACK.tax.scheme, (input) =>
    proposalDocumentReadWords(t, { ...input, format }),
  );
  /* A page this web does not know (it runs a release behind the api) would leave the PDF short for good. */
  const short = pages !== null && pages.pagesUnread > 0;
  usePrintRefused(short);
  /* Drawn in the document's own language, which the reader's mount has reached by now. */
  usePrintReady(pages !== null && !short && locale === pages.snapshot.language);
  usePrintTitle(
    proposalDocumentTitle(t, { number: document.number, company: document.company.name }),
  );
  return pages === null ? null : (
    <div>
      <ProposalPrintDocument snapshot={pages.snapshot} facts={pages.facts} words={pages.words} />
    </div>
  );
}
