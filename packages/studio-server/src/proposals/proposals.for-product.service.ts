import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  DealRead,
  FileDownload,
  ProposalRead,
  ProposalVersionRead,
} from '@raylinea/contracts';
import { type FormatPack, lastValidDayOf } from '@raylinea/domain';
import { minorUnitsToDecimal } from '@raylinea/domain/server';
import type { Reader } from '@raylinea/server/auth/reader';
import { SettingsService } from '../settings/settings.public';
import { moneyWire } from './internal/document-wire';
import {
  type AnswerRead,
  type FrozenRead,
  type ProposalStands,
  ProposalsForProductRepository,
} from './proposals.for-product.repository';
import { ProposalsVersionsService } from './proposals.versions.service';

/** What a product reads of the proposals of its deals. It asks nobody's right: its caller did. */
@Injectable()
export class ProposalsForProductService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsForProductRepository) private readonly rows: ProposalsForProductRepository,
    @Inject(ProposalsVersionsService) private readonly versions: ProposalsVersionsService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async ofDeal({ tenantId }: Reader, dealId: string): Promise<DealRead['proposals']> {
    const { formats } = await this.settings.packOf(tenantId);
    const proposals = await this.rows.ofDeal(tenantId, dealId);
    return proposals.map(({ frozen, ...stands }) => ({
      ...standsWire(stands),
      version: frozen && {
        ...sentWire(frozen, formats),
        payable: minorUnitsToDecimal(frozen.snapshot.money.payable, formats.minorUnitDigits),
      },
    }));
  }

  async one(
    { tenantId }: Reader,
    dealId: string,
    proposalId: string,
  ): Promise<Omit<ProposalRead, 'readAt'>> {
    const { formats } = await this.settings.packOf(tenantId);
    const found = await this.rows.one(tenantId, dealId, proposalId);
    if (found === null) throw noProposal();
    const { versions, answers, ...stands } = found;
    return {
      ...standsWire(stands),
      sentVersion: stands.sentVersion,
      versions: versions.map((frozen) => versionWire(frozen, answers, formats)),
    };
  }

  /** The PDF of one version, as an editor gets it; `null` while it is made. */
  async pdf(
    reader: Reader,
    dealId: string,
    proposalId: string,
    version: number,
  ): Promise<FileDownload | null> {
    if (!(await this.rows.isOfDeal(reader.tenantId, dealId, proposalId))) throw noProposal();
    return (await this.versions.pdf(reader, proposalId, version)).download;
  }
}

/** What the country says of an amount and of a day. */
type Formats = Pick<FormatPack, 'minorUnitDigits' | 'timeZone'>;

const noProposal = () => new NotFoundException('No such proposal.');

function standsWire({ id, number, standing, newerVersion, updatedAt }: ProposalStands) {
  return { id, number, standing, newerVersion, updatedAt: updatedAt.toISOString() };
}

/** What both reads say of a version. */
function sentWire({ version, madeAt, sentAt, snapshot }: FrozenRead, formats: Formats) {
  return {
    version,
    sentAt: sentAt?.toISOString() ?? null,
    sizeKw: snapshot.fields.system.capacityKw,
    validUntil: lastValidDayOf(madeAt.getTime(), snapshot.validityDays, formats.timeZone),
  };
}

function versionWire(
  frozen: FrozenRead,
  answers: readonly AnswerRead[],
  formats: Formats,
): ProposalVersionRead {
  const { design, money, fields } = frozen.snapshot;
  return {
    ...sentWire(frozen, formats),
    versionId: frozen.id,
    madeAt: frozen.madeAt.toISOString(),
    money: moneyRead(money, fields.system.ourCost, formats.minorUnitDigits),
    design: design && { id: design.designId, version: design.version },
    answers: answers
      .filter(({ version }) => version === frozen.version)
      .map(({ answer, at, words, link }) => ({ answer, at: at.toISOString(), words, link })),
  };
}

/** The money of a version with no word of how sure each figure is: a product keeps amounts. */
function moneyRead(
  money: FrozenRead['snapshot']['money'],
  ourCost: FrozenRead['snapshot']['fields']['system']['ourCost'],
  digits: number,
): ProposalVersionRead['money'] {
  const wire = moneyWire(money, { minorUnitDigits: digits, seesCost: true });
  const { currencyCode, preTax, discount, taxes, taxAmount, incentive } = wire;
  return {
    ...{ currencyCode, preTax, discount, taxes, taxAmount },
    payable: wire.payable.amount,
    subsidy: incentive && {
      scheme: incentive.scheme,
      amount: incentive.figure.amount,
      paidTo: incentive.paidTo,
    },
    netCost: wire.netCost.amount,
    cost: ourCost === null ? null : minorUnitsToDecimal(ourCost, digits),
    margin: wire.margin?.amount ?? null,
    parts: wire.tranches,
  };
}
