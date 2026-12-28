import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { BomPaper, PaperFile } from '@raylinea/contracts';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { bomPaperWords, createTranslator } from '@raylinea/i18n';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService, FileService } from '../file/file.public';
import { SettingsService } from '../settings/settings.public';
import { bomPaperWorkbook, type PaperLogo } from './internal/bom-paper.xlsx';
import { StudioBomPaperService } from './studio.bom-paper.service';
import type { StoredPaper } from './studio.paper.repository';
import { StudioPaperFilesService } from './studio.paper-files.service';

const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const excelOf = (tenantId: string, paperId: string) =>
  ({ tenantId, subjectKind: 'design_paper_excel', subjectRef: paperId }) as const;

/** The two files of a BOM paper: its PDF as every paper's, and its Excel, written here the first time a person asks. */
@Injectable()
export class StudioBomPaperFilesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioBomPaperService) private readonly papers: StudioBomPaperService,
    @Inject(StudioPaperFilesService) private readonly paperFiles: StudioPaperFilesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileService) private readonly files: FileService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  /** `null` while it is printed. */
  async pdf(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const paper = await this.papers.readable(reader, designId, paperId);
    return this.paperFiles.pdf(reader.tenantId, paper);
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
    return this.paperFiles.link(tenantId, paper, kept, EXCEL);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<BomPaper | null> {
    const found = await this.paperFiles.granted('bom', paperId, grant, now);
    return found && this.papers.drawn(found.tenantId, found.paper);
  }

  private async workbook(tenantId: string, { content }: StoredPaper<'bom'>): Promise<Uint8Array> {
    const { formats } = await this.settings.packOf(tenantId);
    const logo = await this.logoOf(tenantId, content.company.logoFileId);
    const { t } = await createTranslator(PAPER_LANGUAGE);
    return bomPaperWorkbook(content, logo, bomPaperWords(t), formats);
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
}
