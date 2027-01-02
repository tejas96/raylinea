import {
  ANSWER_MINUTES_MAX,
  BOARD_NAME_MAX,
  CHOICE_LISTS,
  CHOICE_NAME_MAX,
  CUSTOMER_TYPES,
  OWN_FIELD_KINDS,
  OWN_FIELD_NAME_MAX,
  OWN_OPTIONS_MAX,
  STAGE_DAYS_MAX,
  STAGE_MEANINGS,
  STAGE_NAME_MAX,
  STAGE_PHASES,
  STAGE_TONES,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { clockTimeSchema, extensibleEnum, uuidSchema } from '../common';
import { languageSchema } from '../customer/customer';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from '../error';
import { memberFaceSchema } from '../person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const version = z.number().int();
const PEOPLE_MAX = 500;
const ORDER_MAX = 100;
const DAYS_MAX = 60;
const MONTHS_MAX = 120;

const stageSchema = z.object({
  id: uuidSchema,
  /** `null` on a stage that the company added; else its word is `stage.<meaning>` while it has no name. */
  meaning: extensibleEnum(STAGE_MEANINGS).nullable(),
  phase: extensibleEnum(STAGE_PHASES),
  name: z.string().nullable(),
  tone: extensibleEnum(STAGE_TONES),
  usualDays: z.number().int().nullable(),
  /** Whose turn it is while a lead stands there. */
  turn: extensibleEnum(['us', 'customer', 'nobody']),
  /** All leads that stand there, whoever may see them. */
  count: z.number().int(),
  version,
});
export type LeadStage = z.infer<typeof stageSchema>;

const boardSchema = z.object({
  id: uuidSchema,
  /** One of ours, whose word is `board.<key>` while it has no name. */
  key: z.string().nullable(),
  name: z.string().nullable(),
  types: z.array(extensibleEnum(CUSTOMER_TYPES)),
  isRest: z.boolean(),
  stages: z.array(stageSchema),
  count: z.number().int(),
  version,
});
export type LeadBoard = z.infer<typeof boardSchema>;

const choiceSchema = z.object({
  id: uuidSchema,
  list: extensibleEnum(CHOICE_LISTS),
  key: z.string(),
  name: z.string().nullable(),
  isOff: z.boolean(),
  isFixed: z.boolean(),
  count: z.number().int(),
});
export type LeadChoice = z.infer<typeof choiceSchema>;

const ownFieldSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  kind: extensibleEnum(OWN_FIELD_KINDS),
  options: z.array(z.string()),
  version,
});
export type OwnFieldRead = z.infer<typeof ownFieldSchema>;

export const leadSetUpSchema = z.object({
  boards: z.array(boardSchema),
  choices: z.array(choiceSchema),
  ownFields: z.array(ownFieldSchema),
  /** When the company works, 0 is Sunday: no day is proposed on which nobody comes. */
  workDays: z.array(z.number().int()),
});
export type LeadSetUp = z.infer<typeof leadSetUpSchema>;

const rulesSchema = z.object({
  givesOut: z.boolean(),
  /** Who takes turns; those who left the team are not in it. */
  members: z.array(memberFaceSchema),
  answerMinutes: z.number().int(),
  followUpDays: z.number().int().nullable(),
  workFrom: z.string(),
  workTo: z.string(),
  workDays: z.array(z.number().int()),
  language: z.string().nullable(),
  keepMonths: z.number().int().nullable(),
  /** The most that the market's law or its office lets one keep. */
  keepMost: z.number().int().nullable(),
  /** How many old unsold leads go in the next month, and the first day on which one goes. */
  clearing: z.object({ count: z.number().int(), from: z.string() }).nullable(),
  version,
});
export type LeadRules = z.infer<typeof rulesSchema>;

const rulesChangeSchema = z
  .object({
    givesOut: z.boolean(),
    memberIds: z.array(uuidSchema).max(PEOPLE_MAX),
    answerMinutes: z.number().int().min(1).max(ANSWER_MINUTES_MAX),
    followUpDays: z.number().int().min(1).max(DAYS_MAX).nullable(),
    workFrom: clockTimeSchema,
    workTo: clockTimeSchema,
    workDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
    language: languageSchema.nullable(),
    keepMonths: z.number().int().min(1).max(MONTHS_MAX).nullable(),
  })
  .partial()
  .extend({ version });
export type LeadRulesChange = z.infer<typeof rulesChangeSchema>;

const boardName = z.string().trim().min(1).max(BOARD_NAME_MAX);
const stageFields = z.object({
  name: z.string().trim().min(1).max(STAGE_NAME_MAX),
  tone: z.enum(STAGE_TONES).optional(),
  usualDays: z.number().int().min(1).max(STAGE_DAYS_MAX).nullable().optional(),
});
const ownFields = z.object({
  name: z.string().trim().min(1).max(OWN_FIELD_NAME_MAX),
  options: z
    .array(z.string().trim().min(1).max(OWN_FIELD_NAME_MAX))
    .max(OWN_OPTIONS_MAX)
    .optional(),
});
const order = z.object({ ids: z.array(uuidSchema).min(1).max(ORDER_MAX) });
const all = {
  200: leadSetUpSchema,
  ...signedInRefusals,
  422: refusal('NAME_TAKEN', 'TOO_MANY', 'NEEDS_OPTIONS'),
};
const change = { 200: leadSetUpSchema, ...changeRefusals, 422: all[422] };
const gone = {
  200: leadSetUpSchema,
  ...recordRefusals,
  422: refusal('HAS_LEADS', 'IS_BUILT_IN', 'STAGE_UNKNOWN', 'IS_REST'),
};
const moveTo = z.object({ moveToId: uuidSchema.optional() });

