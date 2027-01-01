import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateDesign,
  type CreateHeaders,
  type DesignDetail,
  type DesignSet,
  type OpenedDesign,
  type SaveSite,
  studioContract,
} from '@raylinea/contracts';
import { may, roofFactsOf } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { moneyOf } from '@raylinea/server/wire-parts';
import { SettingsService } from '../settings/settings.public';
import { designDetailOf, designWireOf, refusedAct } from './internal/design-wire';
import { StudioDesignHouseService } from './studio.design-house.service';
import { StudioRepository } from './studio.repository';
import { StudioWritesRepository } from './studio.writes.repository';

const DESIGN = 'studio.create_edit_designs' as const;

/**
 * The studio's designs as Raylinea hosts them: made on a deal, read by whoever may read that
 * deal or every design, changed by whoever holds the create-and-edit grant and reaches the deal. The site a design is for is the deal's.
 */
@Injectable()
export class StudioService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioWritesRepository) private readonly writes: StudioWritesRepository,
    @Inject(StudioDesignHouseService) private readonly houses: StudioDesignHouseService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  /** The deal's designs; 404 where the deal is not the reader's to see. */
  async designsOf(reader: Reader, dealId: string, now: number): Promise<DesignSet> {
    const rows = await this.designs.designsOf(reader, dealId);
    if (rows === null) throw new NotFoundException('No such lead.');
    const ids = rows.map(({ id }) => id);
    const lookOf = await this.houses.looksOf(reader.tenantId, ids, now);
    return {
      designs: rows.map((row) => ({ ...designWireOf(row), ...lookOf(row.id) })),
      canDesign: may(reader.rights, DESIGN),
    };
  }

  /** One design opened; 404 where it is not the reader's to read. A change goes through its deal. */
  async detail(reader: Reader, designId: string): Promise<DesignDetail> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const pack = await this.settings.packOf(reader.tenantId);
    return designDetailOf(facts, pack, facts.mayOpenDeal && may(reader.rights, DESIGN));
  }

  /** The deal's next design, or the one an earlier send with the same retry key made. */
  async create(
    reader: Reader,
    dealId: string,
    body: CreateDesign,
    headers: CreateHeaders,
    act: Act,
  ): Promise<DesignDetail> {
    const route = studioContract.create;
    // The stored fingerprint covers the name `leadId`: a retry may cross a release, so it stays.
    const key = creationKeyOf(headers, act.actorUserId, route, { leadId: dealId, ...body });
    const { formats } = await this.settings.packOf(reader.tenantId);
    const facts = roofFactsOf(formats);
    const outcome = await this.writes.create(reader, dealId, body, facts, key, act);
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such lead.');
      case 'copy-not-found':
        throw new NotFoundException('No such design to copy.');
      case 'refused':
        throw refusedAct(outcome.refusal);
      default:
        return this.detail(reader, this.replies.rowOf(outcome, route, reader.tenantId));
    }
  }

  /** The deal's newest design; the first one is made where `mayMake`. */
  async open(reader: Reader, dealId: string, mayMake: boolean, act: Act): Promise<OpenedDesign> {
    const outcome = await this.writes.open(reader, dealId, mayMake, act);
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such deal.');
      case 'not-yours-to-make':
        throw new ForbiddenException('This deal has no design yet.');
      case 'refused':
        throw refusedAct(outcome.refusal);
      case 'opened':
        return { designId: outcome.designId, made: outcome.made };
    }
  }

  /** Site details saved whole, on the deal that holds the site and on the design. */
  async saveSite(
    reader: Reader,
    designId: string,
    body: SaveSite,
    act: Act,
  ): Promise<DesignDetail> {
    const pack = await this.settings.packOf(reader.tenantId);
    const outcome = await this.writes.saveSite(reader, designId, body, moneyOf(pack.formats), act);
    if (outcome.outcome === 'not-found') throw new NotFoundException('No such design.');
    if (outcome.outcome === 'refused') throw refusedAct(outcome.refusal);
    return this.detail(reader, designId);
  }

  /** The recommended mark set or taken off, answered with the deal's designs as they now stand. */
  async recommend(
    reader: Reader,
    designId: string,
    recommended: boolean,
    now: number,
  ): Promise<DesignSet> {
    const dealId = await this.writes.recommend(reader, designId, recommended);
    if (dealId === null) throw new NotFoundException('No such design.');
    return this.designsOf(reader, dealId, now);
  }
}
