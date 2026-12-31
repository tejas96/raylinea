/**
 * Lead Detail's closed sets: the actions, the sections and the state acts
 * in the order they stand, and why a number is not dialled.
 */

/** The four actions on every lead, in the order they stand: Call first. */
export const LEAD_DETAIL_ACTIONS = ['call', 'message', 'log', 'visit'] as const;
export type LeadDetailAction = (typeof LEAD_DETAIL_ACTIONS)[number];

/** The five sections, in the order their tabs stand. */
export const LEAD_DETAIL_SECTIONS = ['timeline', 'site', 'proposals', 'tasks', 'files'] as const;
export type LeadDetailSection = (typeof LEAD_DETAIL_SECTIONS)[number];

/** The R9 acts a person takes on a lead; Mark qualified sits on the qualify card. */
export const LEAD_STATE_ACTS = ['snooze', 'wake', 'disqualify', 'junk', 'reopen'] as const;
export type LeadStateAct = (typeof LEAD_STATE_ACTS)[number];

/** Why no call is offered for the customer's number. */
export type DialBlock = 'do_not_call' | 'wrong_number';

export type DialOffer =
  | { readonly kind: 'dial'; readonly phoneE164: string }
  | { readonly kind: 'blocked'; readonly reason: DialBlock };
