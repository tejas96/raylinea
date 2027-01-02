import {
  CONTACT_CHANNELS,
  CUSTOMER_TYPES,
  LEAD_NOTE_MAX,
  LENDER_MAX,
  LOST_NOTE_MAX,
  NEXT_STEPS,
  OUTCOMES,
  OWN_TEXT_MAX,
  PLANT_STATES,
  TALK_KINDS,
  TALK_NOTE_MAX,
  TALK_RESULTS,
  WAY_PARTS,
  WAY_SAID,
} from '@raylinea/domain';
import { z } from 'zod';
import {
  amountSchema,
  clockTimeSchema,
  daySchema,
  extensibleEnum,
  phoneE164Schema,
  uuidSchema,
} from '../common';
import {
  addressSchema,
  connectionChangeSchema,
  customerNameSchema,
  emailSchema,
  languageSchema,
  pinSchema,
} from '../customer/customer';
import { memberFaceSchema } from '../person';

const CHOICE_MAX = 60;
const SIZE_MAX = 1_000_000;
const DATE_TIME = z.string().datetime();

const dueSchema = z.object({
  taskId: uuidSchema,
  dueOn: z.string().nullable(),
  dueTime: z.string().nullable(),
  /** What somebody wrote about it. */
  note: z.string().nullable(),
  assignee: memberFaceSchema,
});

/** The one thing to do next. Its sentence is the word `next.<step>`, the reason `next.<step>.why`. */
export const nextStepSchema = z.object({
  step: extensibleEnum(NEXT_STEPS),
  urgency: z.enum(['late', 'now', 'later', 'done']),
  dueOn: z.string().nullable(),
  dueTime: z.string().nullable(),
  days: z.number().int().nullable(),
  times: z.number().int().nullable(),
});
export type NextStepRead = z.infer<typeof nextStepSchema>;

/** Where the sale stands between the first call and the sun on the roof. */
export const waySchema = z.object({
  at: extensibleEnum(WAY_PARTS),
  isLost: z.boolean(),
  plant: extensibleEnum(PLANT_STATES),
  parts: z.record(
    z.object({
      stands: z.enum(['ahead', 'here', 'over']),
      said: z.object({ key: extensibleEnum(WAY_SAID), day: z.string().nullable() }).nullable(),
      isLate: z.boolean(),
    }),
  ),
});
export type WayRead = z.infer<typeof waySchema>;

const ownValueSchema = z.union([z.string().max(OWN_TEXT_MAX), z.number(), z.boolean()]);

export const leadSchema = z.object({
  id: uuidSchema,
  customer: z.object({
    id: uuidSchema,
    name: z.string(),
    type: extensibleEnum(CUSTOMER_TYPES).nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    language: z.string().nullable(),
  }),
  siteId: uuidSchema,
  /** The quarter and the town, in the order of the market. */
  place: z.string().nullable(),
  boardId: uuidSchema,
  stageId: uuidSchema,
  stageSince: DATE_TIME,
  outcome: z.enum(OUTCOMES),
  owner: memberFaceSchema.nullable(),
  designer: memberFaceSchema.nullable(),
  partner: memberFaceSchema.nullable(),
  source: z.string(),
  pays: z.string().nullable(),
  lender: z.string().nullable(),
  valueAmount: amountSchema.nullable(),
  currencyCode: z.string(),
  sizeKwp: z.number().nullable(),
  /** kWh that the house uses in a year, where it is known. */
  yearlyUse: z.number().nullable(),
  lostReason: z.string().nullable(),
  lostNote: z.string().nullable(),
  closedAt: DATE_TIME.nullable(),
  /** The company's own fields, by their id. */
  own: z.record(ownValueSchema),
  arrivedAt: DATE_TIME,
  askedAgainAt: DATE_TIME.nullable(),
  reachedAt: DATE_TIME.nullable(),
  lastTalkAt: DATE_TIME.nullable(),
  followUp: dueSchema.nullable(),
  visit: dueSchema.extend({ isDone: z.boolean() }).nullable(),
  next: nextStepSchema,
  way: waySchema,
  /** The ways by which the customer can be reached about this, the usual one first. */
  channels: z.array(extensibleEnum(CONTACT_CHANNELS)),
  /** Nobody has it, and the reader may take it. */
  mayTake: z.boolean(),
  /** To somebody else. */
  mayGive: z.boolean(),
  mayDelete: z.boolean(),
  isDeleted: z.boolean(),
  version: z.number().int(),
});
export type Lead = z.infer<typeof leadSchema>;

