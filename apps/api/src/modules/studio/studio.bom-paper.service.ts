import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { BomPaper, BomPaperWrite } from '@raylinea/contracts';
import { can, type MarketPack } from '@raylinea/domain';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { SettingsService } from '../settings/settings.public';
import { askOfPaper, type PaperOf, paperContentOf } from './internal/bom-paper';
import { StudioBomCostService } from './studio.bom-cost.service';
import { type BomPaperToKeep, StudioBomPaperRepository } from './studio.bom-paper.repository';
import type { StoredPaper } from './studio.paper.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';

const MANAGE_CATALOG = 'onboarding.manage_catalog';

/**
 * The BOM on paper. The device says the words and the counts as its list shows them; the server says whose
 * paper it is, of which version of the design, and, for a person with the right to money, what it costs. A paper
 * is kept as it was made.
 */
@Injectable()
export class StudioBomPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioBomPaperRepository) private readonly rows: StudioBomPaperRepository,
    @Inject(StudioBomCostService) private readonly costs: StudioBomCostService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  /** The same list of one version with the same signs, made again by the same person on the same day, is the same paper. */
  async make(
    reader: LeadReader,
    designId: string,
    write: BomPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<BomPaper> {
    const { tenantId } = reader;
    const { withRates, version } = write;
    const design = await this.papers.reached(reader, designId);
    holdToRates(reader, withRates);
    await this.papers.holdToSave(reader, designId, version);
    // Without rates no price, tax or supplier is even read.
    const money = withRates
      ? await this.costs.cost(reader, designId, askOfPaper(write), act.now)
      : null;
    const pack = await this.settings.packOf(tenantId);
    const { formats } = pack;
    const head = await this.papers.headOf(tenantId, design, { madeBy, now: act.now, formats });
    const paper = {
      ...{ designId, saved: version, version: await this.versionOf(reader, designId, write, pack) },
      contentOf: (of: PaperOf) => paperContentOf(write, head, money, of),
    };
    const kept = await this.rows.keep(tenantId, paper, act);
    if (kept === null) throw savedSince();
    return this.drawn(tenantId, kept);
  }

  /** A paper for one of its files: the reader reaches its design and, where it holds money, may see that. */
  async readable(
    reader: LeadReader,
    designId: string,
    paperId: string,
  ): Promise<StoredPaper<'bom'>> {
    const paper = await this.papers.readable(reader, designId, paperId, 'bom');
    holdToRates(reader, paper.withRates);
    return paper;
  }

  /** The paper as a screen and the printer draw it. */
  async drawn(
    tenantId: string,
    { id, content }: Pick<StoredPaper<'bom'>, 'id' | 'content'>,
  ): Promise<BomPaper> {
    return { ...content, id, company: await this.papers.companyShown(tenantId, content.company) };
  }

  /** What the version of the paper keeps beside the drawing. */
  private async versionOf(
    reader: LeadReader,
    designId: string,
    { counted, site }: BomPaperWrite,
    pack: MarketPack,
  ): Promise<BomPaperToKeep['version']> {
    if (counted === undefined) return null;
    const beside = await this.papers.keptBeside(reader, designId, pack);
    return { count: counted, seenSite: site, ...beside };
  }
}

/** A paper with what things cost is for a person with the right to money. */
export function holdToRates({ roles }: LeadReader, withRates: boolean): void {
  if (withRates && !can(roles, MANAGE_CATALOG)) {
    throw new ForbiddenException('Your role does not see what things cost.');
  }
}
