import type {
  CreditNoteDocumentActivities,
  CreditNoteDocumentStepResult,
  creditNoteDocumentWorkflow,
  DesignPaperActivities,
  DesignPaperStepResult,
  DesignSheetActivities,
  DesignSheetStepResult,
  DOCUMENT_RENDER_QUEUE,
  DocumentRenderActivities,
  designPaperWorkflow,
  designSheetWorkflow,
  HandoverPackActivities,
  HandoverPackStepResult,
  handoverPackWorkflow,
  InvoiceDocumentActivities,
  InvoiceDocumentStepResult,
  invoiceDocumentWorkflow,
  PaymentReceiptActivities,
  PaymentReceiptStepResult,
  ProposalDocumentActivities,
  ProposalDocumentStepResult,
  paymentReceiptWorkflow,
  proposalDocumentWorkflow,
  WorkflowInput,
} from '@raylinea/contracts/workflows';
import { ActivityFailure, proxyActivities } from '@temporalio/workflow';

/**
 * DETERMINISTIC CODE — replayed from history (`platform.workflows.ts` says what that forbids).
 *
 * The page and the attach run in the api, beside the invoice tables, typed against the contract
 * type-only; the render runs here, on the renderer's own queue.
 */
const { invoiceDocumentPage, attachInvoicePdf } = proxyActivities<InvoiceDocumentActivities>({
  // One read or one store write; a step still running after this is stuck.
  startToCloseTimeout: '1 minute',
  // Unbounded on purpose: the invoice and its payment are already committed, so a store or
  // database outage only delays the PDF, and the run waits it out.
  retry: { initialInterval: '10 seconds', maximumInterval: '10 minutes' },
});

const { creditNotePage, attachCreditNotePdf } = proxyActivities<CreditNoteDocumentActivities>({
  startToCloseTimeout: '1 minute',
  // As the invoice's: the refund is committed, so an outage only delays the PDF.
  retry: { initialInterval: '10 seconds', maximumInterval: '10 minutes' },
});

/** The literal the contract names; a renamed queue fails to compile here. */
const RENDER_QUEUE: typeof DOCUMENT_RENDER_QUEUE = 'raylinea-documents';

const { renderPdf } = proxyActivities<DocumentRenderActivities>({
  taskQueue: RENDER_QUEUE,
  // A cold Chromium starts in seconds and an invoice renders in under one.
  startToCloseTimeout: '2 minutes',
  retry: { initialInterval: '10 seconds', maximumInterval: '10 minutes' },
});

const { renderPagePdf, renderPagePng } = proxyActivities<DocumentRenderActivities>({
  taskQueue: RENDER_QUEUE,
  // The page waits up to 45 seconds to load and 45 more to draw, then prints and PUTs.
  startToCloseTimeout: '2 minutes',
  // Tried once more, then the run fails and the operator is told. The store address
  // `DOCUMENT_PUT_SECONDS` signs outlives both tries.
  retry: { initialInterval: '10 seconds', maximumAttempts: 2 },
});

/** The exported name IS the workflow type; `documents.public.ts` asserts it equals the contract's. */
export async function invoiceDocument(
  input: WorkflowInput<typeof invoiceDocumentWorkflow>,
): Promise<InvoiceDocumentStepResult> {
  const invoice = { tenantId: input.tenantId, invoiceId: input.invoiceId };
  const page = await invoiceDocumentPage(invoice);
  if (page === null) return { attached: false };
  const { pdfBase64 } = await renderPdf({ html: page.html });
  return attachInvoicePdf({ ...invoice, pdfBase64 });
}

/** A credit note's PDF: its page, the render, the attach — as an invoice's. */
export async function creditNoteDocument(
  input: WorkflowInput<typeof creditNoteDocumentWorkflow>,
): Promise<CreditNoteDocumentStepResult> {
  const note = { tenantId: input.tenantId, creditNoteId: input.creditNoteId };
  const page = await creditNotePage(note);
  if (page === null) return { attached: false };
  const { pdfBase64 } = await renderPdf({ html: page.html });
  return attachCreditNotePdf({ ...note, pdfBase64 });
}

const { makeHandoverPack } = proxyActivities<HandoverPackActivities>({
  // Reads every file of the pack from the store and writes the PDF: a large pack takes a while.
  startToCloseTimeout: '5 minutes',
  // Unbounded on purpose: the handover is committed, so an outage only delays the pack.
  retry: { initialInterval: '10 seconds', maximumInterval: '10 minutes' },
});

