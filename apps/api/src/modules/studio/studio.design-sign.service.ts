import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DESIGN_SIGN_REFUSED,
  type DesignSigns,
  type DesignSignWrite,
  designSignRefusedEnvelope,
  type SignAskWrite,
  studioDocumentSchema,
  type VersionDrawing,
} from '@raylinea/contracts';
import {
  type DesignSignRefusal,
  hasToSign,
  holdsOutright,
  localDate,
  type MarketPack,
  PAPER_CONTENT_TYPES,
  roofFactsOf,
} from '@raylinea/domain';
import { designReturnedNotice, designSignAskedNotice } from '@raylinea/i18n';
import type { Act } from '../../common/auth/session-context';
import { refusalWithFacts } from '../../common/errors/contract-exception';
import type { LeadReader } from '../crm/crm.public';
import { FileService } from '../file/file.public';
import {
  type NoticeWords,
  NotificationPushService,
  renderedInEveryLanguage,
} from '../notification/notification.public';
import { SettingsService } from '../settings/settings.public';
import { signStandWireOf } from './internal/design-signs';
import { SIGN } from './studio.design-read.repository';
import {
  type SignKept,
  type SignNotice,
  type SignToKeep,
  StudioDesignSignRepository,
} from './studio.design-sign.repository';
import { StudioDocumentRepository } from './studio.document.repository';
import { type DesignFacts, StudioRepository } from './studio.repository';
import { StudioSignPapersService } from './studio.sign-papers.service';
import { StudioWeatherService } from './studio.weather.service';

type Looked = Exclude<DesignSignWrite, { decision: 'taken_back' }>;

const refused = (refusal: DesignSignRefusal) =>
  refusalWithFacts(designSignRefusedEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    code: DESIGN_SIGN_REFUSED,
    message: 'This sign cannot be kept as it was sent.',
    facts: { refusal },
  });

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
    @Inject(FileService) private readonly files: FileService,
    @Inject(NotificationPushService) private readonly push: NotificationPushService,
  ) {}

  async read(reader: LeadReader, designId: string): Promise<DesignSigns> {
    await this.reached(reader, designId);
    const { formats } = await this.settings.packOf(reader.tenantId);
    return this.readOf(reader, designId, formats);
  }

  async sign(
    reader: LeadReader,
    engineer: string,
    designId: string,
    write: DesignSignWrite,
    act: Act,
  ): Promise<DesignSigns> {
    const { tenantId } = reader;
    const design = await this.reached(reader, designId);
    if (!holdsOutright(reader.roles, SIGN)) {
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
    if (!hasToSign(write.kind, studioDocumentSchema.parse(drawing?.body))) throw refused('nothing');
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
    reader: LeadReader,
    asker: string,
    designId: string,
    write: SignAskWrite,
    act: Act,
  ): Promise<DesignSigns> {
    const { tenantId } = reader;
    const design = await this.reached(reader, designId);
    const notice = await this.noticeOf(tenantId, (translate) =>
      designSignAskedNotice(translate, namedIn(design), { asker, note: write.note }),
    );
    await this.kept(tenantId, this.signs.ask(tenantId, designId, { ...write, notice }, act), act);
    return this.read(reader, designId);
  }

  async versionDrawing(
    reader: LeadReader,
    designId: string,
    number: number,
  ): Promise<VersionDrawing> {
    await this.reached(reader, designId);
    const body = await this.signs.drawingOf(reader.tenantId, designId, number);
    if (body === null) throw new NotFoundException('No such version.');
    return { number, document: studioDocumentSchema.parse(body) };
  }

  private async reached(reader: LeadReader, designId: string): Promise<DesignFacts> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw noDesign();
    return facts;
  }

  private async readOf(
    { tenantId, actorId, roles }: LeadReader,
    designId: string,
    formats: MarketPack['formats'],
  ): Promise<DesignSigns> {
    const read = await this.signs.read(tenantId, designId, actorId, roofFactsOf(formats));
    const { steel, electric } = read.signs;
    return {
      version: read.saved,
      signs: { steel: signStandWireOf(steel), electric: signStandWireOf(electric) },
      ask: read.ask,
      maySign: holdsOutright(roles, SIGN),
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
      const notice = await this.noticeOf(tenantId, (translate) =>
        designReturnedNotice(translate, namedIn(design), { engineer, note }),
      );
      return { decision, sentTo, notice };
    }
    if (write.signer.day > localDate(act.now, formats.timeZone)) throw refused('day');
    const { paperFileId, kind, seen } = write;
    const { id: designId } = design.design;
    if (paperFileId !== null) await this.holdToPaper(tenantId, designId, paperFileId);
    const of = { design, formats, ask: { designId, ...version } };
    const papers = await this.papers.drawnFor(tenantId, { kind, seen }, of, act);
    if (papers === 'changed') throw savedSince();
    if (papers === 'nothing') throw refused('nothing');
    return { decision, paperFileId, papers };
  }

  /** The signed paper is a confirmed file of this very design, and one a person can open. */
  private async holdToPaper(tenantId: string, designId: string, fileId: string): Promise<void> {
    const stored = await this.files
      .confirmed(tenantId, fileId, 'design')
      .catch((error: unknown) => {
        // Not there, of another kind, or never uploaded.
        if (error instanceof HttpException) return null;
        throw error;
      });
    const paper = PAPER_CONTENT_TYPES.some((type) => type === stored?.contentType);
    if (stored?.subjectRef !== designId || !paper) {
      throw refused('paper');
    }
  }

  private async noticeOf(
    tenantId: string,
    render: Parameters<typeof renderedInEveryLanguage>[0],
  ): Promise<SignNotice> {
    const wordsIn = await renderedInEveryLanguage((translate): NoticeWords => render(translate));
    return { wordsIn, quietHours: await this.settings.quietHoursOf(tenantId) };
  }

  /** What a write came to: a refusal as the route declares it, else the pushes it owes. */
  private async kept(tenantId: string, writing: Promise<SignKept>, act: Act): Promise<void> {
    const kept = await writing;
    if (kept.outcome === 'gone') throw noDesign();
    if (kept.outcome === 'stale') throw savedSince();
    if (kept.outcome === 'member') throw refused('member');
    if (kept.notified.length > 0) {
      await this.push.deliverAfterCommit(tenantId, kept.notified, new Date(act.now));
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
