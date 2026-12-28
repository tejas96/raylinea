import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import {
  type BomMoneyWire,
  type DesignProposal,
  type DesignProposalAnswer,
  type DesignProposalWrite,
  studioDocumentSchema,
} from '@raylinea/contracts';
import {
  minorUnitsOfDecimal,
  type ProposalDesign,
  percentToBasisPoints,
  roofFactsOf,
  statedBattery,
} from '@raylinea/domain';
import { designMoneyOf, designPartsOf, type LineCost } from '@raylinea/domain/server';
import {
  BATTERY_PART,
  boughtOf,
  type CountedDesign,
  type ProposedDesign,
  proposedOf,
} from '@raylinea/domain/studio-kernel';
import type { Act } from '../../common/auth/session-context';
import { CatalogPriceBookService, CatalogService } from '../catalog/catalog.public';
import type { LeadReader } from '../crm/crm.public';
import {
  type DesignCompared,
  type ProposalDesigns,
  ProposalDesignsRegistry,
  ProposalsFromDesignService,
} from '../proposals/proposals.public';
import { SettingsService } from '../settings/settings.public';
import { refusedAct } from './internal/design-wire';
import { StudioBomCostService } from './studio.bom-cost.service';
import { StudioDesignHouseRepository } from './studio.design-house.repository';
import { StudioDesignProposalRepository } from './studio.design-proposal.repository';
import { versionIn } from './studio.design-version.repository';
import { StudioDocumentRepository } from './studio.document.repository';
import { type DesignFacts, StudioRepository } from './studio.repository';
import { StudioWeatherService } from './studio.weather.service';

/** What a line costs, from the wire's own decimals. */
function lineCostOf(cost: BomMoneyWire['lines'][number]['cost'], digits: number): LineCost | null {
  if (cost === null) return null;
  const { amount, tax, total } = cost;
  const minor = (text: string) => minorUnitsOfDecimal(text, digits);
  return { amount: minor(amount), tax: tax === null ? null : minor(tax), total: minor(total) };
}

/**
 * The proposal of a design. The device says what it counts, as for a paper; the server lays the person's own
 * changes over it, prices it with the company's rates and its margin, and gives the proposals module what the
 * design is. The version it stands on is made in the write that keeps the proposal.
 */
