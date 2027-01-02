/** What people do with a customer and write down. */
export const TALK_KINDS = ['call', 'visit', 'message'] as const;
export type TalkKind = (typeof TALK_KINDS)[number];

/** How a call or a visit ended. */
export const CALL_RESULTS = ['talked', 'noAnswer', 'busy', 'wantsQuote', 'notInterested'] as const;
export const VISIT_RESULTS = ['done', 'nobodyThere', 'wantsQuote', 'notInterested'] as const;
export const TALK_RESULTS = [
  'talked',
  'noAnswer',
  'busy',
  'wantsQuote',
  'notInterested',
  'done',
  'nobodyThere',
  'opened',
] as const;
export type TalkResult = (typeof TALK_RESULTS)[number];

/** Each kind has its own answers. `opened`: our page opened the person's own app, and cannot know more. */
const RESULTS: Readonly<Record<TalkKind, readonly TalkResult[]>> = {
  call: CALL_RESULTS,
  visit: VISIT_RESULTS,
  message: ['opened', 'talked'],
};
export const resultsOf = (kind: TalkKind): readonly TalkResult[] => RESULTS[kind];
export const isResultOf = (kind: TalkKind, result: TalkResult): boolean =>
  RESULTS[kind].includes(result);

const NO_TALK: readonly TalkResult[] = ['noAnswer', 'busy', 'nobodyThere', 'opened'];
/** Whether the customer was reached: only then do they know of us. */
export const isReached = (result: TalkResult): boolean => !NO_TALK.includes(result);

/** Any try to reach the customer, which is what the clock of a new lead asks for. */
export const TALK_NOTE_MAX = 4_000;
export const MENTIONS_MAX = 20;

/** The parts of a customer's timeline that a person can look at alone. */
export const TIMELINE_PARTS = [
  'talks',
  'visits',
  'notes',
  'offers',
  'papers',
  'money',
  'changes',
] as const;
export type TimelinePart = (typeof TIMELINE_PARTS)[number];