/** A project's handover pack: one step in the api, beside the project's files. */
export async function handoverPack(
  input: WorkflowInput<typeof handoverPackWorkflow>,
): Promise<HandoverPackStepResult> {
  return makeHandoverPack({ tenantId: input.tenantId, projectId: input.projectId });
}

const { paymentReceiptPage, keepPaymentReceipt } = proxyActivities<PaymentReceiptActivities>({
  // One read or one store write; a step still running after this is stuck.
  startToCloseTimeout: '1 minute',
  // A person is waiting for this PDF, but the payment is already saved: an outage only delays it,
  // and the next ask joins the same run.
  retry: { initialInterval: '5 seconds', maximumInterval: '5 minutes' },
});

/** A payment's receipt PDF: its page, the render, the keep — as an invoice's. */
export async function paymentReceipt(
  input: WorkflowInput<typeof paymentReceiptWorkflow>,
): Promise<PaymentReceiptStepResult> {
  const payment = { tenantId: input.tenantId, entryId: input.entryId };
  const page = await paymentReceiptPage(payment);
  if (page === null) return { fileId: null };
  if (page.kind === 'kept') return { fileId: page.fileId };
  const { pdfBase64 } = await renderPdf({ html: page.html });
  return keepPaymentReceipt({ ...payment, pdfBase64 });
}

const { proposalDocumentPage, keepProposalDocument, proposalDocumentFailed } =
  proxyActivities<ProposalDocumentActivities>({
    // One read, one store check or one notice; a step still running after this is stuck.
    startToCloseTimeout: '1 minute',
    // A person is waiting for this PDF, but the version is already frozen: an outage only delays it.
    // A keep that finds the store without what was printed fails for good instead.
    retry: { initialInterval: '5 seconds', maximumInterval: '5 minutes' },
  });

/**
 * A proposal version's PDF: the web's own print page, printed as it stands and
 * PUT to the store, then kept against the version — so the PDF is drawn by the parts the preview
 * and the customer's link are drawn by, and cannot differ from them. A print that fails its two
 * tries fails the run and tells the operator; the next ask starts a new run.
 */
export async function proposalDocument(
  input: WorkflowInput<typeof proposalDocumentWorkflow>,
): Promise<ProposalDocumentStepResult> {
  const { tenantId, versionId, tokenId } = input;
  const version = { tenantId, versionId, tokenId };
  const page = await proposalDocumentPage(version);
  if (page === null) return { fileId: null };
  if (page.kind === 'kept') return { fileId: page.fileId };
  try {
    const printed = await renderPagePdf({ url: page.url, origins: page.origins, put: page.put });
    return await keepProposalDocument({ ...version, ...printed });
  } catch (failure) {
    if (!(failure instanceof ActivityFailure)) throw failure;
    await proposalDocumentFailed(version);
    // A Temporal failure thrown from the workflow fails the RUN, which lets the next ask start anew.
    throw failure;
  }
}

const { designPaperPage, keepDesignPaper, designSheetPage, keepDesignSheet } = proxyActivities<
  DesignPaperActivities & DesignSheetActivities
>({
  // One read, one store check, or the PDFs of a set read and joined; a step still running after this is stuck.
  startToCloseTimeout: '2 minutes',
  // As a proposal's: the paper is kept, so an outage only delays its file.
  retry: { initialInterval: '5 seconds', maximumInterval: '5 minutes' },
});

/**
 * The PDF of a design's paper, printed from the web's own page as a proposal's is; that of a set the api joins in
 * its first step, and nothing is printed. A print that fails its two tries fails the run, and nobody is told:
 * whoever asked is still looking, and asks again.
 */
export async function designPaper(
  input: WorkflowInput<typeof designPaperWorkflow>,
): Promise<DesignPaperStepResult> {
  const paper = { tenantId: input.tenantId, paperId: input.paperId };
  const page = await designPaperPage(paper);
  if (page === null) return { fileId: null };
  if (page.kind === 'kept') return { fileId: page.fileId };
  const printed = await renderPagePdf({ url: page.url, origins: page.origins, put: page.put });
  return keepDesignPaper({ ...paper, ...printed });
}

/** The picture of one sheet of a design's drawings, from the same page and in the same way. */
export async function designSheet(
  input: WorkflowInput<typeof designSheetWorkflow>,
): Promise<DesignSheetStepResult> {
  const { tenantId, paperId, sheet } = input;
  const page = await designSheetPage({ tenantId, paperId, sheet });
  if (page === null) return { fileId: null };
  if (page.kind === 'kept') return { fileId: page.fileId };
  const printed = await renderPagePng({ url: page.url, origins: page.origins, put: page.put });
  return keepDesignSheet({ tenantId, paperId, sheet, ...printed });
}
