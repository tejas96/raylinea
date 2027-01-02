import {
  ALL_PAGES,
  HOME_GROUPS,
  HOME_LINES,
  HOME_LINES_SHOWN,
  HOME_STEPS,
  SUBJECT_KINDS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, MAX_PAGE_LIMIT, uuidSchema } from './common';
import { signedInRefusals } from './error';

const c = initContract();

/** One thing to do today, or one that somebody else has to do first. */
export const homeLineSchema = z.object({
  /** The record's own id. */
  id: uuidSchema,
  kind: extensibleEnum(HOME_LINES),
  group: extensibleEnum(HOME_GROUPS),
  subject: z.object({
    kind: extensibleEnum(SUBJECT_KINDS),
    id: uuidSchema,
    label: z.string().nullable(),
  }),
  /** Who gave it, or whose turn it is. */
  personName: z.string().nullable(),
  /** What somebody wrote about it. */
  detail: z.string().nullable(),
  /** The day it is due, or was sent, and the time where one was set. */
  day: z.string().nullable(),
  time: z.string().nullable(),
});
export type HomeLine = z.infer<typeof homeLineSchema>;

const homeCountsSchema = z.object({
  late: z.number().int(),
  today: z.number().int(),
  others: z.number().int(),
});
export type HomeCounts = z.infer<typeof homeCountsSchema>;

export const homeSchema = z.object({
  /** The first days of a company: the steps this person can take, each ticked by the data. */
  steps: z.array(z.object({ name: extensibleEnum(HOME_STEPS), isDone: z.boolean() })),
  /** The first ones of the day, the longest late first. */
  lines: z.array(homeLineSchema),
  /** All there are. */
  counts: homeCountsSchema,
});
export type Home = z.infer<typeof homeSchema>;

const waitingSchema = z.object({
  /** The line of the menu it stands on. */
  place: extensibleEnum(['home', ...ALL_PAGES]),
  count: z.number().int(),
  /** Whether it is too late for it. */
  isLate: z.boolean(),
});
export type Waiting = z.infer<typeof waitingSchema>;

/** The first page of the app, and what waits behind the lines of the menu. */
export const homeContract = c.router(
  {
    read: {
      method: 'GET',
      path: '',
      query: z.object({
        limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(HOME_LINES_SHOWN),
      }),
      summary: 'What to do today, and the steps of the first days',
      responses: { 200: homeSchema, ...signedInRefusals },
    },
    waiting: {
      method: 'GET',
      path: '/waiting',
      summary: 'How much waits on each page; a page where nothing waits is left out',
      responses: { 200: z.object({ items: z.array(waitingSchema) }), ...signedInRefusals },
    },
  },
  { pathPrefix: '/home' },
);
