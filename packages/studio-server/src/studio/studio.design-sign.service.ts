import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type DesignSigns,
  type DesignSignWrite,
  type SignAskWrite,
  studioDocumentSchema,
  type VersionDrawing,
} from '@raylinea/contracts';
import { hasToSign, localDate, type MarketPack, mayFully, roofFactsOf } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { dealHost } from '../deal/deal.public';
import { SettingsService } from '../settings/settings.public';
import { signStandWireOf } from './internal/design-signs';
import { SIGN } from './studio.design-read.repository';
import {
  type SignKept,
  type SignToKeep,
  StudioDesignSignRepository,
} from './studio.design-sign.repository';
import { StudioDocumentRepository } from './studio.document.repository';
import { type DesignFacts, StudioRepository } from './studio.repository';
import { StudioSignPapersService } from './studio.sign-papers.service';
import { StudioSignedFileService, signRefused } from './studio.signed-file.service';
import { StudioWeatherService } from './studio.weather.service';

type Looked = Exclude<DesignSignWrite, { decision: 'taken_back' }>;

/**
 * The two signs of a design. Whoever reaches the design reads them and asks for one; whoever may approve designs
 * signs, sends back and takes back. The server keeps the version that was looked at and the papers that a sign
 * covers, and says itself if a sign still counts: no device's word is taken for it.
 */
@Injectable()
export class StudioDesignSignService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDocumentRepository) private readonly drawings: StudioDocumentRepository,
    @Inject(StudioDesignSignRepository) private readonly signs: StudioDesignSignRepository,
    @Inject(StudioSignPapersService) private readonly papers: StudioSignPapersService,
    @Inject(StudioWeatherService) private readonly weather: StudioWeatherService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(StudioSignedFileService) private readonly signed: StudioSignedFileService,
  ) {}

  async read(reader: Reader, designId: string): Promise<DesignSigns> {
    await this.reached(reader, designId);
    const { formats } = await this.settings.packOf(reader.tenantId);
    return this.readOf(reader, designId, formats);
  }

  async sign(
    reader: Reader,
    engineer: string,
    designId: string,
    write: DesignSignWrite,
    act: Act,
  ): Promise<DesignSigns> {
    const { tenantId } = reader;
    const design = await this.reached(reader, designId);
    if (!mayFully(reader.rights, SIGN)) {
      throw new ForbiddenException('Your role does not sign designs.');
    }
    const pack = await this.settings.packOf(tenantId);
    if (write.decision === 'taken_back') {
      const { kind, signId } = write;
      await this.kept(
        tenantId,
        this.signs.takeBack(tenantId, designId, { kind, signId }, act),
        act,
      );
      return this.readOf(reader, designId, pack.formats);
    }
    const drawing = await this.drawings.documentOf(reader, designId);
    if ((drawing?.version ?? 0) !== write.version) throw savedSince();
    if (!hasToSign(write.kind, studioDocumentSchema.parse(drawing?.body)))
      throw signRefused('nothing');
    const { version: saved, counted: count, site: seenSite } = write;
    const weather = await this.weather.weather(reader, designId);
    const version: SignToKeep['version'] = {
      ...{ saved, seenSite, count, weather, packVersion: pack.version },
      roofs: roofFactsOf(pack.formats),
    };
    const { formats } = pack;
    const by = await this.decisionOf(tenantId, write, { engineer, design, formats, version }, act);
    const { kind, seen } = write;
    const line: SignToKeep = { ...{ kind, seen, by, version }, said: saidOf(write) };
    await this.kept(tenantId, this.signs.keep(tenantId, designId, line, act), act);
    return this.readOf(reader, designId, pack.formats);
  }

  async ask(
    reader: Reader,
    asker: string,
    designId: string,
    write: SignAskWrite,
    act: Act,
  ): Promise<DesignSigns> {
    const { tenantId } = reader;
    const design = await this.reached(reader, designId);
    const notice = await dealHost().readyNotice(tenantId, {
      ...{ of: 'sign_asked', design: namedIn(design), asker, note: write.note },
    });
    await this.kept(tenantId, this.signs.ask(tenantId, designId, { ...write, notice }, act), act);
    return this.read(reader, designId);
  }

  async versionDrawing(reader: Reader, designId: string, number: number): Promise<VersionDrawing> {
    await this.reached(reader, designId);
    const kept = await this.signs.versionOf(reader.tenantId, designId, number);
    if (kept === null) throw new NotFoundException('No such version.');
    return { number, ...kept };
  }

  private async reached(reader: Reader, designId: string): Promise<DesignFacts> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw noDesign();
    return facts;
  }

  private async readOf(
    { tenantId, actorId, rights }: Reader,
    designId: string,
    formats: MarketPack['formats'],
  ): Promise<DesignSigns> {
    const read = await this.signs.read(tenantId, designId, actorId, roofFactsOf(formats));
    const { steel, electric } = read.signs;
    return {
      version: read.saved,
      signs: { steel: signStandWireOf(steel), electric: signStandWireOf(electric) },
      ask: read.ask,
      maySign: mayFully(rights, SIGN),
      signers: [...read.signers],
      fixers: [...read.fixers],
    };
  }

  /** The decision to keep, once what it names is checked: the day, the signed paper; and the papers it covers. */
  private async decisionOf(
    tenantId: string,
    write: Looked,
    {
      engineer,
      design,
      formats,
      version,
    }: {
      readonly engineer: string;
      readonly design: DesignFacts;
      readonly formats: MarketPack['formats'];
      readonly version: SignToKeep['version'];
    },
    act: Act,
  ): Promise<SignToKeep['by']> {
    const { decision } = write;
    if (decision === 'returned') {
      const { note, sentTo } = write;
      const notice = await dealHost().readyNotice(tenantId, {
        ...{ of: 'design_returned', design: namedIn(design), engineer, note },
      });
      return { decision, sentTo, notice };
    }
    if (write.signer.day > localDate(act.now, formats.timeZone)) throw signRefused('day');
    const { paperFileId, kind, seen, shown, stage } = write;
    const { id: designId } = design.design;
    if (paperFileId !== null) await this.signed.held(tenantId, designId, paperFileId);
    const of = { design, formats, ask: { designId, ...version } };
    const papers = await this.papers.drawnFor(tenantId, { kind, seen, shown, stage }, of, act);
    if (papers === 'changed') throw savedSince();
    if (papers === 'nothing') throw signRefused('nothing');
    return { decision, paperFileId, papers };
  }

  /** What a write came to: a refusal as the route declares it, else what the host still sends. */
  private async kept(tenantId: string, writing: Promise<SignKept>, act: Act): Promise<void> {
    const kept = await writing;
    if (kept.outcome === 'gone') throw noDesign();
    if (kept.outcome === 'stale') throw savedSince();
    if (kept.outcome === 'member') throw signRefused('member');
    if (kept.send.length > 0) {
      await dealHost().sendAfterSave(tenantId, kept.send, new Date(act.now));
    }
  }
}

const noDesign = () => new NotFoundException('No such design.');

const savedSince = () =>
  new ConflictException('The design or its sign changed since this person looked.');

const namedIn = ({ design, customerName }: DesignFacts) => ({
  customer: customerName,
  number: design.ordinal,
});

const saidOf = (write: Looked): SignToKeep['said'] =>
  write.decision === 'approved'
    ? { signer: write.signer, note: null, point: null, ticks: write.ticks }
    : { signer: null, note: write.note, point: write.point, ticks: [] };
