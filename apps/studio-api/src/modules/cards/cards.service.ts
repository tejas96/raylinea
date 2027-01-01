import { createHash } from 'node:crypto';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CompanyCard,
  CompanyCardTaken,
  DealCard,
  DealCardTaken,
  LentToken,
  SessionAsk,
} from '@raylinea/contracts';
import {
  areaOf,
  checkTaxRegistration,
  isTimeZone,
  type MarketPack,
  type MinorUnits,
  minorUnitsOfDecimal,
} from '@raylinea/domain';
import { FileDocumentService } from '@raylinea/server/file';
import { MarketPackService } from '@raylinea/server/market';
import { documentDefaultsIn } from '@raylinea/studio-server/settings';
import { StudioTokenService } from '../session/session.public';
import { CompanyCardAdminRepository, type HeldCompany } from './cards.company.admin.repository';
import { DealCardRepository } from './cards.deal.repository';
import { cardRefused } from './cards.refusal';

/** What a product tells the studio: each card is checked against the country's rules, then taken. */
@Injectable()
export class CardsService {
  constructor(
    @Inject(CompanyCardAdminRepository) private readonly companies: CompanyCardAdminRepository,
    @Inject(DealCardRepository) private readonly deals: DealCardRepository,
    @Inject(MarketPackService) private readonly packs: MarketPackService,
    @Inject(FileDocumentService) private readonly files: FileDocumentService,
    @Inject(StudioTokenService) private readonly tokens: StudioTokenService,
  ) {}

  async company(productId: string, ref: string, card: CompanyCard): Promise<CompanyCardTaken> {
    const found = await this.companies.find(productId, ref);
    if (found !== null && found.number !== null && card.number <= found.number) {
      return { taken: false, number: found.number };
    }
    if (found !== null) refuseOtherCountry(found, card);
    const pack = await this.packOf(card.country);
    refuseUnknownZone(card.timeZone);
    refuseWrongTax(pack, card);
    const logo = card.logo === null ? null : logoBytesOf(card.logo);
    const now = Date.now();
    const held = found ?? (await this.make(productId, ref, card, pack, now));
    // Two first cards at once: the other one may have made the company, in another country.
    refuseOtherCountry(held, card);
    const { tenantId } = held;
    const { people, logo: _logo, ...facts } = card;
    const logoFileId = logo === null ? null : await this.keepLogo(tenantId, logo, now);
    return this.companies.take(tenantId, { ...facts, logoFileId }, people, new Date(now));
  }

  async deal(
    productId: string,
    company: string,
    ref: string,
    card: DealCard,
  ): Promise<DealCardTaken> {
    const found = await this.companies.find(productId, company);
    if (found === null) throw new NotFoundException('No such company. Send its card first.');
    const pack = await this.packOf(found.marketCode);
    const { area } = card.site;
    if (area !== null && areaOf(pack.formats.areas, area.area) === null) {
      throw cardRefused('site.area.area', `${pack.market} has no region ${area.area}.`);
    }
    const billOf = ({ monthlyBill }: DealCard) => billIn(pack, monthlyBill);
    billOf(card);
    const outcome = await this.deals.take(found.tenantId, { ref, card, billOf }, new Date());
    switch (outcome.outcome) {
      case 'unknown-people':
        throw cardRefused(
          'seenBy',
          `Send the person first, in the company's card: ${outcome.refs.join(', ')}.`,
        );
      case 'not-its-version':
        throw cardRefused('wonProposalVersionId', 'This deal has no such proposal version.');
      case 'done': {
        const { taken, number, dealId } = outcome;
        return { taken, number, dealId };
      }
    }
  }

  async session(productId: string, { company, person }: SessionAsk): Promise<LentToken> {
    const found = await this.companies.personOf(productId, company, person);
    if (found === null) {
      throw new NotFoundException("No such person. Send the person first, in the company's card.");
    }
    return this.tokens.mint({ sub: found.userId, tenantId: found.tenantId }, Date.now());
  }

  private async make(
    productId: string,
    ref: string,
    card: CompanyCard,
    pack: MarketPack,
    now: number,
  ) {
    const { trancheTemplates } = await documentDefaultsIn(card.language);
    const start = { currencyCode: pack.formats.currency, standardSplits: trancheTemplates };
    return this.companies.make(productId, ref, card, start, now);
  }

  private async packOf(country: string): Promise<MarketPack> {
    const pack = (await this.packs.currentPacks()).find(({ market }) => market === country);
    if (pack === undefined) {
      throw cardRefused('country', `The studio has no rules for ${country} yet.`);
    }
    return pack;
  }

  /** One file for each picture: the same logo on the next card is the same file. */
  private keepLogo(tenantId: string, logo: LogoBytes, now: number): Promise<string> {
    return this.files.keep({
      ...{ tenantId, subjectKind: 'tenant', subjectRef: tenantId },
      ...{ copy: createHash('sha256').update(logo.bytes).digest('hex'), now },
      ...logo,
    });
  }
}

interface LogoBytes {
  readonly contentType: 'image/png' | 'image/jpeg';
  readonly bytes: Buffer;
}

/** What each kind of picture starts with. */
const FIRST_BYTES = {
  'image/png': Buffer.from('89504e47', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex'),
} as const;

/** The country of a company is for good: its money and its tax stand on it. */
function refuseOtherCountry({ marketCode }: HeldCompany, { country }: CompanyCard): void {
  if (marketCode === country) return;
  throw cardRefused('country', `This company is in ${marketCode}. That cannot change.`);
}

/** The picture itself, where it is what the card says it is. */
function logoBytesOf({ contentType, base64 }: NonNullable<CompanyCard['logo']>): LogoBytes {
  const bytes = Buffer.from(base64, 'base64');
  const first = FIRST_BYTES[contentType];
  if (!bytes.subarray(0, first.length).equals(first)) {
    throw cardRefused('logo', `This is not an ${contentType} picture.`);
  }
  return { contentType, bytes };
}

function refuseUnknownZone(timeZone: string): void {
  if (!isTimeZone(timeZone)) throw cardRefused('timeZone', `${timeZone} is no time zone.`);
}

function refuseWrongTax(pack: MarketPack, { taxRegistrations }: CompanyCard): void {
  for (const [at, { registrationType, value }] of taxRegistrations.entries()) {
    const check = checkTaxRegistration(pack.tax, registrationType, value);
    if (check.ok) continue;
    throw cardRefused(
      `taxRegistrations.${at}`,
      check.reason === 'unknown_type'
        ? `${pack.market} has no ${registrationType}.`
        : `A ${registrationType} looks like ${check.format}.`,
    );
  }
}

/** The bill in whole units of the company's money: one with more digits than the money has is refused. */
function billIn(pack: MarketPack, bill: string | null): MinorUnits | null {
  if (bill === null) return null;
  try {
    return minorUnitsOfDecimal(bill, pack.formats.minorUnitDigits);
  } catch {
    throw cardRefused(
      'monthlyBill',
      `At most ${pack.formats.minorUnitDigits} digits after the point.`,
    );
  }
}
