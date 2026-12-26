import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { MadeFile, PaymentReceipt } from '@raylinea/contracts';
import {
  type PaymentReceiptPage,
  type PaymentReceiptStepInput,
  type PaymentReceiptStepResult,
  paymentReceiptWorkflow,
} from '@raylinea/contracts/workflows';
import { packLabel, type UiLanguage } from '@raylinea/domain';
import { receiptNumberOf } from '@raylinea/domain/server';
import { createTranslator } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import { companyAddress } from '../../common/company-address';
import { fileNames } from '../../common/file-names';
import { TemporalGateway } from '../../common/temporal/temporal.gateway';
import { FileDocumentService, pdfBytesOf } from '../file/file.public';
import { SettingsService } from '../settings/settings.public';
import { paymentReceiptHtml, type ReceiptIssuer } from './internal/payment-receipt.html';
import { languageOfCustomer } from './internal/payments-view';
import type { ProjectReader } from './internal/reader';
import { paymentModeIn, receiptTextOf } from './internal/receipt-text';
import { ProjectsPaymentReceiptRepository } from './projects.payment-receipt.repository';
import {
  type EntryFacts,
  ProjectsPaymentsReadRepository,
} from './projects.payments-read.repository';

/**
 * A payment's receipt: as text to share, and as a PDF made the first time someone asks
 * for it — through the `paymentReceipt` workflow, whose two api steps live here — then kept against
 * the payment. Both are in the customer's language, and both say a person recorded the
 * money, never a bank.
 */
@Injectable()
export class ProjectsPaymentReceiptService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProjectsPaymentsReadRepository) private readonly reads: ProjectsPaymentsReadRepository,
    @Inject(ProjectsPaymentReceiptRepository)
    private readonly receipts: ProjectsPaymentReceiptRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** The receipt as text, for a payment the reader may see. */
  async text(reader: ProjectReader, projectId: string, entryId: string): Promise<PaymentReceipt> {
    await this.paymentSeenBy(reader, projectId, entryId);
    const facts = await this.receipts.factsOf(reader.tenantId, entryId);
    if (facts === null) throw new NotFoundException('No such payment.');
    const language = languageOfCustomer(facts.preferredLanguage);
    const [pack, issuer, { t }] = await Promise.all([
      this.settings.packOf(reader.tenantId),
      this.issuerOf(reader.tenantId, language),
      createTranslator(language),
    ]);
    return {
      receiptNumber: receiptNumberOf(facts.receiptNumber),
      language,
      text: receiptTextOf(t, pack, language, {
        receiptNumber: facts.receiptNumber,
        company: issuer.name,
        customer: facts.customerName ?? facts.phoneE164,
        projectNumber: facts.projectNumber,
        part: facts.part.label,
        amountMinor: facts.amountMinor,
        mode: facts.mode,
        receivedOn: facts.receivedOn,
        reference: facts.reference,
        recorder: facts.recorderName,
      }),
    };
  }

  /**
   * The receipt PDF's link, for a payment the reader may see: the kept one, or one made now. A
   * render still going after the wait a person is given (`resultWhileAPersonWaits`) — or a renderer that cannot be reached — answers null,
   * and the next ask joins the same run (its id is the payment's).
   */
  async pdf(reader: ProjectReader, projectId: string, entryId: string): Promise<MadeFile> {
    const { receiptNumber } = await this.paymentSeenBy(reader, projectId, entryId);
    const { tenantId } = reader;
    const kept =
      (await this.documents.kept(tenantId, 'project_payment', entryId)) ??
      (await this.made({ tenantId, entryId }));
    if (kept === null) return { download: null };
    const name = (await fileNames()).receipt(receiptNumberOf(receiptNumber ?? 0));
    return { download: await this.documents.signedDownload(tenantId, kept, name, Date.now()) };
  }

  /** The page to print, in the customer's language; nothing when the PDF is kept already. */
  async page({ tenantId, entryId }: PaymentReceiptStepInput): Promise<PaymentReceiptPage> {
    const kept = await this.documents.kept(tenantId, 'project_payment', entryId);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    const facts = await this.receipts.factsOf(tenantId, entryId);
    if (facts === null) return null;
    const language = languageOfCustomer(facts.preferredLanguage);
    const [pack, issuer, translator] = await Promise.all([
      this.settings.packOf(tenantId),
      this.issuerOf(tenantId, language),
      createTranslator(language),
    ]);
    const mode = paymentModeIn(pack, facts.mode, language);
    return { kind: 'page', html: paymentReceiptHtml(facts, issuer, mode, pack, translator) };
  }

  /** Keeps the printed PDF against the payment, once; a payment gone since ends the step. */
  async keep(
    { tenantId, entryId, pdfBase64 }: PaymentReceiptStepInput & { readonly pdfBase64: string },
    now: number,
  ): Promise<PaymentReceiptStepResult> {
    if ((await this.receipts.factsOf(tenantId, entryId)) === null) return { fileId: null };
    const fileId = await this.documents.keep({
      tenantId,
      subjectKind: 'project_payment',
      subjectRef: entryId,
      contentType: 'application/pdf',
      bytes: pdfBytesOf(pdfBase64, entryId),
      now,
    });
    return { fileId };
  }

  /** The PDF made by its workflow, waited for a while; null when it is not ready in time. */
  private async made(input: PaymentReceiptStepInput): Promise<string | null> {
    try {
      return (
        (await this.temporal.resultWhileAPersonWaits(paymentReceiptWorkflow, input))?.fileId ?? null
      );
    } catch (error) {
      // The payment stands and the text receipt still answers: an unreachable renderer only delays.
      this.logger.warn({ err: error, entryId: input.entryId }, 'receipt PDF not made');
      return null;
    }
  }

  /** A standing payment of this project, in the reader's money reach; else 404. */
  private async paymentSeenBy(
    reader: ProjectReader,
    projectId: string,
    entryId: string,
  ): Promise<EntryFacts> {
    const facts = await this.reads.payments(reader, projectId);
    const entries = facts?.entries ?? [];
    const found = entries.find((one) => one.id === entryId && one.kind === 'payment');
    // A payment taken back has no receipt: a paper saying it was received would be untrue.
    const reversed = entries.some((one) => one.reversesId === entryId);
    if (found === undefined || reversed) throw new NotFoundException('No such payment.');
    return found;
  }

  /** The company the receipt is from: its name, address and the registration it holds. */
  private async issuerOf(tenantId: string, language: UiLanguage): Promise<ReceiptIssuer> {
    const [profile, registrations, pack] = await Promise.all([
      this.settings.businessProfile(tenantId),
      this.settings.taxRegistrations(tenantId),
      this.settings.packOf(tenantId),
    ]);
    const held = registrations.registrations[0] ?? null;
    const scheme =
      held === null
        ? null
        : (pack.tax.registrationTypes.find((known) => known.type === held.registrationType)?.name ??
          null);
    return {
      name: profile.companyName ?? '',
      address: companyAddress(profile, ', '),
      registration:
        held === null
          ? null
          : `${scheme === null ? '' : `${packLabel(scheme, language)} `}${held.value}`,
    };
  }
}
