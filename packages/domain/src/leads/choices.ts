import type { ChannelsPack } from '../channels/pack';

/**
 * Where a lead comes from. The market adds its portals, a company its own. `unknown` until somebody says
 * it: no source is ever set by itself.
 */
export const COMMON_SOURCES = [
  'unknown',
  'existingCustomer',
  'website',
  'whatsapp',
  'referral',
  'channelPartner',
  'call',
  'walkIn',
  'fair',
  'coldCall',
  'googleAds',
  'metaAds',
  'social',
] as const;
export const UNKNOWN_SOURCE = 'unknown';

/** The sources that a company starts with, the market's among them. */
export function startSources({ leadSources }: ChannelsPack): readonly string[] {
  return [...new Set<string>([...COMMON_SOURCES, ...leadSources.map(({ id }) => id)])];
}

/** Why a sale did not come. */
export const LOST_REASONS = [
  'price',
  'otherCompany',
  'roof',
  'noMoney',
  'noAnswer',
  'other',
] as const;

/** Lists of a company that start with ours and that it can add to, rename and switch off. */
export const CHOICE_LISTS = ['source', 'lostReason'] as const;
export type ChoiceList = (typeof CHOICE_LISTS)[number];
export const CHOICE_NAME_MAX = 40;
export const CHOICES_MAX = 60;

/** One that must always be there: a lead without a source has this one. */
export const isFixedChoice = (list: ChoiceList, key: string): boolean =>
  (list === 'source' && key === UNKNOWN_SOURCE) || (list === 'lostReason' && key === 'other');

export const LEAD_NOTE_MAX = 4_000;
export const LOST_NOTE_MAX = 500;
export const LENDER_MAX = 80;
export const TARIFF_MAX = 60;
export const ACCOUNT_NUMBER_MAX = 40;
