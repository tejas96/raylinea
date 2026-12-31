import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { DesignStage, DesignStageWrite, SiteChangesWrite } from '@raylinea/contracts';
import {
  DRAWING_CODES,
  type DrawingCode,
  holdsOutright,
  type MarketPack,
  roofFactsOf,
} from '@raylinea/domain';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { SettingsService } from '../settings/settings.public';
import { SIGN } from './studio.design-read.repository';
import { type StageToKeep, StudioDesignStageRepository } from './studio.design-stage.repository';
import { StudioRepository } from './studio.repository';
import { StudioWeatherService } from './studio.weather.service';

/**
 * What the drawings of a design are for. Whoever reaches the design reads it; whoever may sign designs says it, and
 * writes the changes on the site that the design cannot show.
 */
@Injectable()
export class StudioDesignStageService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDesignStageRepository) private readonly stages: StudioDesignStageRepository,
    @Inject(StudioWeatherService) private readonly weather: StudioWeatherService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async read(reader: LeadReader, designId: string): Promise<DesignStage> {
    await this.reached(reader, designId);
    const { formats } = await this.settings.packOf(reader.tenantId);
    return this.readOf(reader, designId, formats);
  }

  async say(
    reader: LeadReader,
    designId: string,
    write: DesignStageWrite,
    act: Act,
  ): Promise<DesignStage> {
    await this.mayWrite(reader, designId);
    const pack = await this.settings.packOf(reader.tenantId);
    const { stage, seen } = write;
    if (write.stage !== 'construction' || write.now === undefined) {
      return this.kept(reader, designId, { is: 'stage', seen, stage }, pack.formats, act);
    }
    const { version: saved, counted: count, site: seenSite } = write.now;
    const construction = {
      ...{ saved, seenSite, count, packVersion: pack.version },
      weather: await this.weather.weather(reader, designId),
      roofs: roofFactsOf(pack.formats),
    };
    const said = { is: 'construction', seen, construction } as const;
    return this.kept(reader, designId, said, pack.formats, act);
  }

  async siteChanges(
    reader: LeadReader,
    designId: string,
    { seen, changes: sent }: SiteChangesWrite,
    act: Act,
  ): Promise<DesignStage> {
    await this.mayWrite(reader, designId);
    const changes = sent.map(({ text, codes }) => ({ text, codes: codesKnown(codes) }));
    const { formats } = await this.settings.packOf(reader.tenantId);
    return this.kept(reader, designId, { is: 'changes', seen, changes }, formats, act);
  }

  private async reached(reader: LeadReader, designId: string): Promise<void> {
    if ((await this.designs.factsOf(reader, designId)) === null) throw noDesign();
  }

  private async mayWrite(reader: LeadReader, designId: string): Promise<void> {
    await this.reached(reader, designId);
    if (!holdsOutright(reader.roles, SIGN)) {
      throw new ForbiddenException('Your role does not say what the drawings of a design are for.');
    }
  }

  private async kept(
    reader: LeadReader,
    designId: string,
    said: StageToKeep,
    formats: MarketPack['formats'],
    act: Act,
  ): Promise<DesignStage> {
    const kept = await this.stages.keep(reader.tenantId, designId, said, act);
    if (kept === null) throw noDesign();
    if (!kept) {
      throw new ConflictException('The design or its drawings changed since this person looked.');
    }
    return this.readOf(reader, designId, formats);
  }

  private async readOf(
    { tenantId, roles }: LeadReader,
    designId: string,
    formats: MarketPack['formats'],
  ): Promise<DesignStage> {
    const {
      saved: version,
      asVersion,
      line,
      changed,
    } = await this.stages.read(tenantId, designId, roofFactsOf(formats));
    const mayChange = holdsOutright(roles, SIGN);
    if (line === null) {
      const said = { line, stage: 'approval' as const, construction: null, changes: [] };
      return { version, asVersion, ...said, mayChange };
    }
    const { id, stage, by, construction, changes } = line;
    return {
      ...{ version, asVersion, line: { id, by }, stage, mayChange },
      construction: construction && {
        ...{ version: construction.version, at: construction.at.toISOString(), changed },
      },
      changes: changes.map(({ text, codes }) => ({ text, codes: [...codes] })),
    };
  }
}

const noDesign = () => new NotFoundException('No such design.');

/** Each drawing once. The wire takes any text for one; a drawing that this release does not know is not written. */
function codesKnown(codes: readonly string[]): readonly DrawingCode[] {
  const known = DRAWING_CODES.filter((code) => codes.includes(code));
  if (known.length < new Set(codes).size) throw new BadRequestException('No such drawing.');
  return known;
}
