import { PUT_OFFS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  amountSchema,
  createHeadersSchema,
  daySchema,
  paginated,
  phoneE164Schema,
  uuidSchema,
} from '../common';
import { emailSchema } from '../customer/customer';
import {
  changeRefusals,
  IDEMPOTENCY_KEY_REUSED,
  recordRefusals,
  refusal,
  signedInRefusals,
} from '../error';
import { MAX_PAGE_LIMIT } from '../page-size';
import {
  doubleSchema,
  leadChangeSchema,
  leadMoveSchema,
  leadSchema,
  momentSchema,
  newLeadSchema,
  talkSchema,
} from './lead';
import {
  answerReportSchema,
  leadColumnSchema,
  leadCountsSchema,
  leadFilterQuerySchema,
  leadListQuerySchema,
  leadMapSchema,
  leadValuesSchema,
  sourceReportSchema,
} from './lead-list';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const LEADS_AT_ONCE_MAX = 500;
const FIELD_MAX = 60;
const PERIOD = z.object({ from: daySchema, to: daySchema });

const refusedLead = refusal(
  'NO_CONTACT',
  'PHONE_UNKNOWN',
  'ADDRESS_UNKNOWN_PART',
  'CHOICE_UNKNOWN',
  'NOT_ACTIVE',
  'CANNOT_TAKE',
  'MAY_NOT_GIVE',
  'STAGE_UNKNOWN',
  'NEEDS_REASON',
  'OWN_FIELD_WRONG',
  'RESULT_UNKNOWN',
  IDEMPOTENCY_KEY_REUSED,
);
const one = { 200: leadSchema, ...recordRefusals, 422: refusedLead };
const withDoubles = z.object({ items: z.array(doubleSchema) });

