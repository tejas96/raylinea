import { type Freshness, issueBlockedBy } from '../format/freshness';
import type { ProposalAnswer, ProposalStatus } from './vocabulary';

/**
 * The proposal status machine: status moves by ACTS, never by edits. Sharing
 * is a person's explicit mark; accept, negotiate and decline arrive from the customer's link, one
 * answer per version; a newer proposal shared on the lead supersedes an older one; a person, or
 * the lead closing, withdraws. Each act is a pure function over these facts — the api stamps who
 * and when and writes the answer in one transaction.
 */
export interface ProposalStatusFacts {
  readonly status: ProposalStatus;
  /** The newest generated version; `null` for a draft never generated. */
  readonly latestVersion: number | null;
  /** The version the customer's link serves — the latest SHARED one; `null` before the first share. */
  readonly sharedVersion: number | null;
  /** What the customer answered on the shared version; `null` while it is unanswered. */
  readonly answer: ProposalAnswer | null;
}

/** Why an act is refused — the api answers each with its error code, and nothing changes. */
export const PROPOSAL_ACT_REFUSALS = [
  /** No version exists: a draft has nothing to share or withdraw. */
  'not_generated',
  /** The lead is lost, disqualified or junk: reopen it first. */
  'lead_closed',
  /** Withdrawn or superseded, and nothing newer was generated: nothing revives by itself. */
  'nothing_new_to_share',
  /** The customer's link serves no version of this proposal. */
  'not_shared',
  /** This version already took its one answer. */
  'already_answered',
  /** The answer names a version the link no longer serves. */
  'version_not_current',
  /** The deal is already won: the link has no answer to give. */
  'deal_won',
  /** Already withdrawn or superseded. */
  'not_active',
  /** A version exists: a generated proposal is withdrawn, never discarded. */
  'already_generated',
  /** The newest version's figures are no longer current: generate again before sharing. */
  'figures_not_current',
] as const;
export type ProposalActRefusal = (typeof PROPOSAL_ACT_REFUSALS)[number];

/** What an act on a proposal reads of its deal: a closed or a won one takes few of them. */
export interface DealStanding {
  /** Lost, disqualified or junk, until a reopen. */
  readonly closed: boolean;
  readonly won: boolean;
}

interface Refused {
  readonly kind: 'refused';
  readonly refusal: ProposalActRefusal;
}

/** An act's answer: the proposal after it, or why it was refused, with nothing changed. */
export type ProposalActResult =
  | { readonly kind: 'moved'; readonly next: ProposalStatusFacts }
  | Refused;

export type ProposalShareResult =
  | {
      readonly kind: 'moved';
      readonly next: ProposalStatusFacts;
      /** A newer version went out: every other live proposal on the deal turns superseded. */
      readonly goesLive: boolean;
      /** The customer has not answered the version they now hold, so someone follows it up. */
      readonly awaitsAnswer: boolean;
    }
  | Refused;

function refused(refusal: ProposalActRefusal): Refused {
  return { kind: 'refused', refusal };
}

/**
 * *Share*: the person's mark that the latest version went out. A newer version
 * than the link serves goes live — the status reads `shared` and answering opens on it — and a
 * version already live is simply shared again. Each share awaits an answer, except a share again of
 * a version the customer already answered: nobody chases an answer.
 */
export function shareProposal(
  proposal: ProposalStatusFacts,
  deal: Pick<DealStanding, 'closed'>,
): ProposalShareResult {
  if (proposal.latestVersion === null) return refused('not_generated');
  if (deal.closed) return refused('lead_closed');
  const goesLive = proposal.latestVersion !== proposal.sharedVersion;
  const dead = proposal.status === 'withdrawn' || proposal.status === 'superseded';
  if (!goesLive && dead) return refused('nothing_new_to_share');
  return {
    kind: 'moved',
    next: goesLive
      ? { ...proposal, status: 'shared', sharedVersion: proposal.latestVersion, answer: null }
      : proposal,
    goesLive,
    awaitsAnswer: goesLive || proposal.answer === null,
  };
}

const AFTER_ANSWER: Readonly<Record<ProposalAnswer, ProposalStatus>> = {
  accept: 'accepted',
  /** The proposal stays shared while the rep prepares a new version. */
  negotiate: 'shared',
  decline: 'declined',
};

/**
 * The customer's answer from their link: on the version the link
 * serves, once. Refused on a version the link no longer serves, on one already answered, on a
 * deal already won or closed, and — an Accept alone, the one answer that commits money — on
 * figures no longer current. A refusal records nothing.
 */
