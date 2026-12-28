import type { TranslatedText } from '@raylinea/contracts';
import {
  type PriceSheet,
  priceSheetsOf,
  requiredCategories,
  termsPagesOf,
  timelineSheetsOf,
} from '@raylinea/domain';
import { partKindViews, SCAN_ROOM, tightPartsHeight } from '../ProposalBlocks/ProposalBlocks.facts';
import type {
  ProposalBankBlockProps,
  ProposalEmiBlockProps,
  ProposalGenerationBlockProps,
  ProposalHouseBlockProps,
  ProposalLossesBlockProps,
  ProposalPartsBlockProps,
  ProposalPriceBlockProps,
  ProposalSavingsBlockProps,
  ProposalScanBlockProps,
  ProposalSplitBlockProps,
  ProposalSunBlockProps,
  ProposalTermsBlockProps,
  ProposalTimelineBlockProps,
  ProposalTrackRecordBlockProps,
} from '../ProposalBlocks/ProposalBlocks.types';
import type { ProposalPictureName } from '../ProposalPicture/ProposalPicture.types';
import type { ProposalPageProps } from './ProposalPages.types';

/**
 * What each page of the document holds, authored once for both platform halves (Law 11): the frame
 * a page takes and the facts each of its blocks reads out of the version. A half only draws — so
 * the web page, the phone's page and the PDF cannot put a different fact on the same page.
 */

type Page = Pick<ProposalPageProps, 'page' | 'part' | 'snapshot' | 'facts' | 'words'>;

export interface PageFrame {
  /** The line under the title; absent where the page has none to say. */
  readonly lead?: TranslatedText | string | null;
  /** A picture band across the page's top. */
  readonly band?: ProposalPictureName;
  /** The full-colour page: light words on the deep ground. */
  readonly tone?: 'deep';
}

export function pageFrame({ page, snapshot, facts, words }: Page): PageFrame {
  switch (page) {
    case 'about':
      return { lead: snapshot.fields.achievements.aboutCompany };
    case 'system':
      // The house itself takes the place of the picture of any panels.
      return { lead: words.systemLead, ...(facts.house === undefined && { band: 'panels' }) };
    case 'savings':
      return { tone: 'deep' };
    case 'timeline':
      return { lead: words.timelineLead };
    case 'bank':
      return { lead: snapshot.company.bankDetails === null ? undefined : words.bankLead };
    default:
      return {};
  }
}

/** What this sheet of the price page prints, as the page plan cut it; the first sheet past the end. */
export function priceSheetOf(snapshot: Page['snapshot'], part: number): PriceSheet {
  const sheets = priceSheetsOf(snapshot.fields);
  return sheets[part] ?? sheets[0] ?? { price: true, split: null, emi: true, included: true };
}

/** The parts stand under the small pictures of the house up to this height; past it their words are too small to read. */
const ROOM_UNDER_SMALL_PICTURES = 410;
/** And under the whole house alone: past it they run over the foot of the page, however small. */
const ROOM_UNDER_WHOLE_HOUSE = 600;
/** The house over its parts; `null` too where a long list of them needs the whole page. */
const houseOf = (page: Page): ProposalHouseBlockProps | null => {
  const {
    facts: { house },
    snapshot: { fields, design },
    words,
  } = page;
  if (house === undefined) return null;
  const parts = tightPartsHeight(
    partKindViews(requiredCategories(fields), fields.components, words.blocks.parts),
    (design?.extras.length ?? 0) > 0 ? 1 : 0,
  );
  const under = parts + (scanOf(page) === null ? 0 : SCAN_ROOM);
  if (under > ROOM_UNDER_WHOLE_HOUSE) return null;
  return { mode: 'paper', house, small: under <= ROOM_UNDER_SMALL_PICTURES, words: words.house };
};

/** The code to the house in 3D: a draft has the place of it, and a version whose link was closed has none. */
const scanOf = ({ facts: { house3d }, words: { scan } }: Page): ProposalScanBlockProps | null => {
  if (!house3d?.shown) return null;
  if (house3d.link !== null) return { link: house3d.link, words: scan };
  return scan.draft === undefined ? null : { link: null, words: { ...scan, draft: scan.draft } };
};

