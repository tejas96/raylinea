import {
  CONSENT_PURPOSES,
  CONSENT_STATES,
  CONSENT_WAYS,
  CONTACT_CHANNELS,
  TALK_KINDS,
  TALK_RESULTS,
  TIMELINE_PARTS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, paginated, paginationQuerySchema, uuidSchema } from '../common';
import { changeRefusals, recordRefusals, refusal, SEAT_MOVED } from '../error';
import { eventSchema } from '../event';
import {
  connectionChangeSchema,
  contactChangeSchema,
  customerChangeSchema,
  customerSchema,
  siteChangeSchema,
} from './customer';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const WORDS_MAX = 2_000;
const SEARCH_MAX = 100;
const version = z.number().int();

/** One thing that happened with a customer, with the words of a talk or a note beside the event. */
export const timelineEntrySchema = eventSchema.extend({
  part: extensibleEnum(TIMELINE_PARTS),
  talk: z
    .object({
      id: uuidSchema,
      kind: extensibleEnum(TALK_KINDS),
      channel: extensibleEnum(CONTACT_CHANNELS).nullable(),
      result: extensibleEnum(TALK_RESULTS),
      note: z.string().nullable(),
      mayRemove: z.boolean(),
    })
    .nullable(),
  note: z
    .object({
      id: uuidSchema,
      text: z.string(),
      mentions: z.array(z.object({ memberId: uuidSchema, name: z.string() })),
      isChanged: z.boolean(),
      mayChange: z.boolean(),
      version,
    })
    .nullable(),
});
export type TimelineEntry = z.infer<typeof timelineEntrySchema>;

const wrongFact = refusal('ADDRESS_UNKNOWN_PART', 'PHONE_UNKNOWN', 'NO_CONTACT_LEFT');
const last = refusal('LAST_ONE', SEAT_MOVED, 'CONFLICT');

export const customerRoutes = c.router(
  {
    read: {
      method: 'GET',
      path: '/:id',
      pathParams: byId,
      summary: 'One customer with contacts, houses, meters and what they said yes to',
      responses: { 200: customerSchema, ...recordRefusals },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: customerChangeSchema,
      summary: 'Change what is known of a customer',
      responses: { 200: customerSchema, ...changeRefusals, 422: wrongFact },
    },
    timeline: {
      method: 'GET',
      path: '/:id/timeline',
      pathParams: byId,
      query: paginationQuerySchema.extend({
        part: z.enum(TIMELINE_PARTS).optional(),
        search: z.string().trim().max(SEARCH_MAX).optional(),
        leadId: uuidSchema.optional(),
      }),
      summary: 'What happened with a customer, the newest first',
      responses: { 200: paginated(timelineEntrySchema), ...recordRefusals },
    },
    addContact: {
      method: 'POST',
      path: '/:id/contacts',
      pathParams: byId,
      body: contactChangeSchema,
      summary: 'Add somebody else to talk to',
      responses: { 200: customerSchema, ...recordRefusals, 422: wrongFact },
    },
    changeContact: {
      method: 'PATCH',
      path: '/:id/contacts/:contactId',
      pathParams: byId.extend({ contactId: uuidSchema }),
      body: contactChangeSchema.partial().extend({ version }),
      summary: 'Change a contact',
      responses: { 200: customerSchema, ...changeRefusals, 422: wrongFact },
    },
    removeContact: {
      method: 'DELETE',
      path: '/:id/contacts/:contactId',
      pathParams: byId.extend({ contactId: uuidSchema }),
      body: c.noBody(),
      summary: 'Take a contact away',
      responses: { 200: customerSchema, ...recordRefusals },
    },
    addSite: {
      method: 'POST',
      path: '/:id/sites',
      pathParams: byId,
      body: siteChangeSchema,
      summary: 'Add another house',
      responses: { 200: customerSchema, ...recordRefusals, 422: wrongFact },
    },
    changeSite: {
      method: 'PATCH',
      path: '/:id/sites/:siteId',
      pathParams: byId.extend({ siteId: uuidSchema }),
      body: siteChangeSchema.extend({ version }),
      summary: 'Change an address, its pin or the kind of roof',
      responses: { 200: customerSchema, ...changeRefusals, 422: wrongFact },
    },
    removeSite: {
      method: 'DELETE',
      path: '/:id/sites/:siteId',
      pathParams: byId.extend({ siteId: uuidSchema }),
      body: c.noBody(),
      summary: 'Take a house away that no lead is about',
      responses: { 200: customerSchema, ...recordRefusals, 409: last },
    },
    addConnection: {
      method: 'POST',
      path: '/:id/sites/:siteId/connections',
      pathParams: byId.extend({ siteId: uuidSchema }),
      body: connectionChangeSchema,
      summary: 'Add a meter to a house',
      responses: { 200: customerSchema, ...recordRefusals },
    },
    changeConnection: {
      method: 'PATCH',
      path: '/:id/connections/:connectionId',
      pathParams: byId.extend({ connectionId: uuidSchema }),
      body: connectionChangeSchema.extend({ version }),
      summary: 'Change a meter, its use or its bill',
      responses: { 200: customerSchema, ...changeRefusals },
    },
    removeConnection: {
      method: 'DELETE',
      path: '/:id/connections/:connectionId',
      pathParams: byId.extend({ connectionId: uuidSchema }),
      body: c.noBody(),
      summary: 'Take a meter away; another one becomes the main one',
      responses: { 200: customerSchema, ...recordRefusals },
    },
    consent: {
      method: 'POST',
      path: '/:id/consents',
      pathParams: byId,
      body: z.object({
        /** Left out: all ways at once. */
        channel: z.enum(CONTACT_CHANNELS).optional(),
        purpose: z.enum(CONSENT_PURPOSES),
        state: z.enum(CONSENT_STATES),
        way: z.enum(CONSENT_WAYS),
        words: z.string().trim().max(WORDS_MAX).nullable().optional(),
      }),
      summary: 'Write down a yes or a stop; a stop counts at once',
      responses: { 200: customerSchema, ...recordRefusals, 422: refusal('NEEDS_WORDS') },
    },
    informed: {
      method: 'POST',
      path: '/:id/informed',
      pathParams: byId,
      body: z.object({ way: z.enum(CONSENT_WAYS) }),
      summary: 'Write down that the person was told about their data',
      responses: { 200: customerSchema, ...recordRefusals },
    },
  },
  { pathPrefix: '/customers' },
);
