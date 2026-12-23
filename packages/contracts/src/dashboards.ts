import { FORECAST_STAGES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  amountSchema,
  currencyCodeSchema,
  extensibleEnum,
  nonNegativeAmountSchema,
  provenanceTierSchema,
  uuidSchema,
} from './common';
import { BULK_ASSIGN_MAX } from './crm/assign';
import { memberRefSchema } from './crm/schemas';
import { leadStageSchema, lostReasonSchema } from './crm/vocabulary';
import { errorEnvelope, unauthenticatedEnvelope } from './error';
import { calendarDateSchema } from './tenant-settings';

const c = initContract();

/** A month on the tenant's clock, `YYYY-MM`. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'a month as YYYY-MM');

const countSchema = z.number().int().nonnegative();

/** A lead the attention list names, with what makes it urgent. */
const attentionLeadSchema = z.object({
  leadId: uuidSchema,
  name: z.string().nullable(),
  stage: leadStageSchema,
  /** Whole days in its current funnel stage (the "in [stage] for 34 days"). */
  days: countSchema,
});

/**
 * "What needs you": each item counts what waits and names enough to act on it — leads
 * with no owner past 24 hours, parts paid late, projects blocked on the company itself, the deals
 * waiting longest in their stage, and the reader's own overdue tasks.
 */
export const needsYouSchema = z.object({
  unassigned: z.object({
    count: countSchema,
    oldestHours: countSchema.nullable(),
    /** The waiting leads, oldest first, as many as one bulk assign takes — what *Assign to …* gives. */
    leadIds: z.array(uuidSchema).max(BULK_ASSIGN_MAX),
    /** Who to give them to: the member who can hold a lead with the fewest open ones (plan gap 17). */
    suggested: memberRefSchema.extend({ openLeads: countSchema }).nullable(),
  }),
  paymentsLate: z.object({
    count: countSchema,
    amount: nonNegativeAmountSchema,
    oldestDays: countSchema.nullable(),
    /** The project whose part is late longest — what *Open* opens; `null` when none is late. */
    oldestProjectId: uuidSchema.nullable(),
  }),
  blockedOnUs: z.object({
    count: countSchema,
    oldest: z
      .object({ projectId: uuidSchema, name: z.string().nullable(), days: countSchema })
      .nullable(),
  }),
  waitingLongest: z.array(attentionLeadSchema).max(3),
  myOverdueTasks: countSchema,
  /**
   * Proposals shared and not yet opened: the one waiting longest is what *Open* opens,
   * and one leaves the count at its first open. Absent on an api built before proposals.
   */
  proposalsUnopened: z
    .object({
      count: countSchema,
      oldest: z
        .object({ proposalId: uuidSchema, name: z.string().nullable(), days: countSchema })
        .nullable(),
    })
    .optional(),
});
export type NeedsYou = z.infer<typeof needsYouSchema>;

/** The weighted pipeline (`pipelineForecast`): each stage's proposals at the market's likelihood. */
const forecastObject = z.object({
  expected: nonNegativeAmountSchema,
  /** A figure worked out from other figures: its tier travels with it. */
  tier: provenanceTierSchema,
  /** How many open proposals stand behind it. */
  count: countSchema,
  stages: z.array(
    z.object({
      stage: extensibleEnum(FORECAST_STAGES),
      count: countSchema,
      total: nonNegativeAmountSchema,
      likelihoodPercent: z.string(),
      expected: nonNegativeAmountSchema,
    }),
  ),
});
/** Named, so each route that carries it references the name rather than spelling its whole type. */
export interface ForecastSchema extends ForecastSchemaObject {}
type ForecastSchemaObject = typeof forecastObject;
export const forecastSchema: ForecastSchema = forecastObject;
export type Forecast = z.infer<typeof forecastSchema>;

/**
 * The owner dashboard: one read, scoped by role — the whole company for
 * the EPC Owner, the team for a Sales Manager. Money is figures already
 * recorded: collections from Money due's sums, won from the projects Mark won started,
 * a cancelled one never counted. "This month" is so far, never projected.
 */
export const ownerDashboardSchema = z.object({
  scope: z.enum(['company', 'team']),
  today: calendarDateSchema,
  month: monthSchema,
  currencyCode: currencyCodeSchema,
  needsYou: needsYouSchema,
  cash: z.object({
    collectedThisMonth: amountSchema,
    collectedLastMonth: amountSchema,
    toCollect: nonNegativeAmountSchema,
    late: z.object({ count: countSchema, amount: nonNegativeAmountSchema }),
  }),
  won: z.object({
    thisMonth: z.object({ count: countSchema, amount: nonNegativeAmountSchema }),
    lastMonth: z.object({ count: countSchema, amount: nonNegativeAmountSchema }),
    /** The low median of the last 90 days' won deals and how many it reads. */
    median: z.object({ amount: nonNegativeAmountSchema, of: countSchema }).nullable(),
  }),
  /** The company's monthly target, `null` when none is set — never a nag. */
  target: z.object({ amount: nonNegativeAmountSchema }).nullable(),
  /** Whether the reader may set the company target inline. */
  canSetTarget: z.boolean(),
  /** Open leads by funnel stage, before won (the pipeline: counts until proposals price them). */
  pipeline: z.array(
    z.object({
      stage: leadStageSchema,
      count: countSchema,
      /**
       * What the stage's open proposals are worth, from the latest shared version of each;
       * `null` for a stage no proposal prices. Absent on an api built before proposals.
       */
      value: nonNegativeAmountSchema.nullable().optional(),
    }),
  ),
  /**
   * The forecast: the weighted pipeline — expected, not promised, and never in a total
   * with won. Absent on an api built before proposals.
   */
  forecast: forecastSchema.optional(),
  /** Closed deals over the last `windowDays`. */
  winLoss: z.object({
    windowDays: countSchema,
    won: countSchema,
    lost: countSchema,
    lostReasons: z.array(z.object({ reason: lostReasonSchema, count: countSchema })),
  }),
});
export type OwnerDashboard = z.infer<typeof ownerDashboardSchema>;

/**
 * A target is a goal above zero: a zero target would read as "no target" on the screen while the
 * row says one is set, so clearing is `null` and nothing else.
 */
const targetAmountSchema = nonNegativeAmountSchema.refine(
  (amount) => /[1-9]/.test(amount),
  'a target is above zero; clear it instead',
);

/** Set or clear the company target for the current month; `null` clears it. */
export const setTargetSchema = z
  .object({ month: monthSchema, amount: targetAmountSchema.nullable() })
  .strict();
export type SetTarget = z.infer<typeof setTargetSchema>;

/** A target for any month but the current one: the dashboard sets this month's only. */
export const TARGET_MONTH_NOT_CURRENT = 'TARGET_MONTH_NOT_CURRENT' as const;

export const dashboardsContract = c.router({
  owner: {
    method: 'GET',
    path: '/dashboards/owner',
    summary:
      'The owner dashboard — what needs you, cash, won, pipeline and win/loss, scoped to the company or the team',
    responses: { 200: ownerDashboardSchema, 401: unauthenticatedEnvelope },
  },
  setTarget: {
    method: 'PUT',
    path: '/dashboards/target',
    body: setTargetSchema,
    summary:
      'Set or clear the company target for this month — the same target again changes nothing',
    responses: {
      200: z.object({ target: z.object({ amount: nonNegativeAmountSchema }).nullable() }),
      401: unauthenticatedEnvelope,
      422: errorEnvelope(z.enum([TARGET_MONTH_NOT_CURRENT])),
    },
  },
});
