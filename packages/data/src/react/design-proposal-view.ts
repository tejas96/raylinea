import type {
  DesignProposal,
  DesignProposalAnswer,
  DesignTakenWire,
  ProposalPageOpen,
} from '@raylinea/contracts';
import { sameContent } from '@raylinea/domain';
import type { CountedOnNow } from './design-counted-now';
import type { HouseCamera } from './use-house-camera';

export type {
  House3dMade,
  House3dOf,
  HouseCamera,
  HouseShots,
  HouseShutter,
  ViewShots,
} from './use-house-camera';

/**
 * The proposal of the design, as the Result step shows it: the one button that makes or opens it, the line that
 * says it stands on an older version or states another year, and what a person sees before anything of a proposal
 * gives way.
 */

/** Why a press gave no proposal. */
export type ProposalTrouble =
  /** What is drawn could not be saved. */
  | 'unsaved'
  | 'offline'
  /** The design, or the proposal, was changed since: the next press is for how it stands now. */
  | 'moved_on'
  /** What the design gives in a year is still worked out: a proposal without it would say another number. */
  | 'counting'
  /** It could not be worked out: the Result step says so, and asks for it again. */
  | 'no_year'
  | 'closed'
  | 'no_panels'
  | 'failed';

/** A proposal that stands on the design as it was, or on its year as it was counted then. */
export interface ProposalBehind {
  /** `null`: a draft that was never made into a document. */
  readonly number: string | null;
  readonly version: number;
  /** The version of the design that the customer has; `null`: nothing was shared. */
  readonly sentVersion: number | null;
  /** The kWh of a year it states, where nothing but the design's own year is another now; else `null`. */
  readonly statedKwh: number | null;
  /** The person may fill it again. */
  readonly mayUpdate: boolean;
}

/** `null`: it stands on the design as it is, or on a year that is still worked out. */
export function behindOf(
  { proposal, mayMake }: DesignProposal,
  design: Pick<CountedOnNow, 'year' | 'yearComing'>,
): ProposalBehind | null {
  if (proposal === null) return null;
  const { number, version, sentVersion, changed, yearlyKwh = null } = proposal;
  const year = design.year();
  const moved = year.kind === 'known' && !design.yearComing() && year.kwh !== yearlyKwh;
  const statedKwh = !changed && moved ? yearlyKwh : null;
  if (!changed && statedKwh === null) return null;
  return { number, version, sentVersion, statedKwh, mayUpdate: mayMake };
}

/** To a proposal, and which page of it: one that was made for the customer opens as it was made. */
export interface ProposalDoor {
  readonly proposalId: string;
  readonly page: ProposalPageOpen;
}
export type ToProposal = (door: ProposalDoor) => void;

/** What would give way in a proposal, before it does. */
export interface ProposalAsks extends Extract<DesignProposalAnswer, { answer: 'asks' }> {
  /** What would be another than it is, in the order it is read, and always the price. */
  readonly rows: readonly (keyof DesignTakenWire)[];
  /** Its number, where it is of this design and has one. */
  readonly number: string | null;
}

const TAKEN: Readonly<Record<keyof DesignTakenWire, number>> = {
  capacityKw: 0,
  systemType: 1,
  panels: 2,
  inverters: 3,
  batteryKwh: 4,
  yearlyKwh: 5,
  yearlyFallPercent: 6,
  extras: 7,
  price: 8,
  batteryPrice: 9,
};
const IN_ORDER = (Object.keys(TAKEN) as (keyof DesignTakenWire)[]).sort(
  (one, other) => TAKEN[one] - TAKEN[other],
);

/**
 * The rows of the ask. What a person typed stands as it is, and is shown with that said; a battery with no price
 * says why where the price of the system does not.
 */
export const rowsAsked = ({
  before,
  after,
  stays,
  priceWaits,
}: Extract<DesignProposalAnswer, { answer: 'asks' }>): ProposalAsks['rows'] => {
  const unpriced = after.batteryKwh !== null && after.batteryPrice === null;
  const said: Partial<Record<keyof DesignTakenWire, boolean>> = {
    price: true,
    yearlyKwh: stays.months,
    batteryPrice: stays.batteryPrice || (unpriced && stays.price && priceWaits !== null),
  };
  return IN_ORDER.filter((row) => said[row] === true || !sameContent(before[row], after[row]));
};

export interface DesignProposalScreen {
  /** The button; `null`: this person makes none, and there is none to open. */
  readonly act: 'coming' | 'make' | 'open' | null;
  readonly behind: ProposalBehind | null;
  readonly sending: boolean;
  /** `on`: the button waits for the pictures of the house. */
  readonly house: HouseCamera;
  readonly trouble: ProposalTrouble | null;
  /** The person sends proposals, and the customer has none of this design yet. */
  readonly maySend: boolean;
  readonly asks: ProposalAsks | null;
  readonly moves: {
    /** Makes it or opens it. `go`: once there is one to go to. */
    readonly open: (go: ToProposal) => void;
    /** *Update from design*. */
    readonly update: (go: ToProposal) => void;
    /** What the design has goes in, as the person saw it. */
    readonly take: (go: ToProposal) => void;
    /** The proposal stays as it is; the one that was to be opened opens. */
    readonly keep: (go: ToProposal) => void;
    readonly close: () => void;
  };
}
