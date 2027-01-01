import { Inject, Injectable } from '@nestjs/common';
import type {
  EnergyPaper,
  EnergyPaperAnswer,
  EnergyPaperWrite,
  PaperFile,
} from '@raylinea/contracts';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import {
  ProposalsFromDesignService,
  ProposalsPicturesService,
} from '../proposals/proposals.public';
import { SettingsService } from '../settings/settings.public';
import { energyPaperContentOf } from './internal/energy-paper';
import { type EnergyPaperOf, StudioEnergyPaperRepository } from './studio.energy-paper.repository';
import type { StoredPaper } from './studio.paper.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';

/**
 * A design's year on paper. The device says the figures as its window shows them; the server says whose paper it
 * is and of which version of the design, and adds the page of the shade from the pictures that this version keeps.
 */
@Injectable()
export class StudioEnergyPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioEnergyPaperRepository) private readonly rows: StudioEnergyPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(ProposalsFromDesignService) private readonly proposals: ProposalsFromDesignService,
    @Inject(ProposalsPicturesService) private readonly pictures: ProposalsPicturesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  /**
   * The same figures of one version with the same page of the shade, made again by the same person that day, are the same
   * paper. A version with no pictures of its shade asks the reader for them first, where they may keep them: with the
   * right to make a proposal, and with the design's deal in their reach. It goes without for everyone else.
   */
  async make(
    reader: Reader,
    designId: string,
    write: EnergyPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<EnergyPaperAnswer> {
    const { tenantId } = reader;
    const { version: saved, site: seenSite, counted: count, withoutShade } = write;
    const design = await this.papers.reached(reader, designId);
    await this.papers.holdToSave(reader, designId, saved);
    const { pack, inForce } = await this.settings.forProposals(tenantId);
    const { formats } = pack;
    const { brandColour } = inForce.branding.value;
    const [head, beside, mayPicture] = await Promise.all([
      this.papers.headOf(tenantId, design, { madeBy, now: act.now, formats }),
      this.papers.keptBeside(reader, designId, pack),
      this.proposals.mayPicture(reader, act.now),
    ]);
    const kept = await this.rows.keep(
      tenantId,
      {
        version: { designId, saved, seenSite, count, ...beside },
        waitsForShade: mayPicture && design.mayOpenDeal && !withoutShade,
        contentOf: (of: EnergyPaperOf) => energyPaperContentOf(write, { ...head, brandColour }, of),
      },
      act,
    );
    if (kept === null) throw savedSince();
    if (kept.answer === 'shade_wanted') return kept;
    return { answer: 'made', paper: await this.drawn(tenantId, kept) };
  }

  /** `null` while it is printed. */
  async pdf(reader: Reader, designId: string, paperId: string): Promise<PaperFile | null> {
    const paper = await this.papers.readable(reader, designId, paperId, 'energy');
    return this.files.pdf(reader.tenantId, paper);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<EnergyPaper | null> {
    const found = await this.files.granted('energy', paperId, grant, now);
    return found && this.drawn(found.tenantId, found.paper);
  }

  /** The paper as a screen and the printer draw it, its pictures by addresses that open for some minutes. */
  private async drawn(
    tenantId: string,
    { id, content }: Pick<StoredPaper<'energy'>, 'id' | 'content'>,
  ): Promise<EnergyPaper> {
    const { kind: _kind, shade, ...said } = content;
    const [company, pictures] = await Promise.all([
      this.papers.companyShown(tenantId, content.company),
      this.pictures.ofSun(tenantId, shade),
    ]);
    return {
      ...{ ...said, id, company },
      shade: shade && pictures && { facts: shade.facts, pictures, googleMap: shade.googleMap },
    };
  }
}
