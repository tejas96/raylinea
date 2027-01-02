import {
  COMMON_PAPERS,
  COMMON_SOURCES,
  CONTACT_CHANNELS,
  CUSTOMER_TYPES,
  LOST_REASONS,
  type MarketPack,
  ROOF_TYPES,
  STAGE_MEANINGS,
  START_BOARDS,
  TALK_RESULTS,
} from '@raylinea/domain';
import type { Translator } from './translator';

/** Who reads about a sale: the words of the lists that every part of the product shares. */
export interface DealReader extends Pick<Translator<'deal' | 'market'>, 't' | 'marketWords'> {
  /** `null` until the market is known. */
  readonly pack: MarketPack | null;
}
type Say = Pick<DealReader, 't'>;

/** One of ours whose name is a word, until the company writes its own. */
interface Named {
  readonly name: string | null;
}

const isOneOf = <Name extends string>(names: readonly Name[], name: string | null): name is Name =>
  names.some((each) => each === name);

export const customerTypeText = ({ t }: Say, type: string): string =>
  isOneOf(CUSTOMER_TYPES, type) ? t(`customerType.${type}`) : type;

export const roofTypeText = ({ t }: Say, type: string): string =>
  isOneOf(ROOF_TYPES, type) ? t(`roofType.${type}`) : type;

export const talkResultText = ({ t }: Say, result: string): string =>
  isOneOf(TALK_RESULTS, result) ? t(`talkResult.${result}`) : result;

export const channelText = ({ t }: Say, channel: string): string =>
  isOneOf(CONTACT_CHANNELS, channel) ? t(`channel.${channel}`) : channel;

/** A stage by the company's name for it, or by our word for what it means. */
export const stageText = (
  { t }: Say,
  { name, meaning }: Named & { readonly meaning: string | null },
): string => name ?? (isOneOf(STAGE_MEANINGS, meaning) ? t(`stage.${meaning}`) : (meaning ?? ''));

const BOARD_KEYS = START_BOARDS.map(({ key }) => key);
export const boardText = (
  { t }: Say,
  { name, key }: Named & { readonly key: string | null },
): string => name ?? (isOneOf(BOARD_KEYS, key) ? t(`leadBoard.${key}`) : (key ?? ''));

/** Where a lead came from: the company's word, ours, or the market's for its own portals. */
export function sourceText(
  { t, marketWords, pack }: DealReader,
  { name, key }: Named & { readonly key: string },
): string {
  if (name !== null) return name;
  if (isOneOf(COMMON_SOURCES, key)) return t(`leadSource.${key}`);
  const own = pack?.channels.leadSources.find(({ id }) => id === key);
  return own === undefined
    ? key
    : marketWords(own.name, `market.${pack?.market}.leadSource.${key}`);
}

export const lostReasonText = (
  { t }: Say,
  { name, key }: Named & { readonly key: string },
): string => name ?? (isOneOf(LOST_REASONS, key) ? t(`lostReason.${key}`) : key);

export function financingText({ marketWords, pack }: DealReader, id: string): string {
  const way = pack?.payments.financing.find((each) => each.id === id);
  return way === undefined ? id : marketWords(way.name, `market.${pack?.market}.financing.${id}`);
}

/** What a paper is called here: the country's own name for it first. */
export function paperText({ t, marketWords, pack }: DealReader, type: string): string {
  const own = pack?.identity.personalPapers.find((each) => each.type === type);
  if (own !== undefined) return marketWords(own.name, `market.${pack?.market}.paper.${type}`);
  return isOneOf(COMMON_PAPERS, type) ? t(`paper.${type}`) : type;
}