@Injectable()
export class StudioDesignProposalService implements ProposalDesigns, OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDocumentRepository) private readonly drawings: StudioDocumentRepository,
    @Inject(StudioDesignProposalRepository) private readonly rows: StudioDesignProposalRepository,
    @Inject(StudioDesignHouseRepository) private readonly houses: StudioDesignHouseRepository,
    @Inject(StudioBomCostService) private readonly costs: StudioBomCostService,
    @Inject(StudioWeatherService) private readonly weather: StudioWeatherService,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(CatalogPriceBookService) private readonly book: CatalogPriceBookService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(ProposalsFromDesignService) private readonly proposals: ProposalsFromDesignService,
    @Inject(ProposalDesignsRegistry) private readonly registry: ProposalDesignsRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async compared(tenantId: string, designVersionId: string): Promise<DesignCompared> {
    const { formats } = await this.settings.packOf(tenantId);
    return this.rows.compared(tenantId, designVersionId, roofFactsOf(formats));
  }

  sizes(tenantId: string, designIds: readonly string[]) {
    return this.houses.sizes(tenantId, designIds);
  }

  async read(reader: LeadReader, designId: string): Promise<DesignProposal> {
    const { leadId } = await this.reached(reader, designId);
    return this.proposals.of(reader, leadId, designId);
  }

  async make(
    reader: LeadReader,
    designId: string,
    { version, site, counted, act: asked }: DesignProposalWrite,
    act: Act,
  ): Promise<DesignProposalAnswer> {
    const { tenantId } = reader;
    const { design, leadId } = await this.reached(reader, designId);
    this.proposals.holdToRight(reader);
    const drawing = await this.drawings.documentOf(reader, designId);
    if (drawing == null || drawing.version !== version) {
      throw new ConflictException('The design was saved after it was counted.');
    }
    const document = studioDocumentSchema.parse(drawing.body);
    // The kinds of a line are the device's: one of a later release is a line with no part of its own here.
    const proposed = proposedOf(document, counted as CountedDesign);
    if (proposed === null) throw refusedAct('no_panels');
    const [price, items, pack, weather] = await Promise.all([
      this.moneyOf(reader, designId, proposed, act.now),
      this.itemsIn(tenantId, proposed, act.now),
      this.settings.packOf(tenantId),
      this.weather.weather(reader, designId),
    ]);
    const { capacityKw, panels, monthlyKwh, yearlyFall, losses, systemType, battery, extras, bom } =
      proposed;
    const answer = await this.proposals.make(
      reader,
      {
        ...{ leadId, designId, act: asked },
        version: (tx) =>
          versionIn(
            tx,
            tenantId,
            {
              ...{ designId, saved: version, seenSite: site, count: counted, weather },
              ...{ packVersion: pack.version, roofs: roofFactsOf(pack.formats) },
            },
            act,
          ),
      },
      {
        design: {
          ...{ designId, ordinal: design.ordinal, capacityKw, panels, monthlyKwh },
          ...{ yearlyFall, losses, systemType, battery, extras, price },
        },
        partsIn: ({ warrantyOf }) =>
          designPartsOf(bom, {
            itemOf: (id) => items.get(id),
            ...{ warrantyOf, chemistry: statedBattery({ battery })?.chemistry ?? null },
          }),
      },
      act,
    );
    if (answer === 'closed') throw refusedAct('host_closed');
    return answer;
  }

  private async reached(reader: LeadReader, designId: string): Promise<DesignFacts> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    return facts;
  }

  /** What the ticked lines cost the company, and the price its margin makes of that. */
  private async moneyOf(
    reader: LeadReader,
    designId: string,
    { bom, battery, finished }: ProposedDesign,
    now: number,
  ): Promise<ProposalDesign['price']> {
    const { tenantId } = reader;
    const lines = boughtOf(bom).lines.filter(({ counts }) => counts);
    const asked = lines.map(({ group, thing, tax, amount, counts }) => ({
      ...{ group, thing, tax, amount, counts },
    }));
    const [money, { defaultMarginPct }, { registrations }, { formats }] = await Promise.all([
      this.costs.cost(reader, designId, { lines: asked, design: null }, now),
      this.book.active(tenantId, now),
      this.settings.taxRegistrations(tenantId),
      this.settings.packOf(tenantId),
    ]);
    if (money.tooLarge) return { state: 'too_large' };
    const stated = statedBattery({ battery }) !== null;
    // A battery the proposal cannot state is a part of the system, and of its price.
    const batteries = new Set(
      bom.groups.flatMap((group) =>
        group.lines.flatMap(({ key, line }) =>
          stated && line?.part === BATTERY_PART ? [key] : [],
        ),
      ),
    );
    return designMoneyOf({
      lines: lines.map(({ key }, at) => ({
        battery: batteries.has(key),
        cost: lineCostOf(money.lines[at]?.cost ?? null, formats.minorUnitDigits),
      })),
      finished,
      margin: percentToBasisPoints(defaultMarginPct),
      taxRegistered: registrations.length > 0,
      minorUnitDigits: formats.minorUnitDigits,
    });
  }

  /** The catalog's own words of the parts the proposal names. */
  private async itemsIn(tenantId: string, { bom }: ProposedDesign, now: number) {
    const ids = bom.groups
      .filter(({ group }) => group === 'panels' || group === 'inverters')
      .flatMap(({ lines }) => lines.flatMap(({ line }) => line?.item ?? []));
    const items = await this.catalog.itemsOf(tenantId, [...new Set(ids)], now);
    return new Map(items.map((item) => [item.id, item]));
  }
}
