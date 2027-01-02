import {
  type BankDetails,
  basisLineOf,
  type CompanyIdentity,
  designLossesPrinted,
  designMonthsStated,
  type Freshness,
  type FrozenGeneration,
  freshnessOf,
  type MarketPack,
  minorUnits,
  PROPOSAL_ENGINES,
  type PrintedDesign,
  type PrintedHouse,
  type PrintedHouse3d,
  type PrintedSun,
  type ProposalCompanyFacts,
  type ProposalDealFacts,
  type ProposalFieldSet,
  type ProposalMoneyLineKey,
  type ProposalSection,
  pagesPrinted,
  placeOfRegistration,
  proposalBasisOf,
  type RichTextValue,
  systemMonthlyKwh,
  type TaxRegistration,
  termsValidityDays,
  type UiLanguage,
  yearlyKwh,
} from '@raylinea/domain';
import { proposalEmi, proposalMoney, proposalSavings, type Stands } from '@raylinea/domain/server';
import type { LiveDocument } from './document-wire';

/*
 * A proposal's one value set, assembled: the field set, the
 * deal's and the company's facts and the pack go in; the figures every surface prints come out,
 * each worked out by domain — nothing here multiplies a rate. A draft is assembled on every read; a
 * version stores what Generate assembled and never assembles again.
 */

/** Figures worked out on this very read: current by construction, and said so by the one function that may. */
export function computedNow(): Freshness {
  return freshnessOf(
    { engines: PROPOSAL_ENGINES },
    { engines: PROPOSAL_ENGINES, recomputeInFlight: false },
  );
}

/** The company as a document prints it, read from the settings in force. */
export interface CompanyNow {
  readonly identity: CompanyIdentity;
  readonly taxRegistrations: readonly TaxRegistration[];
  readonly brandColour: string | null;
  /** The EPC Owner's sign-in number — the company's contact fact until it sets its own. */
  readonly phoneE164: string | null;
}

/** What a document is drawn from: what the proposal holds, and the house of its design as it shows it. */
export interface DocumentStands extends Stands {
  /** `null`: there are no pictures of it. */
  readonly house: PrintedHouse | null;
  /** `null`: the sun on its panels was not worked out. */
  readonly sun: PrintedSun | null;
  /** `null`: none was made. */
  readonly house3d: PrintedHouse3d | null;
}

export interface AssemblyInput extends DocumentStands {
  /** What a person ticked of the design's BOM for the customer, as the document says it. */
  readonly extras: readonly string[];
  readonly deal: ProposalDealFacts;
  readonly company: CompanyNow;
  readonly pack: MarketPack;
  readonly sectionsIncluded: readonly ProposalSection[];
  readonly lineLabels: Readonly<Record<ProposalMoneyLineKey, string>>;
  readonly language: UiLanguage;
  /** The platform's default terms in each launch language — what the validity is read against. */
  readonly platformTerms: readonly RichTextValue[];
  readonly preparedBy: { readonly name: string; readonly phoneE164: string | null };
  /** `null` freezes the figures as a record, as Generate does. */
  readonly freshness: Freshness | null;
}

/** What the money block reads of the company: whether it is registered, and where. */
export function companyFactsOf(company: CompanyNow, pack: MarketPack): ProposalCompanyFacts {
  const [registration] = company.taxRegistrations;
  return {
    taxRegistered: registration !== undefined,
    supplierPlace: registration === undefined ? null : placeOfRegistration(pack.tax, registration),
    hasBankDetails: company.identity.bankDetails !== null,
    hasLogo: company.identity.logoFileId !== null,
  };
}

/** The bank details this proposal prints: the company's, unless the step switched them off. */
function bankPrinted(fields: ProposalFieldSet, company: CompanyNow): BankDetails | null {
  return fields.bank.includeInProposal ? company.identity.bankDetails : null;
}

/** The year the document states: with where the sun's energy goes only while the months are the design's own. */
function generationOf({ fields, design }: Stands): FrozenGeneration | null {
  const { source, grain } = fields.performance;
  const monthlyKwh = systemMonthlyKwh(fields.performance, fields.system.capacityKw, design);
  if (monthlyKwh === null) return null;
  const designed = designMonthsStated(fields, design) !== null;
  return {
    ...{ monthlyKwh, yearlyKwh: yearlyKwh(monthlyKwh), grain },
    // The place's source names the months it filled, not a design's.
    source: designed ? null : source,
    losses: designed ? designLossesPrinted(design) : null,
  };
}

export function assemble(input: AssemblyInput): LiveDocument {
  const { fields, design, deal, company, pack, freshness } = input;
  const printed: PrintedDesign | null = design && {
    designId: design.designId,
    version: design.version,
    extras: input.extras,
    ...{ house: input.house, sun: input.sun, house3d: input.house3d },
  };
  const money = proposalMoney({
    scheme: pack,
    subsidy: pack.subsidy,
    fields,
    deal,
    company: companyFactsOf(company, pack),
    lineLabels: input.lineLabels,
    freshness,
  });
  const generation = generationOf(input);
  const { tariffPerKwh } = fields.financials;
  const incentive = money?.incentive ?? null;
  const savings =
    money === null || generation === null || tariffPerKwh === null
      ? null
      : proposalSavings({
          formats: pack.formats,
          monthlyKwh: generation.monthlyKwh,
          // A design's panels give less each year also where a person typed the months.
          yearlyFall: design?.yearlyFall ?? null,
          source: fields.performance.source,
          financials: { ...fields.financials, tariffPerKwh },
          monthlyBill: deal.monthlyBill,
          exportRatePerKwh: pack.formats.proposal?.exportRatePerKwh ?? minorUnits(0),
          netCost: money.netCost,
          incentive:
            incentive !== null && incentive.paidTo === 'customer' ? incentive.amount : null,
          freshness,
        });
  const [taxRegistration = null] = company.taxRegistrations;
  return {
    fields,
    deal,
    company: {
      name: company.identity.companyName,
      phoneE164: company.phoneE164,
      email: null,
      website: null,
      address: company.identity.address,
      logoFileId: company.identity.logoFileId,
      taxRegistration,
      bankDetails: bankPrinted(fields, company),
      brandColour: company.brandColour,
    },
    money,
    generation,
    savings,
    emi:
      fields.system.emi === null || money === null
        ? null
        : proposalEmi(pack.formats, money.payable, fields.system.emi, freshness),
    design: printed,
    pages: pagesPrinted(input.sectionsIncluded, { sun: printed?.sun != null }),
    basisLine: basisLineOf(proposalBasisOf(printed)),
    validityDays: termsValidityDays(fields.terms, input.platformTerms),
    language: input.language,
    preparedBy: input.preparedBy,
  };
}
