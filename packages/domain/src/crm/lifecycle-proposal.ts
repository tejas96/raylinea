import type { ProposalAnswer } from '../proposals/vocabulary';
import { advanceStage } from './lifecycle';
import { type LeadActResult, type LeadLifecycle, stateMove } from './lifecycle-model';
import type { LeadStage, TaskProvenance } from './vocabulary';

/** What happened to a proposal that its lead answers to: it went out, or the customer answered it. */
export type ProposalNews = 'shared' | ProposalAnswer;

const AFTER_NEWS: Readonly<
  Record<
    ProposalNews,
    {
      readonly stage: LeadStage | null;
      readonly raisesTask: TaskProvenance | null;
    }
  >
> = {
  shared: { stage: 'proposal', raisesTask: 'proposal_shared' },
  /** An Accept never makes the lead won — a person's Mark won does. */
  accept: { stage: null, raisesTask: 'proposal_accepted' },
  /** The rep prepares a new version: the open follow-up stays. */
  negotiate: { stage: 'negotiating', raisesTask: null },
  /** A decline never marks the lead lost: a person gives the reason. */
  decline: { stage: null, raisesTask: 'proposal_declined' },
};

/**
 * What an act on a proposal does to its lead: a parked lead wakes, since the
 * act is activity on it, and the stage moves forward where it is not already there or past —
 * reaching it already is success, never a refusal, and the funnel never runs back.
 */
export function leadAfterProposal(
  lead: LeadLifecycle,
  news: ProposalNews,
): Extract<LeadActResult, { kind: 'moved' }> {
  const { stage, raisesTask } = AFTER_NEWS[news];
  const parked = lead.state === 'snoozed' || lead.state === 'dormant';
  const woken = parked ? { ...lead, state: null, wakeOn: null } : lead;
  const transitions = parked ? stateMove(lead, null, 'automation') : [];
  const advanced = stage === null ? null : advanceStage(woken, stage, 'automation');
  if (advanced?.kind !== 'moved') return { kind: 'moved', next: woken, transitions, raisesTask };
  return {
    kind: 'moved',
    next: advanced.next,
    transitions: [...transitions, ...advanced.transitions],
    raisesTask,
  };
}
