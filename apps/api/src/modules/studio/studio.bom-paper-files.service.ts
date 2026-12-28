import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { BomPaper, FileContentType, PaperFile } from '@raylinea/contracts';
import {
  type DesignPaperStepInput,
  type DesignPaperStepResult,
  designPaperWorkflow,
  type PrintedDocument,
  type RecordToPrint,
} from '@raylinea/contracts/workflows';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { bomPaperWords, createTranslator } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import { copyOfPrintGrant } from '../../common/auth/print-grant';
import { fileNames } from '../../common/file-names';
import { stepCannotSucceed } from '../../common/temporal/temporal.activity-host';
import { isFailedRun, TemporalGateway } from '../../common/temporal/temporal.gateway';
import { ENV } from '../../config/env';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService, FileService, fileNameOf } from '../file/file.public';
import { SettingsService } from '../settings/settings.public';
import { bomPaperWorkbook, type PaperLogo } from './internal/bom-paper.xlsx';
import { type StoredPaper, StudioBomPaperRepository } from './studio.bom-paper.repository';
import { StudioBomPaperService } from './studio.bom-paper.service';
import { StudioPaperPrintAdminRepository } from './studio.paper-print.admin.repository';

const PDF = 'application/pdf';
const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const pdfOf = (tenantId: string, paperId: string) =>
  ({ tenantId, subjectKind: 'design_paper', subjectRef: paperId }) as const;
const excelOf = (tenantId: string, paperId: string) =>
  ({ tenantId, subjectKind: 'design_paper_excel', subjectRef: paperId }) as const;

/**
 * A paper's two files, each made the first time a person asks and then kept: the PDF printed by the worker
 * from the web's own page, the Excel written here. Both read the stored paper alone.
 */
@Injectable()
export class StudioBomPaperFilesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioBomPaperService) private readonly papers: StudioBomPaperService,
    @Inject(StudioBomPaperRepository) private readonly rows: StudioBomPaperRepository,
    @Inject(StudioPaperPrintAdminRepository)
    private readonly owners: StudioPaperPrintAdminRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileService) private readonly files: FileService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** `null` while it is printed: the next ask joins the same run. */
  async pdf(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId);
    const kept =
      (await this.documents.kept(tenantId, 'design_paper', paperId)) ??
      (await this.printed({ tenantId, paperId }));
    return kept === null ? null : this.link(tenantId, paper, kept, PDF);
  }

  async excel(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId);
    const kept =
      (await this.documents.kept(tenantId, 'design_paper_excel', paperId)) ??
      (await this.documents.keep({
        ...excelOf(tenantId, paperId),
        contentType: EXCEL,
        bytes: await this.workbook(tenantId, paper),
        now: Date.now(),
      }));
    return this.link(tenantId, paper, kept, EXCEL);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<BomPaper | null> {
    if (copyOfPrintGrant(ENV.AUTH_TOKEN_SECRET, 'paper', paperId, grant, now) === false)
      return null;
    const tenantId = await this.owners.tenantOf(paperId);
    const paper = tenantId === null ? null : await this.rows.find(tenantId, paperId);
    return tenantId === null || paper === null ? null : this.papers.drawn(tenantId, paper);
  }

  /** The page to print and where its PDF is PUT; nothing to print where it is kept. */
  async page({ tenantId, paperId }: DesignPaperStepInput): Promise<RecordToPrint> {
    const kept = await this.documents.kept(tenantId, 'design_paper', paperId);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    if ((await this.rows.find(tenantId, paperId)) === null) return null;
    return {
      kind: 'page',
      ...(await this.documents.pageToPrint('paper', pdfOf(tenantId, paperId))),
    };
  }

  /** A store without what was printed fails the step for good: only a new print can cure it. */
  async keep(
    { tenantId, paperId, ...printed }: DesignPaperStepInput & PrintedDocument,
    now: number,
  ): Promise<DesignPaperStepResult> {
    const fileId = await this.documents.keepPut({
      ...pdfOf(tenantId, paperId),
      ...printed,
      contentType: PDF,
      now,
    });
    if (fileId === null) {
      throw stepCannotSucceed(`paper ${paperId}'s PDF is not in the store as it was printed`);
    }
    return { fileId };
  }

  private async link(
    tenantId: string,
    { content }: StoredPaper,
    fileId: string,
    type: FileContentType,
  ): Promise<PaperFile | null> {
    const title = (await paperWords()).title(content);
    const name = (await fileNames()).paper(title, content.design, content.project);
    const at = await this.documents.signedDownload(tenantId, fileId, name, Date.now());
    return at === null ? null : { ...at, name: fileNameOf(name, type), type };
  }

  private async workbook(tenantId: string, { content }: StoredPaper): Promise<Uint8Array> {
    const { formats } = await this.settings.packOf(tenantId);
    const logo = await this.logoOf(tenantId, content.company.logoFileId);
    return bomPaperWorkbook(content, logo, await paperWords(), formats);
  }

  private async logoOf(tenantId: string, fileId: string | null): Promise<PaperLogo | null> {
    if (fileId === null) return null;
    try {
      const { contentType, bytes } = await this.files.readStored(tenantId, fileId, 'tenant');
      return contentType === 'image/png' || contentType === 'image/jpeg'
        ? { contentType, bytes }
        : null;
    } catch (error) {
      // A logo that is gone leaves the company's name; a store that does not answer is asked again.
      if (error instanceof NotFoundException) return null;
      throw error;
    }
  }

  /**
   * Waited for while a person is looking; null where it is not there in time. A print that failed is told, not
   * waited for: the next ask starts a new one.
   */
  private async printed(input: DesignPaperStepInput): Promise<string | null> {
    try {
      const made = await this.temporal.resultWhileAPersonWaits(designPaperWorkflow, input);
      return made?.fileId ?? null;
    } catch (error) {
      if (isFailedRun(error)) {
        this.logger.error({ err: error, paperId: input.paperId }, 'paper PDF failed');
        throw error;
      }
      // The paper stands and its Excel still opens: a printer out of reach only delays the PDF.
      this.logger.warn({ err: error, paperId: input.paperId }, 'paper PDF not made');
      return null;
    }
  }
}

const paperWords = async () => bomPaperWords((await createTranslator(PAPER_LANGUAGE)).t);
