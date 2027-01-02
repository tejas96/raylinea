import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { BasisPaperWrite, PaperHead } from '@raylinea/contracts';
import {
  companyAddress,
  localDate,
  type MarketPack,
  roofFactsOf,
  siteLineOf,
} from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { FileDocumentService } from '@raylinea/server/file';
import { SettingsService } from '../settings/settings.public';
import type { VersionAsk } from './studio.design-version.repository';
import { StudioDocumentRepository } from './studio.document.repository';
import {
  type DesignPaperKind,
  isPaperOf,
  type StoredPaper,
  StudioPaperRepository,
} from './studio.paper.repository';
import { type DesignFacts, StudioRepository } from './studio.repository';
import { StudioWeatherService } from './studio.weather.service';

/** The design as a device looked at it. */
type LookedAt = Pick<BasisPaperWrite, 'version' | 'site' | 'counted'>;

export const savedSince = () =>
  new ConflictException('The design was saved after this paper was counted.');

/** What the papers of a design have in common: who reaches one, whose it is, and which version it is of. */
@Injectable()
export class StudioPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDocumentRepository) private readonly drawings: StudioDocumentRepository,
    @Inject(StudioPaperRepository) private readonly papers: StudioPaperRepository,
    @Inject(StudioWeatherService) private readonly weather: StudioWeatherService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  async reached(reader: Reader, designId: string): Promise<DesignFacts> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    return facts;
  }

  /** A paper is counted on a device: of a design saved since, it would not be the design's. */
  async holdToSave(reader: Reader, designId: string, saved: number): Promise<void> {
    const drawing = await this.drawings.documentOf(reader, designId);
    if ((drawing?.version ?? 0) !== saved) throw savedSince();
  }

  /** What the server says of a paper of this design, made now. */
  async headOf(
    tenantId: string,
    { design, customerName, site }: DesignFacts,
    { madeBy, now, formats }: Pick<MarketPack, 'formats'> & { madeBy: string; now: number },
  ): Promise<PaperHead> {
    const profile = await this.settings.businessProfile(tenantId);
    return {
      day: localDate(now, formats.timeZone),
      madeBy,
      company: {
        name: profile.companyName ?? '',
        address: companyAddress(profile, ', ') || null,
        logoFileId: profile.logoFileId,
      },
      project: customerName,
      site: siteLineOf(site),
      design: design.ordinal,
    };
  }

  /** What the version of a paper keeps beside its drawing and its count. */
  async keptBeside(
    reader: Reader,
    designId: string,
    { version, formats }: MarketPack,
  ): Promise<Pick<VersionAsk, 'weather' | 'packVersion' | 'roofs'>> {
    const weather = await this.weather.weather(reader, designId);
    return { weather, packVersion: version, roofs: roofFactsOf(formats) };
  }

  /**
   * What a paper that the server makes of a design starts from: whose it is, and what its version is asked with. A
   * design that was saved since the device looked is refused.
   */
  async startOf(
    reader: Reader,
    designId: string,
    { version: saved, site: seenSite, counted: count }: LookedAt,
    madeBy: string,
    act: Act,
  ) {
    const { tenantId } = reader;
    const design = await this.reached(reader, designId);
    await this.holdToSave(reader, designId, saved);
    const pack = await this.settings.packOf(tenantId);
    const { formats } = pack;
    const [head, beside] = await Promise.all([
      this.headOf(tenantId, design, { madeBy, now: act.now, formats }),
      this.keptBeside(reader, designId, pack),
    ]);
    const { weather, roofs } = beside;
    return {
      head,
      ask: { designId, saved, seenSite, count, ...beside } satisfies VersionAsk,
      /** The same for its sums. */
      drawn: { design, weather, formats, roofs, installer: head.company.name },
    };
  }

  /** A paper of this kind for one of its files; the reader reaches its design. */
  async readable<Kind extends DesignPaperKind>(
    reader: Reader,
    designId: string,
    paperId: string,
    kind: Kind,
  ): Promise<StoredPaper<Kind>> {
    await this.reached(reader, designId);
    const paper = await this.found(reader.tenantId, designId, paperId);
    if (!isPaperOf(paper, kind)) throw noPaper();
    return paper;
  }

  /** A paper of this design, of any kind. Its caller knows that the reader reaches the design. */
  async found(tenantId: string, designId: string, paperId: string): Promise<StoredPaper> {
    const paper = await this.papers.find(tenantId, paperId);
    if (paper === null || paper.designId !== designId) throw noPaper();
    return paper;
  }

  /** The company as a screen and the printer draw it, its logo by an address that opens for some minutes. */
  async companyShown(tenantId: string, { logoFileId, ...company }: PaperHead['company']) {
    const logo =
      logoFileId === null
        ? null
        : await this.documents.signedDownload(tenantId, logoFileId, null, Date.now());
    return { ...company, logoUrl: logo?.url ?? null };
  }
}

const noPaper = () => new NotFoundException('No such paper.');
