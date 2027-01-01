import { Inject, Injectable } from '@nestjs/common';
import type {
  CreditNoteDocumentPage,
  CreditNoteDocumentStepInput,
  CreditNoteDocumentStepResult,
  InvoiceDocumentPage,
  InvoiceDocumentStepInput,
  InvoiceDocumentStepResult,
} from '@raylinea/contracts/workflows';
import { createTranslator } from '@raylinea/i18n';
import { FileDocumentService, pdfBytesOf } from '@raylinea/server/file';
import { MarketPackService } from '@raylinea/server/market';
import { invoiceDocumentHtml } from './internal/invoice-document.html';
import { InvoiceDocumentAdminRepository } from './invoice-document.admin.repository';

/**
 * An invoice's PDF: the page it is printed from, and the PDF kept once it is rendered.
 * Both run as steps of the `invoiceDocument` workflow, after the charge committed, so neither can
 * ever touch the payment.
 */
@Injectable()
export class InvoiceDocumentService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(InvoiceDocumentAdminRepository)
    private readonly invoices: InvoiceDocumentAdminRepository,
    @Inject(MarketPackService) private readonly packs: MarketPackService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  /** The page in the company's document language; `null` once the invoice has its PDF. */
  async page({ tenantId, invoiceId }: InvoiceDocumentStepInput): Promise<InvoiceDocumentPage> {
    const invoice = await this.invoices.invoiceForDocument(tenantId, invoiceId);
    if (invoice === null) return null;
    const pack = await this.packs.currentPackOf(invoice.marketCode);
    const translator = await createTranslator(invoice.company.language);
    return { html: invoiceDocumentHtml(invoice, pack, translator) };
  }

  /**
   * Keeps the PDF and points the invoice at it, once; a second run points nothing. An invoice gone
   * since its page was read (its company removed) ends the step: the workflow retries without end,
   * so a write that can never land would retry forever.
   */
  async attach(
    { tenantId, invoiceId, pdfBase64 }: InvoiceDocumentStepInput & { readonly pdfBase64: string },
    now: number,
  ): Promise<InvoiceDocumentStepResult> {
    const waiting = await this.invoices.invoiceForDocument(tenantId, invoiceId);
    if (waiting === null) return { attached: false };
    const bytes = pdfBytesOf(pdfBase64, invoiceId);
    const fileId = await this.documents.keep({
      tenantId,
      subjectKind: 'subscription_invoice',
      subjectRef: invoiceId,
      contentType: 'application/pdf',
      bytes,
      now,
    });
    return { attached: await this.invoices.attachPdf(tenantId, invoiceId, fileId) };
  }

  /** A credit note's page: its invoice's lines under the note's title; `null` once made. */
  async creditNotePage({
    tenantId,
    creditNoteId,
  }: CreditNoteDocumentStepInput): Promise<CreditNoteDocumentPage> {
    const found = await this.invoices.creditNoteForDocument(tenantId, creditNoteId);
    if (found === null) return null;
    const pack = await this.packs.currentPackOf(found.invoice.marketCode);
    const translator = await createTranslator(found.invoice.company.language);
    return { html: invoiceDocumentHtml(found.invoice, pack, translator, found.note) };
  }

  /** Keeps the credit note's PDF and points the note at it, once; a note gone since ends the step. */
  async attachCreditNote(
    {
      tenantId,
      creditNoteId,
      pdfBase64,
    }: CreditNoteDocumentStepInput & { readonly pdfBase64: string },
    now: number,
  ): Promise<CreditNoteDocumentStepResult> {
    const waiting = await this.invoices.creditNoteForDocument(tenantId, creditNoteId);
    if (waiting === null) return { attached: false };
    const bytes = pdfBytesOf(pdfBase64, creditNoteId);
    const fileId = await this.documents.keep({
      tenantId,
      subjectKind: 'credit_note',
      subjectRef: creditNoteId,
      contentType: 'application/pdf',
      bytes,
      now,
    });
    return { attached: await this.invoices.attachCreditNotePdf(tenantId, creditNoteId, fileId) };
  }
}
