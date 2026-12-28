import type {
  NotificationChannel,
  NotificationRecipientRule,
  NotificationSource,
  NotificationType,
  NotificationTypeGroup,
  NotificationUrgency,
} from './types';

/**
 * What registering a type fixes: who raises it, who receives it, where it is delivered
 * and how soon. No grouping class — records group by type and subject within a day, and
 * whether a type groups at all is its urgency, so a column for it would be a second vocabulary
 * that can only drift from the first.
 */
export interface NotificationRegistration {
  readonly raisedBy: NotificationSource;
  /** At least one, and more where the matrix addresses several people at once. */
  readonly recipients: readonly [NotificationRecipientRule, ...NotificationRecipientRule[]];
  /** `in_app` is on every row — the record is the truth — and push rides on top. */
  readonly channels: readonly [NotificationChannel, ...NotificationChannel[]];
  readonly urgency: NotificationUrgency;
}

/**
 * The registry: every type, with its registration. "No unregistered notification can
 * exist" is this TYPE rather than a rule anyone has to remember — `Record` means a type with no
 * registration and a registration for no type each fail to compile, so the mistake is
 * unrepresentable instead of caught.
 *
 * Every cell is read from the event matrix and none is invented. Delivery — resolving a recipient
 * rule to people, holding a push for quiet hours, honouring a mute — reads this and is built by
 * the slice that owns those rows.
 */
export const NOTIFICATION_REGISTRY: Record<NotificationType, NotificationRegistration> = {
  proposal_opened: {
    raisedBy: 'proposals',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** The one immediate type here: a call going wrong is worth interrupting someone for. */
  agent_escalation: {
    raisedBy: 'sales_execution',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'immediate',
  },
  /** No push: the day's list is the surface, and the record is the nudge beside it. */
  follow_up_due: {
    raisedBy: 'sales_execution',
    recipients: ['subject_owner'],
    channels: ['in_app'],
    urgency: 'standard',
  },
  survey_submitted: {
    raisedBy: 'survey',
    recipients: ['subject_assignee'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** An engineer sent a design back: the one person they picked hears what must change. */
  design_returned: {
    raisedBy: 'design',
    recipients: ['subject_assignee'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** A person asked one engineer to sign a design: there is no queue to find it in, so it sounds. */
  signoff_requested: {
    raisedBy: 'design',
    recipients: ['subject_assignee'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  payment_due: {
    raisedBy: 'payments',
    recipients: ['capability_holders', 'epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** Money came in on a project: its manager hears who recorded what. */
  payment_recorded: {
    raisedBy: 'payments',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** A payment was taken back: the people who answer for the money hear it. */
  payment_reversed: {
    raisedBy: 'payments',
    recipients: ['capability_holders', 'epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  lead_unassigned_24h: {
    raisedBy: 'crm',
    recipients: ['epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** A lead was given to someone; its subject is the lead, its recipient its new owner. */
  /**
   * A project moved by its proof (an install tick, a document) or by someone other than its manager
   * (ruling 2026-11-10): the manager is told what moved it and why, so nothing moves silently.
   */
  project_moved: {
    raisedBy: 'projects',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  lead_assigned: {
    raisedBy: 'crm',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /**
   * A capture met an existing customer and was logged on their lead, or a colleague who
   * cannot see that lead asked its owner for it; its subject is the existing lead.
   */
  lead_enquiry: {
    raisedBy: 'crm',
    recipients: ['subject_owner'],
    channels: ['in_app'],
    urgency: 'standard',
  },
  /**
   * Someone signing up asked to be added to this company; its subject is the asker's
   * account. Never an invitation: an invitation carries an inviter and a preset, a request has
   * neither.
   */
  join_requested: {
    raisedBy: 'team',
    recipients: ['epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /**
   * The person an invite reached says it was not for them (`M01.2` S1.wrong.2); its subject is
   * the invitation, now void.
   */
  invite_declined: {
    raisedBy: 'team',
    recipients: ['epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /**
   * The person a run-out invite reached asks for a fresh one (`M01.2` S1.wrong.1); its subject is
   * the invitation. It goes to whoever sent it; once that person is no EPC Owner, it falls to the
   * EPC Owners, the recipient of last resort (`NOTIFICATION_RECIPIENT_RULES`).
   */
  reinvite_requested: {
    raisedBy: 'team',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /**
   * A notice of the dunning ladder; its subject is the `dunning_event` it fans out from.
   * Its out-of-app SMS leg is the market pack's, never a
   * channel here.
   */
  dunning_notice: {
    raisedBy: 'billing',
    recipients: ['epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** A trial nudge: the dunning pipeline, the same channels and the same subject. */
  trial_nudge: {
    raisedBy: 'billing',
    recipients: ['epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** An announcement from the platform; its subject is the company it is addressed to. */
  /**
   * The month in four figures for whoever reads the company's reports: written in-app,
   * where the owner reads things, and never pushed — a summary interrupts no one.
   */
  monthly_summary: {
    raisedBy: 'reporting',
    recipients: ['capability_holders', 'epc_owner'],
    channels: ['in_app'],
    urgency: 'standard',
  },
  /**
   * The second immediate type: a customer said yes, and it never groups. The record lands at
   * once; a push after hours waits for the working morning.
   */
  proposal_accepted: {
    raisedBy: 'customer_link',
    recipients: ['subject_owner', 'epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'immediate',
  },
  /**
   * The matrix names the rep and their Sales Manager; no manager mapping exists before HR, so the
   * EPC Owner stands in (owner ruling 2026-11-13).
   */
  proposal_declined: {
    raisedBy: 'customer_link',
    recipients: ['subject_owner', 'epc_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  negotiation_requested: {
    raisedBy: 'customer_link',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /** The reply is a call the record's owner makes; the page never shows one. */
  customer_question: {
    raisedBy: 'customer_link',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  customer_call_requested: {
    raisedBy: 'customer_link',
    recipients: ['subject_owner'],
    channels: ['in_app', 'push'],
    urgency: 'standard',
  },
  /**
   * The matrix routes an announcement to its own audience, by default the EPC Owner: a notice about
   * a record goes to that record's owner — a proposal whose PDF could not be made, to its lead's
   * owner — and one with no owner falls back to the EPC Owner, as every type's
   * delivery does when no one else is left (`recipientsFor`).
   */
  system: {
    raisedBy: 'platform',
    recipients: ['subject_owner'],
    channels: ['in_app'],
    urgency: 'standard',
  },
};

/**
 * Which group each SOURCE belongs to, and through it every type that source raises.
 *
 * Derived rather than stored per type: a `typeGroup` on each registration would be a second copy
 * of a fact this one table already carries, and two copies of a correct fact still diverge. The
 * `Record` is the mechanism — a source with no group fails to compile, so the module that adds
 * one is made to say where its notifications belong.
 */
const GROUP_BY_SOURCE: Record<NotificationSource, NotificationTypeGroup> = {
  crm: 'sales',
  proposals: 'sales',
  sales_execution: 'sales',
  customer_link: 'sales',
  survey: 'delivery',
  design: 'delivery',
  projects: 'delivery',
  payments: 'payments',
  team: 'team',
  billing: 'billing',
  reporting: 'sales',
  platform: 'team',
};

/** The group a type belongs to, read from what raises it. */
export function typeGroupOf(type: NotificationType): NotificationTypeGroup {
  return GROUP_BY_SOURCE[NOTIFICATION_REGISTRY[type].raisedBy];
}
