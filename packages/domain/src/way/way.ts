import type { DealFacts } from '../next-step/facts';
import { type PlantState, WAY_PARTS, type WayPart } from './parts';

/** The small line under a part of the way. Its word is `way.said.<key>`. */
export interface WaySaid {
  readonly key: WaySaidKey;
  readonly day: string | null;
}
export const WAY_SAID = ['since', 'lostOn', 'wonOn'] as const;
export type WaySaidKey = (typeof WAY_SAID)[number];

/** How far one part is. `ahead` is not drawn with words. */
export interface WayPartState {
  readonly stands: 'ahead' | 'here' | 'over';
  readonly said: WaySaid | null;
  readonly isLate: boolean;
}

export interface Way {
  /** The part at which the deal stands. */
  readonly at: WayPart;
  readonly isLost: boolean;
  readonly plant: PlantState;
  readonly parts: Readonly<Partial<Record<WayPart, WayPartState>>>;
}

const AHEAD: WayPartState = { stands: 'ahead', said: null, isLate: false };

/**
 * What each part says of a deal, from its own facts. A later part puts its reader in the place of `null`
 * and nothing else changes: `at` is the last part that is reached.
 */
const READERS: Readonly<Record<WayPart, ((facts: DealFacts) => WayPartState) | null>> = {
  lead: ({ lead }) => {
    if (lead.outcome === 'lost') {
      return { stands: 'here', said: { key: 'lostOn', day: lead.closedOn }, isLate: false };
    }
    const isWon = lead.outcome === 'won';
    const said: WaySaid = isWon
      ? { key: 'wonOn', day: lead.closedOn }
      : { key: 'since', day: lead.arrivedOn };
    return { stands: isWon ? 'over' : 'here', said, isLate: false };
  },
  quote: null,
  proposal: null,
  project: null,
  powerOn: null,
  service: null,
};

/** Where a deal stands between the first call and the sun on the roof. */
export function wayOf(facts: DealFacts): Way {
  const states = WAY_PARTS.map((part) => [part, READERS[part]?.(facts) ?? AHEAD] as const);
  const reached = states.filter(([, { stands }]) => stands !== 'ahead');
  return {
    at: reached.at(-1)?.[0] ?? 'lead',
    isLost: facts.lead.outcome === 'lost',
    plant: 'ahead',
    parts: Object.fromEntries(reached),
  };
}
