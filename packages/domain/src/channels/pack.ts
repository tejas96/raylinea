import type { PackLabel } from '../format/languages';

/** The ways to reach a customer. */
export const CONTACT_CHANNELS = ['call', 'sms', 'whatsapp', 'mail', 'letter'] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

/**
 * What the law asks for before an advert: nothing, a yes, a signed yes. `never`: the channel takes none.
 * News about an order that runs is no advert.
 */
export const ADVERT_NEEDS = ['nothing', 'yes', 'signedYes', 'never'] as const;
export type AdvertNeed = (typeof ADVERT_NEEDS)[number];

export interface AdvertRule {
  readonly channel: ContactChannel;
  readonly needs: AdvertNeed;
  /** For how many days a person's own enquiry stands for the yes. */
  readonly enquiryDays: number | null;
  /** Whether a customer may get adverts for the same kind of goods without a yes, until they say no. */
  readonly isOpenToCustomers: boolean;
}

/** `HH:MM` on the clock of the place where the customer is. */
export interface DayHours {
  readonly from: string;
  readonly to: string;
}

/** `null`: not on that day. */
export interface WeekHours {
  readonly workdays: DayHours | null;
  readonly saturday: DayHours | null;
  readonly sunday: DayHours | null;
}

export interface LeadSource {
  readonly id: string;
  readonly name: PackLabel;
}

/** `pack.channels`: how a company of this market may reach people, and where its leads come from. */
export interface ChannelsPack {
  /** The usual channels, the first one first. */
  readonly usual: readonly ContactChannel[];
  readonly adverts: readonly AdvertRule[];
  /** For adverts by call and text. A region's own hours win. */
  readonly advertHours: WeekHours;
  readonly advertHoursByRegion: Readonly<Record<string, WeekHours>>;
  /** For messages about an order that runs: what a company starts with. */
  readonly serviceHours: WeekHours;
  /** After a stop, the days until one may ask for a yes again. */
  readonly askAgainAfterDays: number | null;
  /** After this many months without use a yes should be asked for again. */
  readonly yesFadesAfterMonths: number | null;
  /** How long the proof of a yes is kept, from its last use. */
  readonly proofMonths: number | null;
  /** How many working days a stop may take to be followed. */
  readonly stopWithinDays: number;
  readonly stopWords: readonly string[];
  /** Who has to agree before a call is recorded. */
  readonly recordingNeeds: 'oneSide' | 'allSides';
  readonly recordingNeedsByRegion: Readonly<Record<string, 'oneSide' | 'allSides'>>;
  readonly leadSources: readonly LeadSource[];
}

const CLOSED: WeekHours = { workdays: null, saturday: null, sunday: null };

/** A pack from before this key says nothing of it, so no message goes out by itself. */
export const NO_CHANNELS: ChannelsPack = {
  usual: [],
  adverts: [],
  advertHours: CLOSED,
  advertHoursByRegion: {},
  serviceHours: CLOSED,
  askAgainAfterDays: null,
  yesFadesAfterMonths: null,
  proofMonths: null,
  stopWithinDays: 0,
  stopWords: [],
  recordingNeeds: 'allSides',
  recordingNeedsByRegion: {},
  leadSources: [],
};
