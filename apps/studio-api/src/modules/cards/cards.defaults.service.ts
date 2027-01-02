import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { ProposalDefaults, ProposalDefaultsTaken } from '@raylinea/contracts';
import {
  allocationVerdict,
  type CoverPicture,
  DEFAULT_SECTIONS_INCLUDED,
  hasWords,
  type RichTextValue,
  sectionsIncluded,
  type TrancheTemplateContent,
  termsFitTheirPages,
} from '@raylinea/domain';
import {
  documentDefaultsIn,
  type ProposalDefaultsToWrite,
  trancheLineFromWire,
} from '@raylinea/studio-server/settings';
import { CompanyCardAdminRepository } from './cards.company.admin.repository';
import { CardPicturesService, pictureBytesOf } from './cards.pictures.service';
import { cardRefused } from './cards.refusal';

/** What a product says that every new proposal of a company starts with. */
@Injectable()
export class ProposalDefaultsService {
  constructor(
    @Inject(CompanyCardAdminRepository) private readonly companies: CompanyCardAdminRepository,
    @Inject(CardPicturesService) private readonly pictures: CardPicturesService,
  ) {}

  async take(
    productId: string,
    ref: string,
    sent: ProposalDefaults,
  ): Promise<ProposalDefaultsTaken> {
    const held = await this.companies.find(productId, ref);
    if (held === null) throw new NotFoundException('No such company. Send its card first.');
    if (sent.number <= held.defaultsNumber) return { taken: false, number: held.defaultsNumber };
    if (sent.terms !== null) refuseTerms(sent.terms);
    const own = sent.paymentPlans?.map(wholePlan) ?? null;
    const plans = own ?? (await documentDefaultsIn(held.language)).trancheTemplates;
    const coverPicture = await this.coverOf(held.tenantId, sent.coverPicture);
    const defaults: ProposalDefaultsToWrite = {
      template: {
        cover: coverFactsOf(sent),
        sectionsIncluded: sectionsIncluded(sent.pages ?? DEFAULT_SECTIONS_INCLUDED),
        defaultTerms: sent.terms,
        ...(coverPicture !== null && { coverPicture }),
      },
      phases: sent.timeline,
      plans,
      ownPlans: own !== null,
    };
    return this.companies.takeDefaults(held.tenantId, sent.number, defaults, new Date());
  }

  private async coverOf(
    tenantId: string,
    picture: ProposalDefaults['coverPicture'],
  ): Promise<CoverPicture | null> {
    if (picture === null || picture.kind === 'platform') return picture;
    const bytes = pictureBytesOf(picture, 'coverPicture');
    return { kind: 'own', fileId: await this.pictures.keep(tenantId, bytes, Date.now()) };
  }
}

function coverFactsOf({ about, installedKw, happyCustomers, citiesServed }: ProposalDefaults) {
  const cover = {
    aboutCompany: about,
    totalCapacityInstalledKw: installedKw,
    happyCustomers,
    citiesServed,
  };
  return Object.values(cover).every((fact) => fact === null) ? null : cover;
}

/** The terms always print, so they hold words, and no more than their pages hold. */
function refuseTerms(terms: RichTextValue): void {
  if (!hasWords(terms)) throw cardRefused('terms', 'The terms have no words.');
  if (!termsFitTheirPages(terms)) throw cardRefused('terms', 'The terms are longer than 3 pages.');
}

function wholePlan(
  { name, parts }: NonNullable<ProposalDefaults['paymentPlans']>[number],
  at: number,
): TrancheTemplateContent {
  const lines = parts.map(trancheLineFromWire);
  if (allocationVerdict(lines.map(({ share }) => share)).state !== 'met') {
    throw cardRefused(`paymentPlans.${at}.parts`, `The parts of "${name}" are not 100.00 percent.`);
  }
  return { name, lines };
}