/** How a company works with its leads: boards and stages, lists, own fields, rules. Each answers with the whole. */
export const leadSetUpRoutes = c.router(
  {
    read: {
      method: 'GET',
      path: '',
      summary: 'Boards, stages, lists and own fields',
      responses: { 200: leadSetUpSchema, ...signedInRefusals },
    },
    rules: {
      method: 'GET',
      path: '/rules',
      summary: 'Who gets new leads, the working hours and the times',
      responses: { 200: rulesSchema, ...signedInRefusals },
    },
    changeRules: {
      method: 'PATCH',
      path: '/rules',
      body: rulesChangeSchema,
      summary: 'Change how leads are worked on',
      responses: {
        200: rulesSchema,
        ...changeRefusals,
        422: refusal('NOT_ACTIVE', 'CANNOT_TAKE', 'KEPT_TOO_LONG', 'HOURS_WRONG'),
      },
    },
    addBoard: {
      method: 'POST',
      path: '/boards',
      body: z.object({ name: boardName, types: z.array(z.enum(CUSTOMER_TYPES)).default([]) }),
      summary: 'Add a board; it starts with the usual stages',
      responses: all,
    },
    changeBoard: {
      method: 'PATCH',
      path: '/boards/:id',
      pathParams: byId,
      body: z.object({
        name: boardName.optional(),
        types: z.array(z.enum(CUSTOMER_TYPES)).optional(),
        isRest: z.literal(true).optional(),
        version,
      }),
      summary: 'Rename a board or change whom it takes',
      responses: change,
    },
    removeBoard: {
      method: 'POST',
      path: '/boards/:id/removed',
      pathParams: byId,
      body: moveTo,
      summary: 'Delete a board; its leads go to the same stages of another one',
      responses: gone,
    },
    addStage: {
      method: 'POST',
      path: '/boards/:id/stages',
      pathParams: byId,
      body: stageFields.extend({ phase: z.enum(['enquiry', 'visit', 'offer']) }),
      summary: 'Add a stage to a board',
      responses: { ...all, 404: recordRefusals[404] },
    },
    orderStages: {
      method: 'PUT',
      path: '/boards/:id/stages',
      pathParams: byId,
      body: order,
      summary: 'Put the stages of a board in another order',
      responses: { ...all, 404: recordRefusals[404] },
    },
    changeStage: {
      method: 'PATCH',
      path: '/stages/:id',
      pathParams: byId,
      body: stageFields.partial().extend({ version }),
      summary: 'Rename a stage, its colour or its usual days',
      responses: change,
    },
    removeStage: {
      method: 'POST',
      path: '/stages/:id/removed',
      pathParams: byId,
      body: moveTo,
      summary: 'Delete a stage; its leads go to another one',
      responses: gone,
    },
    addChoice: {
      method: 'POST',
      path: '/choices',
      body: z.object({
        list: z.enum(CHOICE_LISTS),
        name: z.string().trim().min(1).max(CHOICE_NAME_MAX),
      }),
      summary: 'Add a source or a reason',
      responses: all,
    },
    changeChoice: {
      method: 'PATCH',
      path: '/choices/:id',
      pathParams: byId,
      body: z.object({
        name: z.string().trim().min(1).max(CHOICE_NAME_MAX).optional(),
        isOff: z.boolean().optional(),
      }),
      summary: 'Rename a source or a reason, or take it off the list',
      responses: { ...all, ...recordRefusals, 422: refusal('NAME_TAKEN', 'IS_BUILT_IN') },
    },
    addOwnField: {
      method: 'POST',
      path: '/own-fields',
      body: ownFields.extend({ kind: z.enum(OWN_FIELD_KINDS) }),
      summary: 'Add an own field to all leads',
      responses: all,
    },
    changeOwnField: {
      method: 'PATCH',
      path: '/own-fields/:id',
      pathParams: byId,
      body: ownFields.partial().extend({ version }),
      summary: 'Rename an own field or change its choices',
      responses: change,
    },
    orderOwnFields: {
      method: 'PUT',
      path: '/own-fields',
      body: order,
      summary: 'Put the own fields in another order',
      responses: all,
    },
    removeOwnField: {
      method: 'DELETE',
      path: '/own-fields/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Take an own field off the leads; what was typed stays',
      responses: { 200: leadSetUpSchema, ...recordRefusals },
    },
    bringOwnField: {
      method: 'POST',
      path: '/own-fields/:id/restored',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Bring an own field back with what was typed',
      responses: { 200: leadSetUpSchema, ...recordRefusals },
    },
  },
  { pathPrefix: '/lead-set-up' },
);
