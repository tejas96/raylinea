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
  basisPaperWords,
  bomPaperWords,
  createTranslator,
  drawingsPaperWords,
  energyPaperWords,
  handoverPaperWords,
  paperSetWords,
  roofPaperWords,
} from '@raylinea/i18n';
import { copyOfPrintGrant } from '@raylinea/server/auth/print-grant';
import { ENV } from '@raylinea/server/env';
import { FileDocumentService, fileNameOf } from '@raylinea/server/file';
import { fileNames } from '@raylinea/server/file-names';
import { stepCannotSucceed } from '@raylinea/server/temporal/temporal.activity-host';
import { isFailedRun, TemporalGateway } from '@raylinea/server/temporal/temporal.gateway';
import { PinoLogger } from 'nestjs-pino';
import type { SheetName } from './studio.drawings-paper.repository';
import {
  type DesignPaperKind,
  isPaperOf,
  type StoredPaper,
  StudioPaperRepository,
} from './studio.paper.repository';
import { StudioPaperPrintAdminRepository } from './studio.paper-print.admin.repository';
import { StudioSetFileService } from './studio.set-file.service';

const PDF = 'application/pdf';
const PNG = 'image/png';

/** A set is not drawn: its file is those of its papers. */
type DrawnKind = Exclude<DesignPaperKind, 'set'>;
/** The web's page that draws each kind. */
const PRINTS: Readonly<Record<DrawnKind, PrintKind>> = {
  bom: 'paper',
  energy: 'energy',
  drawings: 'drawings',
  basis: 'basis',
  handover: 'handover',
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
      return drawingsPaperWords(t).titleFor(paper.content.reader);
    case 'basis':
      return basisPaperWords(t).title;
    case 'handover':
      return handoverPaperWords(t).titleOf(paper.content.what);
    case 'roof':
      return roofPaperWords(t).titleOf(paper.content.house);
    case 'set':
      return paperSetWords(t).titleFor(paper.content.reader);
  }
}

/**
 * A paper's PDF, whatever it is of, and the picture of one sheet of drawings: each made the first time a person asks,
 * and then kept. The worker prints both from the web's own page, which reads the stored paper, and of drawings the set
 * of sheets that it names. The PDF of a set is joined here, in the step that would have named the page to print.
 */
@Injectable()
export class StudioPaperFilesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperRepository) private readonly papers: StudioPaperRepository,
    @Inject(StudioPaperPrintAdminRepository)
    private readonly owners: StudioPaperPrintAdminRepository,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(StudioSetFileService) private readonly sets: StudioSetFileService,
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** `null` while it is printed: the next ask joins the same run. Whoever asks for it was let in before. */
  async pdf(tenantId: string, paper: StoredPaper): Promise<PaperFile | null> {
    const kept = await this.printedPdf(tenantId, paper.id);
    return kept === null ? null : this.link(tenantId, paper, kept, PDF);
  }

  /**
   * The file that a paper goes into a set with: the certificate that was signed on paper, or its PDF; `null` while that
   * is printed.
   */
  async made(tenantId: string, paper: StoredPaper): Promise<string | null> {
    const signed = isPaperOf(paper, 'roof') ? paper.content.signedFileId : null;
    return signed ?? this.printedPdf(tenantId, paper.id);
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
  async granted<Kind extends DrawnKind>(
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

  /** The page to print and where its file is PUT; nothing to print where it is kept, or joined here. */
  async page(step: PrintStep): Promise<RecordToPrint> {
    const { tenantId, paperId } = step;
    const { of, type } = fileOf(step);
    const kept = await this.documents.kept(tenantId, 'design_paper', paperId, of.copy);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    const paper = await this.papers.find(tenantId, paperId);
    if (paper === null) return null;
    if (isPaperOf(paper, 'set')) {
      return { kind: 'kept', fileId: await this.sets.joined(tenantId, paper, Date.now()) };
    }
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
    const title = [await titleOf(paper), part].filter(Boolean).join(' ');
    return this.linkAs(tenantId, paper, fileId, { type, title });
  }

  /** The same for a file that is no page of the paper: `title` says what it is. */
  async linkAs(
    tenantId: string,
    { content: { design, project } }: StoredPaper,
    fileId: string,
    { type, title }: { readonly type: FileContentType; readonly title: string },
  ): Promise<PaperFile | null> {
    const name = (await fileNames()).paper(title, design, project);
    const at = await this.documents.signedDownload(tenantId, fileId, name, Date.now());
    return at === null ? null : { ...at, name: fileNameOf(name, type), type };
  }

  private async printedPdf(tenantId: string, paperId: string): Promise<string | null> {
    const kept = await this.documents.kept(tenantId, 'design_paper', paperId);
    return kept ?? this.printed({ tenantId, paperId });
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
