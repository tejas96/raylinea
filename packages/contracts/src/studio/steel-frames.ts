import { STEEL_NAME_MAX, STEEL_SIGNER_NUMBER_MAX, type SteelFrame } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { createHeadersSchema, paginated, paginationQuerySchema, uuidSchema } from '../common';
import { baseError, errorEnvelope, keyReusedEnvelope, unauthenticatedEnvelope } from '../error';
import { readyBlockChecked, steelFrameSchema, steelLimitsSchema, steelName } from './steel-frame';

const c = initContract();

/*
 * A company's own frames: a frame of the steel kept once, for any of its designs
 * to take. A design copies the frame whole, with its own id, `own` set to this row's id and `name` to
 * this row's name, so a later change, a new signature or the archive here moves nothing in a design
 * that took it. Every member who draws designs reads and writes them; marking one as signed is the
 * approval grant's.
 */

/** The frame as the company keeps it: a design's frame without the design's id, its link back, or the name, which is the row's. */
export type OwnSteelFrame = Omit<SteelFrame, 'id' | 'own' | 'name'>;

/**
 * Typed as domain's own shape, so every route that carries it names it, never spells it out. A
 * design's frame sent as it is reads too: its id, its link back and its name are checked, then left
 * out, so the row never keeps a stale link or name. The block its ready name asks is checked as a
 * design's frames are, but for `own`, whose block is the link a company frame does not keep.
 */
export const ownSteelFrameSchema: z.ZodType<OwnSteelFrame, z.ZodTypeDef, unknown> = steelFrameSchema
  .partial({ id: true })
  .superRefine((frame, ctx) => {
    if (frame.ready !== 'own') readyBlockChecked(frame, ctx, []);
  })
  .transform(({ id: _id, own: _own, name: _name, ...frame }) => frame);

/** Text a person types for the signer: never blank, its spaces at the ends dropped. */
const signedText = (most: number) => z.string().trim().min(1).max(most);

/** Who signed the frame, their registration number and the day, typed from the engineer's paper. */
export const steelFrameSignedSchema = z.object({
  by: signedText(STEEL_NAME_MAX),
  number: signedText(STEEL_SIGNER_NUMBER_MAX),
  on: z.string().date(),
});
export type SteelFrameSigned = z.infer<typeof steelFrameSignedSchema>;

/** One frame of the company. `version` counts its changes: a change names the one it was made on. */
export const steelFrameRowSchema = z.object({
  id: uuidSchema,
  version: z.number().int().positive(),
  name: steelName,
  frame: ownSteelFrameSchema,
  /** `null`: no one has signed it yet. */
  signed: steelFrameSignedSchema.nullable(),
});
export type SteelFrameRow = z.infer<typeof steelFrameRowSchema>;

/** A new frame; it is signed at once only by a member who may approve designs. */
export const addSteelFrameSchema = z.object({
  name: steelName,
  frame: ownSteelFrameSchema,
  signed: steelFrameSignedSchema.optional(),
});
export type AddSteelFrame = z.infer<typeof addSteelFrameSchema>;

/**
 * A change of a frame: its name, its steel, the limits its signer named (written into the frame's own
 * `limits`), or who signed it; a key left out stays as it is. A signed frame's steel never changes —
 * a change makes a new frame — and its limits change only with a new signature in the same change,
 * so a signature always covers the limits it stands beside. Only a member who may approve designs
 * signs. Anyone who draws designs renames a frame, signed or not.
 */
export const saveSteelFrameSchema = z
  .object({
    name: steelName.optional(),
    frame: ownSteelFrameSchema.optional(),
    limits: steelLimitsSchema.optional(),
    signed: steelFrameSignedSchema.optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), {
    message: 'A change names at least one of name, frame, limits and signed.',
  });
export type SaveSteelFrame = z.infer<typeof saveSteelFrameSchema>;

/** The frame's `version` the change was made on, as the row last read gave it. */
export const IF_MATCH_HEADER = 'if-match' as const;
export const steelFrameSaveHeadersSchema = z.object({
  [IF_MATCH_HEADER]: z.string().regex(/^[1-9]\d{0,8}$/, 'the frame’s version, a whole number'),
});

export const steelFrameParamsSchema = z.object({ id: uuidSchema });

/**
 * A signed frame's steel is what was signed: it never changes, and its limits change only with a new
 * signature.
 */
export const STEEL_FRAME_SIGNED = 'STEEL_FRAME_SIGNED' as const;

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const steelFramesContract = c.router({
  list: {
    method: 'GET',
    path: '/studio/steel-frames',
    query: paginationQuerySchema,
    summary: 'The company’s own frames that are not archived, by name',
    responses: { 200: paginated(steelFrameRowSchema), 401: unauthenticatedEnvelope },
  },
  add: {
    method: 'POST',
    path: '/studio/steel-frames',
    headers: createHeadersSchema,
    body: addSteelFrameSchema,
    summary: 'Keep a frame for the company’s designs to take, signed at once by an approver',
    responses: { 201: steelFrameRowSchema, 401: unauthenticatedEnvelope, 422: keyReusedEnvelope },
  },
  save: {
    method: 'PATCH',
    path: '/studio/steel-frames/:id',
    pathParams: steelFrameParamsSchema,
    headers: steelFrameSaveHeadersSchema,
    body: saveSteelFrameSchema,
    summary:
      'Change a frame made on the version `If-Match` names — its name, its steel, its limits or who signed it; refused when it changed since',
    responses: {
      200: steelFrameRowSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      409: errorEnvelope(baseError('CONFLICT')),
      422: errorEnvelope(z.literal(STEEL_FRAME_SIGNED)),
    },
  },
  archive: {
    method: 'DELETE',
    path: '/studio/steel-frames/:id',
    pathParams: steelFrameParamsSchema,
    body: c.noBody(),
    summary:
      'Archive a frame: designs that took it keep their own copy; a signed one is archived by an approver',
    responses: { 204: c.noBody(), 401: unauthenticatedEnvelope, 404: notFound },
  },
});
