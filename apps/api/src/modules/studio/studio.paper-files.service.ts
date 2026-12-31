import { Inject, Injectable } from '@nestjs/common';
import type { FileContentType, PaperFile } from '@raylinea/contracts';
import {
  type DesignPaperStepInput,
  type DesignPaperStepResult,
  type DesignSheetStepInput,
  designPaperWorkflow,
  designSheetWorkflow,
  type PrintedDocument,
  type PrintKind,
  type RecordToPrint,
} from '@raylinea/contracts/workflows';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import {
  bomPaperWords,
  createTranslator,
  drawingsPaperWords,
  energyPaperWords,
  roofPaperWords,
} from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import { copyOfPrintGrant } from '../../common/auth/print-grant';
import { fileNames } from '../../common/file-names';
import { stepCannotSucceed } from '../../common/temporal/temporal.activity-host';
import { isFailedRun, TemporalGateway } from '../../common/temporal/temporal.gateway';
import { ENV } from '../../config/env';
import { FileDocumentService, fileNameOf } from '../file/file.public';
import type { SheetName } from './studio.drawings-paper.repository';
import {
  type DesignPaperKind,
  isPaperOf,
  type StoredPaper,
  StudioPaperRepository,
} from './studio.paper.repository';
import { StudioPaperPrintAdminRepository } from './studio.paper-print.admin.repository';

const PDF = 'application/pdf';
const PNG = 'image/png';

/** The web's page that draws each kind. */
const PRINTS: Readonly<Record<DesignPaperKind, PrintKind>> = {
  bom: 'paper',
  energy: 'energy',
  drawings: 'drawings',
  roof: 'roof',
};

/** What is printed of a paper: all of it, as a PDF, or one sheet of its drawings, as a picture. */
type PrintStep = DesignPaperStepInput | DesignSheetStepInput;

const SHEET_COPY = /^sheet-(\d+)$/;
const fileOf = ({ tenantId, paperId, ...of }: PrintStep) => {
  const paper = { tenantId, subjectKind: 'design_paper', subjectRef: paperId } as const;
  return 'sheet' in of
    ? ({ of: { ...paper, copy: `sheet-${of.sheet}` }, type: PNG } as const)
    : ({ of: { ...paper, copy: null }, type: PDF } as const);
};

async function titleOf(paper: StoredPaper): Promise<string> {
  const { t } = await createTranslator(PAPER_LANGUAGE);
  switch (paper.kind) {
    case 'bom':
      return bomPaperWords(t).title(paper.content);
    case 'energy':
      return energyPaperWords(t).title;
    case 'drawings':
      return drawingsPaperWords(t).title;
    case 'roof':
      return roofPaperWords(t).titleOf(paper.content.house);
  }
}

/**
 * A paper's PDF, whatever it is of, and the picture of one sheet of drawings: each made the first time a person asks,
 * and then kept. The worker prints both from the web's own page, which reads the stored paper, and of drawings the set
 * of sheets that it names.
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

  /** The picture of its sheet `sheet`, from 1; `null` while it is made. */
  async picture(
    tenantId: string,
    paper: StoredPaper<'drawings'>,
    { sheet, name }: { readonly sheet: number; readonly name: SheetName },
  ): Promise<PaperFile | null> {
    const step = { tenantId, paperId: paper.id, sheet };
    const kept =
      (await this.documents.kept(tenantId, 'design_paper', paper.id, fileOf(step).of.copy)) ??
      (await this.printed(step));
    return kept === null
      ? null
      : this.link(tenantId, paper, kept, PNG, [name.code, name.part].filter(Boolean).join(', '));
  }

  /**
   * The paper a print grant names, and the one sheet of it that is printed, where it is not all; or `null`: no such
   * paper of this kind, or a grant that does not hold.
   */
  async granted<Kind extends DesignPaperKind>(
    kind: Kind,
    paperId: string,
    grant: string,
    now: number,
  ): Promise<{
    readonly tenantId: string;
    readonly paper: StoredPaper<Kind>;
    readonly sheet: number | null;
  } | null> {
    const copy = copyOfPrintGrant(ENV.AUTH_TOKEN_SECRET, PRINTS[kind], paperId, grant, now);
    if (copy === false) return null;
    const sheet = copy === null ? null : Number(SHEET_COPY.exec(copy)?.[1]);
    const tenantId = await this.owners.tenantOf(paperId);
    if (tenantId === null) return null;
    const paper = await this.papers.find(tenantId, paperId);
    return paper !== null && isPaperOf(paper, kind) ? { tenantId, paper, sheet } : null;
  }

  /** The page to print and where its file is PUT; nothing to print where it is kept. */
  async page(step: PrintStep): Promise<RecordToPrint> {
    const { tenantId, paperId } = step;
    const { of, type } = fileOf(step);
    const kept = await this.documents.kept(tenantId, 'design_paper', paperId, of.copy);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    const paper = await this.papers.find(tenantId, paperId);
    if (paper === null) return null;
    return { kind: 'page', ...(await this.documents.pageToPrint(PRINTS[paper.kind], of, type)) };
  }

  /** A store without what was printed fails the step for good: only a new print can cure it. */
  async keep(step: PrintStep & PrintedDocument, now: number): Promise<DesignPaperStepResult> {
    const { byteSize, checksumSha256 } = step;
    const { of, type } = fileOf(step);
    const fileId = await this.documents.keepPut({
      ...of,
      ...{ byteSize, checksumSha256, contentType: type, now },
    });
    if (fileId === null) {
      throw stepCannotSucceed(`paper ${step.paperId}'s ${type} is not in the store as printed`);
    }
    return { fileId };
  }

  /** The address of a kept file of a paper, and the name it is saved under; `part`: what of the paper it is. */
  async link(
    tenantId: string,
    paper: StoredPaper,
    fileId: string,
    type: FileContentType,
    part?: string,
  ): Promise<PaperFile | null> {
    const { design, project } = paper.content;
    const title = [await titleOf(paper), part].filter(Boolean).join(' ');
    const name = (await fileNames()).paper(title, design, project);
    const at = await this.documents.signedDownload(tenantId, fileId, name, Date.now());
    return at === null ? null : { ...at, name: fileNameOf(name, type), type };
  }

  /**
   * Waited for while a person is looking; null where it is not there in time. A print that failed is told, not
   * waited for: the next ask starts a new one.
   */
  private async printed(step: PrintStep): Promise<string | null> {
    try {
      const made =
        'sheet' in step
          ? await this.temporal.resultWhileAPersonWaits(designSheetWorkflow, step)
          : await this.temporal.resultWhileAPersonWaits(designPaperWorkflow, step);
      return made?.fileId ?? null;
    } catch (error) {
      if (isFailedRun(error)) {
        this.logger.error({ err: error, ...step }, 'the file of a paper failed');
        throw error;
      }
      // The paper stands: a printer out of reach only delays its file.
      this.logger.warn({ err: error, ...step }, 'the file of a paper is not made');
      return null;
    }
  }
}
