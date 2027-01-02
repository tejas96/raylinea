import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  DealRead,
  DesignFileAsk,
  DesignRead,
  FileDownload,
  PaperFile,
  ProposalRead,
} from '@raylinea/contracts';
import { rightsOfAccess } from '@raylinea/domain';
import type { Reader } from '@raylinea/server/auth/reader';
import { MarketPackService } from '@raylinea/server/market';
import { moneyOf, monthlyBillOf, sitePinOf } from '@raylinea/server/wire-parts';
import { ProposalsForProductService } from '@raylinea/studio-server/proposals';
import { StudioForProductService } from '@raylinea/studio-server/studio';
import { CardsService } from '../cards/cards.public';
import { listedDesign, wholeDesign } from './reads.design-wire';
import { type DealFacts, ReadsRepository } from './reads.repository';

/** A deal as a product names it: its company's id and its own. */
export interface DealNamed {
  readonly company: string;
  readonly deal: string;
}

/** The product reads its company whole, as an editor who sees all. */
const RIGHTS = rightsOfAccess({ access: 'editor', seesAll: true, paused: false });

/**
 * What a product reads of its deals. Nothing is written, so a paused company is read as any other.
 * Each answer says the time just before its rows were read.
 */
@Injectable()
export class ReadsService {
  constructor(
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(ReadsRepository) private readonly rows: ReadsRepository,
    @Inject(MarketPackService) private readonly packs: MarketPackService,
    @Inject(StudioForProductService) private readonly designs: StudioForProductService,
    @Inject(ProposalsForProductService) private readonly proposals: ProposalsForProductService,
  ) {}

  async deal(productId: string, named: DealNamed): Promise<DealRead> {
    const { reader, dealId, marketCode } = await this.found(productId, named);
    const { tenantId } = reader;
    const now = new Date();
    const [{ facts, asks }, pack, refs, proposals, designs] = await Promise.all([
      this.rows.deal(tenantId, dealId),
      this.packs.currentPackOf(marketCode),
      this.rows.peopleOf(tenantId),
      this.proposals.ofDeal(reader, dealId),
      this.designs.ofDeal(reader, dealId, now.getTime()),
    ]);
    const money = moneyOf(pack.formats);
    return {
      readAt: now.toISOString(),
      dealId,
      currencyCode: money.currencyCode,
      site: siteOf(facts),
      segment: facts.segment,
      monthlyBill: monthlyBillOf(facts.monthlyBillMinor, money)?.amount ?? null,
      designs: designs.map((design) => listedDesign(design, refs)),
      proposals,
      questions: asks.questions.map(({ askedAt, ...question }) => ({
        ...question,
        askedAt: askedAt.toISOString(),
      })),
      callRequests: asks.calls.map(({ askedAt, namedAt, dueAt, link }) => ({
        askedAt: askedAt.toISOString(),
        namedAt: namedAt?.toISOString() ?? null,
        dueAt: dueAt.toISOString(),
        link,
      })),
    };
  }

  async design(
    productId: string,
    named: DealNamed,
    designId: string,
    version: number | undefined,
  ): Promise<DesignRead> {
    const { reader, dealId } = await this.found(productId, named);
    const now = new Date();
    const [whole, refs] = await Promise.all([
      this.designs.one(reader, dealId, designId, { version, now: now.getTime() }),
      this.rows.peopleOf(reader.tenantId),
    ]);
    return { readAt: now.toISOString(), ...wholeDesign(whole, refs) };
  }

  async proposal(productId: string, named: DealNamed, proposalId: string): Promise<ProposalRead> {
    const { reader, dealId } = await this.found(productId, named);
    const readAt = new Date().toISOString();
    return { readAt, ...(await this.proposals.one(reader, dealId, proposalId)) };
  }

  async proposalPdf(
    productId: string,
    named: DealNamed,
    proposalId: string,
    version: number,
  ): Promise<{ readAt: string; download: FileDownload | null }> {
    const { reader, dealId } = await this.found(productId, named);
    const readAt = new Date().toISOString();
    return { readAt, download: await this.proposals.pdf(reader, dealId, proposalId, version) };
  }

  async designFile(
    productId: string,
    named: DealNamed,
    { design, paper }: { readonly design: string; readonly paper: string },
    ask: DesignFileAsk,
  ): Promise<{ readAt: string; download: PaperFile | null }> {
    const { reader, dealId } = await this.found(productId, named);
    const readAt = new Date().toISOString();
    return { readAt, download: await this.designs.file(reader, dealId, design, paper, ask) };
  }

  /** The deal, in a company of this product. Any other company and any other deal are not found. */
  private async found(productId: string, { company, deal }: DealNamed) {
    const { tenantId, marketCode } = await this.cards.held(productId, company);
    const dealId = await this.rows.dealIdOf(tenantId, deal);
    if (dealId === null) throw new NotFoundException('No such deal. Send its card first.');
    return { reader: readerFor(productId, tenantId), dealId, marketCode };
  }
}

/** No person stands behind the call: the product itself is named, and it holds none of Raylinea's roles. */
const readerFor = (productId: string, tenantId: string): Reader => ({
  ...{ tenantId, actorId: productId, roles: [] },
  rights: RIGHTS,
  scope: RIGHTS.leads,
});

const siteOf = (facts: DealFacts): DealRead['site'] => ({
  name: facts.siteName,
  address: facts.siteAddress,
  area: facts.siteArea === null ? null : { area: facts.siteArea, district: facts.siteDistrict },
  place: sitePinOf(facts.siteLatitude, facts.siteLongitude),
  powerCompany: facts.siteUtility,
  phase: facts.supplyPhase,
  loadKw: facts.sanctionedLoadKw,
  roofType: facts.roofType,
  consumerNumber: facts.consumerNumber,
  applicationNumber: facts.applicationNumber,
});
