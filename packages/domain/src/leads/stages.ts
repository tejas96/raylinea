import type { CustomerType } from '../customers/kinds';

/**
 * What a stage means, whatever a company calls it. Moves by themselves, reports and automations go by the
 * meaning, so a company can rename and reorder its stages and nothing stops.
 */
export const STAGE_MEANINGS = [
  'new',
  'contacted',
  'surveyPlanned',
  'surveyDone',
  'proposalSent',
  'technicalTalk',
  'priceTalk',
  'negotiation',
  'orderAwaited',
  'won',
  'lost',
] as const;
export type StageMeaning = (typeof STAGE_MEANINGS)[number];

/** The parts of a sale, in their order. Every stage stands in one. */
export const STAGE_PHASES = ['enquiry', 'visit', 'offer', 'closed'] as const;
export type StagePhase = (typeof STAGE_PHASES)[number];
/** Where a company adds stages of its own. */
export const OPEN_PHASES = ['enquiry', 'visit', 'offer'] as const satisfies readonly StagePhase[];

/** Orange is kept for a plant that runs, and red for what is late or wrong. */
export const STAGE_TONES = ['neutral', 'info', 'success', 'warning'] as const;
export type StageTone = (typeof STAGE_TONES)[number];

/** Whose turn it is while a lead stands there. */
export const STAGE_TURNS = ['us', 'customer', 'nobody'] as const;
export type StageTurn = (typeof STAGE_TURNS)[number];

interface MeaningLine {
  readonly phase: StagePhase;
  readonly tone: StageTone;
  readonly turn: StageTurn;
  /** The days that a lead usually stays; `null` for an end. */
  readonly usualDays: number | null;
}

const MEANINGS: Readonly<Record<StageMeaning, MeaningLine>> = {
  new: { phase: 'enquiry', tone: 'neutral', turn: 'us', usualDays: 1 },
  contacted: { phase: 'enquiry', tone: 'neutral', turn: 'us', usualDays: 3 },
  surveyPlanned: { phase: 'visit', tone: 'neutral', turn: 'us', usualDays: 5 },
  surveyDone: { phase: 'visit', tone: 'neutral', turn: 'us', usualDays: 3 },
  proposalSent: { phase: 'offer', tone: 'neutral', turn: 'customer', usualDays: 7 },
  technicalTalk: { phase: 'offer', tone: 'neutral', turn: 'us', usualDays: 10 },
  priceTalk: { phase: 'offer', tone: 'neutral', turn: 'customer', usualDays: 10 },
  negotiation: { phase: 'offer', tone: 'neutral', turn: 'customer', usualDays: 7 },
  orderAwaited: { phase: 'offer', tone: 'neutral', turn: 'customer', usualDays: 14 },
  won: { phase: 'closed', tone: 'success', turn: 'nobody', usualDays: null },
  lost: { phase: 'closed', tone: 'neutral', turn: 'nobody', usualDays: null },
};
export const meaningLineOf = (meaning: StageMeaning): MeaningLine => MEANINGS[meaning];

interface StartBoard {
  /** Its word is `board.<key>` until the company names it. */
  readonly key: 'homes' | 'business';
  readonly types: readonly CustomerType[];
  readonly stages: readonly StageMeaning[];
}

/** What a new company begins with. */
export const START_BOARDS: readonly StartBoard[] = [
  {
    key: 'homes',
    types: ['home', 'ownersGroup'],
    stages: [
      'new',
      'contacted',
      'surveyPlanned',
      'surveyDone',
      'proposalSent',
      'negotiation',
      'won',
      'lost',
    ],
  },
  {
    key: 'business',
    types: ['business', 'industry', 'institution'],
    stages: [
      'new',
      'contacted',
      'surveyPlanned',
      'surveyDone',
      'proposalSent',
      'technicalTalk',
      'priceTalk',
      'negotiation',
      'orderAwaited',
      'won',
      'lost',
    ],
  },
];
export type StartBoardKey = StartBoard['key'];

export const BOARD_NAME_MAX = 40;
export const STAGE_NAME_MAX = 40;
export const BOARDS_MAX = 12;
export const STAGES_MAX = 20;
export const STAGE_DAYS_MAX = 365;

/** The board of a lead: the first one that takes its type, or the one that takes the rest. */
export function boardFor<
  Board extends { readonly types: readonly string[]; readonly isRest: boolean },
>(boards: readonly Board[], type: CustomerType | null): Board | undefined {
  const fitting = type === null ? undefined : boards.find(({ types }) => types.includes(type));
  return fitting ?? boards.find(({ isRest }) => isRest) ?? boards[0];
}

interface PlacedStage {
  readonly id: string;
  /** `null` for a stage that the company added. */
  readonly meaning: StageMeaning | null;
  readonly phase: StagePhase;
  readonly position: number;
}

export type Outcome = 'open' | 'won' | 'lost';
export const OUTCOMES = ['open', 'won', 'lost'] as const;

export const outcomeOf = ({ meaning }: { readonly meaning: StageMeaning | null }): Outcome =>
  meaning === 'won' || meaning === 'lost' ? meaning : 'open';

/** The stage of a board that stands for one of another board: the same meaning, else the phase, else the first. */
export function stageLike<Stage extends PlacedStage>(
  stages: readonly Stage[],
  like: { readonly meaning: StageMeaning | null; readonly phase: StagePhase },
): Stage | undefined {
  const same =
    like.meaning === null ? undefined : stages.find((each) => each.meaning === like.meaning);
  return same ?? stages.find(({ phase }) => phase === like.phase) ?? stages[0];
}

/**
 * The stage to which something that happened takes a lead by itself, or `null`. Only forward, never from
 * an end, and once for each thing: a person who moves the lead back is not overruled by the next call.
 */
export function stageAfter<Stage extends PlacedStage>(
  stages: readonly Stage[],
  lead: { readonly stageId: string; readonly movesDone: readonly string[] },
  happened: StageMeaning,
): Stage | null {
  const now = stages.find(({ id }) => id === lead.stageId);
  const next = stages.find(({ meaning }) => meaning === happened);
  if (now === undefined || next === undefined || lead.movesDone.includes(happened)) return null;
  return outcomeOf(now) === 'open' && next.position > now.position ? next : null;
}

const KEPT: readonly (StageMeaning | null)[] = [
  'new',
  'contacted',
  'surveyPlanned',
  'surveyDone',
  'proposalSent',
  'won',
  'lost',
];
/** Leads go there by themselves, or begin and end there. It can have another name, and it stays. */
export const isBuiltIn = ({ meaning }: { readonly meaning: StageMeaning | null }): boolean =>
  KEPT.includes(meaning);

/** The stages in the order that a person gave them: each stays in its part of the sale. */
export function inPhases<Stage extends { readonly id: string; readonly phase: StagePhase }>(
  stages: readonly Stage[],
  order: readonly string[],
): Stage[] {
  const placeOf = ({ id, phase }: Stage) => {
    const asked = order.indexOf(id);
    return STAGE_PHASES.indexOf(phase) * STAGES_MAX * 2 + (asked < 0 ? STAGES_MAX : asked);
  };
  return [...stages].sort((one, other) => placeOf(one) - placeOf(other));
}
