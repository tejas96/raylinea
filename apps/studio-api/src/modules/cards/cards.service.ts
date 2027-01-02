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
  compliantShades,
  isTimeZone,
  type MarketPack,
  type MinorUnits,
  minorUnitsOfDecimal,
} from '@raylinea/domain';
import { MarketPackService } from '@raylinea/server/market';
import { documentDefaultsIn } from '@raylinea/studio-server/settings';
import { StudioTokenService } from '../session/session.public';
import { CompanyCardAdminRepository, type HeldCompany } from './cards.company.admin.repository';
import { DealCardRepository } from './cards.deal.repository';
import { CardPicturesService, pictureBytesOf } from './cards.pictures.service';
import { cardRefused } from './cards.refusal';

/** What a product tells the studio: each card is checked against the country's rules, then taken. */
@Injectable()
export class CardsService {
  constructor(
    @Inject(CompanyCardAdminRepository) private readonly companies: CompanyCardAdminRepository,
    @Inject(DealCardRepository) private readonly deals: DealCardRepository,
    @Inject(MarketPackService) private readonly packs: MarketPackService,
    @Inject(CardPicturesService) private readonly pictures: CardPicturesService,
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
    const logo = card.logo === null ? null : pictureBytesOf(card.logo, 'logo');
    const now = Date.now();
    const held = found ?? (await this.make(productId, ref, card, pack, now));
    // Two first cards at once: the other one may have made the company, in another country.
    refuseOtherCountry(held, card);
    const { tenantId } = held;
    const { people, logo: _logo, ...facts } = card;
    const logoFileId = logo === null ? null : await this.pictures.keep(tenantId, logo, now);
    const brandColour = card.brandColour === null ? null : compliantShades(card.brandColour).brand;
    const kept = { ...facts, logoFileId, brandColour };
    return this.companies.take(tenantId, kept, people, new Date(now));
  }

  async deal(
    productId: string,
    company: string,
    ref: string,
    card: DealCard,
  ): Promise<DealCardTaken> {
    const found = await this.held(productId, company);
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

  /** The company of this product with this id; another product's is not found. */
  async held(productId: string, company: string): Promise<HeldCompany> {
    const found = await this.companies.find(productId, company);
    if (found === null) throw new NotFoundException('No such company. Send its card first.');
    return found;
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
}

/** The country of a company is for good: its money and its tax stand on it. */
function refuseOtherCountry({ marketCode }: HeldCompany, { country }: CompanyCard): void {
  if (marketCode === country) return;
  throw cardRefused('country', `This company is in ${marketCode}. That cannot change.`);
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