export const leadRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      query: leadListQuerySchema,
      summary: 'Leads that the reader sees, as a list',
      responses: { 200: paginated(leadSchema), ...signedInRefusals },
    },
    board: {
      method: 'GET',
      path: '/board',
      query: leadFilterQuerySchema.extend({
        boardId: uuidSchema,
        /** Cards of one column; `stageId` asks for more of one alone. */
        limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(25),
        page: z.coerce.number().int().min(1).default(1),
        stageId: uuidSchema.optional(),
      }),
      summary: 'The stages of a board with the first cards of each, their count and their worth',
      responses: { 200: z.object({ columns: z.array(leadColumnSchema) }), ...signedInRefusals },
    },
    map: {
      method: 'GET',
      path: '/map',
      query: leadFilterQuerySchema,
      summary: 'Where the leads of a filter are',
      responses: { 200: leadMapSchema, ...signedInRefusals },
    },
    counts: {
      method: 'GET',
      path: '/counts',
      query: leadFilterQuerySchema.omit({ view: true }),
      summary: 'How many leads each view holds',
      responses: { 200: leadCountsSchema, ...signedInRefusals },
    },
    values: {
      method: 'GET',
      path: '/values',
      query: leadFilterQuerySchema.extend({ field: z.string().max(FIELD_MAX) }),
      summary: 'What stands in one column of the list, and how often',
      responses: { 200: leadValuesSchema, ...signedInRefusals },
    },
    doubles: {
      method: 'POST',
      path: '/doubles',
      body: z.object({
        phone: phoneE164Schema.nullable().optional(),
        email: emailSchema.nullable().optional(),
        address: z.record(z.string().max(200)).optional(),
        /** The one that is looked at: it is no double of itself. */
        customerId: uuidSchema.optional(),
      }),
      summary: 'Who is here already with this number, mail address or house',
      responses: { 200: withDoubles, ...signedInRefusals },
    },
    file: {
      method: 'GET',
      path: '/file',
      query: leadListQuerySchema.omit({ limit: true, page: true }),
      summary: 'The leads of a filter as a CSV file',
      responses: {
        200: c.otherResponse({ contentType: 'text/csv; charset=utf-8', body: z.string() }),
        ...signedInRefusals,
      },
    },
    sources: {
      method: 'GET',
      path: '/sources',
      query: PERIOD,
      summary: 'What each source brought, and what it cost',
      responses: { 200: sourceReportSchema, ...signedInRefusals },
    },
    sourceCost: {
      method: 'PUT',
      path: '/sources/:source/cost',
      pathParams: z.object({ source: z.string().max(60) }),
      /** The first day of the month; `null` takes the cost away. */
      body: z.object({ month: daySchema, amount: amountSchema.nullable() }),
      summary: 'Write down what a source cost in a month',
      responses: { 204: c.noBody(), ...signedInRefusals, 422: refusal('CHOICE_UNKNOWN') },
    },
    answers: {
      method: 'GET',
      path: '/answers',
      query: PERIOD,
      summary: 'How fast new leads are answered, by person',
      responses: { 200: answerReportSchema, ...signedInRefusals },
    },
    give: {
      method: 'PUT',
      path: '/owner',
      body: z.object({
        ids: z.array(uuidSchema).min(1).max(LEADS_AT_ONCE_MAX),
        ownerId: uuidSchema.nullable(),
      }),
      summary: 'Give one lead or many to somebody, or to nobody',
      responses: {
        200: z.object({ count: z.number().int() }),
        ...signedInRefusals,
        422: refusedLead,
      },
    },
    create: {
      method: 'POST',
      path: '',
      headers: createHeadersSchema,
      body: newLeadSchema,
      summary: 'Add a lead',
      responses: {
        201: leadSchema,
        ...signedInRefusals,
        404: recordRefusals[404],
        /** Somebody is here with this number: `facts.leadId`, where it is open, and `facts.customerId`. */
        409: refusal('IS_DOUBLE', 'SEAT_MOVED'),
        422: refusedLead,
      },
    },
    ofCustomer: {
      method: 'GET',
      path: '/of/:id',
      pathParams: byId,
      summary: 'All leads of one customer, the open ones first',
      responses: { 200: z.object({ items: z.array(leadSchema) }), ...recordRefusals },
    },
    read: {
      method: 'GET',
      path: '/:id',
      pathParams: byId,
      summary: 'One lead',
      responses: { 200: leadSchema, ...recordRefusals },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: leadChangeSchema,
      summary: 'Change what is known of a sale',
      responses: { 200: leadSchema, ...changeRefusals, 422: refusedLead },
    },
    move: {
      method: 'PUT',
      path: '/:id/stage',
      pathParams: byId,
      body: leadMoveSchema,
      summary: 'Move a lead to another stage; a lost one says why',
      responses: one,
    },
    askAgain: {
      method: 'POST',
      path: '/:id/asked-again',
      pathParams: byId,
      body: z.object({ note: z.string().trim().max(4_000).nullable().optional() }),
      summary: 'The same customer asked once more',
      responses: one,
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Take a lead off all lists; an admin can bring it back',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
    restore: {
      method: 'POST',
      path: '/:id/restored',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Bring a deleted lead back',
      responses: one,
    },
    merge: {
      method: 'POST',
      path: '/:id/merged',
      pathParams: byId,
      body: z.object({
        /** The one that goes into this one. */
        otherId: uuidSchema,
        /** What is taken from the other one; all else stays as it is here. */
        takes: z.array(z.string().max(20)).max(10).default([]),
      }),
      summary: 'Make one of two records of the same customer',
      responses: { ...one, 422: refusal('SAME_LEAD') },
    },
    followUp: {
      method: 'PUT',
      path: '/:id/follow-up',
      pathParams: byId,
      body: z.union([momentSchema, z.object({ putOff: z.enum(PUT_OFFS) })]),
      summary: 'Set the day of the next word with a customer, or put it off',
      responses: one,
    },
    endFollowUp: {
      method: 'DELETE',
      path: '/:id/follow-up',
      pathParams: byId,
      body: c.noBody(),
      summary: 'The follow-up is done',
      responses: one,
    },
    visit: {
      method: 'PUT',
      path: '/:id/visit',
      pathParams: byId,
      body: momentSchema,
      summary: 'Plan a visit, or move it',
      responses: one,
    },
    dropVisit: {
      method: 'DELETE',
      path: '/:id/visit',
      pathParams: byId,
      body: c.noBody(),
      summary: 'The planned visit does not take place',
      responses: one,
    },
    talk: {
      method: 'POST',
      path: '/:id/talks',
      pathParams: byId,
      headers: createHeadersSchema,
      body: talkSchema,
      summary: 'Write down a call, a visit or a message',
      responses: one,
    },
    removeTalk: {
      method: 'DELETE',
      path: '/talks/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Take back what one wrote down by mistake',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
  },
  { pathPrefix: '/leads' },
);