/** Each block as the paper draws it. A block whose fact the version does not hold is `null`. */
export const paperBlock = {
  record: ({ snapshot, words }: Page): ProposalTrackRecordBlockProps => ({
    mode: 'paper',
    record: snapshot.fields.achievements,
    words: words.blocks.record,
  }),
  house: houseOf,
  scan: scanOf,
  sun: ({ facts: { sun }, words }: Page): ProposalSunBlockProps | null =>
    sun === undefined
      ? null
      : { mode: 'paper', sun, words: words.sun, imagery: words.house.imagery },
  parts: ({ snapshot, facts, words }: Page): ProposalPartsBlockProps => ({
    mode: 'paper',
    tight: facts.house !== undefined,
    categories: requiredCategories(snapshot.fields),
    components: snapshot.fields.components,
    extras: snapshot.design?.extras ?? [],
    words: words.blocks.parts,
  }),
  generation: ({ snapshot, facts, words }: Page): ProposalGenerationBlockProps | null =>
    snapshot.generation === null
      ? null
      : {
          mode: 'paper',
          generation: snapshot.generation,
          tier: facts.generationTier,
          words: words.blocks.generation,
        },
  losses: ({ snapshot: { generation }, words }: Page): ProposalLossesBlockProps | null =>
    generation?.losses
      ? {
          mode: 'paper',
          losses: generation.losses,
          yearlyKwh: generation.yearlyKwh,
          words: words.blocks.losses,
        }
      : null,
  savings: ({ snapshot, words }: Page): ProposalSavingsBlockProps | null =>
    snapshot.savings === null
      ? null
      : {
          mode: 'paper',
          savings: snapshot.savings,
          money: snapshot.money,
          monthlyBill: snapshot.deal.monthlyBill,
          words: words.blocks.savings,
        },
  price: ({ snapshot, words }: Page): ProposalPriceBlockProps => ({
    mode: 'paper',
    money: snapshot.money,
    words: words.blocks.price,
  }),
  /** The run of the plan this sheet prints, as the page plan cut it; `null` on a sheet with none. */
  split: ({ snapshot, part = 0, words }: Page): ProposalSplitBlockProps | null => {
    const slice = priceSheetOf(snapshot, part).split;
    return slice === null
      ? null
      : {
          mode: 'paper',
          tranches: snapshot.fields.payment.tranches,
          amounts: snapshot.money.tranches,
          tier: snapshot.money.figures.payable.tier,
          slice,
          words: words.blocks.split,
        };
  },
  emi: ({ snapshot, part = 0, words }: Page): ProposalEmiBlockProps | null =>
    snapshot.emi === null || !priceSheetOf(snapshot, part).emi
      ? null
      : { mode: 'paper', emi: snapshot.emi, savings: snapshot.savings, words: words.blocks.emi },
  /** The steps this sheet prints, as the page plan cut them, numbered on from the sheets before. */
  timeline: ({ snapshot, part = 0, words }: Page): ProposalTimelineBlockProps => {
    const phases = snapshot.fields.timeline;
    const slice = timelineSheetsOf(phases)[part] ?? { from: 0, to: phases.length };
    return {
      mode: 'paper',
      phases: phases.slice(slice.from, slice.to),
      before: slice.from,
      words: words.blocks.timeline,
    };
  },
  /** The share of the terms this sheet prints, as the page plan cut them. */
  terms: ({ snapshot, part = 0, facts, words }: Page): ProposalTermsBlockProps => ({
    mode: 'paper',
    terms: termsPagesOf(snapshot.fields.terms)[part] ?? snapshot.fields.terms,
    logoSrc: facts.logoSrc,
    words: words.blocks.terms,
  }),
  bank: ({ snapshot, words }: Page): ProposalBankBlockProps | null =>
    snapshot.company.bankDetails === null
      ? null
      : { mode: 'paper', bank: snapshot.company.bankDetails, words: words.blocks.bank },
};
