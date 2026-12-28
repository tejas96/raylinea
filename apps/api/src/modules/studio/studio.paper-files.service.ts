import { Inject, Injectable } from '@nestjs/common';
import type { FileContentType, PaperFile } from '@raylinea/contracts';
import {
  type DesignPaperStepInput,
  type DesignPaperStepResult,
  designPaperWorkflow,
  type PrintedDocument,
  type PrintKind,
  type RecordToPrint,
} from '@raylinea/contracts/workflows';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { bomPaperWords, createTranslator, energyPaperWords } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import { copyOfPrintGrant } from '../../common/auth/print-grant';
import { fileNames } from '../../common/file-names';
import { stepCannotSucceed } from '../../common/temporal/temporal.activity-host';
import { isFailedRun, TemporalGateway } from '../../common/temporal/temporal.gateway';
import { ENV } from '../../config/env';
import { FileDocumentService, fileNameOf } from '../file/file.public';
import {
  type DesignPaperKind,
  isPaperOf,
  type StoredPaper,
  StudioPaperRepository,
} from './studio.paper.repository';
import { StudioPaperPrintAdminRepository } from './studio.paper-print.admin.repository';

const PDF = 'application/pdf';

/** The web's page that draws each kind. */
const PRINTS: Readonly<Record<DesignPaperKind, PrintKind>> = { bom: 'paper', energy: 'energy' };

const pdfOf = (tenantId: string, paperId: string) =>
  ({ tenantId, subjectKind: 'design_paper', subjectRef: paperId }) as const;

async function titleOf(paper: StoredPaper): Promise<string> {
  const { t } = await createTranslator(PAPER_LANGUAGE);
  switch (paper.kind) {
    case 'bom':
      return bomPaperWords(t).title(paper.content);
    case 'energy':
      return energyPaperWords(t).title;
  }
}

/**
 * A paper's PDF, whatever it is of: made the first time a person asks, and then kept. The worker prints it from
 * the web's own page, which reads the stored paper alone.
 */
@Injectable()
export class StudioPaperFilesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperRepository) private readonly papers: StudioPaperRepository,
    @Inject(StudioPaperPrintAdminRepository)
    private readonly owners: StudioPaperPrintAdminRepository,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** `null` while it is printed: the next ask joins the same run. Whoever asks for it was let in before. */
  async pdf(tenantId: string, paper: StoredPaper): Promise<PaperFile | null> {
    const kept =
      (await this.documents.kept(tenantId, 'design_paper', paper.id)) ??
      (await this.printed({ tenantId, paperId: paper.id }));
    return kept === null ? null : this.link(tenantId, paper, kept, PDF);
  }

  /** The paper a print grant names, or `null`: no such paper of this kind, or a grant that does not hold. */
  async granted<Kind extends DesignPaperKind>(
    kind: Kind,
    paperId: string,
    grant: string,
    now: number,
  ): Promise<{ readonly tenantId: string; readonly paper: StoredPaper<Kind> } | null> {
    const secret = ENV.AUTH_TOKEN_SECRET;
    if (copyOfPrintGrant(secret, PRINTS[kind], paperId, grant, now) === false) return null;
    const tenantId = await this.owners.tenantOf(paperId);
    if (tenantId === null) return null;
    const paper = await this.papers.find(tenantId, paperId);
    return paper !== null && isPaperOf(paper, kind) ? { tenantId, paper } : null;
  }

  /** The page to print and where its PDF is PUT; nothing to print where it is kept. */
  async page({ tenantId, paperId }: DesignPaperStepInput): Promise<RecordToPrint> {
    const kept = await this.documents.kept(tenantId, 'design_paper', paperId);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    const paper = await this.papers.find(tenantId, paperId);
    if (paper === null) return null;
    const page = await this.documents.pageToPrint(PRINTS[paper.kind], pdfOf(tenantId, paperId));
    return { kind: 'page', ...page };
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

  /** The address of a kept file of a paper, and the name it is saved under. */
  async link(
    tenantId: string,
    paper: StoredPaper,
    fileId: string,
    type: FileContentType,
  ): Promise<PaperFile | null> {
    const { design, project } = paper.content;
    const name = (await fileNames()).paper(await titleOf(paper), design, project);
    const at = await this.documents.signedDownload(tenantId, fileId, name, Date.now());
    return at === null ? null : { ...at, name: fileNameOf(name, type), type };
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
      // The paper stands: a printer out of reach only delays its PDF.
      this.logger.warn({ err: error, paperId: input.paperId }, 'paper PDF not made');
      return null;
    }
  }
}
