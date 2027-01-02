import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  BomRead,
  DesignFileAsk,
  DesignSigns,
  DesignSizeWire,
  DesignStage,
  ListedDesignWire,
  PaperFile,
} from '@raylinea/contracts';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { type CountedDesign, proposedOf } from '@raylinea/domain/studio-kernel';
import { bomBoughtOf, bomFiguresOf, createTranslator } from '@raylinea/i18n';
import type { Reader } from '@raylinea/server/auth/reader';
import { SettingsService } from '../settings/settings.public';
import { StudioBasisPaperService } from './studio.basis-paper.service';
import { StudioBomPaperFilesService } from './studio.bom-paper-files.service';
import { StudioDesignProgramsService } from './studio.design-programs.service';
import { StudioDesignSignService } from './studio.design-sign.service';
import { StudioDesignStageService } from './studio.design-stage.service';
import { StudioDrawingsPaperService } from './studio.drawings-paper.service';
import { StudioEnergyPaperService } from './studio.energy-paper.service';
import {
  type KeptVersion,
  type MadePaper,
  StudioForProductRepository,
} from './studio.for-product.repository';
import { StudioHandoverPaperService } from './studio.handover-paper.service';
import type { DesignPaperKind } from './studio.paper.repository';
import { StudioPaperService } from './studio.paper.service';
import { StudioPaperSetService } from './studio.paper-set.service';
import { StudioRoofPaperService } from './studio.roof-paper.service';
import { StudioService } from './studio.service';

/** A design of a deal, with where its signs and its drawings stand. */
export interface DesignStands {
  readonly design: ListedDesignWire;
  readonly signs: DesignSigns;
  readonly stage: DesignStage;
}

/** The same with its versions and its papers, and what one version makes and buys. */
export interface DesignWhole extends DesignStands {
  readonly versions: readonly KeptVersion[];
  readonly papers: readonly MadePaper[];
  /** `null`: no version was kept yet. */
  readonly version: {
    readonly version: number;
    readonly size: DesignSizeWire | null;
    readonly energy: { readonly yearKwh: number; readonly monthsKwh: number[] | null } | null;
    readonly bom: BomRead;
  } | null;
}

/** What a product reads of the designs of its deals. It asks nobody's right beside the reader's reach: its caller did. */
@Injectable()
export class StudioForProductService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioForProductRepository) private readonly rows: StudioForProductRepository,
    @Inject(StudioService) private readonly designs: StudioService,
    @Inject(StudioDesignSignService) private readonly signs: StudioDesignSignService,
    @Inject(StudioDesignStageService) private readonly stages: StudioDesignStageService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioBomPaperFilesService) private readonly bom: StudioBomPaperFilesService,
    @Inject(StudioDrawingsPaperService) private readonly drawings: StudioDrawingsPaperService,
    @Inject(StudioDesignProgramsService) private readonly programs: StudioDesignProgramsService,
    @Inject(StudioEnergyPaperService) private readonly energy: StudioEnergyPaperService,
    @Inject(StudioBasisPaperService) private readonly basis: StudioBasisPaperService,
    @Inject(StudioHandoverPaperService) private readonly handover: StudioHandoverPaperService,
    @Inject(StudioRoofPaperService) private readonly roof: StudioRoofPaperService,
    @Inject(StudioPaperSetService) private readonly sets: StudioPaperSetService,
  ) {}

  /** The designs of a deal, the newest change first. One at a time: each reads its whole drawing. */
  async ofDeal(reader: Reader, dealId: string, now: number): Promise<readonly DesignStands[]> {
    const { designs } = await this.designs.designsOf(reader, dealId, now);
    const stand: DesignStands[] = [];
    for (const design of designs) stand.push(await this.standsOf(reader, design));
    return stand;
  }

  /** One design of a deal; `version`: the one whose BOM and energy it gives, else the newest. */
  async one(
    reader: Reader,
    dealId: string,
    designId: string,
    { version: asked, now }: { readonly version: number | undefined; readonly now: number },
  ): Promise<DesignWhole> {
    const { designs } = await this.designs.designsOf(reader, dealId, now);
    const design = designs.find(({ id }) => id === designId);
    if (design === undefined) throw noDesign();
    const { tenantId } = reader;
    const [stands, versions, papers] = await Promise.all([
      this.standsOf(reader, design),
      this.rows.versionsOf(tenantId, designId),
      this.rows.papersOf(tenantId, designId),
    ]);
    const number = asked ?? versions[0]?.version ?? null;
    const version = number === null ? null : await this.versionOf(tenantId, designId, number);
    return { ...stands, versions, papers, version };
  }

  /** A file of one paper; `null` while it is made. 404 where the paper has no such file. */
  async file(
    reader: Reader,
    dealId: string,
    designId: string,
    paperId: string,
    ask: DesignFileAsk,
  ): Promise<PaperFile | null> {
    if (!(await this.rows.isOfDeal(reader.tenantId, dealId, designId))) throw noDesign();
    const { kind } = await this.papers.found(reader.tenantId, designId, paperId);
    const of = [reader, designId, paperId] as const;
    if (ask.as === 'pdf') return this.pdf(kind, of);
    if (kind === 'bom' && ask.as === 'excel') return this.bom.excel(...of);
    if (kind === 'drawings') {
      if (ask.as === 'dxf') return this.drawings.dxf(...of);
      if (ask.sheet !== undefined) return this.drawings.sheetPng(...of, ask.sheet);
      if (ask.name !== undefined) return this.programs.file(...of, ask.name);
    }
    throw new NotFoundException('This paper has no such file.');
  }

  private pdf(kind: DesignPaperKind, of: readonly [Reader, string, string]) {
    const made: Readonly<Record<DesignPaperKind, () => Promise<PaperFile | null>>> = {
      bom: () => this.bom.pdf(...of),
      drawings: () => this.drawings.pdf(...of),
      energy: () => this.energy.pdf(...of),
      basis: () => this.basis.pdf(...of),
      handover: () => this.handover.pdf(...of),
      roof: () => this.roof.file(...of),
      set: () => this.sets.pdf(...of),
    };
    return made[kind]();
  }

  private async standsOf(reader: Reader, design: ListedDesignWire): Promise<DesignStands> {
    const [signs, stage] = await Promise.all([
      this.signs.read(reader, design.id),
      this.stages.read(reader, design.id),
    ]);
    return { design, signs, stage };
  }

  private async versionOf(tenantId: string, designId: string, number: number) {
    const kept = await this.rows.version(tenantId, designId, number);
    if (kept === null) throw new NotFoundException('No such version of the design.');
    const { document, count } = kept;
    // The kinds of a line are the device's: one of a later release is a line with no part of its own here.
    const proposed = proposedOf(document, count as CountedDesign);
    const { energy } = count;
    return {
      version: number,
      size: proposed && { capacityKw: proposed.capacityKw, panels: proposed.panels },
      energy: energy && { yearKwh: energy.kwh, monthsKwh: energy.months },
      bom: proposed === null ? [] : await this.bought(tenantId, proposed.bom),
    };
  }

  private async bought(tenantId: string, bom: Parameters<typeof bomBoughtOf>[2]): Promise<BomRead> {
    const { formats } = await this.settings.packOf(tenantId);
    const { t } = await createTranslator(PAPER_LANGUAGE);
    return bomBoughtOf(t, bomFiguresOf(formats, PAPER_LANGUAGE), bom);
  }
}

const noDesign = () => new NotFoundException('No such design.');
