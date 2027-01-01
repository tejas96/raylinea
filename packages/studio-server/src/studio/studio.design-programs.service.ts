import { HttpException, HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { PaperFile } from '@raylinea/contracts';
import { PAPER_LANGUAGE, PROGRAM_FILES, type ProgramFile, roofFactsOf } from '@raylinea/domain';
import type { PvsystFile } from '@raylinea/domain/studio-kernel';
import {
  createTranslator,
  drawingsPaperWords,
  programTitle,
  type Translator,
} from '@raylinea/i18n';
import { type Reader } from '@raylinea/server/auth/reader';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { FileDocumentService, fileNameOf } from '@raylinea/server/file';
import { fileNames } from '@raylinea/server/file-names';
import { PinoLogger } from 'nestjs-pino';
import { SettingsService } from '../settings/settings.public';
import {
  type Program,
  type ProgramOf,
  programCopyOf,
  programsMadeOf,
  programTypeOf,
  pvsystMadeOf,
} from './internal/program-files';
import { type ZipEntry, zipOf } from './internal/zip-encode';
import { StudioDesignProgramsRepository } from './studio.design-programs.repository';
import { StudioDrawingsPaperService } from './studio.drawings-paper.service';
import type { StoredPaper } from './studio.paper.repository';
import { StudioPaperService } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';

const DXF = 'image/vnd.dxf';
const EACH = PROGRAM_FILES.filter((file): file is Program => file !== 'all' && file !== 'pvsyst');

const entriesOf = (files: readonly PvsystFile[], folder = ''): readonly ZipEntry[] =>
  files.map(({ name, text }) => ({ name: `${folder}${name}`, bytes: Buffer.from(text) }));

/**
 * A design as files for other programs. Each is made of the design that the drawings paper is of, the first time a
 * person asks, and is kept beside the paper's own files.
 */
@Injectable()
export class StudioDesignProgramsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioDesignProgramsRepository) private readonly rows: StudioDesignProgramsRepository,
    @Inject(StudioDrawingsPaperService) private readonly drawings: StudioDrawingsPaperService,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  async file(
    reader: Reader,
    designId: string,
    paperId: string,
    file: ProgramFile,
  ): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId, 'drawings');
    try {
      const { t } = await createTranslator(PAPER_LANGUAGE);
      const type = programTypeOf(file);
      const of = await this.madeOf(tenantId, paper);
      const kept = await this.documents.keepOnce({
        ...{ tenantId, subjectKind: 'design_paper', subjectRef: paperId, contentType: type },
        copy: programCopyOf(file, of.on.document),
        make: () => this.bytesOf(t, tenantId, paper, of, file),
      });
      return await this.files.linkAs(tenantId, paper, kept, { type, title: programTitle(t, file) });
    } catch (error) {
      // A person is told only that it failed: the log says of which design, and why. A refusal says it itself.
      if (!(error instanceof HttpException && error.getStatus() < HttpStatus.INTERNAL_SERVER_ERROR))
        this.logger.error(
          { err: error, designId, paperId, file },
          'a file of a design is not made',
        );
      throw error;
    }
  }

  private async madeOf(tenantId: string, paper: StoredPaper<'drawings'>): Promise<ProgramOf> {
    const { formats } = await this.settings.packOf(tenantId);
    const on = await this.rows.designOf(tenantId, paper, roofFactsOf(formats));
    if (on === null) throw new Error('the version of a drawings paper is not there');
    const { design, issue, day } = paper.content;
    // The number and the day that the drawings say: a version that differs in its BOM alone has the drawings of the
    // one before, and two who ask at once make the same bytes.
    return { on, formats, number: design, version: issue.version, madeAt: new Date(day) };
  }

  private async bytesOf(
    t: Translator['t'],
    tenantId: string,
    paper: StoredPaper<'drawings'>,
    of: ProgramOf,
    file: ProgramFile,
  ): Promise<Uint8Array> {
    if (file === 'all') return this.zipped(t, tenantId, paper, of);
    if (file === 'pvsyst') return this.forPvsyst(t, of);
    const bytes = programsMadeOf(t, of, [file]).get(file) ?? null;
    if (bytes === null) throw new NotFoundException('The design has nothing for this program.');
    return bytes;
  }

  private forPvsyst(t: Translator['t'], of: ProgramOf): Promise<Uint8Array> {
    const made = pvsystMadeOf(t, of);
    if (made.kind === 'nothing') throw new NotFoundException('The design has nothing for PVsyst.');
    if (made.kind === 'missing')
      throw new ContractException(
        'DOMAIN_RULE_VIOLATION',
        `PVsyst wants ${made.numbers} more numbers of the panels and the inverters.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    return zipOf(entriesOf(made.files), of.madeAt);
  }

  /** Every file that the design has, each under its own name; those for PVsyst in a folder, once no number is missing. */
  private async zipped(
    t: Translator['t'],
    tenantId: string,
    paper: StoredPaper<'drawings'>,
    of: ProgramOf,
  ): Promise<Uint8Array> {
    const names = await fileNames();
    const { design, project, reader } = paper.content;
    const nameOf = (title: string, type: Parameters<typeof fileNameOf>[1]): string =>
      fileNameOf(names.paper(title, design, project), type);
    const drawn: ZipEntry = {
      name: nameOf(drawingsPaperWords(t).titleFor(reader), DXF),
      bytes: await this.drawings.cadFile(tenantId, paper),
    };
    const made = [...programsMadeOf(t, of, EACH)].flatMap(([file, bytes]): ZipEntry[] =>
      bytes === null ? [] : [{ name: nameOf(programTitle(t, file), programTypeOf(file)), bytes }],
    );
    const pvsyst = pvsystMadeOf(t, of);
    const folder =
      pvsyst.kind === 'made' ? entriesOf(pvsyst.files, `${programTitle(t, 'pvsyst')}/`) : [];
    return zipOf([drawn, ...made, ...folder], of.madeAt);
  }
}
