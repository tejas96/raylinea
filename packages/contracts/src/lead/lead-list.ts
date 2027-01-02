import { STEP_URGENCIES } from '@raylinea/domain';
import { z } from 'zod';
import { amountSchema, uuidSchema } from '../common';
import { listQuerySchema } from '../list';
import { memberFaceSchema } from '../person';
import { leadSchema } from './lead';

/** What a list of leads shows: the ones at work, those whose follow-up is due, the closed, the deleted. */
export const LEAD_VIEWS = ['open', 'due', 'unanswered', 'won', 'lost', 'all', 'deleted'] as const;
export type LeadView = (typeof LEAD_VIEWS)[number];

export const leadScopeSchema = z.object({
  view: z.enum(LEAD_VIEWS).default('open'),
  boardId: uuidSchema.optional(),
  /** `mine`, `nobody`, or the id of a person. */
  people: z.union([z.enum(['mine', 'nobody']), uuidSchema]).optional(),
  territoryId: uuidSchema.optional(),
});
export type LeadScope = z.input<typeof leadScopeSchema>;

export const leadListQuerySchema = listQuerySchema([
  'arrivedAt',
  'name',
  'value',
  'size',
  'stage',
  'dueOn',
  'lastTalkAt',
]).merge(leadScopeSchema);
export type LeadListQuery = z.infer<typeof leadListQuerySchema>;

/** The same words and filters as the list, without its pages. */
export const leadFilterQuerySchema = leadListQuerySchema.omit({ limit: true, page: true });
export type LeadFilterQuery = z.infer<typeof leadFilterQuerySchema>;

export const leadColumnSchema = z.object({
  stageId: uuidSchema,
  count: z.number().int(),
  /** Of those with a value. */
  sumAmount: amountSchema.nullable(),
  leads: z.array(leadSchema),
});
export type LeadColumn = z.infer<typeof leadColumnSchema>;

export const leadPinSchema = z.object({
  id: uuidSchema,
  customerId: uuidSchema,
  name: z.string(),
  place: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  /** It stands for the town or the post code, not for the house. */
  isApproximate: z.boolean(),
  stageId: uuidSchema,
  urgency: z.enum(STEP_URGENCIES),
});
export type LeadPin = z.infer<typeof leadPinSchema>;

export const leadMapSchema = z.object({
  pins: z.array(leadPinSchema),
  /** How many of the filter have no pin. */
  withoutPin: z.number().int(),
  totalCount: z.number().int(),
  /** The list that stands in for the map: how many in each town. */
  towns: z.array(z.object({ name: z.string().nullable(), count: z.number().int() })),
});
export type LeadMap = z.infer<typeof leadMapSchema>;

export const leadCountsSchema = z.object({
  open: z.number().int(),
  /** Follow-ups of today and before. */
  due: z.number().int(),
  /** New ones that nobody tried to reach. */
  unanswered: z.number().int(),
  won: z.number().int(),
  lost: z.number().int(),
  all: z.number().int(),
});
export type LeadCounts = z.infer<typeof leadCountsSchema>;

/** What stands in one column of a list and how often, without the filter on that column itself. */
export const leadValuesSchema = z.object({
  items: z.array(
    z.object({
      value: z.string(),
      count: z.number().int(),
      /** Of those with a value. */
      sumAmount: amountSchema.nullable(),
      /** Who it is, in a column of people. */
      name: z.string().nullable(),
    }),
  ),
});
export type LeadValues = z.infer<typeof leadValuesSchema>;

const sourceLineSchema = z.object({
  source: z.string(),
  leads: z.number().int(),
  won: z.number().int(),
  lost: z.number().int(),
  wonAmount: amountSchema,
  /** What the company says that it paid in this time, and so for one lead and one sale. */
  costAmount: amountSchema.nullable(),
  perLeadAmount: amountSchema.nullable(),
  perWonAmount: amountSchema.nullable(),
});
export const sourceReportSchema = z.object({
  items: z.array(sourceLineSchema),
  currencyCode: z.string(),
});
export type SourceReport = z.infer<typeof sourceReportSchema>;
export type SourceLine = z.infer<typeof sourceLineSchema>;

/** How fast new leads are answered, in working minutes. */
export const answerReportSchema = z.object({
  goalMinutes: z.number().int(),
  items: z.array(
    z.object({
      member: memberFaceSchema.nullable(),
      answered: z.number().int(),
      /** The one in the middle; `null` while nobody was answered. */
      minutes: z.number().int().nullable(),
      inTime: z.number().int(),
      waiting: z.number().int(),
    }),
  ),
});
export type AnswerReport = z.infer<typeof answerReportSchema>;
