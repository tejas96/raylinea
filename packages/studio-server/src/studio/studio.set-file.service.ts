import { Inject, Injectable } from '@nestjs/common';
import { FileDocumentService, FileService } from '@raylinea/server/file';
import { addPages, type PdfPart } from '@raylinea/server/pdf-pages';
import { stepCannotSucceed } from '@raylinea/server/temporal/temporal.activity-host';
import { whyRunFailed } from '@raylinea/server/temporal/temporal.gateway';
import { PDFDocument } from 'pdf-lib';
import { isPaperOf, type StoredPaper, StudioPaperRepository } from './studio.paper.repository';

const PDF = 'application/pdf';
const UNREADABLE = 'paper_unreadable';

/** The paper whose file would not open as its set was joined; `null`: that is not why it failed. */
export function unreadablePaperOf(error: unknown): string | null {
  const failed = whyRunFailed(error);
  return failed?.why === UNREADABLE ? failed.id : null;
}

/** The one PDF of a set: those of its papers, one behind the other, each page in its own size. */
@Injectable()
export class StudioSetFileService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperRepository) private readonly papers: StudioPaperRepository,
    @Inject(FileService) private readonly files: FileService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  /**
   * For a workflow step only: it reads whole files. A paper that does not open fails the step for good, and is named
   * (`unreadablePaperOf`): no set goes out with one missing.
   */
  async joined(tenantId: string, set: StoredPaper<'set'>, now: number): Promise<string> {
    const papers = await this.papers.ofDesign(tenantId, set.designId, set.content.papers);
    const pdf = await PDFDocument.create();
    for (const paper of papers) {
      const part = await this.partOf(tenantId, paper);
      await addPages(pdf, part).catch((error: unknown) => {
        throw stepCannotSucceed(`paper ${paper.id} of set ${set.id} cannot be read: ${error}`, {
          ...{ why: UNREADABLE, id: paper.id },
        });
      });
    }
    return this.documents.keep({
      ...{ tenantId, subjectKind: 'design_paper', subjectRef: set.id },
      ...{ contentType: PDF, bytes: await pdf.save(), now },
    });
  }

  /** A certificate that was signed on paper goes as it was signed. */
  private async partOf(tenantId: string, paper: StoredPaper): Promise<PdfPart> {
    const signed = isPaperOf(paper, 'roof') ? paper.content.signedFileId : null;
    if (signed !== null) return this.files.readStored(tenantId, signed, 'design');
    const bytes = await this.documents.readKept(tenantId, 'design_paper', paper.id);
    if (bytes === null) throw stepCannotSucceed(`paper ${paper.id} of a set is not printed`);
    return { contentType: PDF, bytes };
  }
}
