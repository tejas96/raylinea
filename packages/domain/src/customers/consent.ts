import type { AdvertNeed, ChannelsPack, ContactChannel } from '../channels/pack';
import { dayAfter } from '../format/instant';
import { isMobile } from '../format/phone';
import type { MarketPack } from '../market/pack';

/** What a word to a person is for. `order`: news about what they ordered, which no stop ends but their own. */
export const CONSENT_PURPOSES = ['order', 'advert'] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export const CONSENT_STATES = ['given', 'stopped'] as const;
export type ConsentState = (typeof CONSENT_STATES)[number];

/** How somebody said it. */
export const CONSENT_WAYS = [
  'form',
  'paper',
  'mail',
  'message',
  'call',
  'inPerson',
  'link',
] as const;
export type ConsentWay = (typeof CONSENT_WAYS)[number];

/** One word of a person, as it is kept. */
export interface ConsentWord {
  readonly channel: ContactChannel;
  readonly purpose: ConsentPurpose;
  readonly state: ConsentState;
  /** The company's day. */
  readonly on: string;
}

export interface ConsentView {
  readonly channel: ContactChannel;
  readonly purpose: ConsentPurpose;
  readonly state: ConsentState | 'notAsked';
  readonly on: string | null;
  /** Whether the company may write or call for this purpose today. */
  readonly may: boolean;
  /** Why not, or what it stands on. */
  readonly why: 'stopped' | 'needsYes' | 'needsSignedYes' | 'never' | 'given' | 'enquiry' | 'free';
  /** The last day that the enquiry alone is enough. */
  readonly until: string | null;
}

interface ConsentCase {
  readonly pack: ChannelsPack;
  readonly words: readonly ConsentWord[];
  /** The day of the person's own enquiry; `null` for one that came from a list. */
  readonly enquiredOn: string | null;
  readonly today: string;
}

const needOf = (pack: ChannelsPack, channel: ContactChannel): AdvertNeed =>
  pack.adverts.find((rule) => rule.channel === channel)?.needs ?? 'yes';

const WHY = { yes: 'needsYes', signedYes: 'needsSignedYes', never: 'never' } as const;

const isStopOfOrder = ({ purpose, state }: ConsentWord) =>
  purpose === 'order' && state === 'stopped';

/** What the newest word of a person on one channel lets the company do. A stop counts from its own minute. */
export function consentOf(
  { pack, words, enquiredOn, today }: ConsentCase,
  channel: ContactChannel,
  purpose: ConsentPurpose,
): ConsentView {
  // Who wants no word about their own order wants no adverts either.
  const word = words.find(
    (each) =>
      each.channel === channel &&
      (each.purpose === purpose || (purpose === 'advert' && isStopOfOrder(each))),
  );
  const at = { channel, purpose, state: word?.state ?? 'notAsked', on: word?.on ?? null } as const;
  if (word?.state === 'stopped') return { ...at, may: false, why: 'stopped', until: null };
  if (word?.state === 'given') return { ...at, may: true, why: 'given', until: null };
  const need = needOf(pack, channel);
  if (purpose === 'order' || need === 'nothing')
    return { ...at, may: true, why: 'free', until: null };
  const days = pack.adverts.find((rule) => rule.channel === channel)?.enquiryDays ?? null;
  const until = days === null || enquiredOn === null ? null : dayAfter(enquiredOn, days);
  const isFresh = until !== null && until >= today && need !== 'never';
  return {
    ...at,
    may: isFresh,
    why: isFresh ? 'enquiry' : WHY[need],
    until: isFresh ? until : null,
  };
}

/** The ways by which people of this market are reached, the usual one first. */
export const channelsOf = ({ usual }: ChannelsPack): readonly ContactChannel[] =>
  usual.length > 0 ? usual : ['call', 'mail'];

/** The ways by which this person can be reached about their own wish, the market's usual one first. */
export function openChannels(
  { channels, formats }: Pick<MarketPack, 'channels' | 'formats'>,
  person: { readonly phone: string | null; readonly email: string | null },
  words: readonly ConsentWord[],
): readonly ContactChannel[] {
  const has = (channel: ContactChannel) => {
    if (channel === 'mail') return person.email !== null;
    if (channel === 'letter') return false;
    if (person.phone === null) return false;
    return channel === 'call' || isMobile(formats, person.phone) !== false;
  };
  const isStopped = (channel: ContactChannel) =>
    words.find((word) => word.channel === channel && word.purpose === 'order')?.state === 'stopped';
  return channelsOf(channels).filter((channel) => has(channel) && !isStopped(channel));
}

/** Every way to them is stopped by their own word: nobody calls or writes until they come back. */
export const wantsSilence = (
  words: readonly ConsentWord[],
  open: readonly ContactChannel[],
): boolean => open.length === 0 && words.some(isStopOfOrder);
