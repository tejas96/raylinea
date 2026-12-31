import {
  DESIGN_CHANGE_HOWS,
  DESIGN_CHANGE_PARTS,
  DESIGN_MOUNTS,
  DESIGN_SIGN_KINDS,
  DESIGN_SIGN_REFUSALS,
  DRAWING_CODES,
  SIGN_NOTE_MAX,
  SIGN_OFF_DECISIONS,
  SIGN_OFF_STATES,
  SIGN_TICK_TEXT_MAX,
  SIGN_TICKS_MAX,
  SIGNER_TEXT_MAX,
  STUDIO_STEPS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, GROWING_BODY, memberRefSchema, uuidSchema } from '../common';
import {
  baseError,
  errorEnvelope,
  errorEnvelopeWithFacts,
  unauthenticatedEnvelope,
} from '../error';
import { designParamsSchema } from './design';
import { designLookedAt } from './design-version';
import { studioDocumentSchema } from './document';
import { studioSiteSchema } from './site';

const c = initContract();

/*
 * The two signs of a design, steel and electric. An engineer who checked it signs one version of it, or sends it
 * back; a line of the log is never changed. The server says if a sign still counts, by what is saved now. The app
 * never says that anything is strong or safe: the engineer does, by name.
 */

/** The closed lists, for a write and for the pgEnum mirror. */
export const designSignKindSchema = z.enum(DESIGN_SIGN_KINDS);
export const designSignDecisionSchema = z.enum(SIGN_OFF_DECISIONS);

const signerText = z.string().trim().min(1).max(SIGNER_TEXT_MAX);
const note = z.string().trim().min(1).max(SIGN_NOTE_MAX);

/** Who checked the design, as they write it: a member, or an engineer from outside a member signs for. */
export const signerSchema = z.object({
  name: signerText,
  qualification: signerText.nullable(),
  licence: signerText.nullable(),
  /** The day of the sign, `YYYY-MM-DD`. */
  day: z.string().date(),
  /** Not a member: the signed paper is theirs. */
  outside: z.boolean(),
});
export type SignerWire = z.infer<typeof signerSchema>;

/** A line the engineer ticked, as it stood on their screen. */
const tickSchema = z.object({
  title: z.string().trim().min(1).max(SIGN_TICK_TEXT_MAX),
  line: z.string().trim().max(SIGN_TICK_TEXT_MAX),
});

/** The thing that a note is about: its name as it was read, the step it is changed in, and what to look at. */
export const signPointSchema = z.object({
  title: z.string().trim().min(1).max(SIGN_TICK_TEXT_MAX),
  step: extensibleEnum(STUDIO_STEPS),
  /** Names of things inside the design: a row, an inverter, a roof. */
  things: z.array(z.string().min(1).max(64)).max(SIGN_TICKS_MAX),
});
export type SignPoint = z.infer<typeof signPointSchema>;

/** The papers that a sign covers, by the numbers of their sheets. */
export const signedCodesSchema = z.array(extensibleEnum(DRAWING_CODES));

/** What a line of the log says beside who, when and of which version; kept as it was written. */
export const designSignSaidSchema = z.object({
  signer: signerSchema.nullable(),
  note: note.nullable(),
  point: signPointSchema.nullable(),
  ticks: z.array(tickSchema).max(SIGN_TICKS_MAX),
  /**
   * The papers it covers, as the server drew them: the kept set, and its sheets. A paper made later shows these while
   * the sign counts. Absent: no sign, or one given before signs named their papers, which covers all of its kind.
   */
  papers: z.object({ sheetsId: uuidSchema, codes: signedCodesSchema }).optional(),
});
export type DesignSignSaid = z.infer<typeof designSignSaidSchema>;

/** A sign keeps the version of the design that the person looked at. */
const lookedAt = {
  ...designLookedAt,
  /** The newest line of this sign on the person's screen: a design sent back meanwhile is not signed unseen. */
  seen: uuidSchema.nullable(),
};

export const designSignWriteSchema = z.discriminatedUnion('decision', [
  z.object({
    decision: z.literal(designSignDecisionSchema.enum.approved),
    kind: designSignKindSchema,
    ...lookedAt,
    signer: signerSchema,
    /** The paper that an engineer from outside signed. */
    paperFileId: uuidSchema.nullable(),
    ticks: designSignSaidSchema.shape.ticks,
    /** The papers of this sign that the person's device can show; absent: a device older than the workshop's sheets. */
    shown: signedCodesSchema.optional(),
    /**
     * The line on the person's screen that says what the papers are for; `null`: there was none. Absent: a device that
     * does not know it.
     */
    stage: uuidSchema.nullable().optional(),
  }),
  z.object({
    decision: z.literal(designSignDecisionSchema.enum.returned),
    kind: designSignKindSchema,
    ...lookedAt,
    note,
    point: signPointSchema.nullable(),
    /** The person who gets it back. */
    sentTo: uuidSchema,
  }),
  z.object({
    decision: z.literal(designSignDecisionSchema.enum.taken_back),
    kind: designSignKindSchema,
    /** The sign it takes back: one given since by another person stays. */
    signId: uuidSchema,
  }),
]);
export type DesignSignWrite = z.infer<typeof designSignWriteSchema>;

