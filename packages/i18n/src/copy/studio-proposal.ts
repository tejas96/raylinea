import type { DesignTakenWire, TranslatedText } from '@raylinea/contracts';
import type { SystemType } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { SYSTEM_TYPE_NAME } from './proposal-builder-system';
import { DESIGN_FACT, designPriceWaits } from './proposal-design-said';

type T = Translator['t'];

/**
 * The proposal of a design in the Result step: the one button, the line that says it stands on an older version or
 * states another year, and what a person sees before anything of a proposal gives way.
 */
const PLAIN = {
  make: /*i18n*/ { id: 'Make proposal' },
  open: /*i18n*/ { id: 'Open proposal' },
  update: /*i18n*/ { id: 'Update from design' },
  none: /*i18n*/ { id: 'none' },
  typed: /*i18n*/ { id: 'You typed it, so it stays' },
  becomes: /*i18n*/ { id: 'becomes' },
  picturing: /*i18n*/ { id: 'Making the pictures of the house' },
  inTheApp: /*i18n*/ { id: 'The proposal is ready. Find it in Proposals.' },
} as const;

const BEHIND = {
  sent: /*i18n*/ { id: 'Proposal {number} went out from version {version}. It stays as it is.' },
  made: /*i18n*/ { id: 'Proposal {number} is from version {version}.' },
  draft: /*i18n*/ { id: 'The draft proposal is from version {version}.' },
  madeYear: /*i18n*/ { id: '{number} still says {kwh} kWh a year.' },
  draftYear: /*i18n*/ { id: 'The draft still says {kwh} kWh a year.' },
} as const;

/** A draft of something else, or this design's own proposal. */
const ASK = {
  other: {
    title: /*i18n*/ { id: 'Use this design?' },
    take: /*i18n*/ { id: 'Use this design' },
  },
  same: {
    title: /*i18n*/ { id: 'Update the proposal?' },
    take: /*i18n*/ { id: 'Update the proposal' },
  },
} as const;
const KEEP = {
  draft: /*i18n*/ { id: 'Keep the draft' },
  made: /*i18n*/ { id: 'Keep it as it is' },
} as const;
const FROM = {
  design: /*i18n*/ { id: 'This customer has a draft proposal from “Design {number}”.' },
  none: /*i18n*/ { id: 'This customer has a draft proposal with no design.' },
  draft: /*i18n*/ { id: 'This changes in the draft proposal.' },
  made: /*i18n*/ {
    id: 'This changes in proposal {number}. The customer sees it when you share a new version.',
  },
} as const;

const TROUBLE = {
  unsaved: /*i18n*/ { id: 'Your last change is not saved yet. Try again when it is.' },
  offline: /*i18n*/ { id: 'No connection. Try again.' },
  moved_on: /*i18n*/ { id: 'It was just changed. Look at it, then try again.' },
  counting: /*i18n*/ {
    id: 'The energy of a year is still worked out. Try again in a moment.',
  },
  no_year: /*i18n*/ { id: 'We could not get the kWh of this design. Try that again first.' },
  closed: /*i18n*/ { id: 'This lead is closed, so it takes no proposal.' },
  no_panels: /*i18n*/ { id: 'This design has no panels yet.' },
  failed: /*i18n*/ { id: 'That did not work. Try again.' },
} as const;

/** The words of the design's proposal, a group of the studio canvas's. */
export function studioProposalWords(t: T) {
  return {
    ...(Object.fromEntries(
      Object.entries<MessageRef>(PLAIN).map(([key, message]) => [key, t(message)]),
    ) as Record<keyof typeof PLAIN, TranslatedText>),
    /** `sentVersion`: the one the customer has; `null`: nothing was shared. */
    behind: (of: {
      readonly number: string | null;
      readonly version: number;
      readonly sentVersion: number | null;
    }) => {
      const { number, version, sentVersion } = of;
      if (number === null) return t(BEHIND.draft, { version });
      return sentVersion === null
        ? t(BEHIND.made, { number, version })
        : t(BEHIND.sent, { number, version: sentVersion });
    },
    /** `from`: the design the proposal stands on; `null` for none. `number`: this design's own proposal, made. */
    ask: (
      from: { readonly ordinal: number; readonly same: boolean } | null,
      number: string | null,
    ) => {
      const own = from?.same === true;
      const { title, take } = own ? ASK.same : ASK.other;
      const why = () => {
        if (from === null) return t(FROM.none);
        if (!own) return t(FROM.design, { number: from.ordinal });
        return number === null ? t(FROM.draft) : t(FROM.made, { number });
      };
      return {
        ...{ title: t(title), take: t(take), why: why() },
        keep: t(number === null ? KEEP.draft : KEEP.made),
      };
    },
    /** Where only the year of the design is another than the one the proposal states. */
    behindYear: (number: string | null, kwh: string) =>
      number === null ? t(BEHIND.draftYear, { kwh }) : t(BEHIND.madeYear, { number, kwh }),
    row: (of: keyof DesignTakenWire) => t(DESIGN_FACT[of]),
    systemType: (type: SystemType) => t(SYSTEM_TYPE_NAME[type]),
    /** `40 × Adani ELAN Shine 540`: a model has one name in each language. */
    part: (brand: string, count: number | null): TranslatedText =>
      assembled(count === null ? brand : `${count} × ${brand}`),
    priceWaits: designPriceWaits(t),
    trouble: (why: keyof typeof TROUBLE) => t(TROUBLE[why]),
  };
}
