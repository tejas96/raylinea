import { CONTACT_CHANNELS, FILE_NAME_MAX, FILES_AT_ONCE_MAX, PAPER_STATES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from '../common';
import { recordRefusals, refusal } from '../error';
import { storeAway, storedFileSchema } from '../file';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const TYPE_MAX = 40;
const PAPER_NAME_MAX = 80;
const CHECKSUM = /^[A-Za-z0-9+/]{43}=$/;

const paperFileSchema = storedFileSchema.extend({
  /** `null` for one that the customer sent. */
  addedByName: z.string().nullable(),
  mayRemove: z.boolean(),
});
export type PaperFile = z.infer<typeof paperFileSchema>;

export const paperSchema = z.object({
  /** `null` for one that nobody asked for yet. */
  id: uuidSchema.nullable(),
  type: z.string(),
  /** What one of the kind `other` is. */
  name: z.string().nullable(),
  isUsual: z.boolean(),
  state: extensibleEnum(PAPER_STATES),
  askedAt: z.string().datetime().nullable(),
  askedByName: z.string().nullable(),
  checkedAt: z.string().datetime().nullable(),
  checkedByName: z.string().nullable(),
  files: z.array(paperFileSchema),
});
export type Paper = z.infer<typeof paperSchema>;
export const papersSchema = z.object({ items: z.array(paperSchema) });

/** What a company asked for, as the customer sees it behind the link. */
const openedLinkSchema = z.object({
  companyName: z.string(),
  companyLogoUrl: z.string().url().nullable(),
  customerName: z.string(),
  language: z.string().nullable(),
  marketCode: z.string(),
  papers: z.array(
    z.object({
      type: z.string(),
      name: z.string().nullable(),
      fileNames: z.array(z.string()),
    }),
  ),
});
export type OpenedPaperLink = z.infer<typeof openedLinkSchema>;

export const paperRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '/customers/:id/papers',
      pathParams: byId,
      summary: 'The papers of a customer: what is missing, asked for, there and checked',
      responses: { 200: papersSchema, ...recordRefusals },
    },
    ask: {
      method: 'POST',
      path: '/customers/:id/papers/asked',
      pathParams: byId,
      body: z.object({
        types: z.array(z.string().max(TYPE_MAX)).min(1).max(FILES_AT_ONCE_MAX),
        channel: z.enum(CONTACT_CHANNELS),
      }),
      summary: 'Ask for papers: a page of the customer’s own on which they send them',
      responses: {
        200: z.object({ url: z.string(), items: z.array(paperSchema) }),
        ...recordRefusals,
        422: refusal('PAPER_UNKNOWN'),
      },
    },
    addFiles: {
      method: 'POST',
      path: '/customers/:id/papers/files',
      pathParams: byId,
      body: z.object({
        type: z.string().max(TYPE_MAX),
        name: z.string().trim().min(1).max(PAPER_NAME_MAX).nullable().optional(),
        fileIds: z.array(uuidSchema).min(1).max(FILES_AT_ONCE_MAX),
      }),
      summary: 'Put uploaded files to a paper',
      responses: {
        200: papersSchema,
        ...recordRefusals,
        422: refusal('PAPER_UNKNOWN', 'FILE_UNUSABLE', 'TOO_MANY'),
      },
    },
    check: {
      method: 'PUT',
      path: '/papers/:id/checked',
      pathParams: byId,
      body: z.object({ isChecked: z.boolean() }),
      summary: 'Say that a paper is right, or take that back',
      responses: { 200: papersSchema, ...recordRefusals, 422: refusal('PAPER_EMPTY') },
    },
    removeFile: {
      method: 'DELETE',
      path: '/papers/:id/files/:fileId',
      pathParams: byId.extend({ fileId: uuidSchema }),
      body: c.noBody(),
      summary: 'Delete one file of a paper',
      responses: { 200: papersSchema, ...recordRefusals, 503: storeAway },
    },
    openLink: {
      method: 'POST',
      path: '/paper-links/open',
      body: z.object({ secret: z.string().max(200) }),
      summary: 'What a customer sees behind the link that asks for papers',
      responses: {
        200: openedLinkSchema,
        410: refusal('LINK_OVER'),
      },
    },
    sendByLink: {
      method: 'POST',
      path: '/paper-links/files',
      body: z.object({
        secret: z.string().max(200),
        type: z.string().max(TYPE_MAX),
        name: z.string().trim().min(1).max(FILE_NAME_MAX),
        contentType: z.string().max(FILE_NAME_MAX),
        byteSize: z.number().int().min(1),
        checksumSha256: z.string().regex(CHECKSUM),
      }),
      summary: 'A customer asks where to send one file',
      responses: {
        201: z.object({
          id: uuidSchema,
          upload: z.object({ url: z.string().url(), headers: z.record(z.string()) }),
        }),
        410: refusal('LINK_OVER'),
        413: refusal('FILE_TOO_LARGE', 'PAYLOAD_TOO_LARGE'),
        422: refusal('FILE_TYPE_REFUSED', 'TOO_MANY'),
        503: storeAway,
      },
    },
    confirmByLink: {
      method: 'POST',
      path: '/paper-links/files/confirmation',
      body: z.object({
        secret: z.string().max(200),
        type: z.string().max(TYPE_MAX),
        fileId: uuidSchema,
      }),
      summary: 'A customer’s file is there',
      responses: {
        204: c.noBody(),
        410: refusal('LINK_OVER'),
        422: refusal('FILE_TYPE_REFUSED', 'FILE_NOT_UPLOADED'),
        503: storeAway,
      },
    },
  },
  {},
);