const sizeSchema = z.number().min(0).max(SIZE_MAX).nullable();

/** A name and one way to reach them is enough; the rest can come on the customer's page. */
export const newLeadSchema = z.object({
  name: customerNameSchema,
  phone: phoneE164Schema.nullable().optional(),
  email: emailSchema.nullable().optional(),
  type: z.enum(CUSTOMER_TYPES).nullable().optional(),
  language: languageSchema.nullable().optional(),
  address: addressSchema.optional(),
  pin: pinSchema.nullable().optional(),
  connection: connectionChangeSchema.omit({ isMain: true }).optional(),
  source: z.string().max(CHOICE_MAX).optional(),
  partnerId: uuidSchema.nullable().optional(),
  note: z.string().trim().max(LEAD_NOTE_MAX).nullable().optional(),
  /** Another wish of somebody who is here already. */
  customerId: uuidSchema.optional(),
  /** Take the kind of house and the power bill over from this lead, and nothing of the person. */
  likeLeadId: uuidSchema.optional(),
  /** The writer saw that somebody has this number, and it is another one. */
  isOther: z.boolean().optional(),
});
export type NewLead = z.infer<typeof newLeadSchema>;

export const leadChangeSchema = z.object({
  source: z.string().max(CHOICE_MAX).optional(),
  designerId: uuidSchema.nullable().optional(),
  partnerId: uuidSchema.nullable().optional(),
  pays: z.string().max(CHOICE_MAX).nullable().optional(),
  lender: z.string().trim().max(LENDER_MAX).nullable().optional(),
  valueAmount: amountSchema.nullable().optional(),
  sizeKwp: sizeSchema.optional(),
  siteId: uuidSchema.optional(),
  /** Only the fields that were turned; `null` empties one. */
  own: z.record(ownValueSchema.nullable()).optional(),
  version: z.number().int(),
});
export type LeadChange = z.infer<typeof leadChangeSchema>;

export const leadMoveSchema = z.object({
  stageId: uuidSchema,
  lostReason: z.string().max(CHOICE_MAX).optional(),
  lostNote: z.string().trim().max(LOST_NOTE_MAX).nullable().optional(),
});
export type LeadMove = z.infer<typeof leadMoveSchema>;

/** Somebody who may be the same: by what, and whose they are. */
export const doubleSchema = z.object({
  customerId: uuidSchema,
  leadId: uuidSchema.nullable(),
  by: extensibleEnum(['phone', 'email', 'address']),
  /** `null` for one that the reader may not see: then only who has it is said. */
  name: z.string().nullable(),
  place: z.string().nullable(),
  stageId: uuidSchema.nullable(),
  ownerName: z.string().nullable(),
  maySee: z.boolean(),
  /** An open one: the enquiry can be added to it. */
  isOpen: z.boolean(),
});
export type LeadDouble = z.infer<typeof doubleSchema>;

export const momentSchema = z.object({
  dueOn: daySchema,
  dueTime: clockTimeSchema.nullable().optional(),
  note: z.string().trim().max(LOST_NOTE_MAX).nullable().optional(),
  assigneeId: uuidSchema.optional(),
});
export type LeadMoment = z.infer<typeof momentSchema>;

export const talkSchema = z.object({
  kind: z.enum(TALK_KINDS),
  channel: z.enum(CONTACT_CHANNELS).nullable().optional(),
  result: z.enum(TALK_RESULTS),
  note: z.string().trim().max(TALK_NOTE_MAX).nullable().optional(),
  /** Without one, now. */
  at: DATE_TIME.optional(),
  /** The next word with them, in the same save. */
  next: momentSchema.nullable().optional(),
});
export type NewTalk = z.infer<typeof talkSchema>;