/** One line of the log. */
export const designSignLineSchema = z.object({
  id: uuidSchema,
  decision: extensibleEnum(SIGN_OFF_DECISIONS),
  by: memberRefSchema,
  at: z.string().datetime(),
  /** The version of the design it is of. */
  version: z.number().int().positive(),
  signer: signerSchema.nullable(),
  note: z.string().nullable(),
  point: signPointSchema.nullable(),
  sentTo: memberRefSchema.nullable(),
  paperFileId: uuidSchema.nullable(),
  /** The papers that a sign covers; absent: no sign, or one given before signs named them. */
  papers: signedCodesSchema.optional(),
});
export type DesignSignLine = z.infer<typeof designSignLineSchema>;

/** Where one of the two signs stands, against the design as it is saved now. */
export const designSignStandSchema = z.object({
  state: extensibleEnum(SIGN_OFF_STATES),
  /** The newest line; `null` where there is none. */
  line: designSignLineSchema.nullable(),
  /** What is not as it was when it was signed. */
  changes: z.array(
    z.object({
      part: extensibleEnum(DESIGN_CHANGE_PARTS),
      how: extensibleEnum(DESIGN_CHANGE_HOWS),
      count: z.number().int().positive(),
    }),
  ),
});
export type DesignSignStand = z.infer<typeof designSignStandSchema>;

export const signAskSchema = z.object({
  to: memberRefSchema,
  by: memberRefSchema,
  at: z.string().datetime(),
  note: z.string().nullable(),
});
export type SignAsk = z.infer<typeof signAskSchema>;

export const designSignsSchema = z.object({
  /** The save they were read against; 0: nothing is saved. */
  version: z.number().int().nonnegative(),
  signs: z.object({ steel: designSignStandSchema, electric: designSignStandSchema }),
  /** The newest ask. */
  ask: signAskSchema.nullable(),
  /** The reader may sign, send back and take back. */
  maySign: z.boolean(),
  /** Who else may: the people an ask can go to. */
  signers: z.array(memberRefSchema),
  /** Who can put it right, the likeliest first: the people a send back can go to. */
  fixers: z.array(memberRefSchema),
});
export type DesignSigns = z.infer<typeof designSignsSchema>;

export const signAskWriteSchema = z.object({
  to: uuidSchema,
  note: note.nullable(),
  /** When the newest ask on the person's screen was sent: the same ask sent again after a lost answer is one. */
  seen: z.string().datetime().nullable(),
});
export type SignAskWrite = z.infer<typeof signAskWriteSchema>;

/** A kept version's drawing, for a person who goes back to it. */
export const versionDrawingSchema = z.object({
  number: z.number().int().positive(),
  document: studioDocumentSchema,
  /** The site that it was made for; absent: from an api that does not say it. */
  site: studioSiteSchema.extend({ mount: extensibleEnum(DESIGN_MOUNTS) }).optional(),
});
export type VersionDrawing = z.infer<typeof versionDrawingSchema>;

export const DESIGN_SIGN_REFUSED = 'DESIGN_SIGN_REFUSED';
export const designSignRefusedEnvelope = errorEnvelopeWithFacts(
  z.literal(DESIGN_SIGN_REFUSED),
  z.object({ refusal: extensibleEnum(DESIGN_SIGN_REFUSALS) }),
);

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const designSignContract = c.router({
  signs: {
    method: 'GET',
    path: '/designs/:id/signs',
    pathParams: designParamsSchema,
    summary: 'The two signs of a design as it is saved now, and who may sign it',
    responses: { 200: designSignsSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  sign: {
    method: 'POST',
    path: '/designs/:id/signs',
    pathParams: designParamsSchema,
    body: designSignWriteSchema,
    metadata: GROWING_BODY,
    summary: 'Sign a design’s steel or its electric part, send it back, or take a sign back',
    responses: {
      201: designSignsSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      /** The design was saved, or sent back, since the person looked, or the sign to take back is not the newest. */
      409: errorEnvelope(baseError('CONFLICT')),
      422: designSignRefusedEnvelope,
    },
  },
  ask: {
    method: 'POST',
    path: '/designs/:id/sign-asks',
    pathParams: designParamsSchema,
    body: signAskWriteSchema,
    summary: 'Ask one person to sign a design: they are told, and this design opens for them',
    responses: {
      201: designSignsSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designSignRefusedEnvelope,
    },
  },
  versionDrawing: {
    method: 'GET',
    path: '/designs/:id/versions/:number/drawing',
    pathParams: designParamsSchema.extend({ number: z.coerce.number().int().positive() }),
    summary: 'The drawing of one kept version of a design',
    responses: { 200: versionDrawingSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
});
