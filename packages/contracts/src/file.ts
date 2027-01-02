import { FILE_KINDS, FILE_NAME_MAX, type FileKind, UPLOAD_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from './common';
import {
  baseError,
  errorEnvelope,
  recordRefusals,
  refusal,
  SEAT_MOVED,
  signedInRefusals,
} from './error';
import { MAX_PAGE_LIMIT } from './page-size';
import { namesOf } from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });

/** Base64 of a SHA-256: the store refuses bytes that are not these. */
const checksumSchema = z.string().regex(/^[A-Za-z0-9+/]{43}=$/);

export const storedFileSchema = z.object({
  id: uuidSchema,
  kind: extensibleEnum(namesOf(Object.keys(FILE_KINDS) as FileKind[])),
  name: z.string(),
  contentType: z.string(),
  byteSize: z.number().int(),
  addedAt: z.string().datetime(),
});
export type StoredFile = z.infer<typeof storedFileSchema>;

const fileLinkSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  contentType: z.string(),
  url: z.string().url(),
  expiresAt: z.string().datetime(),
});
export type FileLink = z.infer<typeof fileLinkSchema>;

/** The store is not set, or does not answer now. */
export const storeAway = refusal('FILE_STORE_ABSENT', 'FILE_STORE_AWAY');

/** Files go straight between the device and the store; the api signs the links and checks what came. */
export const fileRoutes = c.router(
  {
    declare: {
      method: 'POST',
      path: '',
      body: z.object({
        kind: z.enum(namesOf(UPLOAD_KINDS)),
        name: z.string().trim().min(1).max(FILE_NAME_MAX),
        contentType: z.string().max(FILE_NAME_MAX),
        byteSize: z.number().int().min(1),
        checksumSha256: checksumSchema,
      }),
      summary: 'Ask for a link to upload one file',
      responses: {
        201: z.object({
          id: uuidSchema,
          upload: z.object({
            url: z.string().url(),
            /** Send exactly these beside the bytes. */
            headers: z.record(z.string()),
          }),
        }),
        ...signedInRefusals,
        413: refusal('FILE_TOO_LARGE', 'PAYLOAD_TOO_LARGE'),
        422: refusal('FILE_TYPE_REFUSED'),
        503: storeAway,
      },
    },
    confirm: {
      method: 'POST',
      path: '/:id/confirmation',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Say that the bytes are there; the api reads them back',
      responses: {
        200: storedFileSchema,
        ...recordRefusals,
        409: refusal('FILE_NOT_UPLOADED', SEAT_MOVED),
        422: refusal('FILE_TYPE_REFUSED'),
        503: storeAway,
      },
    },
    link: {
      method: 'GET',
      path: '/:id/link',
      pathParams: byId,
      summary: 'A link to read one file, which runs out',
      responses: { 200: fileLinkSchema, ...recordRefusals, 503: storeAway },
    },
    links: {
      method: 'POST',
      path: '/links',
      body: z.object({ ids: z.array(uuidSchema).min(1).max(MAX_PAGE_LIMIT) }),
      summary: 'Links to many files at once; one that cannot be read is left out',
      responses: {
        200: z.object({ items: z.array(fileLinkSchema) }),
        401: errorEnvelope(baseError('UNAUTHENTICATED')),
        503: storeAway,
      },
    },
  },
  { pathPrefix: '/files' },
);
