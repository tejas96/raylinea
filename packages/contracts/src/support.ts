import { SUPPORT_TEXT_MAX } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { uuidSchema } from './common';
import { baseError, errorEnvelope, signedInRefusals } from './error';

const c = initContract();
const PAGE_MAX = 300;

const supportMessageSchema = z.object({
  id: uuidSchema,
  text: z.string(),
  sentAt: z.string().datetime(),
  /** `null` until somebody answered. */
  answer: z.string().nullable(),
  answeredAt: z.string().datetime().nullable(),
});
export type SupportMessage = z.infer<typeof supportMessageSchema>;

/** What a person writes to whoever runs the product. */
export const supportRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '/messages',
      summary: 'What the person wrote, the newest first, with the answers',
      responses: { 200: z.object({ items: z.array(supportMessageSchema) }), ...signedInRefusals },
    },
    write: {
      method: 'POST',
      path: '/messages',
      body: z.object({
        text: z.string().trim().min(1).max(SUPPORT_TEXT_MAX),
        /** The page they write about, as its address in the app. */
        page: z.string().startsWith('/').max(PAGE_MAX).nullable(),
      }),
      summary: 'Write to whoever runs the product; the page and the company go with it',
      responses: {
        200: supportMessageSchema,
        ...signedInRefusals,
        429: errorEnvelope(baseError('RATE_LIMITED')),
      },
    },
  },
  { pathPrefix: '/support' },
);
