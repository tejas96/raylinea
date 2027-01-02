import { LEAD_NOTE_MAX, MENTIONS_MAX, SUBJECT_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { createHeadersSchema, uuidSchema } from './common';
import {
  changeRefusals,
  IDEMPOTENCY_KEY_REUSED,
  recordRefusals,
  refusal,
  signedInRefusals,
} from './error';
import { memberFaceSchema } from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const textSchema = z.string().trim().min(1).max(LEAD_NOTE_MAX);
const mentionsSchema = z.array(uuidSchema).max(MENTIONS_MAX);

const noteSchema = z.object({
  id: uuidSchema,
  text: z.string(),
  mentions: z.array(uuidSchema),
  version: z.number().int(),
});

/** A word of the team about any record; it stands on the record's timeline. */
export const noteRoutes = c.router(
  {
    create: {
      method: 'POST',
      path: '',
      headers: createHeadersSchema,
      body: z.object({
        subject: z.object({ kind: z.enum(SUBJECT_KINDS), id: uuidSchema }),
        text: textSchema,
        mentions: mentionsSchema.default([]),
      }),
      summary: 'Write a note; whoever is named in it is told',
      responses: {
        201: noteSchema,
        ...signedInRefusals,
        422: refusal('SUBJECT_UNKNOWN', 'MENTION_BLIND', IDEMPOTENCY_KEY_REUSED),
      },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: z.object({
        text: textSchema,
        mentions: mentionsSchema.optional(),
        version: z.number().int(),
      }),
      summary: 'Change one’s own note',
      responses: { 200: noteSchema, ...changeRefusals, 422: refusal('MENTION_BLIND') },
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Delete one’s own note',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
    people: {
      method: 'GET',
      path: '/people',
      query: z.object({
        subjectKind: z.enum(SUBJECT_KINDS),
        subjectId: uuidSchema,
        search: z.string().trim().max(100).optional(),
      }),
      summary: 'Who of the team sees a record and so can be named in a note about it',
      responses: { 200: z.object({ items: z.array(memberFaceSchema) }), ...signedInRefusals },
    },
  },
  { pathPrefix: '/notes' },
);