export function answerProposal(
  proposal: ProposalStatusFacts,
  deal: DealStanding,
  answer: ProposalAnswer,
  version: number,
  /** The served version's figures as they stand now — what Share also reads. */
  figures: Freshness,
): ProposalActResult {
  if (proposal.sharedVersion === null || proposal.status === 'draft') return refused('not_shared');
  if (proposal.status === 'withdrawn' || proposal.status === 'superseded') {
    return refused('not_active');
  }
  if (deal.closed) return refused('lead_closed');
  if (deal.won) return refused('deal_won');
  if (version !== proposal.sharedVersion) return refused('version_not_current');
  if (proposal.answer !== null) return refused('already_answered');
  if (answer === 'accept' && issueBlockedBy(figures) !== null) {
    return refused('figures_not_current');
  }
  return { kind: 'moved', next: { ...proposal, status: AFTER_ANSWER[answer], answer } };
}

/** The statuses of a proposal the customer's link is serving: shared, and answered or not. */
export const PROPOSAL_STATUSES_ON_A_LINK = [
  'shared',
  'accepted',
  'declined',
] as const satisfies readonly ProposalStatus[];

function isLive(status: ProposalStatus): boolean {
  return (PROPOSAL_STATUSES_ON_A_LINK as readonly ProposalStatus[]).includes(status);
}

/**
 * What a proposal reads once a NEWER proposal on its lead is marked shared: a live one
 * turns superseded; a draft, and one already withdrawn or superseded, stays as it is. A newer
 * proposal that only generated supersedes nothing.
 */
export function statusWhenSuperseded(status: ProposalStatus): ProposalStatus {
  return isLive(status) ? 'superseded' : status;
}

/**
 * What a proposal reads once its lead is marked lost, disqualified or junk: a live one
 * is withdrawn, and its link shows the no-longer-active page. A draft stays a draft — no link was
 * ever minted for it.
 */
export function statusWhenLeadCloses(status: ProposalStatus): ProposalStatus {
  return isLive(status) ? 'withdrawn' : status;
}

/**
 * A proposal the lead is still working with — its draft, or one the customer's link serves — so two
 * of them is the collision a person settles. A won deal has none: its project runs on
 * one proposal and the rest are history.
 */
export function liveOnItsLead(status: ProposalStatus, won: boolean): boolean {
  return !won && (status === 'draft' || isLive(status));
}

/**
 * A person withdraws their proposal: any generated proposal that is not already
 * withdrawn or superseded, on a deal not yet won — a won deal's project runs on its proposal.
 * Nothing withdraws by itself, and the deal does not move.
 */
export function withdrawProposal(
  proposal: ProposalStatusFacts,
  deal: Pick<DealStanding, 'won'>,
): ProposalActResult {
  if (proposal.latestVersion === null) return refused('not_generated');
  if (deal.won) return refused('deal_won');
  if (proposal.status === 'withdrawn' || proposal.status === 'superseded') {
    return refused('not_active');
  }
  return { kind: 'moved', next: { ...proposal, status: 'withdrawn' } };
}

/** What Mark won may take from a proposal. */
export type WonBasis =
  /** The latest shared version was accepted: its payable and its payment plan stand, untyped. */
  | { readonly kind: 'accepted_version'; readonly version: number }
  /** An earlier version was accepted and a newer shared one is not answered: the typed value stands. */
  | {
      readonly kind: 'newer_version_unanswered';
      readonly acceptedVersion: number;
      readonly sharedVersion: number;
    }
  /** Nothing was accepted: the typed value and the company's default payment terms stand. */
  | { readonly kind: 'no_acceptance' };

/**
 * The basis Mark won opens on. Only an acceptance of the latest shared version pre-fills it; the
 * server reads this from the lead itself and refuses a value or a version that disagrees.
 */
export function wonBasisOf(
  proposal: ProposalStatusFacts | null,
  earlierAcceptedVersion: number | null,
): WonBasis {
  if (proposal !== null && proposal.sharedVersion !== null) {
    if (proposal.status === 'accepted' && proposal.answer === 'accept') {
      return { kind: 'accepted_version', version: proposal.sharedVersion };
    }
    if (proposal.status === 'shared' && earlierAcceptedVersion !== null) {
      return {
        kind: 'newer_version_unanswered',
        acceptedVersion: earlierAcceptedVersion,
        sharedVersion: proposal.sharedVersion,
      };
    }
  }
  return { kind: 'no_acceptance' };
}
